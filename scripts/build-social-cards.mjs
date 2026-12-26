#!/usr/bin/env node
/* The pictures that messages show for a shared link (og:image): one of 1200 × 630 for every lesson and for the pages in pageCards().
   All other pages keep the general picture (docs/social-preview.md).

   Usage: node scripts/build-social-cards.mjs             make the pictures that are missing or out of date
          node scripts/build-social-cards.mjs --all       make all of them again
          node scripts/build-social-cards.mjs --check     fail if one is out of date (needs no browser)
   Then: node scripts/sync-layout.mjs, which writes the addresses and descriptions into the pages.

   Names, Hangul and styles come from data/forms.json, the counts from the lesson pages, the words from data/glossary.json, the
   colors from styles.css. layout/social-cards.json records for each picture what it was made from and its description. Making
   them needs an installed Chrome with WebGL (set CHROME to its path if it is not found) and Node 22 or later. */
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lessonCount } from './build-companions.mjs';
import { numberName, titleOf } from '../js/lib/form-name.js';
import { createFormMotion } from '../js/animation/form-motion.js';
import * as taegeuk1 from '../js/animation/taegeuk-1-motion.js';
import { solveFighter, stateAt } from '../js/referee/fighter.js';
import { PRESETS, cameraFor, framing, landmarks, project } from '../js/referee/framing.js';
import { sceneOf } from './social-card-scene.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const sha = (data) => createHash('sha256').update(data).digest('hex');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const RECORD = 'layout/social-cards.json';
export const imageFile = (id) => `assets/social/${id}.jpg`;
export const WIDTH = 1200, HEIGHT = 630;
/** Some apps crop the picture: words and figure stay this far away from its border. */
export const MARGIN = 60;

/* ── what stands on each picture ── */
const forms = JSON.parse(read('data/forms.json')).filter((f) => f.lessonUrl);
const thumbnails = JSON.parse(read('data/form-thumbnails.json')).files;
const KIND = { wt: 'WT form', itf: 'ITF pattern', ata: 'ATA form' };

/** "Taegeuk 1 (Il Jang)" is too long for one line at this size: the number stands above, the Korean name below. */
const nameLines = (form) => { const number = numberName(form.id), name = titleOf(form); return number ? [number, name.slice(number.length + 1)] : [name]; };

/* The library's pictures, a little higher than they are, because some feet stand close to the lower border. The copy behind
   fills the strip that this leaves free below. */
const LIBRARY = { x: 430, y: 5.6, scale: HEIGHT / 540 };
const libraryImage = (src) => [LIBRARY.y, 0].map((y) => `<image y="${y}" width="960" height="540" href="/${src}"/>`).join('');

