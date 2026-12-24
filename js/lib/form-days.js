/* The plan under a lesson's player: a part a day (written into the page by scripts/sync-layout.mjs). Days that are checked off are kept in this
   browser, for each form on its own, so that whoever comes back tomorrow sees which day is next. Nothing is sent anywhere. */
export const DAYS_KEY = 'tkdflow.formDays.v1';

export function createDaysStore(source = () => globalThis.localStorage) {
  function all() {
    let kept = null;
    try { kept = JSON.parse(source().getItem(DAYS_KEY)); } catch { /* storage refused or not readable: no day is checked */ }
    return kept && typeof kept === 'object' && !Array.isArray(kept) ? kept : {};
  }
  return {
    /** The days of a form that are done. */
    read(id) { const days = all()[id]; return Array.isArray(days) ? days.filter((day) => Number.isInteger(day)) : []; },
    /** Keeps them. False: they hold for this visit only. The other forms are read again first: another open lesson may have changed them. */
    keep(id, days) {
      const { [id]: _, ...others } = all();
      try { source().setItem(DAYS_KEY, JSON.stringify(days.length ? { ...others, [id]: days } : others)); return true; } catch { return false; }
    },
  };
}

/** `onPractice(value)` gets what a button of the plan says: “part-2”, “moves-1-12” or “on” (the whole form), and the button. */
export function mountFormDays({ id, onPractice, store = createDaysStore() }) {
  const list = document.getElementById('days-list'), boxes = [...list.querySelectorAll('input')], done = store.read(id);
  const early = boxes.some((box) => box.checked);   // (checked before this script had arrived: it counts)
  const say = () => {
    const next = boxes.find((box) => !box.checked), begun = boxes.some((box) => box.checked);
    document.getElementById('days-next').textContent = !begun ? '' : next ? `· day ${next.getAttribute('value')} is next` : '· all done';
  };
  const keep = () => {
    const kept = store.keep(id, boxes.filter((box) => box.checked).map((box) => Number(box.getAttribute('value'))));
    if (!kept) document.getElementById('days-note').textContent = 'This browser does not keep your checkmarks. They are gone when you leave this page.';
    say();
  };
  for (const box of boxes) box.checked ||= done.includes(Number(box.getAttribute('value')));
  list.addEventListener('change', keep);
  for (const button of list.querySelectorAll('button')) button.disabled = false;
  list.addEventListener('click', (e) => { const button = e.target.closest?.('[data-practice]'); if (button) onPractice(button.dataset.practice, button); });
  if (early) keep(); else say();
}
