/* auth.html controller. Decisions live in lib/auth-flows.js; this file maps
   their outcomes to panels and messages. The requested mode is visible
   immediately; submit buttons stay disabled until the account client is
   ready, and optional data (the school list) never blocks the page.
   Anything that can create an account (Create account, Continue with Google,
   finishing a new profile) goes through the age screen first; see
   lib/age-gate.js and docs/account-age-policy.md. */
import { loadSchoolDirectory } from '../lib/school-directory.js';
import { ACCOUNTS } from '../config.js';
import { getAccountService, accountsConfigured, hasStoredSession, storedSessionState } from '../lib/account-service.js';
import { parseAuthLocation } from '../lib/profile-model.js';
import { currentSession, bounded } from '../lib/account-ops.js';
import {
  signIn, register, completeProfile, requestReset, updatePassword, routeSignedIn, startGoogle, logout, resendConfirmation,
} from '../lib/auth-flows.js';
import {
  sharedEligibilityStore, classifyAge, authEntryPanel, AGE_SCREEN_RETRY, ELIGIBLE, INELIGIBLE,
} from '../lib/age-gate.js';
import {
  populateBelts, schoolPicker, readProfileForm, showFieldErrors, focusField, createStatus, withBusy,
} from '../lib/profile-form.js';
import { readReturn, forgetReturn, answerOtherTabs, askOtherTabs } from '../lib/return-to.js';

const $ = (id) => document.getElementById(id);
const status = createStatus($('auth-msg'));
const resendMsg = createStatus($('resend-msg'));
const PANELS = ['status', 'age', 'age-guidance', 'login', 'register', 'check-email', 'complete', 'forgot', 'recovery'];
const HERO = {
  status: ['Your TKDflow account', 'Member accounts'],
  age: ['Join TKDflow', 'One quick question'],
  'age-guidance': ['Learn with TKDflow', 'No account needed'],
  login: ['Welcome back', 'Sign in to your TKDflow account'],
  register: ['Join TKDflow', 'Free · No ads'],
  'check-email': ['Almost there', 'Confirm your email address'],
  complete: ['Finish your profile', 'One more step'],
  forgot: ['Reset your password', 'We’ll email you a link'],
  recovery: ['Choose a new password', 'Secure your account'],
};
const SUBMITS = ['btn-age', 'btn-login', 'btn-register', 'btn-complete', 'btn-forgot', 'btn-recovery'];

let client = null;
let flow = null;          // non-null while a flow owns navigation (prevents auth-event races)
let routing = null;

const eligibility = sharedEligibilityStore();   // 'eligible' | 'ineligible' | null — never the age itself; shared with the site header
let enrollmentTicket=null, enrollmentExpires=0;
let afterAge = null;                            // what to continue with once the screen is passed
let otherTab = null;                            // set while another tab is asked for the page to go back to
let leaving = false;                            // the next page is already loading

function setReady(ready) {
  for (const id of SUBMITS) {
    const b = $(id);
    b.disabled = !ready;
    b.title = ready ? '' : 'Connecting to the account service…';
  }
  document.querySelector('[data-action="google"]').disabled = !ready;
}

function showPanel(name, { keepStatus = false } = {}) {
  for (const p of PANELS) $(`panel-${p}`).hidden = p !== name;
  const tabs = $('auth-tabs');
  tabs.hidden = !ACCOUNTS.signupEnabled || !(name === 'login' || name === 'register');
  tabs.querySelectorAll('.auth-tab').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.mode === name)));
  const [title, sub] = HERO[name] || HERO.status;
  $('hero-title').textContent = title;
  document.title = `${title} — TKDflow`;
  $('hero-sub').textContent = sub;
  if (!keepStatus) status.clear();
  placeResend(name === 'check-email' ? $('check-text') : null);
  if (['login', 'register', 'forgot'].includes(name)) {
    const url = new URL(location.href);
    url.searchParams.set('mode', name);
    url.hash = '';
    history.replaceState(null, '', url);
  }
}

