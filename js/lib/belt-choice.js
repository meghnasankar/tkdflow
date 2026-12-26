/* The words and the list for every page that asks “Which belt do you wear?”: the home page, My learning and the belt test checklist. The belts come from
   js/lib/belt-list.js, what is remembered from js/lib/my-belt.js. scripts/sync-layout.mjs writes the list of the home page with it. */
import { BELTS } from './belt-list.js';
import { h } from './dom.js';
import { createBeltStore } from './my-belt.js';

const STYLES = Object.freeze({ wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA' });

/** “green (WT)”, for a sentence. Children wear red and black as a black belt of their own, and know it as the poom belt. */
export const beltWords = ({ id, org, name }) => `${name.charAt(0).toLowerCase()}${name.slice(1)}${id === 'wt-poom' ? ', poom' : ''} (${org.toUpperCase()})`;
/** “Green (WT)”, for a list: with the style, because a closed list does not show the group of what is chosen. */
export const beltLabel = (belt) => beltWords(belt).replace(/^./, (letter) => letter.toUpperCase());

/** “Taegeuk 3”, “Chon-Ji” or “Songahm 1” from the id alone: the forms library says it before its data is there. */
export const formWords = (id) => id.replace(/(^|-)[a-z]/g, (start) => start.toUpperCase()).replace(/-(?=\d)/, ' ');

/** A white WT belt, also with a yellow stripe, learns first moves; only some schools already start the first form with it (data/belts.json says the same). */
export const startsEarly = ({ id }) => /^wt-white/.test(id);

/** Why a page begins with another form than the one of the belt, for a belt whose form has no lesson here; '' for every other belt. */
export const otherForm = (belt) => (!belt || belt.form || !belt.later.length ? ''
  : `${belt.later.length > 1 ? `${belt.later.slice(0, -1).join(', ')} and ${belt.later.at(-1)} have` : `${belt.later[0]} has`} no lesson here yet. The last ${belt.org.toUpperCase()} form with a lesson is ${formWords(belt.begin)}.`);

/** The same for a list of forms: it stands there as long as that form is the chosen one. */
export function sayOtherForm(place, chosen, belt = createBeltStore().read()) {
  place.textContent = belt && chosen === belt.begin ? otherForm(belt).replace(/(Taegeuk|Songahm) (?=\d)/g, '$1\u00a0') : '';
}

/** Where a belt leads: its own page, or without a lesson for it its row in the list of its style, which names its form and the form's sheet. */
export const beltPage = ({ id, org, page }) => page || `/belts.html?org=${org}#belt-${id}`;

/** The belts in three groups, as a native list shows them. */
export const beltGroups = () => Object.entries(STYLES).map(([org, label]) => ({ org, label, belts: BELTS.filter((belt) => belt.org === org) }));

/** The lines of such a list, for a page that makes it with its script. `first` stands there while nothing is chosen; the belts of the style `top` come first. */
export const beltOptions = (first, top = '') => [h('option', { value: '' }, first), ...beltGroups().sort((a, b) => (b.org === top) - (a.org === top))
  .map(({ label, belts }) => h('optgroup', { label }, belts.map((belt) => h('option', { value: belt.id }, beltLabel(belt)))))];
