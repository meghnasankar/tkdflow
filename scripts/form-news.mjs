/* What comes for the first time in a form, in the series of its style: worked out from the lessons, for the lesson page, the text version,
   the comparison and the search. A WT technique is told by its official Korean name (data/names-wt.json), because our English names put some
   different ones together (“Elbow strike”); one that has no name in any source is only a step of our lesson and is left out. ITF patterns go by
   the groups of the technique finder, Songahm forms by the names of ATA's own sheets. The stance counts by itself: a known block in a new stance is a new stance only. */
import { readFileSync } from 'node:fs';
import { lessonPoses } from './build-technique-index.mjs';
import { glossaryTerm } from './form-notes.mjs';
import { STANCE_NAMES } from '../js/lib/technique-names.js';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const forms = json('data/forms.json').filter((f) => f.lessonUrl), basics = json('layout/basics.json').techniques, glossary = json('data/glossary.json').terms;

/** Two official names of one technique: which fist or which edge of the forearm it is, or that it stands in a ready stance. */
const SAME = { '몸통 반대지르기': '몸통 지르기', '몸통 바로지르기': '몸통 지르기', '몸통 안막기': '안막기', '안팔목 바깥막기': '바깥막기', '통밀기준비': '통밀기' };
/** Our words where the name in the lesson would be the same for two of them. */
const WORDS = {
  '손날 안치기': 'Inward knifehand strike', '손날 바깥치기': 'Outward knifehand strike', '등주먹 바깥치기': 'Outward backfist',
  '손날 비틀어 바깥막기': 'Twisting knifehand high block', '손날 올려막기': 'Upward knifehand high block',
  '손날 거들어 내려막기': 'Double knifehand low block', '바탕손 거들어 안막기': 'Assisted palm block', '바탕손 눌러막기': 'Pressing palm block',
  '안팔목 헤쳐막기': 'Inner forearm opening block', '외산틀막기': 'Single mountain block', '헤쳐 산틀막기': 'Opening mountain block',
  '팔굽 표적치기': 'Elbow strike into the palm', '팔굽 옆치기': 'Elbow strike to the side', '메주먹 표적치기': 'Target hammerfist to the side',
  '거듭 옆차기': 'Two side kicks in a row', '두발당성차기': 'Double jump front kick', '뛰어 앞차기': 'Jump front kick',
  '편손끝 엎어찌르기': 'Palm-down spearhand', '통밀기': 'Tongmilgi ready stance', '겹손준비': 'Ready stance with overlapped hands',
};
/** The ready stance at the start, as a stance: [stance, our words if it is more than that]. */
const READY = {
  '준비': ['parallel'], '기본준비': ['parallel'], '통밀기준비': ['parallel'], '겹손준비': ['closed'], '': ['parallel'],
  'Narani Junbi Sogi': ['parallel', 'Parallel ready stance'], 'Moa Junbi Sogi A': ['closed', 'Closed ready stance A'], 'Moa Junbi Sogi B': ['closed', 'Closed ready stance B'],
};
const KINDS = [['Stances', /\bstance\b/i], ['Kicks', /\bkicks?\b/i], ['Blocks', /\b(?:block|guard)\b/i], ['Punches and strikes', /punch|strike|fist|spearhand|uppercut|elbow/i], ['Other moves', /./]];
export const kindOf = (name) => KINDS.find(([, words]) => words.test(name))[0];
const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1), bare = (s) => s.replace(/^(?:왼|오른|left|right)\s+/i, '');