function goto(mode) {
  const target = mode === 'register' && !ACCOUNTS.signupEnabled ? 'login' : mode;
  const entry = authEntryPanel(eligibility.read(), target);
  if (entry === 'age-guidance') { showGuidance(); return; }   // known under-13 result: no login/reset forms either
  if (target === 'register') { requireAge(showRegister); return; }
  showPanel(target);
  $(`panel-${target}`).querySelector('input, select')?.focus();
}

function showRegister() {
  showPanel('register');
  $('reg-name').focus();
}

/* ── age screen ── */
function showGuidance() {
  afterAge = null;
  forgetReturn();
  showPanel('age-guidance');
  $('age-guidance-title').focus();
}

/** Run `next` only after an 'eligible' result in this session. */
function requireAge(next) {
  const state = eligibility.read();
  if (state === INELIGIBLE) { showGuidance(); return; }
  if (state === ELIGIBLE && (next!==showRegister || enrollmentTicket&&Date.now()<enrollmentExpires)) { next(); return; }
  afterAge = next;
  $('form-age').reset();
  showFieldError('age-screen', '');
  showPanel('age');
  $('age-screen').focus();
}

function showFieldError(id, text) {
  const input = $(id);
  const msg = $(`${id}-error`);
  msg.textContent = text;
  msg.hidden = !text;
  if (text) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

async function onAge(e) {
  e.preventDefault();
  const inputAge=Number($('age-screen').value);
  const { result } = classifyAge($('age-screen').value);
  if (result === 'unknown') {
    showFieldError('age-screen', AGE_SCREEN_RETRY);
    $('age-screen').focus();
    return;
  }
  const next = afterAge || showRegister;
  $('form-age').reset();                         // the typed age is not kept, even in the page
  showFieldError('age-screen', '');
  if (eligibility.record(result) !== ELIGIBLE) { showGuidance(); return; }
  if(next===showRegister){
    const button=$('form-age').querySelector('button');button.disabled=true;
    const response=await bounded(()=>client.functions.invoke('enroll',{body:{age:inputAge}}),{label:'Enrollment'});button.disabled=false;
    if(response.error||typeof response.data?.ticket!=='string'){status.show('The account service could not complete enrollment. Please try again.','error');return;}
    enrollmentTicket=response.data.ticket;enrollmentExpires=Date.now()+response.data.expiresIn*1000;
  }
  afterAge = null;
  next();
}

/** A whole-number age under 13 was entered in a profile form: record it,
 *  clear what was typed, sign this device out if a session exists, and show
 *  the public-content route. */
function becomeIneligible(formId) {
  eligibility.record('under-13');
  if (formId) $(formId).reset();
  if (client) logout(client, { stillSignedIn: () => hasStoredSession() });
  showGuidance();
}

function showServiceState(kind, reason, onRetry) {
  showPanel('status', { keepStatus: true });
  $('status-title').textContent = {
    leaving: 'You’re signed in',
    disabled: 'Account service unavailable',
    unavailable: 'The account service is unavailable',
    error: 'We couldn’t finish signing you in',
    loading: 'Signing you in…',
  }[kind];
  $('status-text').textContent = reason;
  const wait = kind === 'loading' || kind === 'leaving';
  $('hero-sub').textContent = wait ? 'One moment' : 'Member accounts';
  $('status-actions').hidden = wait;
  const retry = $('status-retry');
  retry.hidden = !onRetry;
  retry.onclick = onRetry || null;
}

function applyFieldErrors(prefix, outcome) {
  const first = showFieldErrors(prefix, outcome.fieldErrors || (outcome.field ? { [outcome.field]: outcome.message } : {}));
  status.show(outcome.message, 'error', { scroll: !first });
  focusField(first);
}

/* ── static wiring (no network) ── */
function setup() {
  for (const prefix of ['reg', 'cp']) {
    schoolPicker(prefix);
    populateBelts($(`${prefix}-belt`));

  }
  document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => goto(b.dataset.goto)));
  document.querySelectorAll('.auth-tab').forEach((t) => t.addEventListener('click', () => goto(t.dataset.mode)));
  document.querySelectorAll('[data-toggle-pw]').forEach((btn) => btn.addEventListener('click', () => {
    const input = $(btn.dataset.togglePw);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    btn.textContent = show ? 'Hide' : 'Show';
    btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(show ? 'Show' : 'Hide', show ? 'Hide' : 'Show'));
  }));
  document.querySelectorAll('[data-signup-only]').forEach((el) => { el.hidden = !ACCOUNTS.signupEnabled; });
  document.querySelectorAll('[data-google]').forEach((el) => { el.hidden = !ACCOUNTS.googleEnabled; });

  $('form-age').addEventListener('submit', onAge);
  $('form-login').addEventListener('submit', onLogin);
  $('form-register').addEventListener('submit', onRegister);
  $('form-complete').addEventListener('submit', onComplete);
  $('form-forgot').addEventListener('submit', onForgot);
  $('form-recovery').addEventListener('submit', onRecovery);
  $('btn-resend').addEventListener('click', onResend);
  document.querySelector('[data-action="google"]').addEventListener('click', onGoogle);
  setReady(false);
}

