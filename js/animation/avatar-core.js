/* The detailed avatar: build it from the packaged binary (assets/animation/avatar-v2.*) and pose it from the
   lesson's own joint positions. THREE is passed in, so the same code runs in the browser and in the Node tests.
   The mesh is a clothed character made from the CC0 Blender Studio Human Base Meshes (see AVATAR-SOURCE.md). */

/* FNV-1a (32-bit) over the whole binary: the JSON records it, so a truncated or mismatched file is rejected. */
export function fnv1a(buffer) {
  const bytes = new Uint8Array(buffer); let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) { h ^= bytes[i]; h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/* Every check the browser makes before building: format, length, checksum, and that each attribute and index
   range lies inside the buffer and every index and bone reference is in range. Throws on the first problem. */
export function validateAvatarAsset(meta, buffer) {
  const fail = why => { throw new Error('avatar asset rejected: ' + why); };
  if (!meta || meta.format !== 'tkdflow-avatar-v2') fail('format');
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength !== meta.byteLength) fail('length');
  if (fnv1a(buffer) !== meta.fnv1a) fail('checksum');
  const bones = meta.bones?.length || 0; if (!bones || bones > 255) fail('bones');
  meta.bones.forEach((b, i) => { if (!(b.parent === -1 || (b.parent >= 0 && b.parent < i))) fail('bone order'); });
  for (const g of meta.groups || []) {
    const n = g.vertices, inside = (off, bytes) => Number.isInteger(off) && off >= 0 && off + bytes <= buffer.byteLength;
    if (!inside(g.position, n * 12) || !inside(g.normal, n * 6) || !inside(g.skinIndex, n * 4) || !inside(g.skinWeight, n * 4)) fail('attribute range');
    if (g.uv !== undefined && !inside(g.uv, n * 8)) fail('uv range');
    const wide = g.indexType === 'u32'; if (!inside(g.index, g.triangles * 3 * (wide ? 4 : 2))) fail('index range');
    const idx = wide ? new Uint32Array(buffer, g.index, g.triangles * 3) : new Uint16Array(buffer, g.index, g.triangles * 3);
    for (let i = 0; i < idx.length; i++) if (idx[i] >= n) fail('index value');
    const si = new Uint8Array(buffer, g.skinIndex, n * 4); for (let i = 0; i < si.length; i++) if (si[i] >= bones) fail('bone index');
  }
  for (const S of ['L', 'R']) for (const k of ['fist', 'knife', 'spear', 'palm', 'ridge']) if (!meta.handRules?.shapes?.[k]?.[S]) fail('hand shapes');
  return true;
}

export const HAND_BONES = ['index1', 'index2', 'index3', 'middle1', 'middle2', 'middle3', 'ring1', 'ring2', 'ring3', 'pinky1', 'pinky2', 'pinky3', 'thumb0', 'thumb1', 'thumb2'];