function lessonCard(form) {
  const count = lessonCount(form), pose = thumbnails.find((t) => t.id === form.id).poseName;
  return {
    id: form.id, lines: nameLines(form), hangul: form.koreanName, badge: form.organization, note: `${count.value} ${count.term}`,
    art: `<svg class="library" viewBox="${LIBRARY.x} ${LIBRARY.y} 471.43 540">${libraryImage(form.thumbnail.src.replace(/^\//, ''))}</svg>`,
    uses: [form.thumbnail.src.replace(/^\//, '')],
    alt: `TKDflow: ${titleOf(form)}, ${form.koreanName}, ${KIND[form.category]}, ${count.value} ${count.term}. The lesson’s figure shows the pose “${pose}”.`,
  };
}

const word = (id) => JSON.parse(read('data/glossary.json')).terms.find((t) => t.id === id);
const figure = (form, pose, angle, x, width = 440) => ({ form, pose, angle, x, width });
const arena = (scenario, time, view, zoom, more = {}) => ({ scenario, time, view, zoom, height: 630, ...more });
const wordCard = (t, extra = '') => `<div class="sheet word ${extra}"><b lang="ko">${esc(t.hangul)}</b><span>${esc(t.term)}</span></div>`;

/** The six colors that WT and ITF belts share, as css/belts.css draws them. */
const BELT_FILLS = ['#FFF', '#F9D423', '#2E8B57', '#1A56A0', '#C8102E', '#1B1B1B'];

/* No number that changes (events, forms), no date, and no emblem of an organization. */
const pageCards = () => [
  { id: 'referee', lines: ['Referee', 'practice'], note: 'Watch the exchange. Decide the points.',
    arena: arena('wt-head-kick', 1.5, 'side', 1), alt: 'Referee practice. Watch the exchange. Decide the points. A fighter in blue kicks to the head of a fighter in red in the 3D arena.' },
  { id: 'referee-guide', lines: ['Refereeing', 'sparring'], note: 'A guide: what scores, and who decides',
    arena: arena('wt-trunk-kick', 1.49, 'referee', .93), alt: 'Refereeing sparring. A guide: what scores, and who decides. A fighter in blue kicks to the trunk of a fighter in red in the 3D arena.' },
  { id: 'scoreboard', lines: ['Round timer', '& scoreboard'], note: 'For sparring practice beside the mat',
    arena: arena('wt-turning-trunk', 1.5, 'side', .94, { height: 800, swap: true }), prop: '<div class="board"><span class="blue"><i>Blue</i>4</span><span class="clock">1:24</span><span class="red"><i>Red</i>2</span></div>',
    alt: 'Round timer and scoreboard. For sparring practice beside the mat. A board with the points of Blue and Red and the round clock, above two fighters.' },
  { id: 'events', lines: ['Taekwondo', 'events'], note: 'Find events by date and place',
    figure: figure('taegeuk-4', 1, 40, 600), prop: `<div class="sheet calendar"><i></i><div>${'<b></b>'.repeat(20)}</div></div>`,
    alt: 'Taekwondo events. Find events by date and place. The figure of the lessons beside a calendar page with one day marked.' },
  { id: 'first-tournament', lines: ['Your first', 'tournament'], note: 'What to bring and what to expect',
    figure: figure('taegeuk-1', 0, 20, 590), prop: `<div class="sheet list">${'<p><svg viewBox="0 0 24 24"><path d="M4 12.5l5.5 5.5L20 7"/></svg><i></i></p>'.repeat(4)}</div>`,
    alt: 'Your first tournament. What to bring and what to expect. The figure of the lessons in ready stance beside a checklist.' },
  { id: 'belt-test', lines: ['Get ready for', 'a belt test'], note: 'A checklist for your form',
    figure: figure('taegeuk-1', 0, -25, 590), prop: `<div class="sheet list">${'<p><svg viewBox="0 0 24 24"><path d="M4 12.5l5.5 5.5L20 7"/></svg><i></i></p>'.repeat(4)}</div>`,
    alt: 'Get ready for a belt test. A checklist for your form. The figure of the lessons in ready stance beside a list with checkmarks.' },
  { id: 'practice-plan', lines: ['Practice', 'plan'], note: 'For a test, or just for yourself',
    figure: figure('taegeuk-1', 2, -40, 590), prop: `<div class="sheet calendar"><i></i><div>${'<b></b>'.repeat(16)}</div></div>`,
    alt: 'Practice plan. For a test, or just for yourself. The figure of the lessons punches, beside a calendar page with one day marked.' },
  { id: 'belts', lines: ['Taekwondo', 'belts in order'], note: 'WT, ITF and ATA, white to black',
    figure: figure('taegeuk-1', 0, -25, 590), prop: `<div class="sheet list"><svg viewBox="0 0 96 165" style="display:block;width:100%;height:auto;stroke-linejoin:miter">${BELT_FILLS.map((fill, i) => `<rect x="1.5" y="${1.5 + i * 28}" width="93" height="21" fill="${fill}" stroke="#000" stroke-width="1.5"/>`).join('')}</svg></div>`,
    alt: 'Taekwondo belts in order. WT, ITF and ATA, white to black. The figure of the lessons in ready stance beside six belts: white, yellow, green, blue, red and black.' },
  { id: 'theory', lines: ['Theory', 'questions'], note: 'Practice for your belt test',
    figure: figure('do-san', 0, -25, 590), prop: wordCard({ hangul: '?', term: 'Do-San' }, 'stack'), alt: 'Theory questions. Practice for your belt test. The figure of the lessons in ready stance, beside a stack of cards with a question mark and the name Do-San.' },
  { id: 'first-class', lines: ['Your first', 'class'], note: 'What to wear, ask and expect',
    figure: figure('taegeuk-1', 0, -25, 590), prop: wordCard({ hangul: word('kyeong-rye').hangul, term: word('kyeong-rye').english }),
    alt: `Your first class. What to wear, ask and expect. The figure of the lessons in ready stance, beside a card with the word ${word('kyeong-rye').hangul}, Bow.` },
  { id: 'coming-back', lines: ['Back after', 'years'], note: 'Your old belt, and what is new',
    figure: figure('taegeuk-1', 0, -25, 590), prop: wordCard(word('ba-ro')),
    alt: `Back to taekwondo after years. Your old belt, and what is new. The figure of the lessons in ready stance, beside a card with the word ${word('ba-ro').hangul}, Ba-ro: go back to the ready position.` },
  { id: 'forms', lines: ['Forms', 'library'], note: 'WT, ITF and ATA forms in 3D',
    tiles: ['taegeuk-3', 'koryo', 'joong-gun', 'songahm-3'], alt: 'Forms library. WT, ITF and ATA forms in 3D. Four pictures from the library, each with the figure in another pose.' },
  { id: 'glossary', lines: ['Taekwondo', 'words'], note: 'Korean terms in plain English',
    figure: figure('taegeuk-2', 13, 25, 590), prop: wordCard(word('makgi')), alt: `Taekwondo words. Korean terms in plain English. The figure of the lessons blocks, beside the word ${word('makgi').hangul}, Makgi.` },
  { id: 'words', lines: ['Practice', 'the words'], note: 'Korean taekwondo words, one by one',
    figure: figure('taegeuk-1', 2, -40, 590), prop: wordCard({ hangul: word('jireugi').hangul, term: '?' }, 'stack'), alt: `Practice the words. Korean taekwondo words, one by one. The figure of the lessons punches, beside a card with the word ${word('jireugi').hangul} and a question mark.` },
  { id: 'move-quiz', lines: ['Which move', 'is this?'], note: 'Name blocks, kicks and stances',
    figure: figure('taegeuk-1', 11, -30, 580), prop: wordCard({ hangul: '?', term: 'High block?' }).replace('>', ' style="top: 330px">'), alt: 'Which move is this? Name blocks, kicks and stances. The figure of the lessons blocks high, beside a card with a question mark and the name “High block?”.' },
  { id: 'next-move', lines: ['What', 'comes next?'], note: 'Learn the order of a form',
    figure: figure('taegeuk-1', 1, -30, 580), prop: wordCard({ hangul: '?', term: 'Next move' }, 'stack'), alt: 'What comes next? Learn the order of a form. The figure of the lessons blocks low, beside a stack of cards with a question mark and the words “Next move”.' },
  { id: 'find-the-mistake', lines: ['Find the', 'mistake'], note: 'Two pictures: which has the mistake?',
    figure: figure('taegeuk-1', 18, -40, 580), prop: wordCard({ hangul: '?', term: 'Mistake?' }).replace('>', ' style="top: 330px">'), alt: 'Find the mistake. Two pictures: which has the mistake? The figure of the lessons in a front stance, beside a card with a question mark and the word “Mistake?”.' },
  { id: 'drill', lines: ['Call', 'the moves'], note: 'A drill with a voice, hands free',
    figure: figure('taegeuk-1', 12, -15, 600), prop: wordCard({ hangul: word('ap-chagi').hangul, term: 'Front kick' }).replace('>', ' style="top: 330px">'), alt: `Call the moves. A drill with a voice, hands free. The figure of the lessons does a front kick, beside a card with the words ${word('ap-chagi').hangul}, Front kick.` },
  { id: 'warm-up', lines: ['Warm up'], note: 'Ten easy steps before you practice',
    tiles: ['march', 'arms', 'knees', 'stances'].map((step) => `assets/warm-up/${step}.webp`), alt: 'Warm up. Ten easy steps before you practice. Four steps: march, arm circles, knee lifts, and front stance with a punch.' },
  { id: 'form-draw', lines: ['Draw', 'a form'], note: 'Practice for tournaments and tests',
    figure: figure('koryo', 0, -25, 590), prop: wordCard({ hangul: forms.find((f) => f.id === 'koryo').koreanName, term: 'Koryo' }, 'stack'), alt: `Draw a form. Practice for tournaments and tests. The figure of the lessons in the ready stance of Koryo, beside a stack of cards with the name Koryo (${forms.find((f) => f.id === 'koryo').koreanName}).` },
  { id: 'basics', lines: ['Basic', 'techniques'], note: 'Stances, blocks, punches, kicks',
    figure: figure('taegeuk-3', 27, 45, 725), alt: 'Basic techniques, step by step: stances, blocks, punches and kicks. The figure of the lessons does a low block.' },
  { id: 'start-here', lines: ['Start here'], accent: 'New to taekwondo forms?', note: 'First steps for students and parents',
    figure: figure('taegeuk-1', 0, -20, 725), alt: 'Start here. New to taekwondo forms? First steps for students and parents. The figure of the lessons in ready stance.' },
].map((card) => ({ ...card, alt: `TKDflow: ${card.alt}` }));

export const cards = () => [...forms.map(lessonCard), ...pageCards()];

/* ── how it looks ── */
const color = (name) => { const m = read('styles.css').match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`)); if (!m) throw new Error(`styles.css: no --${name}`); return m[1]; };
/* Sizes are for a chat bubble about 300 px wide, a quarter of the picture: nothing below 40 px. */
const css = () => `
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #E2E8EF; color: #fff; font-family: Inter, sans-serif; }
.art { position: absolute; left: 650px; top: 0; width: 550px; height: 630px; overflow: hidden; }
.art .library { display: block; width: 100%; height: 100%; }
.art.scene { left: 685px; width: 515px; }
.art canvas { position: absolute; top: 0; left: 0; }
.art.scene canvas { width: 1030px; transform: scale(.5); transform-origin: 0 0; }
.shadow { position: absolute; top: 540px; width: 340px; height: 44px; border-radius: 50%; background: radial-gradient(closest-side, rgba(13,27,42,.22), rgba(13,27,42,0)); }
.edge { position: absolute; inset: 0; }
.brand { position: absolute; left: 64px; top: 62px; display: flex; align-items: center; gap: 20px; font-size: 50px; font-weight: 800; letter-spacing: -1.5px; }
.brand b { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 16px; background: ${color('red')}; font: 900 40px/1 'Noto Sans KR'; }
.words { position: absolute; left: 64px; bottom: 62px; width: 640px; }
h1 { font-size: 104px; font-weight: 800; line-height: 1.02; letter-spacing: -3.5px; }
h1.page { font-size: 92px; }
h1.single { font-size: 112px; }
h1 span { display: block; white-space: nowrap; }
.serif { position: relative; margin: 0 13px 0 9px; font-style: normal; }
.serif::before, .serif::after { content: ""; position: absolute; left: calc(50% + 1.75px); width: 42px; margin-left: -21px; height: 15px; background: #fff; }
.serif::before { top: 25px; } .serif::after { bottom: 25px; }
.accent { margin-top: 14px; color: ${color('red-on-dark')}; font: 700 62px/1.15 'Noto Sans KR'; }
.accent span { font: 700 50px/1 Inter; letter-spacing: -1px; }
.accent.latin { font: 700 46px/1.2 Inter; letter-spacing: -1px; }
.note { display: flex; align-items: center; gap: 18px; margin-top: 26px; font-size: 42px; font-weight: 600; line-height: 1.2; letter-spacing: -.8px; }
.note.page { max-width: 580px; text-wrap: balance; }
.note b { padding: 5px 16px 6px; border-radius: 12px; background: ${color('red')}; font-weight: 800; }
.sheet { position: absolute; border-radius: 18px; background: #fff; color: ${color('navy')}; box-shadow: 0 12px 34px rgba(13,27,42,.2); }
.calendar { right: 60px; top: 90px; width: 236px; overflow: hidden; }
.calendar > i { display: block; height: 46px; background: ${color('red')}; }
.calendar div { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 18px; }
.calendar div b { height: 30px; border-radius: 7px; background: ${color('gray-300')}; }
.calendar div b:nth-child(11) { background: ${color('red')}; outline: 5px solid ${color('red')}; }
.list { right: 60px; top: 100px; width: 236px; padding: 20px 22px; }
.list p { display: flex; align-items: center; gap: 14px; padding: 9px 0; }
.list svg { flex: none; width: 44px; height: 44px; fill: none; stroke: ${color('red')}; stroke-width: 4.5; stroke-linecap: round; stroke-linejoin: round; }
.list i { flex: 1; height: 14px; border-radius: 7px; background: ${color('gray-300')}; }
.list p:nth-child(even) i { margin-right: 34px; }
.word { right: 60px; top: 90px; min-width: 236px; padding: 18px 24px 22px; text-align: center; }
.word b { display: block; font: 800 76px/1.25 'Noto Sans KR'; letter-spacing: -2px; white-space: nowrap; }
.word span { font-size: 46px; font-weight: 700; line-height: 1.1; color: ${color('red')}; }
.stack { top: 330px; box-shadow: 0 12px 34px rgba(13,27,42,.2), 14px 14px 0 -2px #fff, 15px 15px 0 -1px ${color('gray-300')}; margin: 0 14px 0 0; }
.board { position: absolute; right: 60px; top: 62px; display: flex; gap: 8px; padding: 8px; border-radius: 18px; background: ${color('navy')}; font-weight: 800; font-variant-numeric: tabular-nums; text-align: center; }
.board span { width: 106px; border-radius: 12px; font-size: 78px; line-height: 1; padding: 6px 0 10px; }
.board i { display: block; font: 700 32px/1.2 Inter; }
.board .clock { width: 172px; align-self: center; font-size: 74px; letter-spacing: -3px; }
.board .blue { background: #1A56A0; } .board .red { background: ${color('red')}; }
.tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%; height: 100%; background: #fff; }
.tiles svg { width: 100%; height: 100%; }`;

/** One of four small pictures: a form of the library, whose figure stands in the middle of a wide picture, or a square picture by its address. */
const tileFile = (tile) => (tile.includes('/') ? tile : `assets/forms/${tile}.webp`);
const tilePicture = (tile) => { const [box, width, height] = tile.includes('/') ? ['0 0 480 480', 480, 480] : ['450 0 420 540', 960, 540]; return `<svg viewBox="${box}" preserveAspectRatio="xMidYMid slice"><image width="${width}" height="${height}" href="/${tileFile(tile)}"/></svg>`; };

function art(card) {
  if (card.art) return `<div class="art">${card.art}</div>`;
  if (card.arena) return `<div class="art scene"><canvas data-arena="${esc(JSON.stringify(card.arena))}" style="height:${card.arena.height * 2}px"></canvas></div>`;
  if (card.tiles) return `<div class="art"><div class="tiles">${card.tiles.map(tilePicture).join('')}</div></div>`;
  const { x, width, ...pose } = card.figure;
  return `<div class="shadow" style="left:${x + width / 2 - 170}px"></div><canvas data-figure="${esc(JSON.stringify(pose))}" style="position:absolute;top:30px;left:${x}px;width:${width}px;height:570px"></canvas>`;
}

/** "Il" (one) looks like the Roman number II in the site's font, whose files have no other I: its I gets the two bars drawn. */
const titleLine = (line) => esc(line).replace(/\bIl\b/, '<i class="serif">I</i>l');

export function cardPage(card) {
  const page = card.badge ? (card.lines.length > 1 ? '' : ' class="single"') : ' class="page"', accent = card.hangul ? `<p class="accent" lang="ko">${esc(card.hangul)}</p>` : card.accent ? `<p class="accent latin">${esc(card.accent)}</p>` : '';
  return `<!DOCTYPE html><html lang="en-US"><head><meta charset="UTF-8"><link rel="stylesheet" href="/css/fonts.css"><style>${css()}</style></head><body>
${art(card)}
<svg class="edge" viewBox="0 0 1200 630"><defs><linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color('navy')}"/><stop offset="1" stop-color="${color('navy-mid')}"/></linearGradient></defs><path d="M0 0H760C690 170 677 420 745 630H0Z" fill="url(#navy)"/></svg>
${card.prop || ''}
<p class="brand"><b lang="ko">道</b>TKDflow</p>
<div class="words"><h1${page}>${card.lines.map((l) => `<span>${titleLine(l)}</span>`).join('')}</h1>${accent}<p class="note${card.badge ? '' : ' page'}">${card.badge ? `<b>${esc(card.badge)}</b>` : ''}${esc(card.note)}</p></div>
<script type="module" src="/scripts/social-card-figure.mjs"></script></body></html>`;
}

/* ── is a picture still what its sources say? ── */
/** The joints of a pose, rounded so that every computer gets the same text. */
const joints = (p) => JSON.stringify([p.pelvis, p.yaw, p.chestYaw, p.arms, p.legs], (_, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v));
function poses(card) {
  if (card.figure) {
    const { form, pose } = card.figure, motion = form === 'taegeuk-1' ? taegeuk1 : createFormMotion(JSON.parse(read(`data/lessons/${form}.json`)));
    return [joints(motion.poseAtIndex(pose))];
  }
  if (card.arena) { const s = sceneOf(card.arena); return ['blue', 'red'].map((side) => joints(solveFighter(stateAt(s.keys[side], card.arena.time)))); }
  return [];
}
/** A hash of all that a picture shows: its page (words, colors, layout), its poses, the character and the library pictures in it. */
export function inputsOf(card) {
  const files = [...(card.uses || []), ...(card.tiles || []).map(tileFile)];
  if (card.figure || card.arena) files.push('assets/animation/avatar-v3.bin', 'assets/animation/avatar-v3.json');
  return sha([cardPage(card), ...poses(card), ...files.map((f) => sha(readFileSync(join(ROOT, f))))].join('\n'));
}
const record = () => (existsSync(join(ROOT, RECORD)) ? JSON.parse(read(RECORD)).cards : {});

/** The edges of the figures in the pixels of the picture. Those that the page draws alone are measured while it is photographed. */
export function figureEdges(card, was) {
  if (card.figure) return was.edges;
  if (card.badge) {
    // docs/form-thumbnails.md: the figure was drawn on 1080 × 1000 and set into the library picture at half that size, at 400, 20.
    const { left, right, top, bottom } = thumbnails.find((t) => t.id === card.id).renderProof.alphaBounds, { x, y, scale } = LIBRARY;
    return { left: 650 + (400 + left / 2 - x) * scale, right: 650 + (400 + (right + 1) / 2 - x) * scale, top: (20 + top / 2 - y) * scale, bottom: (20 + (bottom + 1) / 2 - y) * scale };
  }
  if (!card.arena) return null;
  const points = Object.values(fighterPoints(card)).flat(), of = (i) => points.map((p) => p[i]);
  return { left: Math.min(...of(0)), right: Math.max(...of(0)), top: Math.min(...of(1)), bottom: Math.max(...of(1)) };
}
/** Where head, hands, vest and feet of the two fighters stand in the picture. */
export function fighterPoints({ arena: { time, view, zoom, height, ...scene } }) {
  const s = sceneOf(scene), aspect = 515 / height, { position, target } = cameraFor(framing(s), { ...PRESETS[view], zoom }, aspect);
  return Object.fromEntries(['blue', 'red'].map((side) => [side, landmarks(solveFighter(stateAt(s.keys[side], time))).map((p) => { const [x, y] = project(p, position, target, aspect); return [685 + (x + 1) / 2 * 515, (1 - y) / 2 * height]; })]));
}
const nearest = ({ top, right, bottom }) => Math.min(top, WIDTH - right, HEIGHT - bottom);

/** What is wrong with the pictures, as one sentence each; nothing if all is well. */
export function problems(list = cards(), known = record(), image = (id) => (existsSync(join(ROOT, imageFile(id))) ? readFileSync(join(ROOT, imageFile(id))) : null)) {
  const out = [];
  for (const card of list) {
    const was = known[card.id], bytes = image(card.id);
    if (!was || !bytes) out.push(`${card.id}: no picture yet`);
    else if (was.inputsSha256 !== inputsOf(card)) out.push(`${card.id}: made from older data`);
    else if (was.imageSha256 !== sha(bytes)) out.push(`${card.id}: ${imageFile(card.id)} is not the recorded picture`);
    else if (was.alt !== card.alt) out.push(`${card.id}: the description has changed`);
    else {
      const edges = figureEdges(card, was);
      if (edges && nearest(edges) < MARGIN) out.push(`${card.id}: the figure stands ${Math.floor(nearest(edges))} px from the border, not ${MARGIN}`);
    }
  }
  for (const id of Object.keys(known)) if (!list.some((c) => c.id === id)) out.push(`${id}: recorded, but no card any more (its picture stays, because shared links use it)`);
  return out;
}

/* ── taking the pictures ── */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
/** This folder on this computer only, plus the pages that `pageAt(path)` gives. The site's own preview server hides scripts/ and forbids inline styles. */
export function serve(pageAt) {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), page = pageAt(path);
    if (page) return res.writeHead(200, { 'content-type': TYPES['.html'] }).end(page);
    const file = join(ROOT, path), type = TYPES[extname(file)];
    if (path.includes('..') || path.includes('/.') || !type || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': type }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}
const CHROMES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];

export const chromeProgram = () => CHROMES.find((p) => p && existsSync(p));

/** A Chrome without a window and with an empty profile of its own, spoken to through its DevTools socket. */
export async function openChrome() {
  const program = chromeProgram();
  if (!program) throw new Error('No Chrome found. Set CHROME to the path of the program.');
  const profile = mkdtempSync(join(tmpdir(), 'tkdflow-cards-'));
  let child;
  // Without this an interrupt (Ctrl-C) or an error would leave an invisible Chrome and its profile behind.
  const stop = () => { child?.kill('SIGKILL'); rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 50 }); };
  const interrupted = (_, number) => process.exit(128 + number);
  process.on('exit', stop); for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, interrupted);
  child = spawn(program, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--use-mock-keychain', '--password-store=basic', '--disable-extensions', '--disable-background-networking', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--force-color-profile=srgb', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((done, fail) => {
    let text = ''; child.stderr.on('data', (d) => { text += d; const m = /DevTools listening on (ws:\S+)/.exec(text); if (m) done(m[1]); });
    child.on('exit', () => fail(new Error(`Chrome did not start: ${text.slice(-300)}`)));
  });
  const socket = new WebSocket(address), waiting = new Map(); let last = 0;
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  socket.onmessage = (e) => { const m = JSON.parse(e.data), w = waiting.get(m.id); if (!w) return; waiting.delete(m.id); if (m.error) w.fail(new Error(m.error.message)); else w.done(m.result); };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { waiting.set(++last, { done, fail }); socket.send(JSON.stringify({ id: last, method, params, sessionId })); });
  const close = async () => { const gone = new Promise((done) => child.on('exit', done)); await send('Browser.close').catch(() => {}); await gone; stop(); process.off('exit', stop); for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.off(signal, interrupted); };
  return { send, close };
}

async function photograph(chrome, url) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => chrome.send(method, params, sessionId);
  let edges;
  try {
    await page('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    await page('Page.navigate', { url });
    for (let tries = 0; ; tries++) {
      const { result } = await page('Runtime.evaluate', { expression: 'document.readyState === "complete" && document.body ? { ...document.body.dataset } : {}', returnByValue: true });
      if (result.value?.error) throw new Error(result.value.error);
      if (result.value?.ready) { edges = result.value.edges && JSON.parse(result.value.edges); break; }
      if (tries > 300) throw new Error(`${url}: not ready after 30 seconds`);
      await new Promise((done) => setTimeout(done, 100));
    }
    // JPEG: the shaded figure and the soft background make a PNG four times as large.
    const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    return { bytes: Buffer.from(data, 'base64'), edges };
  } finally { await chrome.send('Target.closeTarget', { targetId }); }
}

async function build(all) {
  const list = cards(), known = record(), wrong = new Set(problems(list, known).map((p) => p.split(':')[0]));
  const todo = list.filter((c) => all || wrong.has(c.id));
  if (todo.length) {
    mkdirSync(join(ROOT, 'assets/social'), { recursive: true });
    const cardAt = (path) => { const card = list.find((c) => `/card/${c.id}` === path); return card && cardPage(card); };
    const server = await serve(cardAt), chrome = await openChrome();
    try {
      for (const card of todo) {
        const { bytes, edges } = await photograph(chrome, `http://127.0.0.1:${server.address().port}/card/${card.id}`);
        writeFileSync(join(ROOT, imageFile(card.id)), bytes);
        known[card.id] = { alt: card.alt, inputsSha256: inputsOf(card), imageSha256: sha(bytes), edges };
        console.log(`${imageFile(card.id)}  ${Math.round(bytes.length / 1024)} KB`);
      }
    } finally { await chrome.close(); server.close(); }
  }
  const note = 'Written by scripts/build-social-cards.mjs: do not edit. What each link preview picture shows (og:image:alt), what it was made from, the picture itself, and the edges of a figure drawn for it.';
  writeFileSync(join(ROOT, RECORD), `${JSON.stringify({ note, cards: Object.fromEntries(list.map((c) => [c.id, known[c.id]])) }, null, 1)}\n`);
  for (const problem of problems(list)) console.error(problem);
  console.log(todo.length ? 'Look at every new picture, then run: node scripts/sync-layout.mjs' : 'Nothing to do.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const wrong = problems();
    if (wrong.length) { console.error(`Link preview pictures out of date:\n${wrong.join('\n')}\nRun: node scripts/build-social-cards.mjs`); process.exit(1); }
    console.log('Link preview pictures are up to date.');
  } else await build(process.argv.includes('--all'));
}
