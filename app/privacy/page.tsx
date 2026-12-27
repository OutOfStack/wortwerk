import LegalPage from '../legal-page';

export const metadata = { title: 'Privacy policy — Wortwerk' };

export default function Privacy() {
  return <LegalPage privacy title="Privacy policy"
    summary="You can practise German as a guest. Your guest progress stays in this browser. Sign in to save separate account progress and use it across devices.">
    <section>
      <h2>What stays on your device</h2>
      <p>Wortwerk uses browser storage for preferences, unfinished rounds and guest progress. It caches the app, pictures and audio for offline practice. Signing in leaves your guest history separate.</p>
      <p>If you sign in, this browser can also keep your email, a copy of your progress and unsent answers so you can keep practising offline. On a shared device, let your work sync and sign out before you leave.</p>
    </section>
    <section>
      <h2>What we save for your account</h2>
      <p>We use your email and a Wortwerk account ID to identify your account and sync your progress. If you set a password, we store a salted hash of it. A session cookie keeps you signed in for up to seven days. Signing out ends that session.</p>
      <p>We use your word and grammar results, review dates, lesson scores, XP and activity to resume practice, choose exercises and show your progress. The answer log records the exercise, time, outcome and practice details. When we add or merge entries, we keep up to 3,000 from the last 60 days.</p>
    </section>
    <section>
      <h2>When you use Google</h2>
      <p>Where Google sign-in is available, the sign-in page loads Google’s button. If you choose Google, we check a short-lived ID token and use your verified email and unique Google account identifier to sign you in or link your account. We don’t save the token or request access to Gmail, Drive or contacts.</p>
      <p>If your email matches an existing password account, we ask for its password before linking. You can disconnect Google in <strong>Help and settings → Sign-in methods</strong> after setting a password. This removes the Google identifier from your account and keeps your saved progress.</p>
      <p>When you disconnect Google or delete a linked account, we ask Google to revoke consent to share your sign-in details. If Google can’t confirm this, you can remove Wortwerk in <a href="https://myaccount.google.com/connections">Google Account connections</a>.</p>
    </section>
    <section>
      <h2>Services that process data</h2>
      <p>Cloudflare hosts Wortwerk and stores account data in its D1 database. It processes requests, including IP addresses, and logs service activity to help us diagnose errors and prevent abuse. We use hashed values derived from IP addresses and emails to limit repeated sign-in attempts.</p>
      <p>Your browser requests fonts from Google and, where enabled, the Google sign-in button. These requests can share your IP address and browser information with Google. See the <a href="https://policies.google.com/privacy">Google privacy policy</a> and <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a>.</p>
      <p>Your device’s speech service may send exercise text to its provider to read it aloud. If you share a conversation prompt, the app you choose receives it. Wortwerk has no ads and does not sell your personal data.</p>
    </section>
    <section>
      <h2>Keeping and clearing data</h2>
      <p>We keep your account and saved progress while your account exists. The answer log limit applies to individual answers. Your overall scores and review schedule can last longer.</p>
      <p>While signed in, choose <strong>Help and settings → Delete account</strong>. Confirm with your password or, for a Google-only account, with Google. Deletion permanently removes your account and saved progress, ends all Wortwerk sessions and clears the account’s offline data in this browser. Guest progress stays separate.</p>
      <p>Clear site data on other devices to remove offline copies. Clearing site data also removes guest progress and unsent work in that browser. It won’t delete an online account.</p>
    </section>
  </LegalPage>;
}
