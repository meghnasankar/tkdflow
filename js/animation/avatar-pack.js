/* The performer's file as it is sent: the numbers of assets/animation/avatar-v2.bin in an order that compresses well, 325 KB to
   download instead of 519. unpackAvatar puts them back into the layout of avatar-v2, which avatar-core.js builds from.
   Positions are rounded to a 65,535th of a part's size, at most 0.015 mm; everything else comes back exactly. The file is made by
   scripts/pack-avatar.mjs and holds, for each part of the figure:
     positions x, y, z and normals x, y, z   the difference from the vertex before, small steps in either direction as small numbers
     four times bone and weight              the same, one byte each
     triangles                               how far a corner lies below the highest vertex used so far
     texture positions, if any               byte by byte
   Two-byte numbers are stored as all low bytes, then all high bytes. */
export function unpackAvatar(meta, packed) {
  const bytes = new Uint8Array(packed), out = new ArrayBuffer(meta.byteLength); let at = 0;
  const wide = n => { const low = bytes.subarray(at, at + n), high = bytes.subarray(at + n, at + 2 * n); at += 2 * n; return i => low[i] | high[i] << 8; };
  const steps = (n, put) => { const read = wide(n); for (let i = 0, v = 0; i < n; i++) { const z = read(i); v = v + (z >>> 1 ^ -(z & 1)); put(i, v); } };
  if (bytes.length !== meta.packed.byteLength) throw new Error('avatar asset rejected: packed length');
  for (const g of meta.groups) {
    const n = g.vertices, position = new Float32Array(out, g.position, n * 3), normal = new Int16Array(out, g.normal, n * 3);
    for (let axis = 0; axis < 3; axis++) steps(n, (i, v) => { position[i * 3 + axis] = g.origin[axis] + (v & 65535) * g.step[axis]; });
    for (let axis = 0; axis < 3; axis++) steps(n, (i, v) => { normal[i * 3 + axis] = v; });
    const bone = new Uint8Array(out, g.skinIndex, n * 4), weight = new Uint8Array(out, g.skinWeight, n * 4);
    for (let k = 0; k < 4; k++) for (const list of [bone, weight]) for (let i = 0, v = 0; i < n; i++) list[i * 4 + k] = v = v + bytes[at++] & 255;
    const corners = g.triangles * 3, index = new Uint16Array(out, g.index, corners), below = wide(corners);
    for (let i = 0, next = 0; i < corners; i++) { index[i] = next - below(i); if (index[i] === next) next++; }
    if (g.uv !== undefined) { const uv = new Uint8Array(out, g.uv, n * 8); for (let k = 0; k < 8; k++) for (let i = 0; i < n; i++) uv[i * 8 + k] = bytes[at++]; }
  }
  if (at !== bytes.length) throw new Error('avatar asset rejected: packed end');
  return out;
}
