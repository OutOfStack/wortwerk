import { randomBytes, randomUUID } from 'node:crypto';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';
import {
  clearSessionCookie, createSession, digest, getUser, HttpError, isLocal, json, rateLimit, readJson, readToken, sessionHash,
  type User,
} from './auth';
import { hashPassword, normalizeEmail, PASSWORD_HELP, validPassword, verifyPassword } from './password';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const lifetime = 600;
const retry = 'Please reload this page and try Google again.';

function challengeCookie(request: Request) {
  return isLocal(request) ? 'wortwerk_local_google' : '__Host-wortwerk_google';
}

// Bind the browser's challenge to one operation and the session that opened the page.
function nonce(request: Request, secret: string, action: string) {
  return digest(`${secret}:${sessionHash(request) ?? 'guest'}:${action}`);
}

async function options(db: D1Database, request: Request, deleting: boolean, clientId?: string) {
  const user = await getUser(db, request);
  if (!clientId && !(deleting && user)) return json({ user, action: null });
  const methods = user && await db.prepare(`SELECT google_sub IS NOT NULL AS google,
    password_hash != '' AS password FROM auth_users WHERE id = ?`).bind(user.id).first();
  const action = !user ? 'google' : deleting ? 'delete-account' : !methods?.google ? 'link-google'
    : methods.password ? 'unlink-google' : 'add-password';
  if (action === 'unlink-google' || (deleting && methods?.password)) {
    return json({ user, action, clientId: methods?.google ? clientId : undefined });
  }
  if (!clientId) throw new HttpError(503, 'Google is unavailable. See the privacy policy to request deletion by email.');

  const secret = randomBytes(32).toString('hex');
  return json({ user, action, clientId, nonce: nonce(request, secret, action) }, 200, {
    'Set-Cookie': `${challengeCookie(request)}=${secret}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${lifetime}${isLocal(request) ? '' : '; Secure'}`,
  });
}

async function verifyGoogle(request: Request, clientId: string | undefined, action: string, credential: unknown) {
  if (!clientId) throw new HttpError(404, 'Google sign-in is unavailable.');
  const secret = readToken(request.headers, challengeCookie(request));
  if (!secret) throw new HttpError(403, retry);
  if (typeof credential !== 'string' || !credential) throw new HttpError(400, 'Choose a Google account.');
  const expected = nonce(request, secret, action);
  const invalid = new HttpError(401, 'Could not verify your Google account. Please try again.');
  const { payload } = await jwtVerify(credential, googleKeys, {
    algorithms: ['RS256'], issuer: ['accounts.google.com', 'https://accounts.google.com'],
    audience: clientId, maxTokenAge: lifetime, requiredClaims: ['exp', 'sub', 'nonce'],
  }).catch(error => {
    if (error instanceof errors.JOSEError && !['ERR_JWKS_TIMEOUT', 'ERR_JWKS_INVALID', 'ERR_JOSE_GENERIC'].includes(error.code)) {
      throw invalid;
    }
    throw new HttpError(503, 'Google sign-in is temporarily unavailable. Please try again.');
  });
  const email = normalizeEmail(payload.email);
  if (!email || payload.email_verified !== true || typeof payload.sub !== 'string'
    || !payload.sub.trim() || payload.sub.length > 255 || payload.aud !== clientId
    || (payload.azp !== undefined && payload.azp !== clientId)) throw invalid;
  if (payload.nonce !== expected) throw new HttpError(403, retry);

  return { sub: payload.sub, email, nonceHash: digest(expected) };
}

type Identity = Awaited<ReturnType<typeof verifyGoogle>>;

async function redeem(db: D1Database, identity: Identity) {
  // A copied cookie and ID token must not restore a signed-out session.
  const now = Date.now();
  const [used] = await db.batch([
    db.prepare('INSERT INTO google_redemptions (nonce_hash, expires_at) VALUES (?, ?) ON CONFLICT DO NOTHING')
      .bind(identity.nonceHash, now + lifetime * 1000),
    db.prepare('DELETE FROM google_redemptions WHERE nonce_hash IN (SELECT nonce_hash FROM google_redemptions WHERE expires_at <= ? LIMIT 100)').bind(now),
  ]);
  if (!used.meta.changes) throw new HttpError(403, retry);
}

async function confirmPassword(password: unknown, hash: string) {
  if (typeof password !== 'string' || password.length > 512 || !await verifyPassword(password, hash)) {
    throw new HttpError(401, 'Password is incorrect.');
  }
}

// Never change an existing link or attach one subject to two learners, even on concurrent requests.
async function linkGoogle(db: D1Database, user: User, identity: Identity) {
  if (identity.email !== user.email) throw new HttpError(409, 'Choose a Google account with the same email as your Wortwerk account.');
  await redeem(db, identity);
  const result = await db.prepare('UPDATE OR IGNORE auth_users SET google_sub = ? WHERE id = ? AND google_sub IS NULL')
    .bind(identity.sub, user.id).run();
  if (!result.meta.changes) throw new HttpError(409, 'Google is already linked. Please reload.');
}

async function signedIn(db: D1Database, request: Request, user: User, status = 200, revokeGoogle?: string | null) {
  return json({ user, revokeGoogle }, status, { 'Set-Cookie': await createSession(db, request, user) });
}

