/* “My belt” in this browser: the belt that a visitor has chosen, so that the pages which ask for a form can begin with the one that is usually learned
   with it. Kept are the id of the belt (js/lib/belt-list.js) and, if the school uses another form for it, that form. Nothing is sent anywhere.

   What stands in the address of a page comes first, and today's form of a practice plan. The belt comes before what a page remembers from an earlier visit:
   otherwise the pages would go on with the old form after a belt test, just when somebody has told the new belt. */
import { BELTS } from './belt-list.js';

export const BELT_KEY = 'tkdflow.myBelt.v1';
export const beltOf = (id) => BELTS.find((belt) => belt.id === id) || null;
/** For a belt whose own form has no lesson here: the last form before it in its style that has one, “Songahm 3” for a camo belt. Before the first form, that first one. */
function formBefore(belt) {
  const style = BELTS.filter(({ org }) => org === belt.org), at = style.indexOf(beltOf(belt.id));
  return style.slice(0, at).flatMap(({ forms }) => forms).at(-1) || style.slice(at).flatMap(({ forms }) => forms)[0] || '';
}

export function createBeltStore(source = () => globalThis.localStorage) {
  return {
    /** The belt as it stands in the list, with `form`: its form ('' if there is no lesson for it yet), and `begin`: the form to begin with, which every belt has. Null without a belt. */
    read() {
      let kept = null;
      try { kept = JSON.parse(source().getItem(BELT_KEY)); } catch { /* storage refused or not readable: no belt */ }
      const belt = beltOf(kept?.belt);
      if (!belt) return null;
      const own = typeof kept.form === 'string' && BELTS.some(({ org, forms }) => org === belt.org && forms.includes(kept.form)) ? kept.form : '';
      const form = own || belt.forms[0] || '';
      return { ...belt, form, begin: form || formBefore(belt) };
    },
    /** Keeps a belt, with the form only if it is not the usual one. False if the browser refused, or if there is no such belt. */
    keep(id, form = '') {
      const belt = beltOf(id);
      if (!belt) return false;
      try { source().setItem(BELT_KEY, JSON.stringify(form && form !== belt.forms[0] ? { belt: id, form } : { belt: id })); return true; } catch { return false; }
    },
    forget() { try { source().removeItem(BELT_KEY); } catch { /* nothing was kept */ } },
  };
}

/** The form that a page begins with for somebody who has told the belt, if the page has it; else ''. */
export function beltForm(has = () => true, store = createBeltStore()) {
  const form = store.read()?.begin || '';
  return form && has(form) ? form : '';
}
/** 'wt', 'itf', 'ata', or '' without a belt. */
export const beltStyle = (store = createBeltStore()) => store.read()?.org || '';

/** After Back, the browser can show a page as it was left, with the form of the belt from before. If the belt is another one now and nobody has chosen or pressed
    anything on this page, it is loaded again and begins with the new one. */
export function followBelt(store = createBeltStore(), page = globalThis) {
  const now = () => JSON.stringify(store.read()), before = now();
  let used = false;
  for (const kind of ['change', 'input', 'submit', 'click']) page.document.addEventListener(kind, ({ target }) => {   // the menu above the page does not count
    if (target.closest?.('main') && (kind !== 'click' || target.closest('button, summary'))) used = true;
  }, true);
  page.addEventListener('pageshow', (event) => { if (event.persisted && !used && now() !== before) page.location.reload(); });
}
