/* Glossary of lesson words: renders data/glossary.json into glossary.html, so the
   page is complete without JavaScript and can't drift from the data. The short word list
   of words.html is made here too, from the same words.
     node scripts/build-glossary.mjs           write both
     node scripts/build-glossary.mjs --check   fail if one of the pages is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { withArticle } from '../js/lib/move-quiz.js';
import { placeText } from '../js/lib/saved-place.js';
import { STYLES, groupWords, inStyle } from '../js/lib/word-practice.js';
import { wordLevels } from './build-theory.mjs';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
export const PAGE = 'glossary.html', LIST_PAGE = 'words.html';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* The fields of data/glossary.json. Each has one meaning, here and for every other reader (js/lib/word-practice.js, build-technique-index.mjs):
     source      the Kukkiwon's terminology book; `pages` of a word are pages of its PDF
     sources     the other sources by their id; `refs` of a word name one, with a `page`, an `entry` or a `word` of it
     groups      the groups of the page and of the practice, in order: id, short (for the link at the top), title, note (one sentence), words (ids);
                 `itf` has the note for ITF, where it is another one
     grades      the ITF words that are new for each belt, for the practice, with the page of the grading sheet. A word stands with the first sheet that has it
     terms       the words:
       term        the word in English letters, as its source spells it; `hangul` the same in Korean
       english     what the source calls it in English
       lesson      what the lessons call it, where that is another name (“High block” for the source's “Upward block”)
       means       a few words for the lists, where the lessons' name alone would be another word of the list (“Front kick” for the flying kick)
       plain       one or two sentences that explain it, or null
       alias       another Korean name for the same technique, from the same pages: term, hangul, english; `lessons` if it is the one the lessons have
       spellings   other ways to write `term` in English letters, shown on the page
       find        spellings and names that only the search knows
       note        one more fact, with a source and page of its own
       example     where the lessons show it, or null
       techniques  the groups of the technique finder it explains; the finder links back. Only where it fits every pose of the group: “Knifehand strike”
                   has outward strikes too, so the inward one does not name it
       hand        true for a part of the hand: it goes together with a technique (“Scattered block with the Reverse knife hand”)
       near        ids of words that mean nearly the same: the practice never offers both
       org         “itf” for a word that only ITF schools use; a word without it is one of WT / Kukkiwon
       itf         what ITF schools write for the same Korean word: term, hangul, english, lesson, plain, example, where they are other ones, and always refs
       elsewhere   what the other style says for it, or what the same English name means there: text, and the id of that word */
const link = (href, text) => `<a href="${esc(href)}" rel="noopener">${text}</a>`;
const pageLinks = (url, pages) => pages.map((p) => link(`${url}#page=${p}`, `p.&nbsp;${p}`)).join(', ');

/** Where a word comes from: pages of the Kukkiwon's book (pages), and pages or entries of the other sources (refs). */
function sourceLinks(t, data) {
  const out = t.pages?.length ? [`Kukkiwon ${pageLinks(data.source.url, t.pages)}`] : [];
  for (const id of new Set((t.refs || []).map((r) => r.source))) {
    const src = data.sources[id], refs = t.refs.filter((r) => r.source === id), pages = refs.filter((r) => r.page).map((r) => r.page);
    if (pages.length) out.push(`${esc(src.name)} ${pageLinks(src.url, pages)}`);
    else out.push(link(src.url + (refs[0].entry ?? encodeURIComponent(refs[0].word ?? '')), `${esc(src.name)}<span class="sr-only"> on ${esc(t.term)}</span>`));
  }
  return out.join(', ');
}

/** All names of a word, for the search. “Knifehand low opening block” is a name of the block, not of the hand: “low block” should not find the hand. */
function namesOf(t, data) {
  const ofTechnique = (key) => data.terms.some((x) => !x.hand && x.techniques?.includes(key));
  return [t.term, t.hangul, t.english, t.lesson, t.alias?.term, t.alias?.hangul, t.alias?.english, ...(t.spellings || []), ...(t.find || []),
    ...(t.techniques || []).filter((key) => !t.hand || !ofTechnique(key))].filter(Boolean);
}
/** What ITF schools call a word of both styles. Its other names are WT's: for a reader who chose ITF, “low block” is not the wedging block. */
const namesInItf = (itf) => [itf.term, itf.hangul, itf.english, itf.lesson].filter(Boolean);

