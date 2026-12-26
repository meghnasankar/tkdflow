/* Does the page open with a plan, one that this browser keeps or one that somebody sent? Then the two paragraphs about making one are away (.plan-kept in
   css/practice-plan.css). This file is small and runs before the page is drawn, so that they are not seen for a moment and nothing moves. An address that asks for
   something can open the choices instead; then js/pages/practice-plan.js decides. */
(() => {
  const asked = new URLSearchParams(location.search), has = (name) => asked.has(name), now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  // A whole plan in the address has forms and a first day, and its date is still to come (readAddress in js/lib/practice-plan.js looks more closely).
  let plan = has('from') && ['new', 'gaps', 'known'].some(has) && (asked.get('for') === 'none' || asked.get('date') > today);
  try { if (localStorage.getItem('tkdflow.practicePlan.v1') && !['new', 'gaps', 'known', 'for'].some(has)) plan = true; } catch { /* no storage, no plan of its own */ }
  if (plan) document.documentElement.classList.add('plan-kept');
})();
