/* Account flows as plain async functions returning outcome objects.
   The page controllers only map outcomes to UI; all decisions live here so
   they can be tested with fake clients (including hanging and failing
   ones). No function in this module throws or waits without a deadline. */
import { friendlyError } from './account-service.js';
import {
  bounded, fetchOwnProfile, usernameAvailable, upsertProfile, updateProfile, currentSession,
} from './account-ops.js';
import { validateProfileInput, validatePasswordPair, diffProfile, routeForProfileLookup, pendingProfileFrom } from './profile-model.js';
import { AGE_POLICY, mayCreateAccount, isUnderMinimumAge, isKnownUnderMinimumProfile } from './age-gate.js';
import { discussionAccess } from './discussions.js';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TAKEN = 'That username is already taken. Try another.';

/* Age policy gates (docs/account-age-policy.md). Any flow that can create an
   account or a profile — sign-up, Google, profile completion — first needs
   the age screen's explicit 'eligible' result for this session. Until then
   it returns { kind: 'age-screen' } WITHOUT touching the client: no signUp,
   no username RPC, no school write, no OAuth redirect. A whole-number age
   under 13 typed into the profile form returns { kind: 'ineligible' } (the
   page records it) — also before any call. Password sign-in, reset and
   logout are not gated: they cannot create accounts. */
const AGE_SCREEN = Object.freeze({ kind: 'age-screen' });
const INELIGIBLE = Object.freeze({ kind: 'ineligible' });
/* A stored legacy profile with an age under 13: the account is held — no
   profile view/edit, no profile or school writes, nothing converted or
   deleted. (This is a UI/flow rule; it does not block direct API access,
   which needs the server-side gate and the owner review.) */
const HELD = Object.freeze({ kind: 'held' });
function ageGate(eligibility, rawAge) {
  if (eligibility === 'ineligible') return INELIGIBLE;
  if (!mayCreateAccount(eligibility)) return AGE_SCREEN;
  if (isUnderMinimumAge(rawAge)) return INELIGIBLE;
  return null;
}

/** Tracks which user a page is showing; in-flight results for an older
 *  user/session are discarded instead of rendered. */
export class SessionGuard {
  constructor(userId = null) { this.userId = userId; this.generation = 0; }
  token() { return { generation: this.generation, userId: this.userId }; }
  isCurrent(t) { return t.generation === this.generation && t.userId === this.userId; }
  /** Returns true when the user actually changed. */
  switchTo(userId) {
    if (userId === this.userId) return false;
    this.userId = userId;
    this.generation += 1;
    return true;
  }
}

export async function signIn(client, { email, password }, opts = {}) {
  if (!EMAIL_RE.test(email || '') || !password) return { kind: 'invalid', message: 'Enter a valid email address and your password.' };
  const { data, error } = await bounded(() => client.auth.signInWithPassword({ email, password }), { ...opts, label: 'Sign-in' });
  if (error || !data?.session) {
    // The service says this only after the right password, so it tells nobody else that the address is known.
    const unconfirmed = error?.code === 'email_not_confirmed' || /email not confirmed/i.test(error?.message || '');
    return { kind: 'error', unconfirmed, message: friendlyError(error, 'Sign-in failed. Please try again.') };
  }
  return { kind: 'signed-in', session: data.session };
}

/** Ask for the confirmation email once more. This cannot create an account: the service
 *  looks for one that exists and is waiting, and it sends nothing otherwise. It says "ok"
 *  for an unknown address and reports trouble (a minute not yet over, a mail that could
 *  not be sent, a slow answer) only for a waiting one, so all of these get the same words
 *  here. Two problems are named, because they come before any address is looked at. */
export async function resendConfirmation(client, email, redirectTo, opts = {}) {
  if (!EMAIL_RE.test(email || '')) return { kind: 'invalid', message: 'Enter a valid email address.' };
  const { error } = await bounded(() => client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } }), { ...opts, label: 'Confirmation email' });
  const offline = error && !error.status && (error.name === 'AuthRetryableFetchError' || /failed to fetch|network|load failed/i.test(error.message || ''));
  if (offline) return { kind: 'offline', message: friendlyError(error) };
  if (error?.code === 'over_request_rate_limit') return { kind: 'error', message: friendlyError({ message: 'too many' }) };
  return { kind: 'asked', message: 'We asked for a new link. If this address still has to be confirmed, the email should arrive within a few minutes.' };
}

async function provision(client, userId, values, opts) {
  // Profile save atomically queues unlisted business details for private admin review.
  const { error } = await upsertProfile(client, userId, values, opts.ms);
  return { error };
}

/** After any sign-in: decide between profile page, completion form or error.
 *  Existing members go straight to their profile. A signed-in user with no
 *  profile yet must have passed the age screen in this session before any
 *  profile or school is written (opts.eligibility). */
