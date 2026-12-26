/* A practice that was put together on /practice.html leads through the pages of its steps: a line under the header says which step this is and has the link to
   the next one, and where an exercise ends, the same link stands there too. This small file runs while the page is still being read, so that nothing is pushed
   down later. Without a practice of today it does nothing. js/lib/today.js makes the practice; on /practice.html itself this file only shows the part of the page
   that needs JavaScript, with the words that decide how high its lines are. scripts/sync-layout.mjs writes it into the pages that can be a step, and there what those
   words need: how many parts each form has (data-parts), and the sentence about a belt whose form has no lesson (data-belts). */
(() => {
  const KEY = 'tkdflow.today.v1', LIST = '/practice.html#pr-today', PAGE = /^\/[a-z\d-]+\.html(?:[?#][\w=&#.-]*)?$/;
  const script = document.currentScript, own = document.getElementById('pr-today');
  const today = () => { const now = new Date(); return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };
  if (own) {   // what is kept is drawn by js/pages/practice.js; its room is there from the beginning
    const show = (id) => { document.getElementById(id).hidden = false; }, entry = (list, id) => list.split('|').find((one) => one.startsWith(`${id}=`))?.slice(id.length + 1) || '';
    try {
      const has = (key) => Boolean(localStorage.getItem(key)), link = new URLSearchParams(location.search), asked = ['form', 'minutes', 'kicks'].some((key) => link.has(key)), plan = has('tkdflow.practicePlan.v1');
      let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY)); } catch { /* not readable: there is none */ }
      const known = kept && typeof kept.form === 'string', open = kept && kept.steps && kept.day === today(), begun = kept && (kept.steps ? kept.at > 0 || kept.steps.some((step) => step.done || step.opened) : kept.begun);
      if (link.get('form') || has('tkdflow.myBelt.v1') || (known ? kept.form : has('tkdflow.learning.browser.v1'))) show('pt-part-field');   // then a form is chosen already
      if (link.get('kicks') === 'no' || (known && kept.kicks === false)) document.getElementById('pt-start').classList.add('is-without');
      if (open && !asked) own.classList.add('has-open');
      else {
        if (plan) show('pt-plan');
        const still = asked && open, before = !asked && known && begun && kept.day !== today() && !plan;
        if (still || before) { show('pt-last'); document.getElementById('pt-last-say').textContent = `${still ? 'Still open' : 'Last time'}: ${kept.about}, ${kept.minutes}\u00a0minutes.`; }   // the words too: how many lines they take depends on the screen
        if (!asked && kept?.part > 0) {
          const parts = Number(entry(script.dataset.parts, kept.form));
          show('pt-last-next'); document.getElementById('pt-last').classList.add('has-next'); document.getElementById('pt-last-next').textContent = `Next: ${kept.part < parts ? `part\u00a0${kept.part + 1}` : 'the whole form'}`;
        }
        const belt = link.get('form') ? null : JSON.parse(localStorage.getItem('tkdflow.myBelt.v1'));
        if (belt && !belt.form) document.getElementById('pt-form-say').textContent = entry(script.dataset.belts, belt.belt);
      }
    } catch { /* no storage: there is only the choice */ }
    own.hidden = false; return;
  }

  const usable = ({ name, minutes, href }) => typeof name === 'string' && Number.isInteger(minutes) && PAGE.test(href);
  const place = () => location.pathname + location.search + location.hash;
  let live = false;   // was there still something to do since this page was opened? A practice that was over by then has no line and no way on any more, but its last step has
  function read() {
    try {
      const all = JSON.parse(localStorage.getItem(KEY));
      if (all.v !== 1 || all.day !== today() || all.left || !all.steps.length || !all.steps.every(usable)) return null;
      if (!all.steps.every((step) => step.done) || all.steps[all.steps.length - 1].href === place()) live = true;
      return live ? all : null;
    } catch { return null; }
  }
  const save = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* it stays as it was */ } };

  /** The step that this page is; it stays that, whatever another tab opens. Two steps can have the same page: then the open one counts, or the one next to it,
      because “Back” and “Forward” of the browser go one step each. */
  let mine = -1, address = '';
  function stepHere({ steps, at }) {
    if (steps[mine]?.href === address) return mine;
    const full = place(), file = (href) => href.split(/[?#]/)[0], far = (i) => Math.abs(i - (Number.isInteger(at) ? at : 0));
    for (const fits of [(step) => step.href === full, (step) => file(step.href) === location.pathname]) {
      const some = steps.map((step, i) => i).filter((i) => fits(steps[i])).sort((a, b) => far(a) - far(b) || steps[a].done - steps[b].done || a - b);
      if (some.length) { [mine] = some; address = steps[mine].href; return mine; }
    }
    return -1;
  }
  /** The first step after this one that is not done; -1 after the last one. */
  const after = ({ steps }, here) => steps.findIndex((step, i) => i > here && !step.done);

  const make = (tag, name, ...inside) => { const el = document.createElement(tag); el.className = name; el.append(...inside); return el; };
  function done(goOn) {
    const all = read(), here = all ? stepHere(all) : -1;
    if (here < 0) return;
    const next = after(all, here);
    all.steps[here].done = true;
    if (goOn && next >= 0) all.at = next;
    save(all);
  }
  /** A link to the next step. Whoever follows it has done this one. */
  function lead(link, all, here) {
    const next = after(all, here);
    link.setAttribute('href', next < 0 ? LIST : all.steps[next].href);
    link.onclick = () => done(true);
    return next < 0 ? 'Finish' : all.steps[next].name;
  }

  let line = null, end = null;
  /** Only a page that is opened says so in what is kept. In answer to a change nothing is written: two tabs would wake each other without end. */
  function draw(opened = false) {
    const all = read(), here = all ? stepHere(all) : -1;
    line?.remove(); line = null;
    if (here < 0) return;
    if (opened && (all.at !== here || !all.steps[here].opened)) { all.at = here; all.steps[here].opened = true; save(all); }
    const { name, minutes, href } = all.steps[here], length = new URLSearchParams(location.search).get('length'), next = make('a', 'today-go'), to = lead(next, all, here), last = to === 'Finish', leave = make('button', 'today-leave', 'Leave');
    next.append(last ? to : make('span', '', 'Next'), last ? '' : make('span', 'sr-only', ` step: ${to}`));
    leave.type = 'button'; leave.append(make('span', 'sr-only', ' the practice'));
    leave.onclick = () => { const now = read(); if (now) save({ ...now, left: true }); draw(); fill(); document.getElementById('main')?.focus({ preventScroll: true }); };
    // Whoever takes the long warm-up instead of the short one is not told the minutes of the short one.
    const time = length && !href.includes(`length=${length}`) ? (/[?]$/.test(name) ? ' ' : '. ') : `${/[?]$/.test(name) ? '' : ','} ${minutes}\u00a0${minutes === 1 ? 'minute' : 'minutes'}. `;
    const words = make('p', 'today-words', make('span', '', `Step ${here + 1} of ${all.steps.length}: ${name}${time}`), make('span', 'today-then', last ? 'This is the last step.' : `Next: ${to}${/[?.!]$/.test(to) ? '' : '.'}`));
    // Only at the address of the step itself its page folds the choice away and needs less room (css/next-move.css, css/drill.css).
    line = make('nav', `today-line${href === location.pathname + location.search ? ' is-step' : ''}`, make('div', 'container', words, next, leave));
    line.setAttribute('aria-label', 'Your practice');
    script.after(line);
  }

  /* Where an exercise ends. Pages with a place of their own for it have an element with data-today: “end” in the part that is only shown at the end, “#name” below
     a section that is a step itself. Under the player of a lesson this file puts one, because a part repeats there until somebody stops it. The warm-up and a
     lesson that has played to its end show a link already: during a practice it leads to the next step. */
  const early = (box) => box.hasAttribute('data-early');   // js/pages/drill.js writes it before its end is shown
  const texts = (link) => (link.children.length ? [...link.children] : [link]), before = new Map(), LINKS = {
    'wu-to-practice': (link, to, last) => { link.setAttribute('data-next', ''); link.textContent = last ? 'Finish the practice' : `Next step: ${to}`; },
    'lesson-offer': (link, to, last) => { link.children[0].textContent = last ? 'This was the last step' : 'Next step'; link.children[1].textContent = last ? 'Finish the practice' : to; },
  };
  function fill() {
    const all = read(), here = all ? stepHere(all) : -1;
    const under = document.querySelector('.pose-line');
    if (under && here >= 0 && !document.querySelector('[data-today="player"]')) { const box = make('div', 'today-end'); box.dataset.today = 'player'; under.after(box); }
    for (const box of document.querySelectorAll('[data-today]')) {
      const kind = box.dataset.today;
      box.hidden = here < 0 || (kind[0] === '#' && !all.steps[here].href.endsWith(kind));
      if (box.hidden) { box.replaceChildren(); continue; }
      const link = make('a', kind === 'player' ? 'btn btn-secondary btn-sm' : 'btn btn-primary'), to = lead(link, all, here);
      link.textContent = `${early(box) ? 'Done. ' : ''}${to === 'Finish' ? 'Finish the practice' : `Next step: ${to}`}`;   // whoever presses it says so
      box.replaceChildren(link);
    }
    for (const [id, say] of Object.entries(LINKS)) {
      const link = document.getElementById(id);
      if (!link) continue;
      if (!before.has(id)) before.set(id, { href: link.getAttribute('href'), words: texts(link).map((el) => el.textContent) });
      if (here < 0) { const old = before.get(id); link.setAttribute('href', old.href); texts(link).forEach((el, i) => { el.textContent = old.words[i]; }); link.onclick = null; link.removeAttribute('data-next'); continue; }
      const to = lead(link, all, here);
      say(link, to, to === 'Finish');
    }
    if (here < 0 || end || typeof IntersectionObserver !== 'function') return;
    // An exercise that has come to its end is done, also for somebody who goes back to the list by himself. One that was ended early is not: then the link and the list ask.
    end = new IntersectionObserver((seen) => {
      const there = seen.filter((one) => one.isIntersecting);
      if (there.some((one) => !early(one.target))) done(false);
      if (there.length) fill();
    });
    for (const el of document.querySelectorAll('[data-today="end"], #wu-over, #lesson-offer')) end.observe(el);
  }

  /** The menu opens an exercise without an address. During a practice it is the step then, as the line says: the form and the part of the step count, not the belt. */
  function takeAddress() {
    const all = /^\/(?:drill|next-move)\.html$/.test(place()) ? read() : null, step = all && all.steps[stepHere(all)];
    if (step) history.replaceState(history.state, '', step.href);
  }

  takeAddress(); draw(true);
  // The page has been read, and its other scripts have not run yet: they find the links as they are to be.
  if (document.readyState === 'loading') document.addEventListener('readystatechange', () => fill(), { once: true }); else fill();
  // Back to a page that the browser kept, or the practice was changed in another tab.
  addEventListener('pageshow', (event) => { if (event.persisted) { draw(true); fill(); } });
  addEventListener('storage', (event) => { if (event.key === KEY || event.key === null) { draw(); fill(); } });
})();