export function createAvatarCore(THREE) {
const V = a => new THREE.Vector3(...a);
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const COLOURS = {skin: [0xc4957a, .62], cloth: [0xf3f2ef, .86], black: [0x12151b, .7], hair: [0x161214, .78], gold: [0xeac979, .4], sclera: [0xd8d0c6, .4], iris: [0x4a2a1a, .35], pupil: [0x070606, .3], brow: [0x2a1d1a, .85]};
// The character's belt texture, as on the procedural avatar: "Sankar" in gold on one tail; the emblem and two gold
// bars on the other.
function beltTexture(label, emblem) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const ctx = c.getContext('2d');
  ctx.fillStyle = '#13161b'; ctx.fillRect(0, 0, 256, 1024);
  if (label) { ctx.save(); ctx.translate(130, 130); ctx.rotate(Math.PI / 2); ctx.font = 'bold 180px Georgia,serif'; ctx.fillStyle = '#eac979'; ctx.fillText(label, 0, 0); ctx.restore(); }
  else { ctx.drawImage(emblem, 30, 280, 196, 148); ctx.fillStyle = '#eac979'; ctx.fillRect(30, 855, 196, 18); ctx.fillRect(30, 900, 196, 18); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* Where a sleeve folds away from the chest the inside of the jacket shows, always in its own shadow: a dark notch at the armpit.
   It is thin white cloth, so the inside is drawn nearly as light as the outside. */
function lightInside(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight = max(outgoingLight, diffuseColor.rgb * INSIDE);\n#include <opaque_fragment>').replace('#include <common>', '#define INSIDE .66\n#include <common>');
}
/* The two ends of the belt hang from its knot and rest on the thighs: each has a bone of its own, turned forward about the knot by
   as much as the thigh under it needs (hangBelt). They were fixed to the hips, so a bent front leg cut them off. */
const BELT = [{name: 'belt-end.L', top: [.017, .960, .162], tip: [.043, .701, .162]}, {name: 'belt-end.R', top: [-.0195, .9595, .162], tip: [-.0505, .7015, .162]}];
/* The front of the chest beside the armpit stays with the chest when an arm goes up. The asset gives up to two thirds of it to the shoulder's
   helper bone, which pulled it up and across under a high block until its inside showed. From 1.40 m (the armpit) down to 1.28 m that share
   eases to a tenth; the chest takes the rest. */
function settleChest(geo, shoulders, chest) {
  const at = geo.attributes.position, bone = geo.attributes.skinIndex, weight = geo.attributes.skinWeight.array;
  for (let i = 0; i < at.count; i++) {
    const slots = [0, 1, 2, 3].filter(k => weight[i * 4 + k] > 0), from = slots.find(k => shoulders.includes(bone.getComponent(i, k))), to = slots.find(k => bone.getComponent(i, k) === chest);
    if (from === undefined || to === undefined) continue;
    const share = weight[i * 4 + from], kept = Math.round(share * (1 - .9 * (1 - smooth((at.getY(i) - 1.28) / .12)) * smooth((at.getZ(i) - .02) / .06)));
    weight[i * 4 + from] = kept; weight[i * 4 + to] += share - kept;
  }
}
/* The toes bend at the ball of the foot. The asset's foot is one stiff piece, so with the heel up it stood on its toe tips, driven up to
   3 cm into the floor. In the lesson's own foot frame (x across, y up, z along, from the ankle): where the joint is, how far beyond it
   the toes reach, how thick they are under it, and over what length the skin of the ball blends from the foot to the toes. */
const TOES = {up: -.062, ahead: .118, long: .085, under: .011, blend: .03};
/* The rest foot's own heading and toe drop, undone: turns the rest pose's foot into the lesson's flat foot. */
const flatFoot = foot => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(foot?.restHeadingDeg || 0) * Math.PI / 180).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(foot?.restToeDropDeg || 0) * Math.PI / 180));
function hingeToes(geo, feet) {   // `feet`: per foot its bone, its toe bone, its ankle and `flatFoot`
  const at = geo.attributes.position, bone = geo.attributes.skinIndex, weight = geo.attributes.skinWeight.array, v = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) for (const f of feet) {
    const from = [0, 1, 2, 3].find(k => weight[i * 4 + k] > 0 && bone.getComponent(i, k) === f.foot), free = [0, 1, 2, 3].find(k => weight[i * 4 + k] === 0);
    if (from === undefined || free === undefined) continue;
    const along = v.fromBufferAttribute(at, i).sub(f.ankle).applyQuaternion(f.flat).z, share = Math.round(weight[i * 4 + from] * smooth((along - TOES.ahead) / TOES.blend + .5));
    if (!share) continue;
    bone.setComponent(i, free, f.toes); weight[i * 4 + free] = share; weight[i * 4 + from] -= share;
  }
}
function buildAvatar(meta, buf, {beltName = 'Sankar', emblem = null} = {}) {
  validateAvatarAsset(meta, buf);
  // Bones carry the Blender rig's real rest orientation (including roll), so local rotations mean the same thing here.
  const bones = meta.bones.map(b => { const bone = new THREE.Bone(); bone.name = b.name; return bone; });
  const Q0 = meta.bones.map(b => new THREE.Quaternion(...b.q)), H0 = meta.bones.map(b => V(b.head));
  meta.bones.forEach((b, i) => {
    if (b.parent < 0) { bones[i].position.copy(H0[i]); bones[i].quaternion.copy(Q0[i]); return; }
    const inv = Q0[b.parent].clone().invert();
    bones[i].position.copy(H0[i].clone().sub(H0[b.parent]).applyQuaternion(inv)); bones[i].quaternion.copy(inv.multiply(Q0[i]));
    bones[b.parent].add(bones[i]);
  });
  const pelvisBone = meta.bones.findIndex(b => b.name === 'pelvis'), ends = BELT.map(e => {   // (the hips' rest frame is the room's)
    const bone = new THREE.Bone(); bone.name = e.name; bone.position.copy(V(e.top).sub(H0[pelvisBone])); bones[pelvisBone].add(bone); return {...e, bone};
  });
  const boneAt = name => meta.bones.findIndex(b => b.name === name), toes = ['L', 'R'].map((S, k) => {   // (their rest frame is the foot's)
    const foot = boneAt('foot.' + S), flat = flatFoot(meta.feet?.[S]), bone = new THREE.Bone(); bone.name = 'toes.' + S;
    bone.position.set(0, TOES.up, TOES.ahead).applyQuaternion(flat.clone().invert()).applyQuaternion(Q0[foot].clone().invert()); bones[foot].add(bone);
    return {S, bone, foot, flat, ankle: H0[foot], toes: meta.bones.length + BELT.length + k};
  });
  const root = new THREE.Group(); root.name = 'detailed-avatar';
  root.add(bones[meta.bones.findIndex(b => b.parent < 0)]); root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton([...bones, ...ends.map(e => e.bone), ...toes.map(t => t.bone)]), neckBone = boneAt('neck'), chestBone = boneAt('chest');
  for (const g of meta.groups) {
    const geo = new THREE.BufferGeometry(), n = g.vertices;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, g.position, n * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(buf, g.normal, n * 3), 3, true));
    // The jacket and its collar hang from the chest. (They were partly weighted to the neck, so a turned head twisted the collar and
    // pulled the cloth as far down as the armpits.)
    const worn = g.material === 'cloth' || g.material === 'black', boneOf = i => worn && i === neckBone ? chestBone : i;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(new Uint8Array(buf, g.skinIndex, n * 4), boneOf), 4));
    if (g.material === 'black' || g.material.startsWith('tail_')) for (let i = 0, at = geo.attributes.position; i < n; i++) if (at.getY(i) < .93)   // only the belt ends hang this low
      for (let k = 0; k < 4; k++) geo.attributes.skinIndex.setComponent(i, k, bones.length + (at.getX(i) > 0 ? 0 : 1));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, g.skinWeight, n * 4).slice(), 4, true));   // (a copy: the file's own bytes stay as they are, for a second avatar)
    if (g.material === 'cloth') settleChest(geo, ['shoulder.L', 'shoulder.R'].map(boneAt), chestBone);
    if (g.material === 'skin') hingeToes(geo, toes);
    geo.setIndex(new THREE.BufferAttribute(g.indexType === 'u32' ? new Uint32Array(buf, g.index, g.triangles * 3) : new Uint16Array(buf, g.index, g.triangles * 3), 1));
    if (g.uv !== undefined) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, g.uv, n * 2), 2));
    const [colour, rough] = COLOURS[g.material] || COLOURS.black;
    const material = new THREE.MeshStandardMaterial({color: colour, roughness: rough, side: g.material === 'cloth' ? THREE.DoubleSide : THREE.FrontSide});
    if (g.material === 'cloth') material.onBeforeCompile = lightInside;
    if (g.material.startsWith('tail_') && typeof document !== 'undefined' && (g.material === 'tail_sankar' || emblem)) { material.color.set(0xffffff); material.roughness = .8; material.map = beltTexture(g.material === 'tail_sankar' ? beltName : null, emblem); }
    const mesh = new THREE.SkinnedMesh(geo, material);
    // The skeleton travels while the mesh root stays at the stage origin, so a cached rest bounding sphere would cull it.
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = g.material;
    root.add(mesh); mesh.bind(skeleton, new THREE.Matrix4());
  }
  const rest = {}; meta.bones.forEach((b, i) => { rest[b.name] = {i, head: V(b.head), tail: V(b.tail), parent: b.parent, q: Q0[i]}; });
  return {root, bones, skeleton, rest, meta, belt: ends, toes, bytes: buf.byteLength};
}