async function loadSchools() {
  const data = await loadSchoolDirectory(client);
  for (const prefix of ['reg','cp']) schoolPicker(prefix).setData(data);
}

/* ── signed-in routing ── */
/** Signed in with a finished profile: back to the page the visitor came from, once, or on to
 *  the profile. The new page takes the place of this one, so the Back button does not lead
 *  here again. `leaving` keeps later sign-in events out: one may arrive while the browser
 *  is still loading that page, and by then the address is used up. */
async function leave() {
  leaving = true;
  const back = readReturn() || await otherTab;
  forgetReturn();
  showServiceState('leaving', back ? 'Taking you back to where you were…' : 'Taking you to your profile…');
  location.replace(back || '/profile.html');
}

function route(session) {
  routing ||= (async () => {
    try {
      showServiceState('loading', 'Checking your profile…');
      const outcome = await routeSignedIn(client, session, { eligibility: eligibility.read() });
      if (outcome.kind === 'profile') { await leave(); return; }
      if (outcome.kind === 'ineligible' || outcome.kind === 'held') { becomeIneligible(); return; }
      if (outcome.kind === 'age-screen') { requireAge(() => showComplete(session, outcome)); return; }
      if (outcome.kind === 'error') {
        showServiceState('error', outcome.message, () => { routing = null; route(session); });
        return;
      }
      showComplete(session, outcome);
    } finally {
      routing = null;
    }
  })();
  return routing;
}

function showComplete(session, outcome = {}) {
  showPanel('complete');
  const meta = session?.user?.user_metadata || {};
  const v = outcome.values || {};
  $('cp-name').value = v.full_name || meta.full_name || meta.name || '';
  $('cp-username').value = v.username || '';
  populateBelts($('cp-belt'), v.belt_level || '');
  schoolPicker('cp').setProfile(v);
  $('cp-school-details').open = Boolean(v.school_name);
  if (outcome.message) applyFieldErrors('cp', outcome);
  else $('cp-name').focus();
}

/* ── handlers ── */
async function onLogin(e) {
  e.preventDefault();
  status.clear();
  placeResend(null);
  await withBusy($('btn-login'), 'Signing in…', async () => {
    flow = 'signing-in';
    const outcome = await signIn(client, { email: $('login-email').value.trim(), password: $('login-password').value });
    flow = null;
    if (outcome.kind !== 'signed-in') {
      status.show(outcome.message, 'error');
      if (outcome.unconfirmed) { resendTo = $('login-email').value.trim(); placeResend($('auth-msg')); }
      return;
    }
    await route(outcome.session);
  });
}

async function onRegister(e) {
  e.preventDefault();
  if(!enrollmentTicket||Date.now()>=enrollmentExpires){requireAge(showRegister);return;}
  status.clear();
  showFieldErrors('reg', {});
  await withBusy($('btn-register'), 'Creating account…', async () => {
    flow = 'registering';
    try {
      const outcome = await register(client, {
        raw: readProfileForm('reg'),
        email: $('reg-email').value.trim(),
        password: $('reg-password').value,
        confirm: $('reg-confirm').value,
        redirectTo: `${location.origin}/auth.html?mode=complete`,
        eligibility: eligibility.read(),
        enrollmentTicket,
      });
      if (outcome.kind === 'ineligible') { becomeIneligible('form-register'); return; }
      if (outcome.kind === 'age-screen') { requireAge(showRegister); return; }
      if (outcome.kind === 'invalid' || outcome.kind === 'error') { applyFieldErrors('reg', outcome); return; }
      if (outcome.kind === 'check-email') {
        resendTo = $('reg-email').value.trim();
        showPanel('check-email');
        pauseResend();                                 // the first email has just been asked for
        $('check-title').focus();                      // the long form is gone: do not leave the visitor at the footer
        return;
      }
      if (outcome.kind === 'profile') { await leave(); return; }
      showComplete(outcome.session, outcome);          // account exists, profile needs a retry
    } finally {
      flow = null;
    }
  });
}

