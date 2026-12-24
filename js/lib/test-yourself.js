/* "Test yourself" on the text version of a lesson: hides the poses until the student asks for them, so that they find out where memory
   fails. No score. The marks and the state of the test stay in this tab (sessionStorage) and are never sent. */
import { h } from './dom.js';
import { offerPlan } from './plan-marks.js';
import { placeName } from './place-words.js';

const TOP = 80;   // the sticky header (69px) and a little air

/** The next pose that is still hidden, counting on from `last` and starting again at the front; 0 when all are shown. */
export function nextHidden(count, shown, last) {
  for (let i = 0; i < count; i++) {
    const n = ((last + i) % count) + 1;
    if (!shown.has(n)) return n;
  }
  return 0;
}

/** What an earlier page view left behind, with everything unusable dropped. */
export function parseSaved(text, count) {
  let saved = null;
  try { saved = JSON.parse(text); } catch { /* treated as nothing saved */ }
  const numbers = (list) => new Set(Array.isArray(list) ? list.filter((n) => Number.isInteger(n) && n >= 1 && n <= count) : []);
  return {
    on: saved?.on === true, hide: saved?.hide === 'names' ? 'names' : 'all',
    shown: numbers(saved?.shown), unsure: numbers(saved?.unsure), last: [...numbers([saved?.last])][0] || 0,
  };
}

/** How far to scroll so that the pose, and the row after it if it fits, stands between the header and the bar. */
export function scrollNeeded(pose, after, floor) {
  let by = Math.max(0, Math.max(pose.bottom, after ? after.bottom : 0) + 8 - floor);
  if (pose.top - by < TOP) by = pose.top - TOP;
  return Math.round(by);
}

/** What to line up when the student is asked for a pose: the pose before it at the top if both fit into `room`, else the end of the
    pose at the bar, or its start if it is higher than the room. */
export function lineUp(before, pose, room) {
  if (pose.bottom - before.top <= room) return ['before', 'start'];
  return ['pose', pose.bottom - pose.top <= room ? 'end' : 'start'];
}

/** The labels as the test shows them: “Movement 14 (kick)” would tell the answer, so it becomes “Movement 14 (1 of 2)”. */
export function testLabels(labels) {
  const bases = labels.map((text) => text.replace(/ \([^)]+\)$/, ''));
  return labels.map((text, i) => (bases[i] === text ? text : `${bases[i]} (${i - bases.indexOf(bases[i]) + 1} of ${bases.filter((base) => base === bases[i]).length})`));
}

/** The sheet to fill in (css/companion.css): how many lines stand below each other, and in how many columns; and, where only the names are asked for
 *  and each pose has its instruction too, how many poses go on a sheet, so that none is left with a few of them. Letters that a reader has
 *  enlarged stay large on paper: then all poses stand below each other, with whole words, on as many sheets as they need. */
export function testSheet(count, letters = 16) {
  if (letters >= 19) return { large: true, long: false, lines: 20, perSheet: Infinity };
  const long = count > 25;
  return { large: false, long, lines: long ? Math.ceil(count / 2) : count, perSheet: Math.ceil(count / Math.ceil(count / 20)) };
}

const $ = (id) => document.getElementById(id);

