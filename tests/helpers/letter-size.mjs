/* Letters that a script makes as large as they fit. For reduced motion styles.css gives everything a very short transition; without a rule of its own,
   an element then still has its old size when the script measures it. This stands in for that part of the layout. */

/** Whether the style sheet takes the transition away from exactly this selector, against the rule in styles.css. */
export const changesAtOnce = (css, selector) => [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .some(([, names, rules]) => names.split(',').some((name) => name.trim() === selector) && /(^|;)\s*transition:\s*none\s*!important/.test(rules));

/** Gives `el` a width and the height of its text, as a browser with reduced motion measures it. `settle()` is the end of the short transition. */
export function measured(el, width, atOnce) {
  let old = 16;
  const wanted = () => parseFloat(el.style.fontSize) || 0, size = () => (atOnce ? wanted() : old), words = () => el.textContent.split(' ').map((word) => word.length * .6);
  const get = (key, value) => Object.defineProperty(el, key, { configurable: true, get: value });
  get('clientWidth', () => width);
  get('scrollWidth', () => Math.max(...words()) * size());
  get('offsetHeight', () => { let lines = 1, used = 0; for (const w of words()) { if (used && (used + w) * size() > width) { lines++; used = 0; } used += w + .3; } return lines * size() * 1.1; });
  return { wanted, settle() { old = wanted(); } };
}
