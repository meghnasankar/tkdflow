/* Builds the static "Find a technique" index inside techniques.html from the
   real lesson sources: Taegeuk Il Jang's hand-authored POSES and, for every
   other lesson, the same createFormMotion() POSES the lesson page plays.
   Nothing is invented: group names are the lesson's own technique wording with
   only a leading Left/Right removed, rows use each pose's own name, official
   label and Korean name (js/lib/move-names.js), and every link is the lesson's
   real 1-based ?pose=N link. The first (ready) and last (return) poses of each
   lesson are not techniques and are left out; mid-form ready positions stay.

   It also writes data/technique-cues.json: for exactly those indexed poses,
   each lesson's own spoken instruction (data/narration/<id>.json cue text),
   copied verbatim. The page loads it only when a visitor opts in to "Also
   search spoken instructions"; it is never embedded in the HTML.

   And js/lib/technique-names.js: the group names, the Korean ones and the
   stances, each with the lessons it is in, so that the forms library can tell a
   technique from a form's name and link to it, and what each style calls a
   stance, for the finder.

   Usage: node scripts/build-technique-index.mjs           rewrite the three files
          node scripts/build-technique-index.mjs --check   fail if one is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createFormMotion } from '../js/animation/form-motion.js';
import { POSES as TAEGEUK_1 } from '../js/lessons/taegeuk-1-data.js';
import * as TAEGEUK_1_MOTION from '../js/animation/taegeuk-1-motion.js';
import { withNames, nameLine, spelled } from '../js/lib/move-names.js';
import { moveNames } from './form-notes.mjs';
import { titleOf } from '../js/lib/form-name.js';
import { officialLabel } from '../js/lib/place-words.js';
import { timesWords, punchName } from '../js/lib/technique-finder.js';
import { ORGS } from '../js/lib/catalog.js';
import { withArticle } from '../js/lib/move-quiz.js';

const ROOT = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
export const PAGE = 'techniques.html';
export const CUES = 'data/technique-cues.json';
export const NAMES = 'js/lib/technique-names.js';
const STYLE = { wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Group key: the lesson's own wording, lowercased, without a leading side. */
export const groupKey = (text) => String(text).trim().toLowerCase().replace(/^(left|right)\s+/, '').replace(/\s+/g, ' ');
export const slug = (key) => key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What the page calls a stance, and each other name of it in a style: the ITF's own English word, the Korean one and its Hangul, or the word on
 *  ATA's form sheets (their column “Stance”). */
const OURS = { crane: 'one-leg stance' };
const STANCE_NAMES = Object.fromEntries(Object.keys(STYLE).map((style) => {
  const list = Object.entries(moveNames({ category: style })?.stances ?? { front: {}, back: {}, horse: { also: ['Middle stance'] } });
  return [style, Object.fromEntries(list.map(([key, { ko, name, also = [] }]) => [key, [OURS[key] || `${key} stance`, ...also, name, ko].filter(Boolean).map((word) => word.replace(/ ?A$/, ''))]))];
}));

/** The poses a lesson page actually shows, with the technique words and the stance of each. A kick is no stance: the plan has the one after it. */
export function lessonPoses(form) {
  const stance = (plan) => (!plan?.kick && STANCE_NAMES[form.category][plan?.after?.stance] ? plan.after.stance : '');
  if (form.id === 'taegeuk-1') {
    return withNames(TAEGEUK_1, moveNames(form), form.id).map((pose, i) => ({ pose, stance: stance(TAEGEUK_1_MOTION.referencePlans[i]), techniques: pose.name.split(' + ').map(groupKey) }));
  }
  const motion = createFormMotion(JSON.parse(read(`data/lessons/${form.id}.json`)));
  return withNames(motion.POSES, moveNames(form), form.id).map((pose, i) => ({
    pose,
    stance: stance(motion.referencePlans[i]),
    techniques: (motion.referencePlans[i]?.actions || []).map((a) => groupKey(a.type.replaceAll('-', ' '))),
  }));
}

