'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import LegalLinks from '../legal-links';
import { GoogleButton } from './google-button';

const checks = [
  { label: '8–128 characters', test: (s: string) => [...s].length >= 8 && [...s].length <= 128 },
  { label: 'Uppercase and lowercase letters', test: (s: string) => /\p{Lu}/u.test(s) && /\p{Ll}/u.test(s) },
  { label: 'A number', test: (s: string) => /\p{N}/u.test(s) },
  { label: 'A symbol, such as ! or #', test: (s: string) => /[^\p{L}\p{N}\s]/u.test(s) },
];

type Options = {
  user: { id: string; email: string } | null;
  action: 'google' | 'link-google' | 'add-password' | 'unlink-google' | null;
  clientId?: string;
  nonce?: string;
};

async function post<T = unknown>(action: string, data: object): Promise<T> {
  const response = await fetch(`/api/auth/${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  // Cloudflare can return HTML/plain text when the Worker hits a limit.
  const result = await response.json().catch(() => null) as (T & { error?: string }) | null;
  if (!response.ok || !result) {
    throw new Error(typeof result?.error === 'string' ? result.error
      : `Account service temporarily unavailable (HTTP ${response.status}). Please try again later.`);
  }
  return result;
}

const methods = {
  'link-google': {
    title: 'Link Google',
    hint: 'Choose the Google account with this email, then confirm your Wortwerk password.',
    success: 'Google linked. You can now sign in either way.',
  },
  'add-password': {
    title: 'Add a password',
    hint: 'You sign in with Google. Confirm your Google account to add a password before you can disconnect Google.',
    success: 'Password added. You can now sign in either way.',
  },
  'unlink-google': {
    title: 'Disconnect Google',
    hint: 'You can sign in with Google or your password. To disconnect Google, confirm your Wortwerk password.',
    success: 'Google disconnected. Use your password to sign in.',
  },
};

export default function SignIn() {
  const [options, setOptions] = useState<Options>();
  const [credential, setCredential] = useState('');
  const [linkEmail, setLinkEmail] = useState('');
  const [register, setRegister] = useState(false);
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const user = options?.user;
  const action = options?.action;
  const method = action && action !== 'google' ? methods[action] : null;
  const newPassword = (!user && register) || action === 'add-password';

  useEffect(() => {
    let active = true;
    post<Options>('google-options', {}).then(result => { if (active) setOptions(result); })
      .catch(() => { if (active) setError('Couldn’t load sign-in methods. Please reload to try again.'); });
    // A previous account or used challenge may have been restored by the back button.
    function restore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener('pageshow', restore);
    return () => { active = false; window.removeEventListener('pageshow', restore); };
  }, []);

  async function send(endpoint: string, data: { credential?: string; [key: string]: unknown }) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const result = await post<{ linkEmail?: string }>(endpoint, data);
      if (result.linkEmail && data.credential) {
        setCredential(data.credential); setLinkEmail(result.linkEmail);
        setRegister(false); setPassword(''); setShow(false); setBusy(false);
      } else if (method) {
        setSuccess(method.success); setCredential(''); setPassword('');
      } else {
        // Full navigation reinitializes account-specific learning state.
        window.location.assign('/');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connection failed. Please try again.');
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const confirmPassword = form.get('confirmPassword');
    if (newPassword && !checks.every(c => c.test(password))) { setError('Please meet all the password requirements below.'); return; }
    if (newPassword && confirmPassword !== password) { setError('Passwords do not match.'); return; }
    if (linkEmail) void send('google', { credential, linkEmail, password });
    else if (user && method && action) void send(action, { userId: user.id, password, confirmPassword, credential });
    else void send(register ? 'register' : 'login', { email: form.get('email'), password, confirmPassword });
  }

  return <main className="auth-page">
    <a className="brand auth-brand" href="/"><span>W</span>Wortwerk</a>
    <section className="auth-card"><span className="eyebrow">{user ? 'Sign-in methods' : 'Your German workshop'}</span>
      <h1>{linkEmail ? 'Link Google' : user ? 'Your account.' : register ? 'Make it yours.' : 'Welcome back.'}</h1>
      {linkEmail ? <p className="auth-match">You already have a Wortwerk account for <strong>{linkEmail}</strong>. Enter its password to link Google and keep your saved progress.</p>
        : user ? <p className="auth-email">{user.email}</p>
        : <p>{register ? 'Create an account to save your words and grammar progress.' : 'Sign in to continue where you left off.'}</p>}
      {success ? <p role="status">{success}</p> : <>
        {user && <p>{method?.hint ?? 'You’re already signed in. To switch accounts, sign out from the top bar.'}</p>}
        {options?.clientId && options.nonce && !credential && <>
          <div inert={busy}>
            <GoogleButton clientId={options.clientId} nonce={options.nonce} onCredential={token => {
              if (busy) return;
              if (user) { setCredential(token); setError(''); setPassword(''); setShow(false); }
              else void send('google', { credential: token });
            }} />
          </div>
          {!user && <div className="auth-divider">or use email</div>}
        </>}
        {(!user || credential || action === 'unlink-google') && <form method="post" onSubmit={submit} className="auth-form">
          {(linkEmail || user) && <input type="hidden" name="email" autoComplete="username" value={linkEmail || user?.email} />}
          {!user && !linkEmail && <><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required maxLength={254} disabled={busy} /></>}
          <label htmlFor="password">{newPassword ? 'New password' : 'Password'}</label>
          <div className="password-row"><input id="password" name="password" type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete={newPassword ? 'new-password' : 'current-password'} required disabled={busy} aria-describedby={newPassword ? 'password-rules' : undefined} /><button type="button" className="secondary" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button></div>
          {newPassword && <><ul id="password-rules" className="password-rules">{checks.map(c => <li key={c.label} className={c.test(password) ? 'met' : ''}>{c.test(password) ? '✓ ' : '○ '}{c.label}</li>)}</ul><label htmlFor="confirmPassword">Confirm password</label><input id="confirmPassword" name="confirmPassword" type={show ? 'text' : 'password'} autoComplete="new-password" required disabled={busy} /></>}
          <button className="primary" disabled={busy}>{busy ? 'Please wait…' : linkEmail ? 'Link Google and sign in' : method?.title ?? (register ? 'Create account' : 'Sign in')}</button>
        </form>}
        {error && <p className="auth-error" role="alert">{error} <a href="/sign-in">Reload</a></p>}
        {linkEmail && !busy && <a className="auth-switch" href="/sign-in">Cancel and return to sign-in</a>}
        {!user && !linkEmail && <button className="auth-switch" disabled={busy} onClick={() => { setRegister(!register); setError(''); setPassword(''); }}>{register ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>}
      </>}
      <a className="guest-link" href="/">{user ? 'Back to practice' : 'Continue as a guest'}</a>
    </section>
    <LegalLinks />
  </main>;
}
