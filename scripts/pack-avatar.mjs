/* Makes assets/animation/avatar-v3.json and .bin, which visitors download, from avatar-v2.* (see js/animation/avatar-pack.js).
   node scripts/pack-avatar.mjs          write both files
   node scripts/pack-avatar.mjs --check  fail if they are not what this script would write */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fnv1a } from '../js/animation/avatar-core.js';
import { unpackAvatar } from '../js/animation/avatar-pack.js';

const folder = new URL('../assets/animation/', import.meta.url), file = name => new URL(name, folder);

export function packAvatar(meta, raw) {
  const pieces = [];
  const wide = values => { const n = values.length, piece = new Uint8Array(n * 2); values.forEach((v, i) => { piece[i] = v & 255; piece[n + i] = v >>> 8 & 255; }); pieces.push(piece); };
  const steps = values => { let before = 0; wide(values.map(v => { const d = v - before << 16 >> 16; before = v; return (d << 1 ^ d >> 31) & 65535; })); };
  const groups = meta.groups.map(g => {
    if (g.indexType !== 'u16') throw new Error('only two-byte triangle lists are packed');
    const n = g.vertices, every = Array.from({ length: n }, (_, i) => i), position = new Float32Array(raw, g.position, n * 3), normal = new Int16Array(raw, g.normal, n * 3), origin = [], step = [];
    for (let axis = 0; axis < 3; axis++) {
      const values = every.map(i => position[i * 3 + axis]), low = Math.min(...values), high = Math.max(...values);
      origin.push(low); step.push((high - low) / 65535 || 1);
      steps(values.map(v => Math.round((v - low) / step[axis])));
    }
    for (let axis = 0; axis < 3; axis++) steps(every.map(i => normal[i * 3 + axis]));
    const bone = new Uint8Array(raw, g.skinIndex, n * 4), weight = new Uint8Array(raw, g.skinWeight, n * 4);
    for (let k = 0; k < 4; k++) for (const list of [bone, weight]) pieces.push(Uint8Array.from(every, i => list[i * 4 + k] - (i ? list[(i - 1) * 4 + k] : 0) & 255));
    let next = 0;
    wide([...new Uint16Array(raw, g.index, g.triangles * 3)].map(v => { const below = next - v; if (v > next) throw new Error('vertices must be used in their order'); if (v === next) next++; return below; }));
    if (g.uv !== undefined) { const uv = new Uint8Array(raw, g.uv, n * 8); for (let k = 0; k < 8; k++) pieces.push(Uint8Array.from(every, i => uv[i * 8 + k])); }
    return { ...g, origin, step };
  });
  const packed = new Uint8Array(pieces.reduce((sum, p) => sum + p.length, 0)); let at = 0;
  for (const p of pieces) { packed.set(p, at); at += p.length; }
  const out = { ...meta, groups, packed: { byteLength: packed.length } }, back = unpackAvatar(out, packed.buffer);
  return { meta: { ...out, fnv1a: fnv1a(back) }, packed };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bin = readFileSync(file('avatar-v2.bin')), { meta, packed } = packAvatar(JSON.parse(readFileSync(file('avatar-v2.json'))), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  const text = JSON.stringify(meta) + '\n';
  if (process.argv.includes('--check')) {
    if (readFileSync(file('avatar-v3.json'), 'utf8') !== text || !readFileSync(file('avatar-v3.bin')).equals(Buffer.from(packed))) { console.error('avatar-v3 is out of date: run node scripts/pack-avatar.mjs'); process.exit(1); }
  } else { writeFileSync(file('avatar-v3.json'), text); writeFileSync(file('avatar-v3.bin'), packed); console.log(`avatar-v3.bin: ${packed.length} bytes`); }
}
