/* Writes the list of all pairs and their sources into find-the-mistake.html, from layout/mistakes.json. The page's script takes its pairs from this list,
   and without scripts the list is the page. The pictures are drawn by scripts/render-mistake-pictures.mjs. docs/find-the-mistake.md.

   Usage: node scripts/build-mistakes.mjs           write the file
          node scripts/build-mistakes.mjs --check   fail if it is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basics, pageFile, sourceLine, sourcesOf } from './build-basics.mjs';
import { mistakes, twoPictures } from './mistake-pairs.mjs';
import { titleOf } from '../js/lib/form-name.js';

const at = (f) => new URL(`../${f}`, import.meta.url), read = (f) => readFileSync(at(f), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const FILE = 'find-the-mistake.html';

export function render({ groups, pairs } = mistakes(), data = basics()) {
  const forms = JSON.parse(read('data/forms.json')), pages = new Map();
  const from = (pair) => sourcesOf(pair.from).map(([id, numbers]) => {
    if (!data.sources[id] || !numbers.length) throw new Error(`${pair.id}: no page of the source “${id}”`);
    pages.set(id, new Set([...(pages.get(id) || []), ...numbers]));
    return `${esc(data.sources[id].publisher)}, page ${numbers.join(' and ')}`;
  }).join('; ');
  const item = (pair) => {
    const technique = data.techniques.find((t) => t.slug === pair.technique), form = forms.find((f) => f.id === pair.form);
    return `<li id="pair-${pair.id}" data-pair="${pair.id}" data-group="${pair.group}">
<h4>${esc(pair.ask)}</h4>
${twoPictures(pair)}
<p class="fm-why">${esc(pair.say.why)}</p>
${pair.say.elsewhere ? `<p class="fm-elsewhere">${esc(pair.say.elsewhere)}</p>\n` : ''}<p class="fm-ways"><a href="/${pageFile(technique)}">${esc(technique.name)}, step by step</a> <a href="/${form.id}.html?pose=${pair.pose}#player">See it in ${esc(titleOf(form))}</a></p>
<p class="fm-from">Source: ${from(pair)}.</p>
</li>`;
  };
  const lists = groups.map((g) => `<h3>${esc(g.name)}</h3>\n<ul class="fm-list" role="list">\n${pairs.filter((p) => p.group === g.id).map(item).join('\n')}\n</ul>`).join('\n');
  const sources = Object.keys(data.sources).filter((id) => pages.has(id)).map((id) => `<li>${sourceLine({ ...data.sources[id], id, pages: [...pages.get(id)].sort((a, b) => a - b) })}</li>`).join('\n');
  return `${lists}\n<h3>Sources</h3>\n<ul class="fm-sources">\n${sources}\n</ul>`;
}
export function output(html = read(FILE)) {
  const marked = /(<!-- mistakes -->)[\s\S]*?(<!-- \/mistakes -->)/;
  if (!marked.test(html)) throw new Error(`${FILE}: missing <!-- mistakes --> markers`);
  return html.replace(marked, (_, open, close) => `${open}\n${render()}\n${close}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const text = output(), stale = text !== read(FILE);
  if (process.argv.includes('--check')) {
    if (stale) { console.error(`${FILE} is out of date (run: npm run sync)`); process.exit(1); }
    console.log('The pairs of “Find the mistake” are in sync.');
  } else { if (stale) writeFileSync(at(FILE), text); console.log(stale ? `Updated: ${FILE}` : 'Nothing to update.'); }
}
