/* Taekwondo belts in order. Without this file the three styles stand one below the other, and the links at the top lead to them.
   It is a small classic script in the head, not a module: it knows the style before the page is drawn, so no list is shown and then taken away.
   css/belts.css shows the style that is named on <html>. Nothing is stored. */
(() => {
  const root = document.documentElement, names = { wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA' };
  /** “#bo-itf-colors” is a part of the ITF list: a link to it has to open that list. */
  const ofPlace = () => /^#bo-(wt|itf|ata)(-|$)/.exec(location.hash)?.[1];
  const asked = () => { const org = new URLSearchParams(location.search).get('org')?.trim().toLowerCase(); return Object.hasOwn(names, org) ? org : null; };
  const show = (style) => {
    root.dataset.belts = style;
    for (const tab of document.querySelectorAll('#bo-tabs a')) {
      if (tab.dataset.style === style) tab.setAttribute('aria-current', 'true'); else tab.removeAttribute('aria-current');
    }
  };
  /** A style that comes from the place in the address (“#bo-itf”) is written into the address too: the next link on the page takes that place away. */
  const keep = (style) => history.replaceState(history.state, '', `${location.pathname}?org=${style}${location.hash}`);
  show(ofPlace() || asked() || 'wt');
  if (ofPlace()) keep(ofPlace());

  document.addEventListener('DOMContentLoaded', () => {
    show(root.dataset.belts);
    document.getElementById('bo-tabs').addEventListener('click', (event) => {
      const tab = event.target.closest('a');
      // A press with Ctrl, Cmd or Shift opens another tab or window: that stays the browser's.
      if (!tab || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const style = tab.dataset.style;
      if (style !== root.dataset.belts) document.getElementById('bo-said').textContent = `${names[style]} belts are shown.`;
      show(style);
      history.replaceState(null, '', `${location.pathname}?org=${style}`);
    });
    for (const button of document.querySelectorAll('.bo-print button')) button.addEventListener('click', () => window.print());
  });
  // Back and Forward: the list of the address, also after a jump on the page.
  window.addEventListener('popstate', () => { if (!ofPlace()) show(asked() || 'wt'); });
  // A link on the page itself, or an address typed by hand, can name a part of a style that is not shown.
  window.addEventListener('hashchange', () => {
    const style = ofPlace();
    if (!style || style === root.dataset.belts) return;
    show(style); keep(style);
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
})();