async function signIn(db: D1Database, request: Request, identity: Identity, input: Record<string, unknown>) {
  // Google can change or reassign an email. Only the immutable subject identifies a returning learner.
  const returning = await db.prepare('SELECT id, email FROM auth_users WHERE google_sub = ?')
    .bind(identity.sub).first<User>();
  if (returning) {
    if (input.linkEmail !== undefined) throw new HttpError(409, 'Google is already linked. Please reload.');
    await redeem(db, identity);
    return signedIn(db, request, returning);
  }
  const existing = await db.prepare('SELECT id, email, google_sub, password_hash FROM auth_users WHERE email = ?')
    .bind(identity.email).first<User & { google_sub: string | null; password_hash: string }>();
  if (existing) {
    if (existing.google_sub || !existing.password_hash) {
      throw new HttpError(409, 'This email is linked to a different Google account. Use your existing sign-in method.');
    }
    // Ask for proof of both accounts. The browser resubmits the same ID token with the
    // password. Verify it again and consume its nonce only when the link is confirmed.
    if (input.linkEmail === undefined) return json({ linkEmail: existing.email });
    if (input.linkEmail !== existing.email) throw new HttpError(409, retry);
    await rateLimit(db, request, existing.email, false);
    await confirmPassword(input.password, existing.password_hash);
    const user = { id: existing.id, email: existing.email };
    await linkGoogle(db, user, identity);
    return signedIn(db, request, user);
  }
  if (input.linkEmail !== undefined) throw new HttpError(409, retry);
  await rateLimit(db, request, identity.email, true);
  await redeem(db, identity);
  const user = { id: randomUUID(), email: identity.email };
  const result = await db.prepare(`INSERT INTO auth_users (id, email, password_hash, google_sub, created_at)
    VALUES (?, ?, '', ?, ?) ON CONFLICT DO NOTHING`).bind(user.id, user.email, identity.sub, Date.now()).run();
  if (!result.meta.changes) throw new HttpError(409, retry);
  return signedIn(db, request, user, 201);
}

export async function googleAuth(db: D1Database, request: Request, action: string, clientId?: string) {
  if (action === 'google-options' || action === 'delete-options') return options(db, request, action === 'delete-options', clientId);
  if (!clientId && action !== 'delete-account') throw new HttpError(404, 'Google sign-in is unavailable.');
  const input = await readJson(request, 8192) as Record<string, unknown> | null;
  const user = await getUser(db, request);
  if (action === 'google') {
    if (user) throw new HttpError(409, 'Sign out before switching accounts.');
    await rateLimit(db, request, null, false);
    return signIn(db, request, await verifyGoogle(request, clientId, action, input?.credential), input ?? {});
  }
  if (!user || input?.userId !== user.id) throw new HttpError(403, 'Your account changed. Please sign in again.');
  await rateLimit(db, request, user.email, false);
  const password = input.password;
  const methods = await db.prepare('SELECT google_sub, password_hash FROM auth_users WHERE id = ?')
    .bind(user.id).first<{ google_sub: string | null; password_hash: string }>();
  if (!methods) throw new HttpError(403, retry);

  async function confirmGoogle(sub: string | null) {
    const identity = await verifyGoogle(request, clientId, action, input?.credential);
    if (sub !== identity.sub) throw new HttpError(403, 'Choose the Google account linked to Wortwerk.');
    await redeem(db, identity);
  }

  if (action === 'delete-account') {
    if (input.confirmDelete !== true) throw new HttpError(400, 'Confirm permanent deletion of your account.');
    if (methods.password_hash) await confirmPassword(password, methods.password_hash);
    else await confirmGoogle(methods.google_sub);

    // Recheck the session and sign-in methods after authentication. Sessions cascade, progress does not.
    const [removed] = await db.batch([
      db.prepare(`DELETE FROM auth_users WHERE id = ? AND password_hash = ? AND google_sub IS ?
        AND EXISTS (SELECT 1 FROM auth_sessions WHERE user_id = auth_users.id AND token_hash = ? AND expires_at > ?)`)
        .bind(user.id, methods.password_hash, methods.google_sub, sessionHash(request), Date.now()),
      db.prepare('DELETE FROM learner_progress WHERE user_id = ? AND NOT EXISTS (SELECT 1 FROM auth_users WHERE id = ?)')
        .bind(user.id, user.id),
    ]);
    if (!removed.meta.changes) throw new HttpError(409, 'Your account changed. Please sign in again.');
    return json({ deleted: true, revokeGoogle: methods.google_sub }, 200, { 'Set-Cookie': clearSessionCookie(request) });
  }

  let update: D1PreparedStatement;
  if (action === 'add-password') {
    if (!methods.google_sub || methods.password_hash) throw new HttpError(409, retry);
    if (!validPassword(password)) throw new HttpError(400, PASSWORD_HELP);
    if (password !== input.confirmPassword) throw new HttpError(400, 'Passwords do not match.');
    await confirmGoogle(methods.google_sub);
    update = db.prepare(`UPDATE auth_users SET password_hash = ? WHERE id = ? AND google_sub = ? AND password_hash = ''`)
      .bind(await hashPassword(password), user.id, methods.google_sub);
  } else {
    if (!methods.password_hash) throw new HttpError(409, 'Add a password before disconnecting Google.');
    await confirmPassword(password, methods.password_hash);
    if (action === 'link-google') {
      await linkGoogle(db, user, await verifyGoogle(request, clientId, action, input.credential));
      return signedIn(db, request, user);
    }
    update = db.prepare(`UPDATE auth_users SET google_sub = NULL WHERE id = ? AND google_sub = ? AND password_hash != ''`)
      .bind(user.id, methods.google_sub);
  }
  const result = await update.run();
  if (!result.meta.changes) throw new HttpError(409, 'Sign-in methods changed or Google is already linked. Please reload.');
  return signedIn(db, request, user, 200, action === 'unlink-google' ? methods.google_sub : undefined);
}
