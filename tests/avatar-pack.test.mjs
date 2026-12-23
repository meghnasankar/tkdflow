/* The performer's file as visitors download it (assets/animation/avatar-v3.*), checked against the one it is made from (avatar-v2.*). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';
import { packAvatar } from '../scripts/pack-avatar.mjs';
import { unpackAvatar } from '../js/animation/avatar-pack.js';
import { validateAvatarAsset } from '../js/animation/avatar-core.js';

const file = (name) => readFileSync(new URL(`../assets/animation/${name}`, import.meta.url));
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const before = JSON.parse(file('avatar-v2.json')), raw = buffer(file('avatar-v2.bin'));
const sent = JSON.parse(file('avatar-v3.json')), packed = file('avatar-v3.bin');

test('avatar-v3 is what scripts/pack-avatar.mjs makes of avatar-v2', () => {
  const made = packAvatar(before, raw);
  assert.deepEqual(sent, JSON.parse(JSON.stringify(made.meta)), 'run node scripts/pack-avatar.mjs');
  assert.ok(packed.equals(Buffer.from(made.packed)), 'run node scripts/pack-avatar.mjs');
});

test('unpacked it is the same figure: positions within 0.015 mm, everything else byte for byte', () => {
  const back = unpackAvatar(sent, buffer(packed)); let furthest = 0;
  assert.equal(back.byteLength, raw.byteLength); assert.equal(sent.groups.length, before.groups.length);
  validateAvatarAsset(sent, back);
  before.groups.forEach((g, i) => {
    const { origin, step, ...same } = sent.groups[i]; assert.deepEqual(same, g, `${g.material}: the description did not change`);
    const a = new Float32Array(raw, g.position, g.vertices * 3), b = new Float32Array(back, g.position, g.vertices * 3);
    for (let k = 0; k < a.length; k++) furthest = Math.max(furthest, Math.abs(a[k] - b[k]));
    for (const [name, at, length] of [['normal', g.normal, g.vertices * 6], ['bone', g.skinIndex, g.vertices * 4], ['weight', g.skinWeight, g.vertices * 4], ['triangles', g.index, g.triangles * 6], ['texture', g.uv, g.uv === undefined ? 0 : g.vertices * 8]]) {
      if (length) assert.ok(Buffer.from(raw, at, length).equals(Buffer.from(back, at, length)), `${g.material}: ${name}`);
    }
  });
  assert.ok(furthest < 0.000015, `${(furthest * 1000).toFixed(4)} mm`);
});

test('a third less to download, with the compression the site is served with', () => {
  const sizeOf = (b) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 3 } }).length;
  assert.ok(sizeOf(packed) < sizeOf(Buffer.from(raw)) * 2 / 3, `${sizeOf(packed)} of ${sizeOf(Buffer.from(raw))} bytes`);
});

test('a file that is cut off or damaged is refused, so that the lesson shows the simpler figure', () => {
  assert.throws(() => unpackAvatar(sent, buffer(packed.subarray(0, packed.length - 1))), /packed length/);
  const damaged = Buffer.from(packed); damaged[1000] ^= 4;
  assert.throws(() => validateAvatarAsset(sent, unpackAvatar(sent, buffer(damaged))));
});