/** The page that says how to do a word's technique, step by step (layout/basics.json). */
const HOW_TO = new Map();   // a word like Batangson (palm heel) belongs to more than one
for (const t of JSON.parse(read('layout/basics.json')).techniques) HOW_TO.set(t.glossary, [...(HOW_TO.get(t.glossary) || []), `<a href="/techniques/${t.slug}.html">How to do ${esc(withArticle(t.name.toLowerCase()))}</a>`]);

/** “In ITF schools: Charyot 차렷 (Attention)”: only what the other style says in another way. */
function otherName(t, other, label) {
  if (!other || (t.term === other.term && t.hangul === other.hangul && t.english === other.english)) return '';
  return `${label}: ${esc(other.term)}${other.hangul === t.hangul ? '' : ` <span lang="ko">${esc(other.hangul)}</span>`}${other.english === t.english ? '' : ` (${esc(other.english)})`}`;
}

/** “Taegeuk Sam Jang, movement 7: Left knifehand block”. The data name the pose, as the address does; people count movements. */
const exampleWords = ({ href, label }) => label.replace(/pose (\d+)(?=: )/, (_, n) => placeText(href.match(/^\/([\w-]+)/)[1], n - 1));
/** What an entry says in one style. `other` is the line about the other one. */
function face(t, data, tag, other) {
  const line = (kind, content) => (content ? `\n<p class="gl-${kind}">${content}</p>` : '');
  const apart = t.elsewhere && data.terms.find((x) => x.id === t.elsewhere.word);
  const see = [t.example && `<a href="${esc(t.example.href)}">${esc(exampleWords(t.example))}</a>`, ...(t.how || [])].filter(Boolean).join(' · ');
  return `<h3><span class="gl-term">${esc(t.term)}</span>${t.hangul ? ` <span class="gl-ko" lang="ko">${esc(t.hangul)}</span>` : ''}</h3>
<p class="gl-en">${esc(t.english)} <span class="gl-org">${tag}</span></p>${line('also', t.lesson && `In the lessons: ${esc(t.lesson)}`)
  }${line('plain', t.plain && esc(t.plain).replace(/[\u3131-\u318E\uAC00-\uD7A3]+/g, '<span lang="ko">$&</span>'))
  }${line('also', t.alias && `Also called: ${esc(t.alias.term)} <span lang="ko">${esc(t.alias.hangul)}</span>${t.alias.english ? ` (${esc(t.alias.english)})` : ''}${t.alias.lessons ? ', the name in the lessons' : ''}`)
  }${line('also', t.spellings && `Also spelled: ${esc(t.spellings.join(', '))}`)
  }${line('also', other)
  }${line('also', apart && `${esc(t.elsewhere.text)} <a href="#${esc(apart.id)}">${esc(apart.term)}</a>`)
  }${line('more', t.note && `${esc(t.note.text)} <span class="gl-note-source">Source: ${sourceLinks({ ...t, pages: [], refs: [t.note] }, data)}</span>`)}${line('see', see)}
<p class="gl-meta">Source: ${sourceLinks(t, data)}</p>`;
}

/** A word of both styles has two faces: the page shows one, with the other style's name in a line of it, and changes them for a reader who chose ITF.
    Without JavaScript the first one stands there. */