/** The kind of a technique, as on techniques.html, or '' for ready positions, grabs and other moves. The same words tell it in form-news.mjs, which
 *  needs this file. */
const KIND_WORDS = [['kicks', /\bkicks?\b/], ['blocks', /\b(?:block|guard)\b/], ['hands', /punch|strike|fist|spearhand|uppercut|elbow/]];
export const kindOfGroup = (key) => KIND_WORDS.find(([, words]) => words.test(key))?.[0] || '';

/** Plain data model shared by the generator and the tests. */
export function buildTechniqueIndex(forms = JSON.parse(read('data/forms.json'))) {
  const lessons = forms.filter((f) => f.lessonUrl);
  const groups = new Map();
  const lessonsOut = [];
  for (const form of lessons) {
    const poses = lessonPoses(form);
    lessonsOut.push({ id: form.id, poseCount: poses.length });
    poses.forEach(({ pose, stance, techniques }, i) => {
      if (i === 0 || i === poses.length - 1) return; // starting ready and closing return
      for (const key of new Set(techniques)) {
        if (!groups.has(key)) groups.set(key, new Map());
        const byForm = groups.get(key);
        if (!byForm.has(form.id)) byForm.set(form.id, []);
        byForm.get(form.id).push({
          n: i + 1, name: pose.name, label: officialLabel(pose), korean: pose.korean, roman: pose.roman, itf: pose.itf, ownFirst: pose.ownFirst, stance, kihap: !!pose.kihap,
        });
      }
    });
  }
  const order = new Map(lessons.map((f, i) => [f.id, i]));
  return {
    forms: lessons.map((f) => ({
      id: f.id, name: f.name, title: titleOf(f), style: f.category, href: `/${f.lessonUrl}`,
      terms: [f.id, f.name, f.koreanName, ...(f.aliases || [])],
    })),
    lessons: lessonsOut,
    groups: [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([key, byForm]) => ({
      key, kind: kindOfGroup(key),
      forms: [...byForm].sort(([a], [b]) => order.get(a) - order.get(b)).map(([id, rows]) => ({ id, rows })),
    })),
  };
}

export function indexStats(index) {
  const poses = new Set(), forms = new Set();
  for (const g of index.groups) for (const f of g.forms) for (const r of f.rows) { poses.add(`${f.id}:${r.n}`); forms.add(f.id); }
  return { groups: index.groups.length, poses: poses.size, forms: forms.size };
}

function renderRow(form, row) {
  const names = nameLine(row).map(({ text, lang }) => (lang ? `<span lang="${lang}">${esc(text)}</span>` : esc(text))).join('');
  return `<li${row.stance ? ` data-stance="${row.stance}"` : ''}><a href="${form.href}?pose=${row.n}#player">${esc(row.label)} · ${esc(row.name)}</a>`
    + (names ? ` <span class="tf-ko">${names}</span>` : '')
    + (row.kihap ? ' <span class="tf-kihap">kihap</span>' : '')
    + '</li>';
}

const either = (names) => (names.length > 2 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names.join(' or '));
/** The line that links a technique group to the glossary entries that explain it (data/glossary.json), or nothing. The glossary has Kukkiwon's
 *  words; where a lesson of another style is in the group, the line says so. A part of the hand goes with the technique; two techniques are a
 *  choice (the lessons call both of Kukkiwon's mountain blocks “Mountain block”). */
export function renderMeaning(group, terms, styleOf) {
  const found = terms.filter((t) => t.techniques?.includes(group.key)), link = (t) => `<a href="/glossary.html#${t.id}">${esc(t.term)} (${esc(t.english)})</a>`;
  if (!found.length) return '';
  const label = found.every((t) => t.hand) ? 'Kukkiwon’s word for the hand' : group.forms.every((f) => styleOf(f.id) === 'wt') ? 'What it means' : 'Kukkiwon’s name';
  return `<p class="tf-word">${label}: ${[found.filter((t) => !t.hand), found.filter((t) => t.hand)].filter((part) => part.length).map((part) => either(part.map(link))).join(' with ')}</p>\n`;
}