/* ── pose from the runtime's joint positions ──
   Each limb bone is placed at the lesson's joint and turned with the same elbow-plane and knee frames the runtime
   uses; hands, feet, chest and head follow the pose's open, shape, roll, pitch, yaw, chestYaw and headYaw. */
function frame(dir, side) {   // orthonormal basis: Y along dir, X toward `side` (made perpendicular)
  const y = dir.clone().normalize(), x = side.clone().sub(y.clone().multiplyScalar(side.dot(y)));
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0).sub(y.clone().multiplyScalar(y.x));
  x.normalize(); const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Matrix4().makeBasis(x, y, z);
}
const quatFromFrames = (f, f0) => new THREE.Quaternion().setFromRotationMatrix(f.clone().multiply(f0.clone().transpose()));
/* A rotation's swing: what's left after removing its twist about the local +Y axis (q = swing · twist). */
function swingOnly(q) {
  const twist = new THREE.Quaternion(0, q.y, 0, q.w); if (twist.lengthSq() < 1e-12) return q.clone(); twist.normalize();
  return q.clone().multiply(twist.invert());
}
/* A hand's roll is shared with its forearm: the forearm turns FOREARM_TWIST of it about its own length and the hand the
   rest, as a real forearm turns along its length. The drawn wrist is weighted about half to each bone, so a roll taken by
   the hand alone left it a quarter to a third of its width at 150–160°. The sleeve round the elbow, which blends the
   unturned upper arm with the forearm, draws in as the forearm's share grows. At .5 the wrist keeps at least 80% of its
   width at the lessons' turns and the elbow's sleeve 90%; in close-ups a share of .4 thins the wrist and .6 narrows the
   point of the elbow (tests/turned-hands.test.mjs holds both). */
