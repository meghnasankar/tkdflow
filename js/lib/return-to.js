/* Signing in leads back to the page the visitor came from: the pose of a lesson,
   an open discussion, a search with its filters.

   A press on a link to the sign-in page (or to the profile, which sends a member
   without one on to "Finish your profile") keeps this page's address in the tab's
   own sessionStorage. The sign-in page uses it once and forgets it, and so does the
   page itself when the visitor goes back without signing in; after half an hour it
   no longer counts. It never travels in an address, so no link from
   elsewhere can choose where a visitor lands, and it is not sent to the account
   service. When it is missing or refused, sign-in ends on the profile as before. */

export const RETURN_KEY = 'tkdflow.returnTo.v1';
export const RETURN_MS = 30 * 60 * 1000;
const SIGN_IN_PAGE = '/auth.html';

// The site's own pages: "/" or lower-case folders and one .html file. That leaves
// no room for a second slash, a backslash, a dot segment, an escape or a host.
const PAGE_RE = /^\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+\.html)?$/;

/** The address if it is a page of this site other than the sign-in page, else null. */
export function safeReturn(value) {
  if (typeof value !== 'string' || value.length > 600 || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  const [, page, query = '', anchor = ''] = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(value);
  if (!PAGE_RE.test(page) || page === SIGN_IN_PAGE) return null;
  // Only a plain anchor is kept: the account service puts sign-in tokens after the "#".
  return page + query + (/^#[a-zA-Z][\w-]*$/.test(anchor) ? anchor : '');
}

const tabStorage = () => globalThis.sessionStorage;   // the getter itself may throw, so it is only used inside try

/** Keep an address for this tab. One that is not a page of this site clears the old one. */
export function rememberReturn(url, { storage = tabStorage, now = Date.now } = {}) {
  const safe = safeReturn(url);
  if (!safe) { forgetReturn({ storage }); return; }
  try { storage().setItem(RETURN_KEY, JSON.stringify({ url: safe, at: now() })); } catch { /* storage refused: the profile page it is */ }
}

/** The kept address if it is still fresh, else null; one that no longer counts is deleted. */
export function readReturn({ storage = tabStorage, now = Date.now } = {}) {
  let url = null;
  try {
    const kept = JSON.parse(storage().getItem(RETURN_KEY)), age = now() - kept.at;
    if (age >= 0 && age < RETURN_MS) url = safeReturn(kept.url);
  } catch { /* nothing kept, or not readable */ }
  if (!url) forgetReturn({ storage });
  return url;
}

export function forgetReturn({ storage = tabStorage } = {}) {
  try { storage().removeItem(RETURN_KEY); } catch { /* nothing could be kept either */ }
}

/** Where the visitor is now. The player does not write its pose into the address, so
 *  a lesson takes it from its own "Link to pose N". A lesson that was only opened
 *  stands at pose 1: that is left out, so that a member's saved position still counts.
 *  It is kept when the visitor chose it (`used`: something in the player was pressed),
 *  and for a question, which belongs to the pose that was showing. */
export function currentPlace(link, { doc = document, loc = location, used = false } = {}) {
  const shown = doc.getElementById('pose-link')?.getAttribute('href');
  // The player writes full addresses. The short one from the HTML means that it has not
  // started yet, and then only the page's own address knows the pose.
  if (!shown || shown.startsWith('/')) return loc.pathname + loc.search + loc.hash;
  const pose = Number(/[?&]pose=(\d+)/.exec(shown)?.[1]), asking = Boolean(link.closest('#lesson-help'));
  if (!(pose > 1 || asking || used || /[?&]pose=/.test(loc.search))) return loc.pathname;
  // A question starts in the help box, far below the player: go back to the box.
  return `${loc.pathname}?pose=${pose || 1}${asking ? '#lesson-help' : '#player'}`;
}

/** The page that is kept is showing again: its address has done its work. */
function forgetWhenBack() {
  const kept = readReturn();
  if (kept && kept.split(/[?#]/)[0] === location.pathname) forgetReturn();
}

/** Every page: remember this place when a link to sign-in is pressed, and forget it once
 *  the visitor is back, also when Back shows the page as it was left (pageshow). */
export function watchSignInLinks(target = window) {
  let used = false;
  forgetWhenBack();
  target.addEventListener('pageshow', (e) => { if (e.persisted) forgetWhenBack(); });
  target.addEventListener('click', (e) => {
    if (e.target?.closest?.('.lesson-layout')) used = true;
    const link = e.target?.closest?.('a[href]');
    if (!link || !/^\/(?:auth|profile)\.html(?:[?#]|$)/.test(link.getAttribute('href'))) return;
    if (document.body?.dataset.page === '404') forgetReturn();   // nobody wants to come back to "Page not found"
    else if (location.pathname !== SIGN_IN_PAGE) rememberReturn(currentPlace(link, { used }));   // "Log in" on the sign-in page itself keeps what is there
  });
}

/* The link in the confirmation email usually opens a new tab, which has no address of
   its own. The tab that still says "Check your email" can tell it, if it is open. */
const CHANNEL = 'tkdflow.returnTo';
const openChannel = () => new BroadcastChannel(CHANNEL);

/** In a waiting sign-in tab: answer another tab of this browser. */
export function answerOtherTabs({ open = openChannel, read = readReturn } = {}) {
  try {
    const channel = open();
    channel.onmessage = (e) => { if (e.data === 'ask') { const url = read(); if (url) channel.postMessage({ url }); } };
  } catch { /* no channel in this browser: the new tab ends on the profile */ }
}

/** In the new tab: another tab's address, or null after a moment without an answer. */
export function askOtherTabs({ open = openChannel, ms = 400 } = {}) {
  return new Promise((resolve) => {
    let channel = null;
    const finish = (url) => { clearTimeout(timer); channel?.close(); resolve(url); };
    const timer = setTimeout(() => finish(null), ms);
    try {
      channel = open();
      channel.onmessage = (e) => { const url = safeReturn(e.data?.url); if (url) finish(url); };
      channel.postMessage('ask');
    } catch {
      finish(null);
    }
  });
}
