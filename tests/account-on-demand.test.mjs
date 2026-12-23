/* A visitor who is not signed in gets a lesson, the library and My learning without the account library (51 KB) and without a
   question to the account service. Whoever is signed in, or whose browser does not say, still gets both. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCOUNTS } from '../js/config.js';
import { nobodySignedIn, sessionStorageKey, initAccountService, SESSION_EVENT } from '../js/lib/account-service.js';
import { installDom, settle } from './helpers/mini-dom.mjs';

const KEY = sessionStorageKey(ACCOUNTS), SESSION = '{"access_token":"synthetic"}';
let run = 0;
/** A page whose answers come from `fetch`; what it asks for is written down. */
async function page(member) {
  const asked = [], env = installDom({ url: 'https://tkdflow.com/koryo.html', fetch: async (url) => { asked.push(String(url)); return { ok: true, status: 200, json: async () => [], text: async () => '[]' }; } });
  env.doc.body.append(env.el('main', {}, env.el('section', { id: 'lesson-help' }, env.el('div', { id: 'lesson-help-answers' }), env.el('div', { id: 'lesson-help-ask' }))));
  if (member) globalThis.localStorage.setItem(KEY, SESSION);
  // (a fresh copy of the loader too: it starts the library once per page)
  const fresh = ++run, scripts = () => env.doc.head.children.filter((c) => c.tagName === 'SCRIPT' && c.src.includes('supabase')), library = () => scripts().length;
  const signInElsewhere = () => { globalThis.localStorage.setItem(KEY, SESSION); env.win.dispatchEvent(env.event('storage', { key: KEY, newValue: SESSION })); };
  // (a library that never answers would keep the test waiting for eight seconds)
  const end = async () => { for (const s of scripts()) s.onerror?.(); await settle(); env.restore(); };
  return { ...env, asked, fresh, library, signInElsewhere, end, probes: () => asked.filter((u) => u.includes('/auth/')).length };
}

test('only a browser that says so has nobody signed in', () => {
  const storage = (value) => ({ getItem: (key) => (key === KEY ? value : null) });
  assert.equal(nobodySignedIn(ACCOUNTS, storage(null)), true);
  assert.equal(nobodySignedIn(ACCOUNTS, storage(SESSION)), false);
  assert.equal(nobodySignedIn(ACCOUNTS, { getItem() { throw new Error('refused'); } }), false, 'storage that cannot be read proves nothing');
  assert.equal(nobodySignedIn({ ...ACCOUNTS, supabaseUrl: '' }, storage(null)), false);
  // A link from an email of the account service, on a page other than the sign-in page: the library has to read what is after the "#".
  const page = installDom({ url: 'https://tkdflow.com/' });
  try {
    for (const [hash, nobody] of [['', true], ['#player', true], ['#access_token=synthetic&type=signup', false], ['#expires_in=3600&access_token=synthetic', false]]) {
      globalThis.location.hash = hash; assert.equal(nobodySignedIn(ACCOUNTS, storage(null)), nobody, hash);
    }
  } finally { page.restore(); }
});

test('the page hears when its own library signs somebody in or out', async () => {
  const env = installDom({ url: 'https://tkdflow.com/koryo.html' }), heard = [];
  try {
    env.win.addEventListener(SESSION_EVENT, () => heard.push(1));
    let tell; const client = { auth: { onAuthStateChange(fn) { tell = fn; return { data: { subscription: { unsubscribe() {} } } }; } } };
    const service = await initAccountService(ACCOUNTS, { loadSdk: async () => {}, reachable: async () => true, createClient: () => client });
    assert.equal(service.status, 'ready');
    for (const [event, count] of [['INITIAL_SESSION', 0], ['TOKEN_REFRESHED', 0], ['SIGNED_OUT', 1], ['SIGNED_IN', 2]]) { tell(event, null); await settle(); assert.equal(heard.length, count, event); }
  } finally { env.restore(); }
});

test('saved learning: no account library for a visitor, until somebody signs in in another tab', async () => {
  const p = await page(false);
  try {
    const { getLearningService } = await import(`../js/lib/learning-service.js?on-demand=${p.fresh}`), service = getLearningService();
    await settle();
    assert.equal(service.snapshot().mode, 'browser', 'saves in this browser work at once');
    assert.equal(p.library(), 0); assert.equal(p.probes(), 0);
    p.win.dispatchEvent(p.event('storage', { key: 'something else', newValue: 'x' })); await settle();
    assert.equal(p.library(), 0);
    p.signInElsewhere(); await settle();
    assert.equal(p.library(), 1, 'signed in in another tab: now the library is needed');
  } finally { await p.end(); }
});

test('a page shown again by Back notices that somebody signed in on the page in between, and asks nothing when nobody did', async () => {
  const p = await page(false), back = async (persisted) => { p.win.dispatchEvent(p.event('pageshow', { persisted })); await settle(); };
  try {
    const { getLearningService } = await import(`../js/lib/learning-service.js?on-demand=${p.fresh}`), { mountLessonHelp } = await import(`../js/lib/lesson-help-ui.js?on-demand=${p.fresh}`);
    const saved = getLearningService(); mountLessonHelp({ id: 'koryo', title: 'Koryo' }); await settle();
    const asksToSignIn = () => p.doc.getElementById('lesson-help').querySelectorAll('a').some((a) => a.textContent === 'Sign in');
    await back(true); assert.equal(p.library(), 0); assert.equal(p.probes(), 0); assert.ok(asksToSignIn());
    globalThis.localStorage.setItem(KEY, SESSION);                 // on the page in between; Safari sends nothing to the page that waits
    await back(false); assert.equal(saved.snapshot().mode, 'browser', 'a page loaded anew looks by itself'); assert.ok(asksToSignIn());
    await back(true); assert.notEqual(saved.snapshot().mode, 'browser', 'a member’s saves are not taken for a visitor’s'); assert.ok(!asksToSignIn(), 'a member is not asked to sign in');
  } finally { await p.end(); }
});

test('lesson questions: a visitor is asked to sign in without the account library; a member gets it', async () => {
  for (const member of [false, true]) {
    const p = await page(member);
    try {
      const source = `../js/lib/lesson-help-ui.js?on-demand=${p.fresh}`, { mountLessonHelp } = await import(source);
      mountLessonHelp({ id: 'koryo', title: 'Koryo' });
      await settle();
      const box = p.doc.getElementById('lesson-help'), link = box.querySelectorAll('a').find((a) => a.textContent === 'Sign in');
      if (member) { assert.equal(link, undefined, 'a member is not asked to sign in'); continue; }
      assert.equal(link?.href.endsWith('/auth.html'), true); assert.equal(p.library(), 0); assert.equal(p.probes(), 0);
    } finally { await p.end(); }
  }
});
