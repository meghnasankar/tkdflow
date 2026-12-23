/* Takes the comments and the indentation out of a vendored script, so that phones have less to download: two fifths of three.js
   are comments. The program stays the same. Every token and the whole syntax tree are compared before anything is written.
   Node's own copy of the acorn parser is used, so no package is needed, only a flag:
     node --expose-internals scripts/strip-comments.mjs <official file> <file to write> */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');

function parse(source) {
  const tokens = [];
  const tree = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module', onToken: tokens });
  return { tokens, tree };
}

/** What stands between two tokens is spaces and comments. A line break in it can end a statement, so one stays. */
function strip(source) {
  const license = /^\/\*[\s\S]*?\*\//.exec(source)?.[0] ?? '';
  let out = license, at = license.length;
  for (const { start, end } of parse(source).tokens) {
    const gap = source.slice(at, start);
    out += (gap.includes('\n') ? '\n' : gap && ' ') + source.slice(start, end);
    at = end;
  }
  return `${out.replace(/\n+$/, '')}\n`;
}

const withoutPlaces = (key, value) => (key === 'start' || key === 'end' ? undefined : typeof value === 'bigint' ? `${value}n` : value);
function assertSame(before, after) {
  const a = parse(before), b = parse(after);
  const text = (source, tokens) => tokens.map((t) => `${t.type.label}\u0001${source.slice(t.start, t.end)}`).join('\u0002');
  if (text(before, a.tokens) !== text(after, b.tokens)) throw new Error('a token changed');
  if (JSON.stringify(a.tree, withoutPlaces) !== JSON.stringify(b.tree, withoutPlaces)) throw new Error('the syntax tree changed');
}

const [from, to] = process.argv.slice(2);
if (!from || !to) throw new Error('Usage: node --expose-internals scripts/strip-comments.mjs <official file> <file to write>');
const source = readFileSync(from, 'utf8'), result = strip(source);
assertSame(source, result);
writeFileSync(to, result);
console.log(`${from}: ${source.length} characters, now ${result.length}; every token and the syntax tree are the same.`);