const FOREARM_TWIST = .5;
const BELT_LONG = .26, SOFT = 3, SLIP = 38;   // how far a belt end swings aside, in degrees, off a raised thigh
function createPoser(av) {
  const R = av.rest, bonesMeta = av.meta.bones, rules = av.meta.handRules, sides = [['left', 'L'], ['right', 'R']], rest0 = {};
  const dir0 = n => R[n].tail.clone().sub(R[n].head);
  for (const [, S] of sides) {
    const n0 = new THREE.Vector3().crossVectors(dir0('upper.' + S), dir0('fore.' + S)); if (n0.lengthSq() < 1e-8) n0.set(0, 0, 1); n0.normalize();
    rest0[S] = {upper: frame(dir0('upper.' + S), n0), fore: frame(dir0('fore.' + S), n0), thigh: frame(dir0('thigh.' + S), new THREE.Vector3(1, 0, 0)), shin: frame(dir0('shin.' + S), new THREE.Vector3(1, 0, 0)), n0};
  }
  const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), world = new Map();
  const Q = v => new THREE.Quaternion(v[1], v[2], v[3], v[0]);
  const shapes = Object.fromEntries(Object.entries(rules.shapes).map(([k, s]) => [k, Object.fromEntries(Object.entries(s).map(([S, b]) => [S, Object.fromEntries(Object.entries(b).map(([n, q]) => [n, Q(q)]))]))]));
  // A bone without its own target rides on its parent, with an optional rotation in its own frame (as Blender pose
  // rotation) and an optional offset `loc` in its own rest frame (as Blender pose location on an unconnected bone).
  function derive(name, pose = null, loc = null) {
    const r = R[name], pn = bonesMeta[r.parent].name, pw = world.get(pn), rp = R[pn];
    const restLocalQ = rp.q.clone().invert().multiply(r.q), restLocalP = r.head.clone().sub(rp.head).applyQuaternion(rp.q.clone().invert());
    if (loc) restLocalP.add(new THREE.Vector3(...loc).applyQuaternion(restLocalQ));
    const q = pw.quat.clone().multiply(restLocalQ); if (pose) q.multiply(pose);
    world.set(name, {pos: pw.pos.clone().add(restLocalP.applyQuaternion(pw.quat)), quat: q});
  }
  const set = (name, pos, worldRot) => world.set(name, {pos, quat: worldRot.clone().multiply(R[name].q)});   // worldRot turns the rest pose
  // The mesh's sole sits a little further below its ankle than the runtime's 7 cm, so the whole figure rises by the difference.
  const lift = Math.max(0, ((av.meta.feet?.L?.soleBelowAnkle ?? .07) + (av.meta.feet?.R?.soleBelowAnkle ?? .07)) / 2 - .07);
  const raise = v => [v[0], v[1] + lift, v[2]];
  function apply(p0) {
    const p = lift ? {...p0, pelvis: raise(p0.pelvis), arms: Object.fromEntries(Object.entries(p0.arms).map(([k, a]) => [k, {...a, shoulder: raise(a.shoulder), elbow: raise(a.elbow), wrist: raise(a.wrist)}])), legs: Object.fromEntries(Object.entries(p0.legs).map(([k, l]) => [k, {...l, hip: raise(l.hip), knee: raise(l.knee), ankle: raise(l.ankle)}]))} : p0;
    world.clear();
    // The pelvis and chest may also tilt sideways (`tilt`, `chestTilt`: about their own forward axis, as in a high kick
    // that lifts the kicking hip and leans the trunk away).
    const yawQ = new THREE.Quaternion().setFromAxisAngle(Y, p.yaw * Math.PI / 180);
    const pelvisQ = p.tilt ? yawQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), p.tilt * Math.PI / 180)) : yawQ;
    // In a back kick the hips tip forward with the trunk, in an axe kick a little back (`hipLean`, sparring-kicks.js). No lesson has it.
    if (p.hipLean) pelvisQ.copy(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.hipLean * Math.PI / 180, p.yaw * Math.PI / 180, (p.tilt || 0) * Math.PI / 180, 'YXZ')));
    const chestQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.lean * Math.PI / 180, p.chestYaw * Math.PI / 180, (p.chestTilt || 0) * Math.PI / 180, 'YXZ'));
    const pel = V(p.pelvis);
    set('pelvis', pel.clone().add(R.pelvis.head.clone().sub(R.chest.head).applyQuaternion(pelvisQ)), pelvisQ);
    set('chest', pel.clone(), chestQ);
    derive('neck'); world.get('neck').quat = chestQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y, (p.headYaw || 0) * Math.PI / 180)).multiply(R.neck.q);
    derive('head');
    for (const [side, S] of sides) {
      const a = p.arms[side], l = p.legs[side], r0 = rest0[S];
      const sh = V(a.shoulder), el = V(a.elbow), wr = V(a.wrist), up = el.clone().sub(sh), lo = wr.clone().sub(el);
      let n = new THREE.Vector3().crossVectors(up, lo);
      if (n.lengthSq() < 1e-6) n = r0.n0.clone().applyQuaternion(chestQ);      // a straight arm keeps the chest's frame
      set('upper.' + S, sh, quatFromFrames(frame(up, n), r0.upper)); set('fore.' + S, el, quatFromFrames(frame(lo, n), r0.fore));
      // The hand's roll (radians below): the forearm turns FOREARM_TWIST of it about its own length (its +Y) and the hand
      // the rest. The hand's rest frame differs from the forearm's only by a turn about that same axis, so the hand and
      // fingers end exactly where the whole roll put them.
      const roll = (a.roll || 0) * Math.PI / 180;
      if (roll) world.get('fore.' + S).quat.multiply(new THREE.Quaternion().setFromAxisAngle(Y, FOREARM_TWIST * roll));
      // Helper bones take half of the joint's turn (the Blender rig's half-strength copy rotation), so the jacket folds
      // round a raised shoulder and a bent elbow instead of collapsing into fins. The shoulder helper takes half of the
      // arm's swing but none of its roll about the upper arm (its rest frame is the upper arm's, so +Y is along the
      // arm): the cloth round the shoulder, shared with the chest, isn't wrung when the arm rolls to cross the chest or
      // turn a block, and the sleeve itself (weighted to the upper arm) rolls with the arm. The elbow helper, derived from
      // the forearm, also takes half of the forearm's twist, so the sleeve turns by degrees from the upper arm to the cuff.
      if (R['shoulder.' + S]) {
        const restUp = R.chest.q.clone().invert().multiply(R['upper.' + S].q), actualUp = world.get('chest').quat.clone().invert().multiply(world.get('upper.' + S).quat);
        derive('shoulder.' + S, new THREE.Quaternion().slerp(swingOnly(restUp.invert().multiply(actualUp)), .5));
      }
      if (R['elbow.' + S]) {
        const restFore = R['upper.' + S].q.clone().invert().multiply(R['fore.' + S].q), actual = world.get('upper.' + S).quat.clone().invert().multiply(world.get('fore.' + S).quat);
        derive('elbow.' + S, new THREE.Quaternion().slerp(restFore.invert().multiply(actual), .5));
      }
      // The rest of the roll, about the hand's own axis; then the wrist bends back (`bend` degrees, the palm turning to face along
      // the forearm and the fingers up off it), about the hand's side-to-side axis, its +X.
      const turned = new THREE.Quaternion().setFromAxisAngle(Y, (1 - FOREARM_TWIST) * roll);
      if (a.bend) turned.multiply(new THREE.Quaternion().setFromAxisAngle(X, -a.bend * Math.PI / 180));
      derive('hand.' + S, turned);
      // Hands: the baked shapes. A closed hand is the fist; an open hand is its technique's shape (knife-hand by
      // default; spear, palm or ridge where the lesson marks it); partly open hands blend between the two.
      // A hand changing from one open shape to another (shapeFrom → shape, shapeMix 0 → 1) blends both presets, and their
      // knuckle offsets, before the fist blend, so no finger jumps between frames.
      const k = 1 - Math.max(0, Math.min(1, a.open || 0)), name = n => n || (k < 1 ? 'palm' : 'knife');
      const toSet = (shapes[name(a.shape)] || shapes.knife)[S], fromSet = (shapes[name(a.shapeFrom ?? a.shape)] || shapes.knife)[S], fistSet = shapes.fist[S];
      const m = a.shapeMix === undefined ? 1 : Math.max(0, Math.min(1, a.shapeMix));
      const knuckle = (n, b) => (rules.knuckleSets?.[name(n)] || rules.knuckles)?.[S]?.[b];
      for (const b of HAND_BONES) {
        const kt = knuckle(a.shape, b), kf = knuckle(a.shapeFrom ?? a.shape, b);
        const loc = m === 1 ? kt?.map(x => x * (1 - k)) ?? null : kt || kf ? [0, 1, 2].map(i => ((kf?.[i] || 0) + ((kt?.[i] || 0) - (kf?.[i] || 0)) * m) * (1 - k)) : null;
        const open = m < 1 ? fromSet[b].clone().slerp(toSet[b], m) : toSet[b].clone();   // (three's slerp re-normalises even at 1)
        derive(`${b}.${S}`, open.slerp(fistSet[b], k), loc);
      }
      const lat = l.lateral ? V(l.lateral) : new THREE.Vector3(1, 0, 0).applyAxisAngle(Y, l.yaw * Math.PI / 180);
      const hip = V(l.hip), knee = V(l.knee), ank = V(l.ankle);
      set('thigh.' + S, hip, quatFromFrames(frame(knee.clone().sub(hip), lat), r0.thigh));
      set('shin.' + S, knee, quatFromFrames(frame(ank.clone().sub(knee), lat), r0.shin));
      // Feet: the lesson's yaw and pitch, measured against this mesh's own rest heading (the base foot toes out a little).
      // A foot may also roll about its own length (a side kick's edge leads; a turning kick lands on the instep).
      const footRot = new THREE.Quaternion().setFromEuler(new THREE.Euler(l.pitch * Math.PI / 180, l.yaw * Math.PI / 180, (l.roll || 0) * Math.PI / 180, 'YXZ'));
      // Undo the rest foot's own heading and toe drop, so a flat lesson foot puts heel and ball on the floor together.
      const toe = av.toes.find(t => t.S === S); bendToes(toe, ank, footRot, l.toes || 0);
      set('foot.' + S, ank, footRot.multiply(toe.flat));
    }
    bonesMeta.forEach((b, i) => {
      if (!world.has(b.name)) derive(b.name);
      const w = world.get(b.name), bone = av.bones[i];
      if (b.parent < 0) { bone.position.copy(w.pos); bone.quaternion.copy(w.quat); return; }
      const pw = world.get(bonesMeta[b.parent].name), inv = pw.quat.clone().invert();
      bone.position.copy(w.pos.clone().sub(pw.pos).applyQuaternion(inv)); bone.quaternion.copy(inv.multiply(w.quat));
    });
    hangBelt();
    av.root.updateMatrixWorld(true);
  }
  /* The toes bend back at the ball by as much as the floor needs: flat on it while the ball is down, then less and less as the ball
     rises, until they leave it straight; or by `back` degrees, as a front kick pulls them back. */
  function bendToes(toe, ankle, footRot, back) {
    const joint = new THREE.Vector3(0, TOES.up, TOES.ahead).applyQuaternion(footRot).add(ankle), down = Math.asin(Math.max(-1, Math.min(1, -new THREE.Vector3(0, 0, 1).applyQuaternion(footRot).y)));
    const most = Math.asin(Math.max(-1, Math.min(1, (joint.y - TOES.under) / TOES.long))), over = (down - most) * 180 / Math.PI, bend = Math.max(back, over > 20 ? over : 2 * Math.log(1 + Math.exp(over / 2)));
    toe.bone.quaternion.setFromAxisAngle(X.clone().applyQuaternion(toe.flat.clone().invert()).applyQuaternion(R['foot.' + toe.S].q.clone().invert()), -bend * Math.PI / 180);
  }
  /* Where each belt end lies. It is turned forward, about the knot, until it is clear of the thigh under it (`need`); from a thigh raised
     higher than it can lie on it slips off, away from that leg, and hangs beside it. Each thigh is a round bar as thick as its trouser
     leg is drawn (fitted to all the stances: with a thinner one the ends sank into the front thigh under the knot), cut by the belt
     end's own upright plane in a row of discs; every term eases in and out, so the ends never jump. */
  function hangBelt() {
    const hips = world.get('pelvis'), back = R.pelvis.q.clone().multiply(hips.quat.clone().invert()), deg = 180 / Math.PI;
    const inHips = name => world.get(name).pos.clone().sub(hips.pos).applyQuaternion(back).add(R.pelvis.head).toArray(), thighs = ['L', 'R'].map(S => [inHips('thigh.' + S), inHips('shin.' + S)]);
    const need = (e, slant, [hip, knee]) => {
      let sum = 1;   // a smooth maximum of the angles, never below 0
      for (let k = 1; k <= 10; k++) {
        const u = k / 10, r = u < .3 ? .145 : .145 - .06 * (u - .3), c = hip.map((v, i) => v + (knee[i] - v) * u), dy = e.top[1] - c[1], dz = c[2] - e.top[2], far = Math.hypot(dy, dz) || 1e-6;
        const aside = c[0] - e.top[0] - Math.sin(slant / deg) * Math.min(far, BELT_LONG), disc = Math.sqrt(Math.max(0, r * r - aside * aside)); if (disc < 1e-4) continue;
        const angle = Math.atan2(dz, Math.max(dy, .07)) * deg + (far > disc ? Math.asin(disc / far) * deg : 90) + 2, reach = smooth((BELT_LONG + .03 - (far - disc)) / .06), beside = smooth(disc / (.75 * r));
        if (angle > 0) sum += Math.exp(angle * reach * beside / SOFT) - 1;
      }
      return SOFT * Math.log(sum);
    };
    const lifted = ['L', 'R'].map(S => smooth((world.get('foot.' + S).pos.y - .12) / .2));   // (on a leg that stands, however low the stance, the end stays)
    for (const e of av.belt) {   // as a thigh rises past what the end can lie on, it lets go: less forward, more aside
      const rest = Math.atan2(e.tip[0] - e.top[0], e.top[1] - e.tip[1]) * deg, up = thighs.map(t => need(e, rest, t)), off = up.map((a, i) => { const w = lifted[i]; return smooth((a - 42) / 70) * w + smooth((a - 76) / 46) * (1 - w); }), aside = SLIP * (off[1] - off[0]);
      // Beside a raised leg it lies on the standing thigh where it hangs then, no longer straight below the knot.
      const on = up.map((a, i) => a + (off[1 - i] ? (need(e, rest + aside, thighs[i]) - a) * off[1 - i] : 0)), lies = on.map((a, i) => a * (1 - off[i]) + (e.top[0] > 0 ? 14 : 10) * off[i]);
      e.bone.quaternion.setFromAxisAngle(X, -Math.max(...lies) / deg).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), aside / deg));
    }
  }
  apply.lift = lift; apply.world = world;
  return apply;
}
return {buildAvatar, createPoser};
}