async function onComplete(e) {
  e.preventDefault();
  status.clear();
  showFieldErrors('cp', {});
  await withBusy($('btn-complete'), 'Saving…', async () => {
    flow = 'completing';
    try {
      const outcome = await completeProfile(client, readProfileForm('cp'), { eligibility: eligibility.read() });
      if (outcome.kind === 'ineligible') { becomeIneligible('form-complete'); return; }
      if (outcome.kind === 'age-screen') { requireAge(() => { showPanel('complete'); $('cp-name').focus(); }); return; }
      if (outcome.kind === 'profile') { status.show('Profile saved.', 'success'); await leave(); return; }
      if (outcome.kind === 'session-ended') { showPanel('login'); status.show(outcome.message, 'error'); return; }
      applyFieldErrors('cp', outcome);
    } finally {
      flow = null;
    }
  });
}

/* ── the confirmation email once more ──
   One block of the page, shown in the "Check your email" panel and under the message that
   an address is not confirmed yet. A minute has to pass between two tries (the service
   refuses earlier ones too). The button stays focusable meanwhile, and the seconds are
   not a live region, so a screen reader is not told every one of them. */
const RESEND_PAUSE_MS = 60000;
let resendTo = '', resendAfter = 0, resendTick = null, resending = false;

/** Show the block after `place`, or hide it. */
function placeResend(place) {
  resendMsg.clear();
  $('resend').hidden = !place;
  if (place) place.after($('resend'));
}

const resendWait = () => Math.max(0, Math.ceil((resendAfter - Date.now()) / 1000));
function showResendWait() {
  clearTimeout(resendTick);
  const left = resendWait();
  if (left || resending) $('btn-resend').setAttribute('aria-disabled', 'true');
  else $('btn-resend').removeAttribute('aria-disabled');
  $('resend-wait').textContent = left ? `You can send it again in ${left} ${left === 1 ? 'second' : 'seconds'}.` : '';
  if (left) resendTick = setTimeout(showResendWait, 1000);
}
function pauseResend() {
  resendAfter = Date.now() + RESEND_PAUSE_MS;
  showResendWait();
}

async function onResend() {
  if (resending || resendWait()) return;
  resending = true;
  resendMsg.clear();
  showResendWait();
  $('btn-resend').textContent = 'Sending…';
  const outcome = await resendConfirmation(client, resendTo, `${location.origin}/auth.html?mode=complete`);
  resending = false;
  $('btn-resend').textContent = 'Send the link again';
  if (outcome.kind === 'offline' || outcome.kind === 'invalid') showResendWait();   // nothing went out: no need to wait
  else pauseResend();
  resendMsg.show(outcome.message, outcome.kind === 'asked' ? 'success' : 'error');
}

async function onForgot(e) {
  e.preventDefault();
  status.clear();
  await withBusy($('btn-forgot'), 'Sending…', async () => {
    const outcome = await requestReset(client, $('forgot-email').value.trim(), `${location.origin}/auth.html?mode=recovery`);
    status.show(outcome.message, outcome.kind === 'sent' ? 'success' : 'error');
    if (outcome.kind === 'invalid') $('forgot-email').focus();
  });
}

function showRecoveryForm() {
  $('recovery-intro').textContent = 'Enter a new password for your account.';
  $('form-recovery').hidden = false;
  $('recovery-expired').hidden = true;
  $('new-password').focus();
}

function recoveryExpired(message) {
  $('recovery-intro').textContent = message;
  $('form-recovery').hidden = true;
  $('recovery-expired').hidden = false;
}

