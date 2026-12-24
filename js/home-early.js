/* The first button of the home page for somebody who has started a lesson in this browser: “Continue Won-Hyo, movement 7”. This file is small and runs
   before the page is drawn, so that the button does not change in front of somebody who is about to press it. Without a saved place, or when the browser
   does not let us read it, the page stays as it is in the file. scripts/sync-layout.mjs writes data-forms: for each form its name, and for each of its
   movements how many poses the lesson has. A saved place is the number of a pose. */
(() => {
  const root = document.documentElement, MOST = 3;   // cards in “Continue learning”, as in js/pages/home.js
  const forms = document.currentScript.dataset.forms.split(';').map((entry) => { const [id, name, poses] = entry.split('|'); return { id, name, poses }; });
  let before = null;

  /** Forms with a place to go on from, the last one first: the same ones as in “Continue learning”. */
  function started() {
    try {
      // With an account, the places are kept there. What is in this browser can be somebody else’s.
      if (Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key))) return [];
      const saved = JSON.parse(localStorage.getItem('tkdflow.learning.browser.v1'));
      if (saved.version !== 1) return [];
      return forms.map((form) => ({ form, record: saved.records.find((r) => r.form_id === form.id) }))
        .filter(({ record: r }) => r && !r.practised && Number.isInteger(r.last_pose) && r.last_pose >= 0 && r.last_pose < r.pose_count)
        .sort((a, b) => String(b.record.studied_at || '').localeCompare(String(a.record.studied_at || '')));
    } catch { return []; }
  }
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
  function show(place) {
    const link = document.getElementById('hero-main');
    before = before || { text: link.textContent, href: link.getAttribute('href') };
    const next = place ? button(place) : before;
    link.textContent = next.text; link.setAttribute('href', next.href);
    if (next.id) link.dataset.form = next.id; else link.removeAttribute('data-form');
  }

  // A practice plan is kept in this browser: the line that leads to it is there from the beginning (js/pages/home.js says what comes next).
  try { if (localStorage.getItem('tkdflow.practicePlan.v1')) root.classList.add('has-plan'); } catch { /* no storage, no plan */ }

  const places = started();
  if (places.length) {
    root.classList.add('continuing');   // the button waits for its words (css/home.css)
    const cards = Math.min(MOST, places.length - 1);
    let filled = false;
    const watch = new MutationObserver(() => {
      if (!filled && document.querySelector('.hero-firsts')) { filled = true; show(places[0]); root.classList.remove('continuing'); }
      // The other forms come with the script of the page: until then, empty cards keep their place, so that nothing below is pushed down.
      const list = document.getElementById('home-learning-cards');
      if (!list || !document.getElementById('explore')) return;   // the section after it
      watch.disconnect();
      for (let i = 0; i < cards; i++) { const card = document.createElement('div'); card.className = 'learning-card is-coming'; list.append(card); }
      document.getElementById('home-learning').hidden = !cards;
    });
    watch.observe(root, { childList: true, subtree: true });
  }
  // Back from a lesson to a page that the browser kept, or a lesson open in another tab: the button follows.
  addEventListener('pageshow', (event) => { if (event.persisted) show(started()[0]); });
  addEventListener('storage', (event) => { if (event.key === 'tkdflow.learning.browser.v1') show(started()[0]); });
})();