/** The line that links a group to the pages that say how to do it, step by step (layout/basics.json), or nothing. A page can belong to a second
 *  group (`also`) that has its name in another style; the words there say what differs. */
function renderHowTo(group, techniques) {
  const found = techniques.filter((t) => t.technique === group.key || t.also?.[group.key]);
  return found.length ? `<p class="tf-word">Step by step: ${found.map((t) => `<a href="/techniques/${t.slug}.html">How to do ${esc(withArticle(t.name.toLowerCase()))}</a>${t.also?.[group.key] ? ` (${esc(t.also[group.key])})` : ''}`).join(' · ')}</p>\n` : '';
}

/** Names that mean something else elsewhere. The sources are in the glossary (Daebi Makgi) and in layout/basics.json (the target kick). */
const NOT_THE_SAME = {
  'knifehand block': 'In the ITF patterns this is a <a href="/glossary.html#daebi-makgi">guarding block</a>: one hand blocks, and the other guards the body.',
  'crescent kick': 'Kukkiwon uses “crescent kick” for another kick, Bandal-chagi. This one is its target kick.',
};

/** Where “Call the moves” and “Find the mistake” have a technique, for js/pages/techniques.js, which makes the links of it: “wt=front-kick
 *  itf=do-san.front-kick mistake=front-kick”. Written out for every style, the links would make the page a tenth longer. */
export function practiceOf(group, styleOf, drill, techniques, pairs) {
  const id = slug(group.key), out = [];
  for (const style of Object.keys(STYLE)) for (const f of group.forms.filter((one) => styleOf(one.id) === style)) {
    const { moves } = drill.forms.find((one) => one.id === f.id), alone = new Set(f.rows.filter((r) => !r.name.includes(' + ')).map((r) => r.n));
    const move = moves.find((m) => m.id === id) || moves.find((m) => alone.has(m.n));
    if (move) { out.push(style === 'wt' ? `wt=${move.id}` : `${style}=${f.id}.${move.id}`); break; }
  }
  const page = techniques.find((t) => t.technique === group.key && !t.only && pairs.some((p) => p.technique === t.slug));
  return [...out, ...(page ? [`mistake=${page.slug}`] : [])].join(' ');
}

export function renderGroups(index) {
  const drill = JSON.parse(read('data/drill.json')), { pairs } = JSON.parse(read('layout/mistakes.json'));
  const terms = JSON.parse(read('data/glossary.json')).terms, { techniques } = JSON.parse(read('layout/basics.json'));
  const forms = new Map(index.forms.map((f) => [f.id, f]));
  return index.groups.map((g) => {
    const poses = g.forms.reduce((n, f) => n + f.rows.length, 0);
    const practice = practiceOf(g, (id) => forms.get(id).style, drill, techniques, pairs);
    return `<details class="tf-group" id="t-${slug(g.key)}"${g.kind && ` data-kind="${g.kind}"`}${practice && ` data-practice="${practice}"`}><summary><span class="tf-name">${esc(sentence(g.key))}</span> `
      + `<span class="tf-count">${timesWords(poses)} · ${g.forms.length} form${g.forms.length === 1 ? '' : 's'}</span></summary>\n`
      + renderMeaning(g, terms, (id) => forms.get(id).style) + renderHowTo(g, techniques) + (NOT_THE_SAME[g.key] ? `<p class="tf-word">${NOT_THE_SAME[g.key]}</p>\n` : '')
      + g.forms.map((f) => {
        const form = forms.get(f.id);
        return `<div class="tf-form" data-form="${f.id}"><p class="tf-form-name">${esc(form.title)} <span>${STYLE[form.style]}</span></p><ul aria-label="${esc(form.title)}: where it comes">`
          + f.rows.map((r) => renderRow(form, r)).join('') + '</ul></div>';
      }).join('\n') + '\n</details>';
  }).join('\n');
}

export function renderFormOptions(index) {
  return ['<option value="">All forms</option>', ...index.forms.map((f) =>
    `<option value="${f.id}" data-style="${f.style}" data-terms="${esc(f.terms.join('|'))}">${esc(f.title)}</option>`)].join('\n');
}