export async function routeSignedIn(client, session, opts = {}) {
  const lookup = await fetchOwnProfile(client, session.user.id, opts.ms);
  const route = routeForProfileLookup(lookup);
  if (route === 'profile') return isKnownUnderMinimumProfile(lookup.data) ? HELD : { kind: 'profile' };
  if (route === 'error') return { kind: 'error', message: friendlyError(lookup.error, 'Your profile could not be loaded. Please try again.') };
  const pending = pendingProfileFrom(session.user);
  if (opts.eligibility === 'ineligible' || pending?.underMinimum) return INELIGIBLE;
  if (!mayCreateAccount(opts.eligibility)) return { ...AGE_SCREEN, values: pending?.values || null };
  if (pending?.valid) {
    const r = await provision(client, session.user.id, pending.values, opts);
    if (!r.error) return { kind: 'profile' };
    return { kind: 'complete', values: pending.values, ...profileError(r) };
  }
  return { kind: 'complete', values: pending?.values || null };
}

function profileError(r) {
  if (r.error?.code === '23505') return { fieldErrors: { username: TAKEN }, message: TAKEN };
  return { message: friendlyError(r.error, 'Your profile could not be saved. Please try again.') };
}

export async function register(client, { raw, email, password, confirm, redirectTo, eligibility, enrollmentTicket }, opts = {}) {
  const gate = ageGate(eligibility, raw?.age);
  if (gate) return gate;
  const { values, errors } = validateProfileInput(raw);
  if (Object.keys(errors).length) return { kind: 'invalid', fieldErrors: errors, message: 'Please fix the highlighted fields.' };
  if (!EMAIL_RE.test(email || '')) return { kind: 'invalid', field: 'email', message: 'Enter a valid email address.' };
  const pw = validatePasswordPair(password, confirm);
  if (pw) return { kind: 'invalid', field: 'password', message: pw };

  const avail = await usernameAvailable(client, values.username, opts.ms);
  if (avail.available === false) return { kind: 'invalid', fieldErrors: { username: TAKEN }, message: TAKEN };

  const { data, error } = await bounded(() => client.auth.signUp({
    email, password,
    options: { emailRedirectTo: redirectTo, data: { full_name: values.full_name, pending_profile: values, ...(enrollmentTicket?{enrollment_ticket:enrollmentTicket}:{}) } },
  }), { ...opts, label: 'Sign-up' });
  if (error) return { kind: 'error', message: friendlyError(error, 'The account could not be created. Please try again.') };
  if (!data?.session) return { kind: 'check-email' };      // email confirmation required (or address already registered)
  const r = await provision(client, data.user.id, values, opts);
  if (!r.error) return { kind: 'profile' };
  return { kind: 'complete', session: data.session, values, ...profileError(r) };   // account exists; retry on the completion form
}

export async function completeProfile(client, raw, opts = {}) {
  const gate = ageGate(opts.eligibility, raw?.age);
  if (gate) return gate;
  const { values, errors } = validateProfileInput(raw);
  if (Object.keys(errors).length) return { kind: 'invalid', fieldErrors: errors, message: 'Please fix the highlighted fields.' };
  const { session, error } = await currentSession(client, opts.ms);
  if (error) return { kind: 'error', message: friendlyError(error) };
  if (!session) return { kind: 'session-ended', message: 'Your session has ended. Sign in again to finish your profile.' };
  const avail = await usernameAvailable(client, values.username, opts.ms);
  if (avail.available === false) return { kind: 'invalid', fieldErrors: { username: TAKEN }, message: TAKEN };
  const r = await provision(client, session.user.id, values, opts);
  if (r.error) return { kind: 'error', ...profileError(r) };
  return { kind: 'profile' };
}

export async function requestReset(client, email, redirectTo, opts = {}) {
  if (!EMAIL_RE.test(email || '')) return { kind: 'invalid', message: 'Enter a valid email address.' };
  const { error } = await bounded(() => client.auth.resetPasswordForEmail(email, { redirectTo }), { ...opts, label: 'Reset request' });
  if (error) {
    // Genuine delivery/service failures are surfaced; wording never reveals whether an account exists.
    return { kind: 'error', message: friendlyError(error, 'The reset email could not be sent right now. Please try again later.') };
  }
  return { kind: 'sent', message: 'If an account exists for that address, a reset link is on its way. It expires after a short time.' };
}

