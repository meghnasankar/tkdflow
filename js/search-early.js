/* For pages whose search box works only with their script. That script arrives late on a slow connection, and what it changes would push the
   page around under someone who is already reading. This file is small and runs before the page is drawn: the styles keep the place of the
   box free (.script-on), and a page opened with a search in its address starts in the view for a search (.searching). */
(() => {
  const root = document.documentElement, asked = new URLSearchParams(location.search);
  root.classList.add('script-on');
  // The glossary shows one style's words to someone who chose it, there, in an address or with a belt: its list waits for the script too.
  let style = asked.get('org');
  try { style = style || localStorage.getItem('tkdflow.wordStyle.v1') || /^\{"belt":"(?:wt|itf)-/.test(localStorage.getItem('tkdflow.myBelt.v1')); } catch { /* nothing is kept in this browser */ }
  if (style && style !== 'both') root.classList.add('one-style');
  if (asked.get('kind')) root.classList.add('by-kind');   // the kicks, blocks, strikes or stances in techniques.html
  if (['q', 'style', 'form'].some((name) => (asked.get(name) || '').trim())) root.classList.add('searching');
})();
