/* The belts of WT, ITF and ATA in order: renders data/belts.json into belts.html, and what the ITF colors stand for into belt-test.html too,
   so that both pages say it in the same words. The names and lessons of the forms come from data/forms.json. It also writes js/lib/belt-list.js, the
   short list for the pages that ask for a belt or remember one.
     node scripts/build-belts.mjs           write the parts between the marks
     node scripts/build-belts.mjs --check   fail if a page is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { titleOf } from '../js/lib/form-name.js';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`;
/** “8th geup”, “under 15”: a short grade or age stays on one line. */
const together = (s) => (s.length < 10 ? esc(s).replace(/ /g, '&nbsp;') : esc(s));
const capital = (s) => s[0].toUpperCase() + s.slice(1);

/** “yellow with a green stripe”, “red and black”: the words that stand beside every drawing, because colors alone tell too little. */
export function beltName({ color, stripe, half, stripes = 1 }) {
  if (half) return `${color} and ${half}`;
  return stripe ? `${color} with ${stripes > 1 ? stripes : 'a'} ${stripe} stripe${stripes > 1 ? 's' : ''}` : color;
}

/** One end of a belt, lying flat. A drawing and not a background, so that it is printed too; its edges are black, so that white stays visible. */
export function beltDrawing({ color, stripe, half, stripes = 1 }) {
  const parts = [`<rect class="bo-${color}" width="96" height="24"/>`];
  if (color === 'camo') parts.push('<path class="bo-camo-dark" d="M0 3q9-5 17 1t14 1-5 7-13 0-18 1zM40 14q8-6 15-2t13 0 3 8-14 4-19 0zM74 0h15q6 5-2 8t-11 0z"/><path class="bo-camo-light" d="M13 17q8-5 14-1t9 3-6 5H11zM38 2q9-3 15 1t-2 6-12 0zM76 14q9-4 14-1t6 5v6H84q-9-5-8-10z"/>');
  if (half) parts.push(`<rect class="bo-${half}" y="12" width="96" height="12"/>`);
  parts.push('<path class="bo-seam" d="M0 4.5h96M0 9.5h96M0 14.5h96M0 19.5h96"/>');
  for (let i = 0; stripe && i < stripes; i++) parts.push(`<rect class="bo-${stripe} bo-stripe" x="${stripes > 1 ? 80 - 13 * i : 72}" y="-2" width="${stripes > 1 ? 7 : 12}" height="28"/>`);
  return `<svg class="bo-belt" viewBox="0 0 96 24" aria-hidden="true" focusable="false">${parts.join('')}<rect class="bo-edge" x=".6" y=".6" width="94.8" height="22.8"/></svg>`;
}

/** Where the organization itself tells of a form that has no lesson here, and what one finds there: { url, short, title, has }. Only ATA has a sheet for a form, with every move. */
export function elsewhere(org, name, data = JSON.parse(read('data/belts.json'))) {
  const sheet = Object.values(data.sources).find((source) => source.sheet === name), other = data.styles.find(({ id }) => id === org).elsewhere;
  return sheet ? { url: sheet.url, short: 'ATA’s sheet, PDF', title: `ATA’s sheet for ${name} (PDF)`, has: 'has every move.' } : { ...other, url: data.sources[other.source].url };
}

function learned(style, belt, library, data) {
  const { text, forms = [], later = [] } = belt, next = style.belts[style.belts.indexOf(belt) + 1];
  const lesson = (id) => { const form = library.find((f) => f.id === id); if (!form) throw new Error(`data/belts.json: no form “${id}”`); return `<a href="/${esc(form.lessonUrl)}">${esc(titleOf(form))}</a>`; };
  const none = () => { const { url, short } = elsewhere(style.id, later[0], data), names = later.join(', '); return `${esc(names)}<span class="bo-none"> (no lesson here yet: <a href="${esc(url)}" aria-label="${esc(`${short}: ${names}`)}">${esc(short)}</a>)</span>`; };
  const parts = [...forms.map(lesson), ...(later.length ? [none()] : [])], names = parts.join(', ');
  const count = forms.length + later.length, label = `${style.form}${count > 1 ? 's' : ''}: `;
  // The white belt of ITF has no pattern and no page of its own, so its row says what comes and where to begin. Not on paper: there the next row says it.
  const first = !count && next?.forms ? `<span class="bo-none"> The first ${style.form.toLowerCase()}, ${lesson(next.forms[0])}, comes with the next belt. Begin with <a href="/first-class.html">your first class</a>.</span>` : '';
  return text ? `${esc(text)}${names && ` ${names}`}.${first}` : label + names;
}

/** The name of a belt opens its page (scripts/build-belt-pages.mjs), if there is a lesson for it. Every row has a name, so that a link can lead to one belt. */
export function renderOrder(style, library, data) {
  const name = (belt) => (belt.forms?.length ? link(`/belts/${beltId(style.id, belt)}.html`, capital(beltName(belt))) : capital(beltName(belt)));
  return `<ol class="bo-list bo-paper" role="list">
${style.belts.map((belt) => `<li id="belt-${beltId(style.id, belt)}">${beltDrawing(belt)}<div><p class="bo-name"><strong>${name(belt)}</strong> <span class="bo-grade">${together(belt.grade)}</span></p><p class="bo-form">${learned(style, belt, library, data)}</p></div></li>`).join('\n')}
</ol>`;
}

