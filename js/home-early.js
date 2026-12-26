/* The first screen of the home page for somebody who has been here before. Whoever has started a lesson in this browser reads “Continue Won-Hyo, movement 7”
   on the first button. Whoever has chosen a belt reads the belt where others are asked for it, and without a started lesson “Learn Taegeuk 3” on the button.
   With a practice plan, and neither a lesson nor a belt, the button has the form of the plan.
   This file is small and runs before the page is drawn, so that nothing changes in front of somebody who is about to press it. Without a saved place and
   without a belt, or when the browser does not let us read them, the page stays as it is in the file. scripts/sync-layout.mjs writes data-forms: for each
   form its name, and for each of its movements how many poses the lesson has. A saved place is the number of a pose. The belts are read from the list
   on the page, which the same script writes. */
(() => {
  const root = document.documentElement, MOST = 3;   // cards in “Continue learning”, as in js/pages/home.js
  const LEARNING = 'tkdflow.learning.browser.v1', BELT = 'tkdflow.myBelt.v1', PLAN = 'tkdflow.practicePlan.v1';   // js/lib/my-belt.js keeps the belt; a module would come too late here
  const forms = document.currentScript.dataset.forms.split(';').map((entry) => { const [id, name, poses] = entry.split('|'); return { id, name, poses }; });
  const $ = (id) => document.getElementById(id);
  let before = null;

  function records() {
    try {
      // With an account, the places are kept there. What is in this browser can be somebody else’s.
      if (Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key))) return [];
      const saved = JSON.parse(localStorage.getItem(LEARNING));
      return saved.version === 1 ? forms.map((form) => ({ form, record: saved.records.find((r) => r.form_id === form.id) })) : [];
    } catch { return []; }
  }
  /** Forms with a place to go on from, the last one first: the same ones as in “Continue learning”. */
  const started = () => records().filter(({ record: r }) => r && !r.practised && Number.isInteger(r.last_pose) && r.last_pose >= 0 && r.last_pose < r.pose_count)
    .sort((a, b) => String(b.record.studied_at || '').localeCompare(String(a.record.studied_at || '')));
  /** The movement that a pose belongs to; 0 for the ready pose at the start and at the end. */
  function movementOf(form, pose) {
    let left = pose;
    return pose ? [...form.poses].findIndex((n) => (left -= n) <= 0) + 1 : 0;
  }
  function button(place) {
    const { form, record } = place, movement = movementOf(form, record.last_pose);
    // The last pose is saved: there is nothing left to continue.
    if (record.last_pose === record.pose_count - 1) return { text: `Practice ${form.name} again`, href: `/${form.id}.html`, id: form.id };
    return { text: `Continue ${form.name}${movement ? `, movement ${movement}` : ''}`, href: `/${form.id}.html?resume=1#player`, id: form.id };
  }

  const keptBelt = () => { try { return JSON.parse(localStorage.getItem(BELT)); } catch { return null; } };
  const formsOf = (line) => (line.dataset.forms || '').split(' ').filter(Boolean);
  const lines = () => [...$('hero-belt-list').querySelectorAll('option')], lineOf = (id) => lines().find((option) => option.value && option.value === id);
  /** The belt that is remembered, as its line in the list of the page has it, with its form: the same answer as read() of js/lib/my-belt.js. */
  function myBelt(kept = keptBelt()) {
    const all = lines(), line = lineOf(kept?.belt);
    if (!line) return null;
    const style = line.value.split('-')[0], mates = all.filter((option) => option.value.startsWith(`${style}-`)), form = (id) => forms.find((entry) => entry.id === id);
    const own = mates.some((option) => formsOf(option).includes(kept.form));
    return { id: line.value, style, form: form(own ? kept.form : formsOf(line)[0]), name: line.textContent.replace(/^./, (letter) => letter.toLowerCase()), page: line.dataset.page, later: line.dataset.later,
      // A white belt of ITF has no pattern yet: the first one comes with the next belt.
      first: line.dataset.later ? null : form(mates.slice(mates.indexOf(line)).flatMap(formsOf)[0]) };
  }
  /** The form of the practice plan that was open last, until its day comes: the first one that is not known yet, else its last one. */
  function planned() {
    try {
      const { forms: chosen, date } = JSON.parse(localStorage.getItem(PLAN)).choice, now = new Date(), own = forms.filter(({ id }) => chosen[id]);
      if (date && date <= [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')) return null;
      const form = own.find(({ id }) => chosen[id] !== 'known') || own[own.length - 1];
      return form && { form, known: chosen[form.id] === 'known' };
    } catch { return null; }
  }
  /** The first button for somebody with a belt or a plan who has no lesson to go on with. Schools differ, so it does not say that this is the form of the belt. */
  function beltButton({ form, known, first, style }) {
    if (!form && first) return { text: `Start with the first ${style.toUpperCase()} form: ${first.name}`, href: `/${first.id}.html`, id: first.id };
    if (!form) return { text: `See the ${style.toUpperCase()} forms with a lesson`, href: `/forms.html?org=${style}` };
    const practiced = known || records().find((entry) => entry.form === form)?.record?.practised;
    return { text: practiced ? `Practice ${form.name} again` : `Learn ${form.name}`, href: `/${form.id}.html`, id: form.id };
  }

  function showBelt(belt, places) {
    root.classList.toggle('has-belt', Boolean(belt)); $('hero-belt-known').hidden = !belt;
    $('hero-belt-ask').classList.remove('is-open'); $('hero-belt-list').value = belt ? belt.id : ''; chosen();
    $('hero-by-belt').setAttribute('href', `/belts.html${belt ? `?org=${belt.style}` : ''}`);
    if (!belt) return;
    $('hero-belt-name').textContent = `Your belt: ${belt.name}`;
    $('hero-belt-later').hidden = Boolean(belt.form) || !belt.later; $('hero-belt-later').textContent = `${belt.later}: no lesson here yet.`;
    $('hero-belt-page').setAttribute('href', belt.page);
    // The lesson of the belt has a way of its own only if neither the first button nor a card of “Continue learning” leads there.
    const link = $('hero-belt-lesson').querySelector('a'), other = places.length && belt.form && !places.slice(0, MOST + 1).some(({ form }) => form === belt.form);
    $('hero-belt-lesson').hidden = !other;
    if (other) { link.textContent = `Learn ${belt.form.name.replace(/ /g, '\u00a0')}`; link.setAttribute('href', `/${belt.form.id}.html`); }
  }
  function showButton(places, belt) {
    const link = $('hero-main'), plan = planned();
    before = before || { text: link.textContent, href: link.getAttribute('href') };
    const next = places.length ? button(places[0]) : belt ? beltButton(belt) : plan ? beltButton(plan) : before;
    link.textContent = next.text; link.setAttribute('href', next.href);
    if (next.id) link.dataset.form = next.id; else link.removeAttribute('data-form');
  }
  function show() { const places = started(), belt = myBelt(); showButton(places, belt); showBelt(belt, places); }
  /** On a phone, the button and its line come when a belt is chosen (css/home.css): the first screen has no room for them before. */
  function chosen() { $('hero-belt-ask').classList.toggle('is-chosen', Boolean($('hero-belt-list').value)); }
  root.classList.add('folds-belt');

  // A practice plan is kept in this browser: the line that leads to it is there from the beginning (js/pages/home.js says what comes next).
  try { if (localStorage.getItem(PLAN)) root.classList.add('has-plan'); } catch { /* no storage, no plan */ }

  const places = started();
  if (places.length || keptBelt() || planned()) {
    root.classList.add('continuing');   // the button waits for its words, and with a belt the question for it is not shown first (css/home.css)
    if (keptBelt()) root.classList.add('has-belt');
    const cards = Math.max(0, Math.min(MOST, places.length - 1));
    let filled = false;
    const watch = new MutationObserver(() => {
      if (!filled && document.querySelector('.hero-start')) { filled = true; show(); root.classList.remove('continuing'); }   // the line after everything that show() fills
      // The other forms come with the script of the page: until then, empty cards keep their place, so that nothing below is pushed down.
      const list = $('home-learning-cards');
      if (!list || !$('explore')) return;   // the section after it
      watch.disconnect();
      for (let i = 0; i < cards; i++) { const card = document.createElement('div'); card.className = 'learning-card is-coming'; list.append(card); }
      $('home-learning').hidden = !cards;
    });
    watch.observe(root, { childList: true, subtree: true });
  }

  // What is chosen in the list is kept at once, and the first button follows: whoever presses that one gets the form of the belt too. The list stays as it is, because with
  // a keyboard every arrow key is a choice. “Show me what to learn” leads on. A belt that was here before keeps the form that the school uses for it.
  const schoolForms = {};
  function keep(id) {
    const was = keptBelt(), belt = id ? { belt: id, form: was?.belt === id ? was.form : schoolForms[id] } : null;
    if (was) schoolForms[was.belt] = was.form;
    try { if (belt) localStorage.setItem(BELT, JSON.stringify(belt)); else localStorage.removeItem(BELT); } catch { /* not remembered: it holds for this visit */ }
    return belt;
  }
  document.addEventListener('change', (event) => {
    if (event.target.id !== 'hero-belt-list') return;
    showButton(started(), myBelt(keep(event.target.value))); chosen();
    if (event.target.value) $('hero-belt-ask').querySelector('button').scrollIntoView({ block: 'nearest' });   // on a small phone it comes below the edge
  });
  document.addEventListener('submit', (event) => {
    if (event.target.id !== 'hero-belt-ask') return;
    event.preventDefault();
    const { value } = $('hero-belt-list');
    keep(value); location.assign(lineOf(value)?.dataset.page || '/belts.html');   // also in a browser that keeps nothing
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#hero-belt-change')) return;
    $('hero-belt-known').hidden = true; $('hero-belt-ask').classList.add('is-open'); $('hero-belt-list').focus();
  });

  // Back from a lesson to a page that the browser kept, or a lesson or a belt in another tab: the first screen follows.
  addEventListener('pageshow', (event) => { if (event.persisted) show(); });
  addEventListener('storage', (event) => { if ([LEARNING, BELT].includes(event.key)) show(); });
})();