export function setUpTest(toggle) {
  const main = toggle.closest('.cp-main'), list = main.querySelector('.cp-poses');
  const panel = $('cp-test'), bar = $('cp-bar'), next = $('cp-next'), toList = $('cp-to-list'), result = $('cp-result'), status = $('cp-status');
  const hint = $('cp-hint'), paper = $('cp-paper');
  const heroPrint = document.querySelector('.cp-actions [data-print]'), printLabel = heroPrint.textContent;
  const key = `tkdflow.test-yourself.${toggle.dataset.testYourself}`;
  const rows = [...list.querySelectorAll('li[id]')];
  const count = rows.length, choices = panel.querySelectorAll('input');

  let text = null;
  try { text = sessionStorage.getItem(key); } catch { /* storage refused: the test works, but only until the page is left */ }
  const state = parseSaved(text, count);
  // Coming back from the lesson goes on with the test, also by the lesson's own link to this page. A page opened anew from
  // elsewhere starts with everything to read, and keeps the marks.
  const type = globalThis.performance?.getEntriesByType?.('navigation')[0]?.type, returned = type === 'reload' || type === 'back_forward';
  const lesson = location.origin + rows[0].querySelector('.cp-head a').getAttribute('href').split('?')[0];
  const byLink = !returned && document.referrer.split(/[?#]/)[0] === lesson;
  // The lesson's link "Test yourself" ends in #test: it opens the page with every pose hidden, or goes on with a test that is not
  // finished. After a reload or Back the page is as it was left, so a stopped test stays stopped.
  const asked = !returned && location.hash === '#test', fresh = asked && !(state.on && nextHidden(count, state.shown, 0));
  if (!returned && !byLink && !asked) state.on = false;
  if (fresh) Object.assign(state, { on: true, last: 0, shown: new Set() });

  const toPlan = offerPlan(toggle.dataset.testYourself, { panel, result });

  let hinted = 0;   // the hidden pose whose picture is shown as a hint
  let kept = true;
  const save = () => {
    try { sessionStorage.setItem(key, JSON.stringify({ ...state, shown: [...state.shown], unsure: [...state.unsure] })); kept = true; } catch { kept = false; }
  };
  const row = (n) => rows[n - 1];
  const part = (n, name) => row(n).querySelector(`.cp-${name}`);
  const words = (n, name) => part(n, name)?.textContent || '';
  const labels = rows.map((li) => li.querySelector('.cp-head a').textContent), hidden = testLabels(labels);
  /** What the student reads of a pose: its real label only once it is shown. */
  const label = (n) => (!state.on || state.shown.has(n) ? labels : hidden)[n - 1];
  /** The same in a sentence, while the pose is still hidden: “movement 14 (1 of 2)”, “the ready position”. */
  const spoken = (n) => placeName(/^Movement/.test(hidden[n - 1]) ? hidden[n - 1] : null, n - 1);

  /* The button of a row stays in place when its pose is shown, so the focus stays too. */
  function addControls(n) {
    row(n).prepend(h('button', { type: 'button', class: 'cp-pose-btn' },
      h('span', { class: 'cp-pose-n', text: hidden[n - 1] })));
    row(n).append(h('p', { class: 'cp-row-actions' },
      h('button', { type: 'button', class: 'cp-mark', 'aria-label': `Not sure about ${spoken(n)}`, text: 'Not sure' })));
  }

  /* Everything hidden gets the hidden attribute: nobody finds it, with eyes, a screen reader or the search of the browser. */
  function paintRow(n) {
    const { on } = state, shown = !on || state.shown.has(n), rest = shown || state.hide === 'names';
    const button = part(n, 'pose-btn'), actions = part(n, 'row-actions');
    row(n).querySelector('.cp-head a').hidden = on;
    part(n, 'head').hidden = !shown;
    part(n, 'fig').hidden = !rest && n !== hinted;
    part(n, 'say').hidden = !rest;
    part(n, 'meta').hidden = !rest || (on && !part(n, 'turn') && !part(n, 'kihap'));
    if (!button) return;
    button.hidden = !on;
    actions.hidden = !on || !shown;
    button.setAttribute('aria-expanded', String(shown));
    part(n, 'mark').setAttribute('aria-pressed', String(state.unsure.has(n)));
  }

  function layOutSheet() {
    const sheet = testSheet(count, parseFloat(globalThis.getComputedStyle?.(document.documentElement).fontSize) || 16);
    list.classList.toggle('is-long', sheet.long);
    list.classList.toggle('is-large', sheet.large);
    list.style.setProperty('--lines', String(sheet.lines));
    const name = document.querySelector('.cp-hero h1').childNodes[0].textContent.trim(), sheets = Math.ceil(count / sheet.perSheet);
    rows.forEach((li, i) => {
      const begins = i > 0 && i % sheet.perSheet === 0;
      li.classList.toggle('begins-sheet', begins);
      if (begins) li.dataset.sheet = `${name} · Sheet ${i / sheet.perSheet + 1} of ${sheets}`; else delete li.dataset.sheet;
    });
  }

  function paint() {
    save();
    layOutSheet();
    const { on, unsure } = state, n = nextHidden(count, state.shown, state.last), marked = [...unsure].sort((a, b) => a - b);
    if (hinted !== n) hinted = 0;
    if (on && !part(1, 'pose-btn')) rows.forEach((_, i) => addControls(i + 1));
    main.classList.toggle('is-test', on);
    main.classList.toggle('hides-all', on && state.hide === 'all');
    rows.forEach((li, i) => { paintRow(i + 1); li.classList.toggle('is-next', on && i + 1 === n); });
    toggle.textContent = on ? 'Stop the test' : 'Test yourself';
    heroPrint.textContent = on ? 'Print the test sheet' : printLabel;
    panel.hidden = bar.hidden = !on;
    paper.hidden = on;   // the test sheet has no pictures
    $('cp-note-link').hidden = on;   // no pose has its link during the test
    choices.forEach((c) => { c.checked = c.value === state.hide; });
    // A pose that does not follow the last one is out of sight: the button first goes there, so that the student sees the question before the answer.
    if (n) {
      // On a narrow phone three buttons share one row: there the word “movement” is only heard (css/companion.css).
      const [, movement, rest] = /^(movements? )?(.*)$/.exec(n === 1 ? 'the start' : n === count ? 'the end' : spoken(n));
      next.replaceChildren(`${n === state.last + 1 ? 'Show' : 'Go to'} `, movement ? h('span', { class: 'cp-word', text: movement }) : '', rest);
    } else next.textContent = unsure.size ? 'See your list' : 'Finish';
    // With only the names hidden every picture is there already.
    hint.hidden = !n || state.hide === 'names';
    hint.setAttribute('aria-pressed', String(!!n && n === hinted));
    if (on && n) part(n, 'fig').querySelector('img').loading = 'eager';   // the next answer is there when it is asked for
    toList.textContent = `Your list: ${unsure.size}`; toList.disabled = !unsure.size;   // an empty list is no place to go: it would look like an answer

    result.hidden = !on && !unsure.size;
    $('cp-result-text').textContent = (on && !n ? 'You have seen every movement. ' : '') + (unsure.size
      ? `Each link opens the lesson, paused at that movement. ${kept ? 'The marks stay in this browser and are gone when you close this tab.' : 'This browser does not let the site store the marks: they are gone when you leave this page.'}`
      : 'You have not marked a movement. When you see one and did not know it, press “Not sure” under it.');
    $('cp-unsure').replaceChildren(...marked.map((m) => h('li', {},
      h('a', { href: row(m).querySelector('.cp-head a').getAttribute('href'), text: label(m) }),
      !on || state.shown.has(m) ? ` · ${words(m, 'name')}` : null)));
    $('cp-again').hidden = $('cp-clear').hidden = !unsure.size;
    $('cp-restart').hidden = $('cp-stop').hidden = !on;
    toPlan(marked.map((m) => Number(/\d+/.exec(labels[m - 1]))).filter(Boolean), on && !n);   // the ready position has no number
  }

  function goTo(el, scrollTo = el) {
    el.focus({ preventScroll: true });
    scrollTo.scrollIntoView({ block: 'start' });
  }

  function bringIntoView(n) {
    const floor = Math.min(window.innerHeight, bar.getBoundingClientRect().top);
    const by = scrollNeeded(row(n).getBoundingClientRect(), rows[n]?.getBoundingClientRect(), floor);
    if (by) window.scrollBy(0, by);
  }

  /* Makes this hidden pose the next one and brings it into view, with the pose before it: that is where the student comes from. */
  function ask(n, behavior = 'auto') {
    state.last = n - 1;
    paint();
    const before = row(Math.max(1, n - 1)), below = bar.getBoundingClientRect().height + 8;
    const [which, block] = lineUp(before.getBoundingClientRect(), row(n).getBoundingClientRect(), window.innerHeight - TOP - below);
    row(n).style.scrollMarginBottom = `${below}px`;   // large letters give the bar two lines
    (which === 'before' ? before : row(n)).scrollIntoView({ block, behavior });
  }

  function show(n) {
    state.shown.add(n);
    state.last = n;
    paint();
    const rest = state.hide === 'all' ? [words(n, 'turn').replace(/^\W+/, ''), words(n, 'kihap')].filter(Boolean).map((t) => ` ${t}.`).join('') + ` ${words(n, 'say')}` : '';
    status.textContent = `${labels[n - 1]}: ${words(n, 'name')}.${rest}`;
    bringIntoView(n);
  }

  /* The picture of the next pose, without its words. A second press takes it away. */
  function showHint() {
    const n = nextHidden(count, state.shown, state.last);
    hinted = hinted === n ? 0 : n;
    status.textContent = hinted ? `The picture is shown: ${spoken(n)}.` : '';
    paint();
    if (hinted) bringIntoView(n);
  }

  function hideAgain(n) {
    state.shown.delete(n);
    state.last = n - 1;
    status.textContent = '';
    paint();
  }

  /* Hides these poses and goes to the first of them. */
  function begin(hidden) {
    state.on = true;
    state.last = 0;
    state.shown = new Set(rows.map((_, i) => i + 1).filter((n) => !hidden(n)));
    status.textContent = '';
    paint();
  }
  function beginAtFirst(hidden) {
    begin(hidden);
    const n = nextHidden(count, state.shown, 0);
    part(n, 'pose-btn').focus({ preventScroll: true });
    ask(n);
  }
  function stop() {
    state.on = false;
    status.textContent = '';
    paint();
    goTo(toggle, toggle.parentNode);
  }

  toggle.addEventListener('click', () => { if (state.on) return stop(); begin(() => true); toggle.parentNode.scrollIntoView({ block: 'start' }); });
  choices.forEach((c) => c.addEventListener('change', () => { state.hide = c.value; paint(); }));
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!state.on || !li) return;
    const n = rows.indexOf(li) + 1;
    if (e.target.closest('.cp-mark')) {
      if (!state.unsure.delete(n)) state.unsure.add(n);
      paint();
    } else if (!state.shown.has(n)) show(n);
    else if (e.target.closest('.cp-pose-btn')) hideAgain(n);
  });
  next.addEventListener('click', () => {
    const n = nextHidden(count, state.shown, state.last);
    if (!n) goTo($('cp-result-title'));
    else if (n === state.last + 1) show(n);
    else {
      ask(n);
      status.textContent = `Next is ${spoken(n)}.${state.shown.has(n - 1) ? ` Before it: ${words(n - 1, 'name')}.` : ''}`;
    }
  });
  hint.addEventListener('click', showHint);
  toList.addEventListener('click', () => goTo($('cp-result-title')));
  $('cp-again').addEventListener('click', () => beginAtFirst((n) => state.unsure.has(n)));
  $('cp-restart').addEventListener('click', () => beginAtFirst(() => true));
  $('cp-stop').addEventListener('click', stop);
  $('cp-clear').addEventListener('click', () => {
    state.unsure.clear();
    paint();
    if (state.on) goTo($('cp-result-title')); else goTo(toggle, toggle.parentNode);
  });

  toggle.hidden = false;
  layOutSheet();
  if (state.on || state.unsure.size) paint();
  // The browser goes to #test only after this script, and would take the page and the focus away from the place chosen here.
  if (asked) history.replaceState(history.state, '', location.pathname + location.search);
  if (fresh) {   // from the heading on: what to do in the test comes before its first question
    toggle.focus({ preventScroll: true });
    toggle.parentNode.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else if (state.on && (byLink || asked)) {   // the browser starts such a page at the top; after a reload or Back it finds the place itself
    const n = nextHidden(count, state.shown, state.last);
    (n ? part(n, 'pose-btn') : $('cp-result-title')).focus({ preventScroll: true });
    if (n) ask(n, 'instant'); else $('cp-result-title').scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}