export async function updatePassword(client, password, confirm, opts = {}) {
  const problem = validatePasswordPair(password, confirm);
  if (problem) return { kind: 'invalid', message: problem };
  const { error } = await bounded(() => client.auth.updateUser({ password }), { ...opts, label: 'Password update' });
  if (error) return { kind: 'error', message: friendlyError(error, 'Your password could not be updated. Request a new reset link and try again.') };
  const out = await logout(client, opts);
  return { kind: 'updated', signedOut: out.kind === 'signed-out' };
}

/**
 * Sign out of this device. supabase-js ≥2.119 removes the local session
 * before contacting the server for scope "local"; we still verify that no
 * session remains (via `stillSignedIn`) before reporting success.
 */
export async function logout(client, { stillSignedIn, ms } = {}) {
  const { error } = await bounded(() => client.auth.signOut({ scope: 'local' }), { ms, label: 'Sign-out' });
  const remaining = stillSignedIn ? await stillSignedIn() : (await currentSession(client, ms)).session !== null;
  if (remaining) return { kind: 'error', message: friendlyError(error, 'You could not be signed out. Please try again.') };
  return { kind: 'signed-out', serverRevoked: !error };
}

export async function loadOwnProfile(client, guard, opts = {}) {
  const t = guard.token();
  if (!t.userId) return { kind: 'signed-out' };
  const { data, error } = await fetchOwnProfile(client, t.userId, opts.ms);
  if (!guard.isCurrent(t)) return { kind: 'stale' };
  if (error) return { kind: 'error', message: friendlyError(error, 'Your profile could not be loaded. Please try again.') };
  if (!data) return { kind: 'missing' };
  if (isKnownUnderMinimumProfile(data)) return HELD;        // never hand a held profile to the edit form
  return { kind: 'ok', profile: data };
}

/** Does this change of age turn an adult account into a teen one? The database does that
 *  at once and for good, and takes down what the member has posted (downgrade_teen_eligibility
 *  in supabase/community.sql). Only the service knows which kind of account it is; if it
 *  does not say, the member is asked. */
async function makesTeenAccount(client, age) {
  if (typeof age !== 'number' || age >= AGE_POLICY.adultMin) return false;
  const { data } = await discussionAccess(client);
  return data?.adult !== false;
}

/** Outcome 'confirm-teen': nothing was saved; ask, then call again with that age as opts.teenConfirmed. */
export async function saveProfile(client, guard, original, raw, opts = {}) {
  if (isKnownUnderMinimumProfile(original) || isUnderMinimumAge(raw?.age)) return HELD;
  const t = guard.token();
  const { values, errors } = validateProfileInput(raw);
  if (Object.keys(errors).length) return { kind: 'invalid', fieldErrors: errors, message: 'Please fix the highlighted fields.' };
  const changes = diffProfile(original, values);
  if (!Object.keys(changes).length) return { kind: 'unchanged', message: 'No changes to save.' };

  const { session, error: sessionError } = await currentSession(client, opts.ms);
  if (!guard.isCurrent(t)) return { kind: 'stale' };
  if (sessionError) return { kind: 'error', message: friendlyError(sessionError) };
  if (!session || session.user.id !== t.userId) {
    return { kind: 'session-ended', message: 'Your session has ended. Your changes are still in the form — sign in again, then save.' };
  }
  if ('username' in changes) {
    const avail = await usernameAvailable(client, changes.username, opts.ms);
    if (!guard.isCurrent(t)) return { kind: 'stale' };
    if (avail.available === false) return { kind: 'invalid', fieldErrors: { username: TAKEN }, message: TAKEN };
  }
  if (opts.teenConfirmed !== changes.age && await makesTeenAccount(client, changes.age)) {
    return guard.isCurrent(t) ? { kind: 'confirm-teen', age: changes.age } : { kind: 'stale' };
  }
  if (!guard.isCurrent(t)) return { kind: 'stale' };
  const result = await updateProfile(client, t.userId, changes, opts.ms);
  if (!guard.isCurrent(t)) return { kind: 'stale' };
  if (result.error || !result.data?.length) {
    if (result.error?.code === '23505') return { kind: 'invalid', fieldErrors: { username: TAKEN }, message: TAKEN };
    return { kind: 'error', message: friendlyError(result.error || { code: '42501' }, 'Your changes could not be saved. They are still in the form — please try again.') };
  }
  return { kind: 'saved', changes, profile: { ...original, ...changes } };
}

/** "Continue with Google" can create a new account, so it is gated like
 *  sign-up: no OAuth redirect starts without the age screen's result. */
export async function startGoogle(client, redirectTo, opts = {}) {
  const gate = ageGate(opts.eligibility, '');
  if (gate) return gate;
  const { error } = await bounded(() => client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }), { ...opts, label: 'Google sign-in' });
  return error ? { kind: 'error', message: friendlyError(error, 'Google sign-in could not start. Please try again.') } : { kind: 'redirecting' };
}
