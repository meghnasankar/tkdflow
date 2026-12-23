/* For pages whose search box works only with their script. That script arrives late on a slow connection, and what it changes would push the
   page around under someone who is already reading. This file is small and runs before the page is drawn: the styles keep the place of the
   box free (.script-on), and a page opened with a search in its address starts in the view for a search (.searching). */
(() => {
  const root = document.documentElement, asked = new URLSearchParams(location.search);
  root.classList.add('script-on');
  if (['q', 'style', 'form'].some((name) => (asked.get(name) || '').trim())) root.classList.add('searching');
})();
