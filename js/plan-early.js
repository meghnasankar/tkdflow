/* For somebody who keeps a practice plan in this browser: the page opens with the plan, and the two paragraphs about making one are away (.plan-kept in
   css/practice-plan.css). This file is small and runs before the page is drawn, so that they are not seen for a moment. An address that asks for something
   can open the choices instead; then js/pages/practice-plan.js decides. */
(() => {
  const asked = new URLSearchParams(location.search);
  try { if (localStorage.getItem('tkdflow.practicePlan.v1') && !['new', 'gaps', 'known', 'for'].some((name) => asked.has(name))) document.documentElement.classList.add('plan-kept'); } catch { /* no storage, no plan */ }
})();