function entry(t, data) {
  const itf = t.itf && inStyle(t, 'itf'), tag = itf ? 'WT and ITF' : t.org === 'itf' ? 'ITF' : 'WT';
  // The names are kept apart (|), so that a search never matches the end of one with the start of the next.
  const open = `<article class="gl-entry" id="${esc(t.id)}" data-org="${t.org || (itf ? 'wt itf' : 'wt')}" data-names="${esc(namesOf(t, data).join('|'))}"${itf ? ` data-itf="${esc(namesInItf(itf).join('|'))}"` : ''}>\n`;
  const wt = { ...t, how: HOW_TO.get(t.id) };   // the figure of these pages shows the WT way: the ITF face has no link to them
  if (!itf) return `${open}${face(wt, data, tag)}\n</article>`;
  const both = { ...wt, refs: [...(t.refs || []), itf.refs[0]] };   // one of ITF's sources is enough here, the other face has them all
  return `${open}<div class="gl-face" data-face="wt">
${face(both, data, tag, otherName(t, itf, 'In ITF schools'))}
</div>
<div class="gl-face" data-face="itf" hidden>
${face({ ...itf, elsewhere: undefined }, data, tag, otherName(itf, t, 'In WT schools'))}
</div>
</article>`;
}

/** The sentence under a heading, for each style where they differ, and the ways on. */
function note(g, data) {
  const itf = data.groups.find((x) => x.id === g.id)?.itf?.note;
  const text = itf ? `<span class="gl-face" data-face="wt">${esc(g.note)}</span><span class="gl-face" data-face="itf" hidden>${esc(itf)}</span> ` : g.note ? `${esc(g.note)} ` : '';
  return `<p class="gl-note">${text}<span class="on-screen">${practice(g, data)}<a href="#gl-groups">All groups</a></span></p>`;
}

/** One link for each style that has words in this group. */
function practice(g, data) {
  return Object.entries(STYLES).map(([org, name]) => {
    const n = groupWords(data, org).find((x) => x.id === g.id)?.terms.length;
    return n ? `<span data-org="${org}"><a href="/words.html?group=${esc(g.id)}&amp;org=${org}">Practice these ${n} ${name} words</a> · </span>` : '';
  }).join('');
}

export function renderGlossary(data) {
  const groups = groupWords(data), src = data.source;
  const sections = groups.map((g) => {
    // Words with nothing but a number to say stand closer together.
    const short = g.terms.every((t) => t.english.length < 7);
    return `<section class="gl-group" id="g-${esc(g.id)}">
<h2>${esc(g.title)}</h2>
${note(g, data)}
<div class="gl-list${short ? ' gl-list-short' : ''}">
${g.terms.map((t) => entry(t, data)).join('\n')}
</div>
</section>`;
  }).join('\n');
  const usedByItf = new Set(data.terms.flatMap((t) => (t.org === 'itf' ? t.refs : t.itf?.refs || [])).map((x) => x.source));
  const foreign = (s, html) => (s.lang ? `<span lang="${s.lang}">${html}</span>` : html);   // css/glossary.css: letters that the site's font would need a second file for
  const list = (itf) => Object.entries(data.sources).filter(([id]) => usedByItf.has(id) === itf).map(([, s]) => `<li>${foreign(s, esc(s.publisher))}, <cite${s.lang ? ` lang="${s.lang}"` : ''}>${esc(s.title)}</cite>${s.edition ? ` (${esc(s.edition)})` : ''}: “${esc(s.name)}”.</li>`).join('\n');
  return `<nav class="gl-groups" id="gl-groups" aria-label="Groups of words"><ul>
${groups.map((g) => `<li><a href="#g-${esc(g.id)}">${esc(g.short || g.title)}</a></li>`).join('\n')}
</ul></nav>
${sections}
<section class="gl-source">
<h2 id="g-sources">Sources</h2>
<h3 id="g-sources-wt">Sources for WT / Kukkiwon</h3>
<ul>
<li>${esc(src.publisher)}, <cite>${esc(src.title)}</cite> (${esc(src.edition)}): “Kukkiwon”.</li>
${list(false)}
</ul>
<p>Most WT spellings come from the Kukkiwon and World Taekwondo. The numbers and a few everyday words follow Korea’s official spelling rules.</p>
<h3 id="g-sources-itf">Sources for ITF</h3>
<ul>
${list(true)}
</ul>
<p>There is more than one ITF federation, and they spell some words in different ways. Each ITF word stands in at least two of these lists. The Korean letters follow the Czech and the Japanese list; for some words we put them together from the parts these lists print.</p>
<p>The page numbers are those of the PDF file, not the printed ones. The dictionary gives no spelling in English letters. The rules give the names of the sparring gear only in Korean letters. For these, and where only the dictionary is named, the spelling follows <a href="https://www.korean.go.kr/front_eng/roman/roman_01.do" rel="noopener">Korea’s official rules for writing Korean in English letters</a>.</p>
</section>`;
}

