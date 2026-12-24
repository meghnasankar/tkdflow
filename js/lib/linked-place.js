/* A link to a heading lands on it, also when what stands above the heading arrives later (a list, the site's own letters) and would push
   it away. The heading is held where the link put it until the visitor scrolls, taps or presses a key; from then on the page is theirs. */
function linkedPlace(win) {
  try { return win.document.getElementById(decodeURIComponent(win.location.hash.slice(1))); } catch { return null; }   // not an address of a heading
}
/** A link into a part that is folded (“Sources for this lesson”) opens it; not every browser does that by itself. True if something was closed. */
export function openLinkedPart(win = window) {
  const target = linkedPlace(win);
  let part = target?.closest?.('details'), opened = false;
  for (; part; part = part.parentElement?.closest('details')) if (!part.open) { part.open = true; opened = true; }
  return opened;
}
/** The same for a link that is followed on the page itself: what was folded had no place to go to. */
export function followLinkedPart(win = window) {
  if (openLinkedPart(win)) linkedPlace(win).scrollIntoView({ block: 'start', behavior: 'instant' });
}
export function holdLinkedPlace(win = window) {
  openLinkedPart(win);
  const doc = win.document, target = linkedPlace(win);
  // Back and a reload put the page where it was, which need not be the heading.
  const came = win.performance?.getEntriesByType?.('navigation')?.[0]?.type;
  if (!target || typeof win.ResizeObserver !== 'function' || (came && came !== 'navigate')) return () => {};
  const shown = () => target.getClientRects().length > 0, top = () => target.getBoundingClientRect().top;
  // The visitor may have scrolled before this file arrived. The site's own letters move the heading too: by less than 3 in 100 of what is above it.
  if (shown() && win.scrollY > 2) {
    const off = Math.abs(top() - (parseFloat(win.getComputedStyle(target).scrollMarginTop) || 0));
    if (off > Math.max(60, win.scrollY * 0.03) && win.innerHeight + win.scrollY < doc.documentElement.scrollHeight - 2) return () => {};
  }
  let at = null, y = win.scrollY;   // where the heading stands on the page, and how far the page was scrolled for it
  const place = () => Math.round(top() + win.scrollY);
  const put = () => { if (shown()) { target.scrollIntoView({ block: 'start', behavior: 'instant' }); at = place(); y = win.scrollY; } };
  const keep = new win.ResizeObserver(put), acts = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const free = () => { keep.disconnect(); win.removeEventListener('scroll', scrolled); for (const e of acts) win.removeEventListener(e, free); };
  // Scrolled although nothing on the page has moved: that was the visitor (a scroll bar, a screen reader, “find in page”).
  function scrolled() { if (Math.abs(win.scrollY - y) > 2 && (at === null || Math.abs(place() - at) <= 1)) free(); }
  for (const e of acts) win.addEventListener(e, free, { passive: true });
  win.addEventListener('scroll', scrolled, { passive: true });
  keep.observe(doc.getElementById('main'));
  return free;
}
