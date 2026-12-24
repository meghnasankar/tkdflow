/* Lets the visitor's own device read a Korean word aloud. TKDflow has no recordings of the words, but most phones and computers have a Korean
   voice, and a page can ask it to read. Only a voice that the browser lists as part of the device is used: with the others the browser sends
   the words to a company. Without such a voice there are no buttons.
   A page asks onKoreanVoice() and then puts hearButton() beside its words. “Call the moves” (js/pages/drill.js) has English words read too, by the
   same rule: only by a voice of the device. */
import { h } from './dom.js';
import { icon } from './icons.js';

const synth = () => globalThis.speechSynthesis;

/* ── What is read ── */
/** Some words are written with a letter's name or a figure in them. Not every voice reads “ㄴ자서기” or “3보맞서기” the way a class says it, so the voice gets them written out. */
const LETTERS = { ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷', ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗' };
const FIGURES = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const number = (n) => (n < 1 || n > 99 ? String(n) : `${n > 19 ? FIGURES[Math.floor(n / 10)] : ''}${n > 9 ? '십' : ''}${FIGURES[n % 10]}`);
export const reading = (hangul) => hangul.replace(/[ㄱ-ㅎ]/g, (letter) => LETTERS[letter] || letter).replace(/\d+/g, (n) => number(Number(n)));

/* ── Who reads ── */
/** Android writes “ko_KR”, some of its makers “kor”; “kok” is another language. */
const isKorean = (voice) => /^ko(r)?([-_]|$)/i.test(voice.lang || '');
/** Apple's better voices, which a visitor has to download, say so in their name or address. Its Eloquence voices (Eddy, Grandma …) sound like a robot. */
const ROBOTS = /eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
function rank(voice) {
  const called = `${voice.name} ${voice.voiceURI}`;
  return (ROBOTS.test(called) ? -10 : 0) + (/premium/i.test(called) ? 4 : /enhanced/i.test(called) ? 3 : 0) + (voice.default ? 1 : 0);
}
/** The best Korean voice that lives on the device, or null. */
export function koreanVoice(voices) {
  return [...(voices || [])].filter((v) => v.localService === true && isKorean(v)).sort((a, b) => rank(b) - rank(a))[0] || null;
}
/** Apple lists its joke voices among the English ones: bells, bubbles, a robot. */
const JOKES = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|kathy|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
const rankEnglish = (voice) => rank(voice) + (JOKES.test(voice.name) ? -20 : 0) + (/^en[-_]US/i.test(voice.lang) ? 2 : 0) + (/samantha/i.test(voice.name) ? 1 : 0);
/** The best English voice that lives on the device, or null. */
export function englishVoice(voices) {
  return [...(voices || [])].filter((v) => v.localService === true && /^en([-_]|$)/i.test(v.lang || '')).sort((a, b) => rankEnglish(b) - rankEnglish(a))[0] || null;
}
const VOICES = { ko: koreanVoice, en: englishVoice };
/** Whether the device can read this language (“ko”, “en”) right now. */
export const hasVoice = (lang) => Boolean(VOICES[lang](voices()));
function voices(from = synth()) { try { return [...(from?.getVoices() || [])]; } catch { return []; } }

const LOOKS = [0, 100, 300, 700, 1500, 3000];
/** Tells whether there is a Korean voice (or one for another language of VOICES), as soon as that is known, and once more if one turns up later.
    Browsers list their voices late, some without saying so: the page looks a few times. */
export function onKoreanVoice(tell, lang = 'ko') {
  const speaker = synth();
  let told;
  const look = (last) => {
    const all = voices(speaker), found = Boolean(VOICES[lang](all));
    if (told === true || told === found || (!all.length && !last)) return;
    told = found; tell(found);
  };
  if (!speaker) { tell(false); return; }
  LOOKS.forEach((ms, i) => setTimeout(() => look(i === LOOKS.length - 1), ms));
  try { speaker.addEventListener?.('voiceschanged', () => look(false)); } catch { /* it has looked a few times by then */ }
}

/* ── Reading ── */
/** Milliseconds between a word that was cut off and the next one. */
const GAP = 100;
/** What is being read. It holds on to the utterance: Chrome forgets to say that one has ended when nothing refers to it. */
let now = null;
const leaving = () => { if (document.visibilityState === 'hidden') hush(); };

/** Only if it speaks: in some browsers a needless cancel() costs the word that is asked for next. */
function quiet() { try { if (synth().speaking || synth().pending) synth().cancel(); } catch { /* nothing to stop */ } }
function finish(run, how) {
  if (now !== run) return;
  now = null; clearTimeout(run.timer);
  removeEventListener('pagehide', hush); document.removeEventListener('visibilitychange', leaving);
  quiet(); run.onEnd(how, run.at);
}
/** Stops the voice. */
export function hush() { if (now) finish(now, 'stopped'); }