const itfWord = (word) => (word ? `ITF: ${word}` : '');
/** The techniques of one pose: [what tells them apart, our name, the Korean name, the ITF’s word]. */
export function movesOf({ pose, techniques }, style, i) {
  if (style === 'wt') {
    const names = pose.name.split(' + '), korean = pose.korean.split(' · ').filter(Boolean).map(bare);
    return korean.filter((ko) => !(i === 0 && READY[ko]?.[0] === 'parallel' && ko !== '통밀기준비')).map((ko, n) => {
      const key = SAME[ko] || ko;
      return { key, name: WORDS[key] || sentence(bare(korean.length === names.length ? names[n] : pose.name)), korean: ko, also: '' };
    });
  }
  // “Annun Sogi” alone: the ITF names only the stance there. A bending ready stance is a stance, and counts as that.
  if (i === 0 || (style === 'itf' && /\bSogi\b/.test(pose.roman))) return [];
  // The lessons use the names of ATA's form sheets. “Reverse punch” and “punch” are two techniques there, at whatever height; the number of a kick
  // does not make it another kick.
  if (style === 'ata') { const name = sentence(bare(pose.name).replace(/^#\d /, '')); return [{ key: name, name, korean: '', also: '' }]; }
  return techniques.map((key) => ({ key, name: sentence(techniques.length > 1 ? key : bare(pose.name)), korean: pose.roman, also: itfWord(pose.itf.split(', ')[0].replace(/^L-stance$/, '')) }));
}
function stanceOf({ pose, stance }, style, i) {
  const [key, words] = i === 0 ? READY[style === 'itf' ? pose.roman : pose.korean] : [stance];
  if (!key) return [];
  const known = STANCE_NAMES[style][key], ours = style === 'itf' && key === 'crane' ? 'bending ready stance' : known?.[0] || `${key} stance`;
  // The word of the ITF or of ATA for it, where it is another one: “L-stance”, “middle stance”.
  const other = style === 'itf' && key !== 'crane' ? itfWord(known?.slice(1).find((name) => /-stance$| stance$/i.test(name))) : style === 'ata' && key === 'horse' ? 'ATA: middle stance' : '';
  // Each ready stance has a name of its own, but the feet are what counts: after it a closed stance is not new.
  return [{ key: `stance:${key}`, name: sentence(words || ours), stance: key, also: other }, ...(words && key !== 'parallel' ? [{ key: words, name: words, stance: key, also: '' }] : [])];
}

/** The link to a word. Some ITF words of the glossary have no explanation: such an entry gives the ITF's name of the technique, and one that is only
 *  “strike” or “thrust” does not even say which, so it is no answer. */
const wordLink = (term) => (term?.plain || term?.term.includes(' ') ? { href: `/glossary.html#${term.id}`, text: term.plain ? 'meaning' : 'ITF name' } : null);
/** Where to read how it is done, or what the word means; the pages in techniques/ describe the WT way. */
function moreOf(move, style) {
  const key = move.key === '얼굴막기' ? '올려막기' : move.key;   // face block, rising block: two names of the high block
  const page = style === 'wt' && basics.find((t) => (move.stance ? t.stance === move.stance : bare(t.hangul) === key));
  if (page) return { href: `/techniques/${page.slug}.html`, text: 'step by step', called: page.name };
  const names = STANCE_NAMES[style][move.stance];
  const term = names ? glossaryTerm(style, names.at(-1), names.at(-2)) : glossaryTerm(style, move.korean, move.korean) || glossaryTerm(style, move.key, null);
  return wordLink(term);
}

/** The word of the glossary for a WT technique whose full name is not in it: “Low opening block” is an opening block. Only where one word fits. */
function groupTerm(techniques) {
  const terms = glossary.filter((t) => t.org !== 'itf' && !t.hand && t.plain && t.techniques?.some((name) => techniques.includes(name)));
  return terms.length === 1 ? wordLink(terms[0]) : null;
}
/** Koryo's step before the side kick: the hands stay at the punch, and the small hinge, which the glossary explains with it, comes with the kick. */
const NOT_YET = 'grasp chamber';
/** What explains one pose of a lesson (`poses`: lessonPoses(form)), its techniques first and its stance last: [{ name, href, text }]. The page of a technique counts only for the
 *  poses that show it (layout/basics.json: a strike with the same English name can be another movement). */
export function explains(form, poses, index) {
  const style = form.category, shown = poses[index], { pose, techniques } = shown;
  if (index === poses.length - 1) return [];   // back to the ready stance
  const own = sentence(bare(pose.name.split(' + ')[0])), named = movesOf(shown, style, index);
  // As the lesson names it above the instruction: “Opening block”, not “Inner forearm opening block”. (“Grasp chamber” has no Korean name.)
  const moves = techniques.includes(NOT_YET) ? [] : index === 0 || named.length > 1 ? named : [{ ...named[0], name: own }];
  const shows = (page) => techniques.includes(page.technique) && !page.except?.[form.id]?.includes(index + 1);
  const word = (move) => {
    const more = move.key ? moreOf(move, style) : null, page = basics.find((t) => more?.href === `/techniques/${t.slug}.html`);
    if (page) return shows(page) ? more : null;
    if (more || style !== 'wt') return more;
    const same = moves.length === 1 && basics.find(shows);   // “Two side kicks in a row” are side kicks
    return same ? { href: `/techniques/${same.slug}.html`, text: 'step by step' } : groupTerm(moves.length > 1 ? [move.name.toLowerCase()] : techniques);
  };
  const stances = stanceOf(shown, style, index).slice(0, 1).map((stance) => {
    const ready = index === 0 && style === 'itf' && glossaryTerm(style, null, pose.roman.replace(/ [A-Z]$/, ''));   // in the ITF each ready stance has a name of its own
    return [stance, ready ? wordLink(ready) : moreOf(stance, style)];
  });
  return [...moves.map((move) => [move, word(move)]), ...stances].filter(([, more]) => more).map(([{ name }, more]) => ({ name, ...more }));
}

const all = new Map(), numbered = new Map();
for (const style of new Set(forms.map((f) => f.category))) {
  const seen = new Set(), kicks = new Set();
  for (const form of forms.filter((f) => f.category === style)) {
    const poses = lessonPoses(form), items = [], known = new Set(seen);
    poses.forEach((shown, i) => {
      if (i === poses.length - 1) return;   // back to the ready stance
      for (const move of [...stanceOf(shown, style, i), ...movesOf(shown, style, i)]) {
        if (seen.has(move.key)) continue;
        seen.add(move.key);
        if (items.some((item) => item.pose === i + 1 && move.key === move.name && item.key.startsWith('stance:closed'))) items.pop();   // “Closed ready stance A” says it all
        items.push({ ...move, pose: i + 1, kind: kindOf(move.name), href: `/${form.lessonUrl}?pose=${i + 1}#player`, more: moreOf(move, style) });
      }
    });
    if (!items.length) throw new Error(`${form.id}: nothing new, and the pages have no words for that`);
    all.set(form.id, items);
    // On ATA's sheets a known kick with another number is a new kick too: “#3 front kick” in Songahm 2.
    numbered.set(form.id, poses.flatMap(({ pose }, i) => {
      const kick = pose.name.match(/#\d .+/)?.[0];
      if (!kick || kicks.has(kick)) return [];
      kicks.add(kick);
      return known.has(sentence(kick.replace(/^#\d /, ''))) ? [{ name: kick, href: `/${form.lessonUrl}?pose=${i + 1}#player` }] : [];
    }));
  }
}
/** [{ name, also, kind, pose, href, more }], in the order of the form. */
export const newIn = (form) => all.get(form.id);
/** The same by kind, in the order in which a class goes through them. */
export const newByKind = (form) => KINDS.map(([kind]) => [kind, newIn(form).filter((item) => item.kind === kind)]).filter(([, items]) => items.length);
export const newsTitle = (form) => (form.first ? 'The techniques of this form' : 'New in this form');
/** ATA's sheets count a kick with another number as new, our list does not: [before, the kicks with their poses, after], or null. */
export const newNumbers = (form) => (numbered.get(form.id).length ? ['ATA’s sheet also counts the ', numbered.get(form.id), ' as new.'] : null);
/** For the text version: “low block, front kick (ITF: …)”. */
export const newsLine = (form) => {
  const numbers = newNumbers(form), line = newByKind(form).flatMap(([, items]) => items).map(({ name, also }) => name.charAt(0).toLowerCase() + name.slice(1) + (also ? ` (${also})` : '')).join('; ');
  return `${newsTitle(form)}: ${line}.${numbers ? ` ${numbers[0]}${numbers[1].map(({ name }) => name).join(' and the ')}${numbers[2]}` : ''}`;
};
const ORG = { wt: 'WT', itf: 'ITF', ata: 'Songahm' };
export const newsIntro = (form) => (form.first ? `It is the first ${ORG[form.category]} form, so everything in it is new. <span class="on-screen">Each name opens that movement in this lesson.</span>`
  : `These come here for the first time in the ${ORG[form.category]} forms. <span class="on-screen">Each name opens that movement in this lesson.</span>`);