export function renderStyleOptions() {
  return ORGS.map((o) => `<option value="${o.id === 'all' ? '' : o.id}">${esc(o.label)}</option>`).join('\n');
}

export function renderStats(index) {
  const s = indexStats(index);
  return `<p class="tf-summary" id="tf-summary" role="status">${s.groups} techniques from all ${index.lessons.length} lessons.</p>`;
}

/** The indexed poses' own spoken instructions, keyed "<lesson id>:<1-based pose>"
 *  in lesson then pose order. Text is copied byte for byte; nothing is added. */
export function buildTechniqueCues(index = buildTechniqueIndex()) {
  const order = new Map(index.forms.map((f, i) => [f.id, i]));
  const keys = new Set();
  for (const g of index.groups) for (const f of g.forms) for (const r of f.rows) keys.add(`${f.id}:${r.n}`);
  const narration = new Map();
  const cues = {};
  for (const key of [...keys].sort((a, b) => {
    const [fa, na] = a.split(':'), [fb, nb] = b.split(':');
    return order.get(fa) - order.get(fb) || Number(na) - Number(nb);
  })) {
    const [id, n] = key.split(':');
    if (!narration.has(id)) narration.set(id, JSON.parse(read(`data/narration/${id}.json`)));
    const text = narration.get(id).cues?.[Number(n) - 1]?.text;
    if (typeof text !== 'string' || !text.trim()) throw new Error(`${id} pose ${n} has no spoken instruction`);
    cues[key] = text;
  }
  return { version: 1, cues };
}

export const renderCues = (index) => `${JSON.stringify(buildTechniqueCues(index), null, 1)}\n`;

/** Every technique's name, once, with the ids of the lessons it is in: the group names, the names of poses that have a word their group lacks
 *  (“rising elbow strike”) or that only their Korean name tells (“reverse punch”), the ITF's English ones and the Korean ones without their side. By themselves the Korean ones in our letters, which are
 *  compared more strictly. And the stances. */
