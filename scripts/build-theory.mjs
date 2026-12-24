/* Writes data/theory.json for "Theory questions for your belt test" (theory.html): what the site already says about each WT and ITF form, the
   belt colors, the student oath and a few dates, in the short form a question needs. A fact that is corrected in its own place corrects the
   question. The questions are made from it by js/lib/theory.js; the words and the tenets come straight from data/glossary.json.

   It also writes the list of sources into theory.html.
   Usage: node scripts/build-theory.mjs           rewrite both files (after build-move-quiz.mjs)
          node scripts/build-theory.mjs --check   fail if one is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { companion } from './build-companions.mjs';
import { typicalBelt, usualBelt } from './form-notes.mjs';
import { movesOf, namesBeside, questionsOf } from '../js/lib/move-quiz.js';
import { STYLES, groupWords } from '../js/lib/word-practice.js';
import { TECHNIQUES } from '../js/lib/technique-names.js';

const ROOT = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8'), json = (p) => JSON.parse(read(p));
export const FILE = 'data/theory.json', PAGE = 'theory.html';
const plain = (html) => html.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ── a form ── */
/** “Its sign, Keon (also written Geon), stands for heaven and light.” in the word list. */
function signOf(form, terms) {
  const term = terms.find((t) => t.example?.href === `/${form.lessonUrl}` && t.term === form.name); if (!term) return undefined;
  const [, why, name] = term.plain.match(/(Its sign, (\w+)(?: \([^)]*\))?, stands for [^.]+\.)/), means = term.english.split(': ')[1];
  return { name, means: upper(means), why, at: term.id };
}
/** The technique at the start or the end, with every name that is clearly another one. Nothing, where the lesson's name is not one to ask for. */
function endOf(form, n, moves) {
  const question = questionsOf(moves).find((q) => q.id === `${form.id}:${n}`); if (!question || question.answer !== question.move.technique) return undefined;
  const wrong = namesBeside(question, moves, [form.id]);
  return wrong.length < 3 ? undefined : { n, name: question.answer, wrong: wrong.slice(0, 8), line: question.move.line };
}
/** What the Kukkiwon's test for a black belt always has. */
function testOf(id, draws) {
  const list = draws.groups.find((g) => g.id === 'kukkiwon').lists.find((l) => l.always === id);
  return list && { name: list.name, list: list.id };
}

function formFacts(form, { terms, moves, notes, draws, facts }) {
  const { rows } = companion(form), itf = form.category === 'itf', asked = notes[form.id]?.asked, sign = signOf(form, terms);
  const kihap = rows.filter((r) => r.kihap).map((r) => ({ movement: Number(r.label.match(/^Movement (\d+)/)[1]), pose: r.n, name: r.name }));
  return {
    id: form.id, name: form.name, org: form.category, url: `/${form.lessonUrl}`, moves: form.moves,
    usual: form.first ? form.first.learned.replace(/ \(.*\)$/, '') : usualBelt(form),
    ...(itf ? { belt: upper(typicalBelt(form)) } : { test: testOf(form.id, draws) }),
    ...(sign ? { sign } : { stands: { ...asked, line: undefined, why: form.description, more: itf ? undefined : notes[form.id].text } }),
    ...(asked?.line ? { line: { is: asked.line, why: `It is ${notes[form.id].line.sign}, ${notes[form.id].line.text}` } } : {}),
    first: endOf(form, 2, moves), last: endOf(form, rows.length - 1, moves), kihap: kihap.length ? kihap : undefined,
  };
}

/* ── the words ── */
/** The New Zealand sheets have one page for each grade: page 9 for the 10th gup, page 8 for the 9th, who learns Chon-Ji, and so on. */
const SHEET = (page) => Math.max(0, 8 - page), LAST_SHEET = 3;
const BASIC = ['counting', 'form-numbers', 'commands', 'dojang-words', 'training', 'tenets', 'levels'];
/** From which form on a word is asked: its place among the forms of the style, or null for a word beyond them. */
function levelOf(term, group, org, order) {
  if (BASIC.includes(group)) return 0;
  if (group === 'gear') return null;   // for a tournament: we found no belt test that asks for the names of sparring gear
  const example = term.example && order.indexOf(term.example.href.match(/^\/([\w-]+)\.html/)?.[1]);
  if (org === 'itf') {
    const page = term.refs.find((r) => r.source === 'itf-nz-sheets')?.page ?? (Number.parseInt(term.refs.find((r) => r.source === 'itf-oxford')?.word, 10) - 1 || 0);
    if (page) return page < LAST_SHEET ? null : SHEET(page);
    return Math.max(0, example ?? 0);
  }
  if (example >= 0 && example !== null) return example;
  const lessons = (term.techniques || []).flatMap((name) => TECHNIQUES[name]?.split(' ') || []).map((id) => order.indexOf(id)).filter((i) => i >= 0);
  return lessons.length ? Math.min(...lessons) : 0;
}
export function wordLevels(glossary, forms) {
  return Object.fromEntries(Object.keys(STYLES).map((org) => {
    const order = forms.filter((f) => f.category === org).map((f) => f.id);
    // The names of the Taegeuk forms are asked with their signs, not as words.
    const words = groupWords(glossary, org).flatMap((g) => g.terms.filter((t) => !/^taegeuk-/.test(t.id)).map((t) => [t.id, levelOf(t, g.id, org, order)]));
    return [org, Object.fromEntries(words.filter(([, level]) => level !== null))];
  }));
}