/** Reads the words one after the other: Hangul, or { text, lang: 'en', rate } for an English one. onWord gets the place of each as it begins, onEnd “done”, “stopped” or “failed”, and the place of the last word that was asked for. */
export function say(words, { rate, onWord, onEnd }) {
  const cut = Boolean(now);
  hush();
  const run = { onEnd, timer: 0, utterance: null, at: 0 };
  now = run;
  addEventListener('pagehide', hush); document.addEventListener('visibilitychange', leaving);
  const read = (i, again) => {
    run.at = i;
    const word = typeof words[i] === 'string' ? { text: reading(words[i]), lang: 'ko' } : words[i], text = word.text, voice = VOICES[word.lang](voices());
    if (!voice) { finish(run, 'failed'); return; }   // never without one: the browser would choose, and could choose one that is not on the device
    const utterance = new globalThis.SpeechSynthesisUtterance(text), mine = () => now === run && run.utterance === utterance;
    let begun = false;
    const wait = (ms, then) => { clearTimeout(run.timer); run.timer = setTimeout(() => { if (mine()) then(); }, ms); };
    const next = () => { run.utterance = null; if (i + 1 < words.length) begin(i + 1); else finish(run, 'done'); };
    utterance.voice = voice; utterance.lang = word.lang === 'ko' ? 'ko-KR' : voice.lang.replace('_', '-'); utterance.rate = word.rate || rate;
    // Some browsers never say that a word has ended. It can't take longer than this: 0.4 seconds for a Korean syllable, 0.1 for an English letter.
    // A word that was stopped before it began can begin all the same. It is not wanted any more.
    utterance.onstart = () => {
      if (!mine()) { if (!now) quiet(); return; }
      begun = true; wait((1500 + (word.lang === 'ko' ? 400 : 100) * text.length) / (word.rate || rate), () => { run.utterance = null; quiet(); next(); }); onWord?.(i);
    };
    // A word that “ends” without a start was not read. It is asked for once more.
    utterance.onend = () => { if (!mine()) return; if (begun) next(); else if (again) finish(run, 'failed'); else begin(i, true); };
    utterance.onerror = () => { if (mine()) finish(run, 'failed'); };
    run.utterance = utterance;
    wait(2000, () => finish(run, 'failed'));
    if (synth().paused) synth().resume();
    synth().speak(utterance);
  };
  const begin = (i, again) => { try { read(i, again); } catch { finish(run, 'failed'); } };
  // At once: Safari speaks only if the press itself asks for it. After its first word it no longer minds, and it needs a moment when a word was cut off:
  // it told the late “end” of that one to the next, and the button went back while the next was being read.
  if (cut) run.timer = setTimeout(() => { if (now === run) begin(0); }, GAP); else begin(0);
}

/* ── The button ── */
/** 1 is the voice's own pace. Apple's Korean voice hardly changes between 0.7 and 0.6, so the slow one is well below that. */
const PACE = 0.85, SLOW = 0.5;
let heard = null;   // the last button that was heard to its end, if the next press on it is the slow one
let failed = null;   // the line about a voice that did not start: one at a time, and it goes with the next press on any word

/** A button that reads one word, or several in order. A second press reads it slowly, a press while it speaks stops it. `name` is what is heard
    (“Ap-chagi”); `text` is what stands on the button beside the sign, if anything. The name does not change while it speaks: a screen reader
    would talk over the voice. */
export function hearButton(words, { name, text, onWord, onEnd } = {}) {
  const list = [].concat(words), button = h('button', { type: 'button', class: `hear${text ? ' hear-text' : ''}`, 'aria-label': text ? null : `Hear ${name}` }, icon('speaker'), text);
  let speaking = false, pressed = -Infinity;
  button.addEventListener('click', (e) => {
    // The second tap of a double tap would stop the word before it is heard. Keys (detail 0) don't press twice by accident.
    if (e.detail && performance.now() - pressed < 400) return;
    pressed = performance.now();
    if (speaking) { hush(); return; }
    const slow = heard === button; heard = null;
    failed?.remove(); failed = null;
    say(list, { rate: slow ? SLOW : PACE, onWord, onEnd(how) {
      speaking = false; button.classList.remove('is-saying');
      heard = how === 'done' && !slow ? button : null;
      if (how === 'failed') { failed = h('span', { class: 'hear-failed', role: 'alert' }, 'The voice did not start. Try again.'); button.after(failed); }
      onEnd?.(how);
    } });
    if (now) { speaking = true; button.classList.add('is-saying'); }
  });
  return button;
}