export function renderNames(index) {
  const rows = index.groups.flatMap((g) => g.forms.flatMap((f) => f.rows.map((r) => ({ id: f.id, key: g.key, korean: r.korean, roman: r.roman, itf: r.itf, stance: r.stance, name: r.name.toLowerCase().replace(/\b(?:left|right) |\+ /g, '') }))));
  const groups = index.groups.map((g) => g.key), within = (name) => groups.some((group) => name.split(' ').every((word) => group.includes(word)));
  /** name → the lessons it is in, from pairs of a name and a lesson. */
  const collect = (pairs) => { const found = new Map(); for (const [name, id] of pairs) if (name) found.set(name, (found.get(name) || new Set()).add(id)); return found; };
  const sorted = (found) => [...found].sort(([a], [b]) => (a < b ? -1 : 1));
  const poses = sorted(collect(rows.flatMap((r) => [[r.name, r.id], [punchName(r.roman, r.key), r.id]]))), korean = sorted(collect(rows.flatMap((r) => r.korean.split(' · ').map((name) => [name.replace(/^(?:왼|오른)\s+/, ''), r.id]))));
  // “ITF: high side block, sitting stance” is a technique and a stance; the stance is in the other list.
  const theirs = sorted(collect(rows.map((r) => [r.itf.split(', ')[0].toLowerCase(), r.id]))).filter(([name]) => !groups.includes(name) && !/stance\b/.test(name));
  const letters = sorted(collect(rows.flatMap((r) => r.roman.split(' · ').map((name) => [name.replace(/^(?:Wen|Oreun)-/, '').toLowerCase(), r.id]))));
  const styleOf = new Map(index.forms.map((f) => [f.id, f.style])), held = rows.filter((r) => r.stance).flatMap((r) => STANCE_NAMES[styleOf.get(r.id)][r.stance].map((name) => [name.toLowerCase(), r.id]));
  const names = [...collect(rows.map((r) => [r.key, r.id])), ...poses.filter(([name]) => !within(name) && !name.endsWith(' stance')), ...theirs, ...korean];
  const stances = sorted(collect(held));
  // The names by which people also find the pages that show one technique, where the lessons have another word: “target kick” for “crescent kick”.
  // Not those of the walking stance: a “short stance” is WT's, and the ITF's walking stance is long.
  const known = new Set([...names, ...letters, ...stances].map(([name]) => spelled(name)));
  // “Keumgang makki” is no other name either: the first word is a form, and the search reads it as “in Keumgang”.
  const ofForms = new Set(JSON.parse(read('data/forms.json')).flatMap((f) => [f.id, f.name, ...(f.aliases || [])]).map((name) => name.toLowerCase()));
  const others = JSON.parse(read('layout/basics.json')).techniques.filter((t) => t.slug !== 'walking-stance' && !t.figure.move).flatMap((t) => [t.name.toLowerCase(), ...t.find].map((name) => [name, t.technique || t.lesson || t.name.toLowerCase()]))
    .filter(([name]) => / /.test(name) && !known.has(spelled(name)) && !/\b(?:the|to|how|are)\b/.test(name) && !ofForms.has(name.split(' ')[0])).sort(([a], [b]) => (a < b ? -1 : 1));
  const order = index.forms.map((f) => f.id), ids = (where) => order.filter((id) => where.has(id)).join(' ');
  const list = (found) => found.map(([name, where]) => `  '${name.replace(/['\\]/g, '\\$&')}': '${ids(where)}',`).join('\n');
  return `/* Generated by scripts/build-technique-index.mjs from the lessons (run: npm run sync). Do not edit.
   Each technique, and each stance, with the lessons it is in. */\nexport const TECHNIQUES = Object.freeze({\n${
    list(names)}\n});\nexport const KOREAN_NAMES = Object.freeze({\n${list(letters)}\n});\nexport const STANCES = Object.freeze({\n${list(stances)}\n});
/** Other names of a technique or a stance, each with the one that the lessons have. */
export const OTHER_NAMES = Object.freeze({\n${others.map(([name, ours]) => `  '${name}': '${ours}',`).join('\n')}\n});
/** What a style calls the stances of its poses, for the technique finder: the lessons' own word first. */
export const STANCE_NAMES = Object.freeze(${JSON.stringify(STANCE_NAMES)});\n`;
}

const BLOCKS = {
  'technique-stats': renderStats,
  'technique-styles': renderStyleOptions,
  'technique-forms': renderFormOptions,
  'technique-index': renderGroups,
};

export function renderPage(html, index = buildTechniqueIndex()) {
  let out = html;
  for (const [name, render] of Object.entries(BLOCKS)) {
    const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`);
    if (!re.test(out)) throw new Error(`${PAGE} is missing the ${name} markers`);
    out = out.replace(re, (m, open, close) => `${open}\n${render(index)}\n${close}`);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const index = buildTechniqueIndex();
  const current = read(PAGE);
  const next = renderPage(current, index);
  const readIfBuilt = (p) => { try { return read(p); } catch { return null; } };
  const currentCues = readIfBuilt(CUES), currentNames = readIfBuilt(NAMES);
  const nextCues = renderCues(index), nextNames = renderNames(index);
  if (process.argv.includes('--check')) {
    const stale = [current !== next && `${PAGE} technique index`, currentCues !== nextCues && CUES, currentNames !== nextNames && NAMES].filter(Boolean);
    if (stale.length) { console.error(`${stale.join(' and ')} ${stale.length > 1 ? 'are' : 'is'} stale (run: npm run sync)`); process.exit(1); }
  } else {
    if (current !== next) { writeFileSync(new URL(PAGE, ROOT), next); console.log(`Updated: ${PAGE}`); }
    if (currentCues !== nextCues) { writeFileSync(new URL(CUES, ROOT), nextCues); console.log(`Updated: ${CUES}`); }
    if (currentNames !== nextNames) { writeFileSync(new URL(NAMES, ROOT), nextNames); console.log(`Updated: ${NAMES}`); }
  }
}
