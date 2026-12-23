/* A sign-in of long ago that the account service no longer renews. (A file of its own: the account library is started once per page, and
   the other tests let it fail.) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCOUNTS } from '../js/config.js';
import { sessionStorageKey } from '../js/lib/account-service.js';
import { installDom, settle } from './helpers/mini-dom.mjs';

test('an old sign-in that the service does not renew: the saves of this browser are shown, not “Loading…” for good, and the header hears of it', async () => {
  const KEY = sessionStorageKey(ACCOUNTS), env = installDom({ url: 'https://tkdflow.com/learning.html', fetch: async () => ({ ok: true, status: 200, json: async () => [], text: async () => '[]' }) });
  try {
    globalThis.localStorage.setItem(KEY, '{"access_token":"synthetic","expires_at":1}');
    let tell; const client = { auth: {
      onAuthStateChange(fn) { const last = tell; tell = (...news) => { last?.(...news); fn(...news); }; return { data: { subscription: { unsubscribe() {} } } }; },
      // the library removes the old session, says so, and only then answers that there is none
      async getSession() { globalThis.localStorage.removeItem(KEY); tell('SIGNED_OUT', null); return { data: { session: null }, error: null }; },
    } };
    globalThis.supabase = { createClient: () => client };
    const { SESSION_EVENT } = await import('../js/lib/account-service.js'), { getLearningService } = await import('../js/lib/learning-service.js');
    let heard = 0; env.win.addEventListener(SESSION_EVENT, () => { heard++; });
    const service = getLearningService(); await settle();
    for (const s of env.doc.head.children.filter((c) => c.tagName === 'SCRIPT' && c.src.includes('supabase'))) s.onload?.();
    for (let i = 0; i < 40 && (service.snapshot().mode === 'loading' || !heard); i++) await settle();
    assert.equal(service.snapshot().mode, 'browser'); assert.equal(service.snapshot().signedIn, false); assert.equal(heard, 1);
  } finally { delete globalThis.supabase; env.restore(); }
});