async function startRecovery(urlError) {
  flow = 'recovering';
  showPanel('recovery');
  if (urlError) {
    recoveryExpired(urlError.expired
      ? 'This reset link has expired or was already used. Request a new one below.'
      : 'This reset link is not valid. Request a new one below.');
    return;
  }
  const { session } = await currentSession(client);
  if (session) { showRecoveryForm(); return; }
  setTimeout(async () => {
    if (!$('form-recovery').hidden) return;
    const again = await currentSession(client);
    if (again.session) showRecoveryForm();
    else recoveryExpired('This reset link is not valid or has expired. Request a new one below.');
  }, 4000);
}

async function onRecovery(e) {
  e.preventDefault();
  status.clear();
  await withBusy($('btn-recovery'), 'Updating…', async () => {
    const outcome = await updatePassword(client, $('new-password').value, $('new-confirm').value, {
      stillSignedIn: () => storedSessionState() !== 'absent',
    });
    if (outcome.kind !== 'updated') { status.show(outcome.message, 'error'); $('new-password').focus(); return; }
    flow = null;
    $('form-recovery').reset();
    showPanel('login');
    status.show(outcome.signedOut
      ? 'Password updated. Sign in with your new password.'
      : 'Password updated, but we couldn’t confirm that you’re logged out in this browser. Sign in with your new password.', 'success');
    $('login-email').focus();
  });
}

async function onGoogle() {
  status.clear();
  const outcome = await startGoogle(client, `${location.origin}/auth.html?mode=complete`, { eligibility: eligibility.read() });
  if (outcome.kind === 'ineligible') { showGuidance(); return; }
  if (outcome.kind === 'age-screen') { requireAge(onGoogle); return; }
  if (outcome.kind === 'error') status.show(outcome.message, 'error');
}

/* ── start ── */
async function main() {
  setup();
  const { mode, error: urlError } = parseAuthLocation(location.search, location.hash);

  // A known under-13 result for this tab wins over every requested mode
  // (?mode=login, forgot, recovery, complete, register, the header "Log in"
  // link): show the public guidance before any form and WITHOUT starting
  // the account client, so nothing can undo the result in this session.
  if (authEntryPanel(eligibility.read(), mode) === 'age-guidance') { showGuidance(); return; }

  if (!accountsConfigured()) {
    showServiceState('disabled', ACCOUNTS.disabledReason);
    return;
  }

  const initial = mode === 'register' && !ACCOUNTS.signupEnabled ? 'login' : mode;
  answerOtherTabs();
  // The link in the confirmation email: the page to go back to may be known in the tab that asked for it.
  if (/[#&]type=signup(?:&|$)/.test(location.hash) && !readReturn()) otherTab = askOtherTabs();
  if (initial === 'complete') showServiceState('loading', 'Checking your sign-in…');
  else if (initial === 'register') requireAge(showRegister);   // age screen before any account details
  else showPanel(initial);                       // requested mode visible immediately (#11)

  const service = await getAccountService();     // bounded: always resolves
  if (service.status !== 'ready') {
    showServiceState('unavailable', service.reason, () => location.reload());
    return;
  }
  client = service.client;
  setReady(true);
  // Never await Supabase calls inside this callback (supabase-js documents a
  // deadlock risk); defer to the next task instead.
  client.auth.onAuthStateChange((event, session) => {
    setTimeout(() => {
      if (event === 'PASSWORD_RECOVERY') { flow = 'recovering'; showPanel('recovery'); showRecoveryForm(); return; }
      if (flow || routing || leaving) return;
      if (event === 'SIGNED_IN' && session && initial !== 'recovery') route(session);
    }, 0);
  });
  loadSchools(); // background — never blocks the requested mode

  if (initial === 'recovery') { await startRecovery(urlError); return; }
  if (urlError) {
    status.show(urlError.expired ? 'That link has expired or was already used. Try to sign in: if your email address still has to be confirmed, you can ask for a new link here.'
      : 'Sign-in could not be completed. Please try again.', 'error');
  }
  const { session } = await currentSession(client);
  if (session && initial !== 'forgot') { await route(session); return; }
  if (initial === 'complete') {
    showPanel('login', { keepStatus: Boolean(urlError) });
    if (!urlError) status.show('Sign in to finish setting up your profile.', 'info');
  }
}

main();
