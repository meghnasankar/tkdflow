/* What a style sheet says about one selector in a window of a certain size: the last word for each property. There is no browser in the tests, so this knows the
   conditions that css/ uses for windows. `letters` is the size that a visitor has set in the browser: “em” in a condition counts with it. */

/** The parts of a list, without breaking up what stands in brackets. */
function parts(text, at = ',') {
  const out = ['']; let deep = 0;
  for (const c of text) { if (c === '(') deep++; if (c === ')') deep--; if (c === at && !deep) out.push(''); else out[out.length - 1] += c; }
  return out.map((part) => part.trim());
}
/** “a :is(b, c)” is “a b” and “a c”. */
const plainly = (name) => { const [all, inside] = /:is\(([^()]*)\)/.exec(name) || []; return all ? parts(inside).flatMap((one) => plainly(name.replace(all, one))) : [name]; };

function holds(condition, { width, height, letters }) {
  const [, side, what, size] = /^(?:(min|max)-)?([a-z-]+)\s*:\s*(.+)$/.exec(condition) || [];
  if (what === 'orientation') return size === (width >= height ? 'landscape' : 'portrait');
  const mine = { width, height, 'aspect-ratio': width / height }[what]; if (mine === undefined || !side) return false;
  const [over, under = 1] = size.split('/').map(parseFloat), wanted = over / under * (/[^r]em$/.test(size) ? letters : 1);
  return side === 'min' ? mine >= wanted : mine <= wanted;
}
const fits = (query, at) => parts(query).some((one) => { const all = [...one.matchAll(/\(([^()]*)\)/g)].map(([, text]) => text); return all.length > 0 && all.every((condition) => holds(condition, at)); });

export function styled(css, selector, { width, height, letters = 16 }) {
  const found = {}, at = { width, height, letters };
  const take = (text) => { for (const [, names, body] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (parts(names).flatMap(plainly).includes(selector)) for (const line of parts(body, ';')) { const i = line.indexOf(':'); if (i > 0) found[line.slice(0, i).trim()] = line.slice(i + 1).trim(); } };
  for (const [, kind, query, inside, plain] of css.replace(/\/\*[^]*?\*\//g, '').matchAll(/@(media|supports)\s*([^{]+)\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}|([^{}@]+\{[^{}]*\})/g)) if (plain) take(plain); else if (kind === 'supports' || fits(query, at)) take(inside);
  return found;
}

/** A length like min(56vw, (var(--window) - 24px) * 1.6) in pixels; `vars` are the values of the variables in it. */
export function px(text, { width, height, letters = 16 }, vars = {}) {
  let sum = text; while (/var\(/.test(sum)) sum = sum.replace(/var\((--[a-z]+)\)/g, (_, name) => `(${vars[name]})`);
  const one = { rem: letters, em: letters, vw: width / 100, vh: height / 100, svh: height / 100, px: 1 };
  return Function('max', 'min', `return ${sum.replace(/calc/g, '').replace(/([\d.]+)(rem|em|vw|svh|vh|px)\b/g, (_, n, unit) => `(${n * one[unit]})`)}`)(Math.max, Math.min);
}