/** The groups of the short list, which is one sheet of paper for each style: what a beginner hears and does in class. The groups with “more” of
    something in the forms are left out, and what only the forms have. For ITF the grading sheets say when a word is learned (build-theory.mjs): there
    the list ends with the second pattern. For WT we have no such source, so it has the groups as they are. */
export const SHORT = ['commands', 'counting', 'dojang-words', 'training', 'stances', 'blocks', 'hands', 'kicks'];
/** Where the second column begins, so that both are about as long. The page says it itself, because Safari makes no columns on paper. */
const SECOND = { wt: 'stances', itf: 'training' };
const LAST_PATTERN = 1;   // Dan-Gun, counted from 0
export function shortWords(data, org) {
  const levels = wordLevels(data, JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl))[org], all = groupWords(data, org);
  return SHORT.map((id) => all.find((g) => g.id === id)).map((g) => ({ ...g, terms: org === 'wt' ? g.terms : g.terms.filter((t) => levels[t.id] <= LAST_PATTERN) }));
}
export function renderShortLists(data) {
  const korean = (t) => `${esc(t.term)}${t.hangul ? ` <span lang="ko">${esc(t.hangul)}</span>` : ''}`;
  const row = (t) => `<div><dt>${korean(t)}${t.alias ? `, or ${korean(t.alias)}` : ''}</dt><dd>${esc(t.english)}${t.means || t.lesson ? ` (${esc(t.means || t.lesson)})` : ''}</dd></div>`;
  return Object.entries(STYLES).map(([org, name]) => {
    const groups = shortWords(data, org), words = groups.flatMap((g) => g.terms), second = SHORT.indexOf(SECOND[org]), group = (g) => `<h4>${esc(g.title)}</h4>\n<dl>\n${g.terms.map(row).join('\n')}\n</dl>`;
    return `<div class="wp-sheet" id="wp-sheet-${org}">
<h3>${esc(name)}: ${words.length} words</h3>
<div class="wp-columns">
${[groups.slice(0, second), groups.slice(second)].map((some) => `<div class="wp-column">\n${some.map(group).join('\n')}\n</div>`).join('\n')}
</div>
<p class="wp-foot">In parentheses: the name in our lessons${words.some((t) => t.means) ? ', or what the word means' : ''}. Schools use different words and spellings. What your instructor teaches counts. All words with their sources: tkdflow.com/glossary.html</p>
</div>`;
  }).join('\n');
}

function fill(page, marker, content) {
  const html = read(page), re = new RegExp(`(<!-- ${marker} -->)[\\s\\S]*?(<!-- /${marker} -->)`);
  if (!re.test(html)) throw new Error(`${page}: missing <!-- ${marker} --> markers`);
  return html.replace(re, (m, open, close) => `${open}\n${content}\n${close}`);
}
const glossary = () => JSON.parse(read('data/glossary.json'));
export const expected = () => fill(PAGE, 'glossary', renderGlossary(glossary()));
export const expectedList = () => fill(LIST_PAGE, 'short-list', renderShortLists(glossary()));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stale = [[PAGE, expected()], [LIST_PAGE, expectedList()]].filter(([page, next]) => read(page) !== next), names = stale.map(([page]) => page).join(', ');
  if (process.argv.includes('--check')) {
    if (names) { console.error(`${names} out of date (run: npm run sync)`); process.exit(1); }
    console.log('Glossary is in sync.');
  } else for (const [page, next] of stale) writeFileSync(new URL(page, ROOT), next);
  if (!process.argv.includes('--check')) console.log(names ? `Updated: ${names}` : 'Nothing to update.');
}