/* ── the belt test page and the timeline ── */
function colorsOf(page) {
  const part = page.slice(page.indexOf('id="bt-itf-colors"')), list = part.slice(part.indexOf('<ul>'), part.indexOf('</ul>'));
  const colors = [...list.matchAll(/<li><strong>(\w+):<\/strong> ([^<]+)<\/li>/g)].map(([, color, means]) => ({ color, means: upper(plain(means)) }));
  if (colors.length !== 6) throw new Error('belt-test.html: not six belt colors');
  return colors;
}
function oathOf(page) {
  const list = page.match(/<strong>The student oath:<\/strong> students promise (to [^.]+)\./)?.[1].split(/, (?:and )?(?=to )/).map(upper);
  if (!(list?.length >= 4)) throw new Error('belt-test.html: the promises of the student oath');
  return list;
}
function historyOf(page, { history }) {
  const events = new Map([...page.matchAll(/<li data-event="([\w-]+)">([^]*?)<\/li>/g)].map(([, id, text]) => [id, text]));
  const day = (id) => plain(events.get(id).match(/<time[^>]*>([^<]*)<\/time>/)[1]);
  const days = [...new Set(history.map((q) => q.event))];
  return history.map(({ event, ...q }) => {
    const text = plain(events.get(event));
    if (q.answer && !text.includes(q.answer)) throw new Error(`history.html: ${event} does not name ${q.answer}`);
    const why = `${day(event)}: ${plain(events.get(event).match(/<strong>[^]*?<\/strong>/)[0])}`;   // the first sentence of the timeline
    return { ...q, event, answer: q.answer || day(event), wrong: q.wrong || days.filter((id) => id !== event).map(day), why: q.answer ? `${why} The ITF names ${q.answer} as its founder.` : why };
  });
}

export function buildTheory() {
  const forms = json('data/forms.json').filter((f) => f.lessonUrl && Object.hasOwn(STYLES, f.category)), glossary = json('data/glossary.json'), facts = json('data/theory-facts.json'), belts = read('belt-test.html');
  const from = { terms: glossary.terms, moves: movesOf(json('data/move-quiz.json')), notes: json('data/form-notes.json').forms, draws: json('data/form-draws.json'), facts };
  return { version: 1, forms: forms.map((f) => formFacts(f, from)), words: wordLevels(glossary, forms), colors: colorsOf(belts), oath: oathOf(belts),
    history: historyOf(read('history.html'), facts), notTenets: facts.notTenets, notInOath: facts.notInOath };
}
export const render = ({ forms, words, ...rest }) => `{"version":${rest.version},"forms":[\n${forms.map((f) => JSON.stringify(f)).join(',\n')}],\n"words":${JSON.stringify(words)},\n${
  Object.entries(rest).filter(([key]) => key !== 'version').map(([key, value]) => `"${key}":${JSON.stringify(value)}`).join(',\n')}}\n`;

/** The lists that show what is asked in tests, on the page itself: a visitor can read them without this site's questions. */
const esc = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
export function withLists(html, { listed }) {
  const items = listed.map(({ title, where, url }) => `    <li><a href="${esc(url)}" rel="noopener">${esc(title)}</a>: ${esc(where)}</li>`).join('\n');
  return html.replace(/(<!-- theory-lists -->)[^]*?( *<!-- \/theory-lists -->)/, (all, open, close) => `${open}\n   <ul>\n${items}\n   </ul>\n${close}`);
}
export const outputs = () => [[FILE, render(buildTheory())], [PAGE, withLists(read(PAGE), json('data/theory-facts.json'))]];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, next] of outputs()) {
    let current = null; try { current = read(file); } catch { /* not built yet */ }
    if (current === next) continue;
    if (process.argv.includes('--check')) { console.error(`${file} is stale (run: npm run sync)`); process.exitCode = 1; } else { writeFileSync(new URL(file, ROOT), next); console.log(`Updated: ${file}`); }
  }
}