const renderOthers = (style, sources) => `<ul class="bo-others">
${style.others.map((o) => `<li><h4 id="bo-${style.id}-${o.id}">${esc(o.name)}</h4>
<ul class="bo-row" role="list">
${o.belts.map((belt) => `<li>${beltDrawing(belt)}<strong>${capital(beltName(belt))}</strong> <span class="bo-grade">${together(belt.grade)}</span></li>`).join('\n')}
</ul>
<p>${esc(o.text)} ${link(sources[o.source].url, 'Source')}</p></li>`).join('\n')}
</ul>`;

/** The list of belt-test.html and belts.html: the same words and the same sources. */
function renderMeanings({ sources, colors }, all) {
  return `<p>ITF teaches (${sources.map((id) => link(all[id].url, all[id].cite)).join('; ')}):</p>
<ul>
${colors.map(([color, text]) => `<li><strong>${capital(color)}:</strong> ${esc(text)}</li>`).join('\n')}
</ul>`;
}

const renderTable = (table) => `<div class="table-frame"><table class="ft-table bo-table">
<caption>${esc(table.caption)}</caption>
<thead><tr>${table.heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
<tbody>
${table.rows.map(([first, ...rest]) => `<tr><th scope="row">${together(first)}</th>${rest.map((cell) => `<td>${together(cell)}</td>`).join('')}</tr>`).join('\n')}
</tbody>
</table></div>`;

/** Papers that belong together, such as ATA's nine form sheets, share a line: `sheet` is what the link says there. */
function renderSources(sources) {
  const all = Object.values(sources), sheets = all.filter((s) => s.sheet);
  return `<ul class="ft-sources">
${all.filter((s) => !s.sheet).map((s) => `<li>${link(s.url, s.title)}, ${esc(s.more)}</li>`).join('\n')}
<li>ATA: a sheet for each form; its belt and grade stand only in the file name: ${sheets.map((s) => link(s.url, s.sheet)).join(', ')}</li>
</ul>`;
}

/** Every part by its mark: `<!-- belts:order-wt -->` … `<!-- /belts:order-wt -->`. */
export function parts(data = JSON.parse(read('data/belts.json')), library = JSON.parse(read('data/forms.json'))) {
  const out = { sources: renderSources(data.sources) };
  for (const style of data.styles) {
    out[`order-${style.id}`] = renderOrder(style, library, data);
    if (style.others) out[`others-${style.id}`] = renderOthers(style, data.sources);
    if (style.meanings) out[`meanings-${style.id}`] = renderMeanings(style.meanings, data.sources);
  }
  for (const [id, table] of Object.entries(data.black)) out[`black-${id}`] = renderTable(table);
  return out;
}

/** `wt-green-blue`: green with a blue stripe. The pages of the belts, js/lib/my-belt.js and links that people keep use these names: never change one. */
export const beltId = (org, { color, stripe, half }) => [org, ...(half ? [org === 'wt' ? 'poom' : `${color}-and-${half}`] : [color, stripe])].filter(Boolean).join('-');

/** The belts for the browser. A belt has a page (belts/…) if there is a lesson for one of its forms. */
export function beltList(data = JSON.parse(read('data/belts.json'))) {
  return data.styles.flatMap(({ id: org, belts }) => belts.map((belt) => {
    const id = beltId(org, belt), { color, stripe = '', half = '', grade, forms = [], later = [] } = belt;
    return { id, org, name: capital(beltName(belt)), color, stripe, half, grade, forms, later, page: forms.length ? `/belts/${id}.html` : '' };
  }));
}
const LIST = 'js/lib/belt-list.js';
export const listFile = (list = beltList()) => `/* The belts of WT, ITF and ATA in order, with the forms that are usually learned while one wears them (\`later\`: no lesson here yet).
   Written by scripts/build-belts.mjs from data/belts.json. Change it there. */
export const BELTS = Object.freeze([
${list.map((belt) => `  ${JSON.stringify(belt)},`).join('\n')}
]);
`;

const PAGES = { 'belts.html': null, 'belt-test.html': ['meanings-itf'] };   // null: all of them

export function expected(file) {
  let html = read(file);
  for (const [name, content] of Object.entries(parts())) {
    if (PAGES[file] && !PAGES[file].includes(name)) continue;
    const mark = new RegExp(`(<!-- belts:${name} -->)[\\s\\S]*?(<!-- /belts:${name} -->)`);
    if (!mark.test(html)) throw new Error(`${file}: no mark belts:${name}`);
    html = html.replace(mark, (_, open, close) => `${open}\n${content}\n${close}`);
  }
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wanted = { ...Object.fromEntries(Object.keys(PAGES).map((file) => [file, expected(file)])), [LIST]: listFile() };
  const now = (file) => { try { return read(file); } catch { return ''; } };
  const stale = Object.keys(wanted).filter((file) => wanted[file] !== now(file));
  if (process.argv.includes('--check')) {
    if (stale.length) { console.error(`Belt lists out of date: ${stale.join(', ')} (run: npm run sync)`); process.exit(1); }
    console.log('Belt lists are in sync.');
  } else {
    for (const file of stale) writeFileSync(new URL(file, ROOT), wanted[file]);
    console.log(stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing to update.');
  }
}
