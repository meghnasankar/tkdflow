/* A lesson and the referee page are run by files that import each other. If one of them does not arrive, none of them runs, so
   none of them can say so: the page would go on "loading" for good. This file imports nothing and comes before them. When the
   page's own script fails, it says so at once and switches off the buttons that would do nothing. If a file is only slow, or this
   one is missing too, a link to reload the page still appears after 20 seconds (.load-late in styles.css). */
addEventListener('error', ({ target }) => {
  if (target?.tagName !== 'SCRIPT' || !target.src.includes('/js/pages/')) return;   // a missing sound or picture is handled elsewhere
  for (const el of document.querySelectorAll('[data-load-failed]')) el.textContent = el.dataset.loadFailed;
  for (const box of document.querySelectorAll('#player, #rf-practice, #mq-wait, #nm-wait, #dr-wait, #fm-wait, #bt-wait, #th-wait, #wu-go')) {
    box.classList.add('load-failed');
    for (const control of box.querySelectorAll('button, select, input')) control.disabled = true;
  }
}, true);
// The link works without this too, but then it opens the page at its top and leaves the failed one behind the Back button. A lesson
// adds a box above the player as it starts, which would push the player down from where it was: #player keeps it in place.
addEventListener('click', (event) => {
  if (!event.target.closest?.('.load-late a')) return;
  event.preventDefault();
  if (document.getElementById('player')) history.replaceState(null, '', '#player');
  location.reload();
});

/* The performer is the largest file of a lesson, and the page's own script asks for her only when forty other files have arrived one
   after another. Her download starts here instead, and the script finds it under way. Links in the page's head would do the same,
   but there they held up the first text by a quarter of a second. The page names the files: data-early on the script tag. Data is
   asked for here and its answer kept for earlyFetch() in js/lib/data.js: Safari does not use a "preload" link for a later request,
   it downloaded these files twice. */
window.earlyFiles = new Map();
for (const href of (document.currentScript?.dataset.early ?? '').split(' ').filter(Boolean)) {
  if (href.endsWith('.js')) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href }));
  else window.earlyFiles.set(href, fetch(href).then((res) => (res.ok ? res.arrayBuffer() : null)).catch(() => null));
}
