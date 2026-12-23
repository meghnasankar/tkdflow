/* Glossary of lesson words: renders data/glossary.json into glossary.html, so the
   page is complete without JavaScript and can't drift from the data.
     node scripts/build-glossary.mjs           write the section
     node scripts/build-glossary.mjs --check   fail if glossary.html is stale */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { groupWords } from '../js/lib/word-practice.js';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
export const PAGE = 'glossary.html';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* The fields of data/glossary.json. Each has one meaning, here and for every other reader (js/lib/word-practice.js, build-technique-index.mjs):
     source      the Kukkiwon's terminology book; `pages` of a word are pages of its PDF
     sources     the other sources by their id; `refs` of a word name one, with a `page`, an `entry` or a `word` of it
     groups      the groups of the page and of the practice, in order: id, short (for the link at the top), title, note (one sentence), words (ids)
     terms       the words:
       term        the word in English letters, as its source spells it; `hangul` the same in Korean
       english     what the source calls it in English
       lesson      what the lessons call it, where that is another name (“High block” for the source's “Upward block”)
       plain       one or two sentences that explain it, or null
       alias       another Korean name for the same technique, from the same pages: term, hangul, english
       spellings   other ways to write `term` in English letters, shown on the page
       find        spellings and names that only the search knows
       note        one more fact, with a source and page of its own
       example     where the lessons show it, or null
       techniques  the groups of the technique finder it explains; the finder links back. Only where it fits every pose of the group: “Knifehand strike”
                   has outward strikes too, so the inward one does not name it
       hand        true for a part of the hand: it goes together with a technique (“Scattered block with the Reverse knife hand”)
       near        ids of words that mean nearly the same: the practice never offers both */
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

function entry(t, data) {
  const line = (kind, content) => (content ? `\n<p class="gl-${kind}">${content}</p>` : '');
  // The names are kept apart (|), so that a search never matches the end of one with the start of the next.
  return `<article class="gl-entry" id="${esc(t.id)}" data-names="${esc(namesOf(t, data).join('|'))}">
<h3><span class="gl-term">${esc(t.term)}</span>${t.hangul ? ` <span class="gl-ko" lang="ko">${esc(t.hangul)}</span>` : ''}</h3>
<p class="gl-en">${esc(t.english)}</p>${line('also', t.lesson && `In the lessons: ${esc(t.lesson)}`)
  }${line('plain', t.plain && esc(t.plain))
  }${line('also', t.alias && `Also called: ${esc(t.alias.term)} <span lang="ko">${esc(t.alias.hangul)}</span> (${esc(t.alias.english)})`)
  }${line('also', t.spellings && `Also spelled: ${esc(t.spellings.join(', '))}`)
  }${line('more', t.note && `${esc(t.note.text)} <span class="gl-note-source">Source: ${sourceLinks({ ...t, pages: [], refs: [t.note] }, data)}</span>`)}
<p class="gl-meta">Source: ${sourceLinks(t, data)}${t.example ? ` · <a href="${esc(t.example.href)}">${esc(t.example.label)}</a>` : ''}</p>
</article>`;
}

export function renderGlossary(data) {
  const groups = groupWords(data), src = data.source;
  const sections = groups.map((g) => {
    // Words with nothing but a number to say stand closer together.
    const short = g.terms.every((t) => t.english.length < 7);
    return `<section class="gl-group" id="g-${esc(g.id)}">
<h2>${esc(g.title)}</h2>
<p class="gl-note">${g.note ? `${esc(g.note)} ` : ''}<a href="/words.html?group=${esc(g.id)}">Practice these ${g.terms.length} words</a> · <a href="#gl-groups">All groups</a></p>
<div class="gl-list${short ? ' gl-list-short' : ''}">
${g.terms.map((t) => entry(t, data)).join('\n')}
</div>
</section>`;
  }).join('\n');
  const sources = Object.values(data.sources).map((s) => `<li>${esc(s.publisher)}, <cite>${esc(s.title)}</cite>${s.edition ? ` (${esc(s.edition)})` : ''}: “${esc(s.name)}”.</li>`).join('\n');
  return `<nav class="gl-groups" id="gl-groups" aria-label="Groups of words"><ul>
${groups.map((g) => `<li><a href="#g-${esc(g.id)}">${esc(g.short || g.title)}</a></li>`).join('\n')}
</ul></nav>
${sections}
<section class="gl-source">
<h2 id="g-sources">Sources</h2>
<ul>
<li>${esc(src.publisher)}, <cite>${esc(src.title)}</cite> (${esc(src.edition)}): “Kukkiwon”.</li>
${sources}
</ul>
<p>The page numbers are those of the PDF file, not the printed ones. The dictionary gives no spelling in English letters. Where only the dictionary is named, the spelling follows <a href="https://www.korean.go.kr/front_eng/roman/roman_01.do" rel="noopener">Korea’s official rules for writing Korean in English letters</a>.</p>
</section>`;
}

export function expected() {
  const html = read(PAGE), data = JSON.parse(read('data/glossary.json'));
  const re = /(<!-- glossary -->)[\s\S]*?(<!-- \/glossary -->)/;
  if (!re.test(html)) throw new Error(`${PAGE}: missing <!-- glossary --> markers`);
  return html.replace(re, (m, open, close) => `${open}\n${renderGlossary(data)}\n${close}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const now = read(PAGE), next = expected();
  if (process.argv.includes('--check')) {
    if (now !== next) { console.error(`${PAGE} is out of date (run: npm run sync)`); process.exit(1); }
    console.log('Glossary is in sync.');
  } else if (now !== next) { writeFileSync(new URL(PAGE, ROOT), next); console.log(`Updated: ${PAGE}`); }
  else console.log('Nothing to update.');
}
