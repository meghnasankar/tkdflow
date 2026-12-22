/* The referee practice arena: an octagonal contest area with its boundary line, two fighters (the lesson character)
   in blue (Chung) and red (Hong) trunk and head protectors, an orbit camera, and deterministic playback with
   slow motion and a contact marker. Everything is drawn from js/referee/scenarios.js. */
import * as THREE from '../../vendor/three/three.module.js';
import {createAvatar} from '../animation/avatar.js';
import {createLights} from '../animation/stage.js';
import {attachCameraInput} from '../animation/camera-input.js';
import {ARENA} from './scenarios.js';
import {carried, moving, paceAt, solveFighter, stateAt, strikePoint, trunkShellPoint, trunkRadius, toBody, TRUNK, HEAD, pastBoundary} from './fighter.js';
import {HOME, PRESETS, ZOOM, FOV, framing, cameraFor} from './framing.js';

export const COLOURS = Object.freeze({blue: 0x1d4fd8, red: 0xc8102e});

function octagon(apothem) {
  const r = apothem / Math.cos(Math.PI / 8), pts = [];
  for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; pts.push(new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r)); }
  return pts;
}
function arenaFloor() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({color: 0xd9dee3, roughness: .95}));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const outer = new THREE.Shape(octagon(ARENA.apothem + .9)), inner = new THREE.Shape(octagon(ARENA.apothem));
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(outer), new THREE.MeshStandardMaterial({color: 0x9aa6b2, roughness: .9}));
  const field = new THREE.Mesh(new THREE.ShapeGeometry(inner), new THREE.MeshStandardMaterial({color: 0x2f5f9e, roughness: .9}));
  for (const [m, y] of [[ring, .002], [field, .004]]) { m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; g.add(m); }
  // The boundary line: a white band just outside the contest area (crossing it is what counts).
  const lineShape = new THREE.Shape(octagon(ARENA.apothem + .05)); lineShape.holes.push(new THREE.Path(octagon(ARENA.apothem)));
  const lineMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .6});
  const line = new THREE.Mesh(new THREE.ShapeGeometry(lineShape), lineMat); line.rotation.x = -Math.PI / 2; line.position.y = .006; g.add(line);
  g.userData.lineMaterial = lineMat;
  return g;
}

/* The trunk protector (hogu): the moulded shell from fighter.js (the same surface that scores contact) with dark
   binding along its top and bottom edges. Built in the body frame; placed each frame at the pelvis, turned by the
   chest yaw and lean exactly as the scoring geometry is. */
export const SHELL_SEGMENTS = Object.freeze({around: 72, up: 14});
export function trunkProtector(colour) {
  const {around: U, up: V} = SHELL_SEGMENTS, pos = [], index = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i < U; i++) pos.push(...trunkShellPoint(i / U * Math.PI * 2, j / V));
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * U + i, b = j * U + (i + 1) % U, c = a + U, d = b + U; index.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(index); geo.computeVertexNormals();
  const group = new THREE.Group(); group.name = 'trunk-protector'; group.rotation.order = 'YXZ';
  const shell = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: colour, roughness: .5, side: THREE.DoubleSide}));
  shell.name = 'trunk-protector-shell'; shell.castShadow = true; group.add(shell);
  const trim = new THREE.MeshStandardMaterial({color: 0x1b1f24, roughness: .7});
  for (const v of [0, 1]) {
    const edge = new THREE.Mesh(binding(i => trunkShellPoint(i / U * Math.PI * 2, v, .002)), trim);
    edge.name = v ? 'trunk-protector-top-binding' : 'trunk-protector-bottom-binding'; edge.castShadow = true; group.add(edge);
  }
  return group;
}
const binding = pointAt => { const U = SHELL_SEGMENTS.around, pts = []; for (let i = 0; i < U; i++) pts.push(new THREE.Vector3(...pointAt(i)));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), U, .009, 8, true); };
export function placeProtector(group, pose) {
  group.position.set(...pose.pelvis); group.rotation.set((pose.lean || 0) * Math.PI / 180, (pose.chestYaw ?? pose.yaw) * Math.PI / 180, (pose.chestTilt || 0) * Math.PI / 180);
  if (pose.legs) rideUp(group, protectorBottoms(pose));
}
/* A raised knee doesn't go through the protector: the vest rides up over the thigh, as a real one does. At each angle
   round the body the drawn bottom edge is lifted to just above the trouser leg, the lift spreading to the angles either
   side as a stiff vest's does, by at most PROTECTOR_LIFT.max. The trouser leg as drawn (measured on the avatar through
   every kick): up to 15.5 cm round the thigh bone over its upper 60%, narrowing to 12–13.5 cm at the knee; only the leg beyond the hip joint counts
   (the trouser waist sits under the vest anyway). Every drawn point stays on the shell that scores (while the vest
   rides up, less of it is covered); standing, nothing moves. The legs are taken into the chest frame the shell is
   built in. */
export const PROTECTOR_LIFT = Object.freeze({trouser: .158, knee: .136, margin: .012, spread: 25 * Math.PI / 180, max: .15, step: .005});
function inTrouser(p, h, k) {
  const L = PROTECTOR_LIFT, d = [k[0] - h[0], k[1] - h[1], k[2] - h[2]], u = ((p[0] - h[0]) * d[0] + (p[1] - h[1]) * d[1] + (p[2] - h[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
  if (u <= 0 || u > 1) return false;
  return Math.hypot(h[0] + d[0] * u - p[0], h[1] + d[1] * u - p[1], h[2] + d[2] * u - p[2]) < (u < .6 ? L.trouser : L.trouser + (L.knee - L.trouser) * (u - .6) / .4);
}
export function protectorBottoms(pose) {
  const U = SHELL_SEGMENTS.around, L = PROTECTOR_LIFT, need = new Float64Array(U), bottoms = new Float64Array(U).fill(TRUNK.bottom);
  // A thigh pointing down can't reach the vest: the highest its trouser leg rises is at the hip, by the trouser's radius
  // times how far the thigh is from vertical. Standing, both are skipped and nothing is searched.
  const thighs = ['left', 'right'].map(s => [toBody(pose, pose.legs[s].hip), toBody(pose, pose.legs[s].knee)]).filter(([h, k]) => {
    const dy = (k[1] - h[1]) / Math.hypot(k[0] - h[0], k[1] - h[1], k[2] - h[2]); return dy >= 0 || h[1] + L.trouser * Math.sqrt(1 - dy * dy) >= TRUNK.bottom; });
  if (!thighs.length) return bottoms;
  for (let i = 0; i < U; i++) { const a = i / U * Math.PI * 2;
    for (let y = TRUNK.bottom; y <= TRUNK.bottom + L.max + 1e-9; y += L.step) { const r = trunkRadius(y, a), p = [Math.sin(a) * r, y, TRUNK.axisZ + Math.cos(a) * r];
      if (thighs.some(([h, k]) => inTrouser(p, h, k))) need[i] = y - TRUNK.bottom + L.margin; } }
  for (let i = 0; i < U; i++) { let m = 0;
    for (let j = 0; j < U; j++) { if (!need[j]) continue; const d = Math.abs(((i - j) / U * 2 + 3) % 2 - 1) * Math.PI; if (d < L.spread) m = Math.max(m, need[j] * Math.cos(d / L.spread * Math.PI / 2) ** 2); }
    bottoms[i] += Math.min(L.max, m); }
  return bottoms;
}
function rideUp(group, bottoms) {
  const ud = group.userData; if (ud.bottoms && ud.bottoms.every((b, i) => Math.abs(b - bottoms[i]) < 1e-6)) return; ud.bottoms = bottoms;
  const {around: U, up: V} = SHELL_SEGMENTS, shell = group.children.find(c => c.name === 'trunk-protector-shell'), P = shell.geometry.attributes.position;
  for (let j = 0; j <= V; j++) for (let i = 0; i < U; i++) P.setXYZ(j * U + i, ...trunkShellPoint(i / U * Math.PI * 2, j / V, 0, bottoms[i]));
  P.needsUpdate = true; shell.geometry.computeVertexNormals();
  const edge = group.children.find(c => c.name === 'trunk-protector-bottom-binding'); edge.geometry.dispose(); edge.geometry = binding(i => trunkShellPoint(i / U * Math.PI * 2, 0, .002, bottoms[i]));
}

/* The head protector, attached to the head bone (placed from the rest pose). */
const CROWN = .98;   // how far down from the top it is closed all the way round, in radians
export function addHeadGear(root, colour) {
  root.updateMatrixWorld(true);
  const chest = root.getObjectByName('chest'), head = root.getObjectByName('head') || root.getObjectByName('neck');
  if (!chest || !head) return null;
  const chestPos = chest.getWorldPosition(new THREE.Vector3());          // the pelvis point the scoring areas hang from
  const hg = new THREE.Mesh(new THREE.SphereGeometry(HEAD.radius, 36, 20, Math.PI / 2 + .62, Math.PI * 2 - 1.24, 0, Math.PI * .62), new THREE.MeshStandardMaterial({color: colour, roughness: .5, side: THREE.DoubleSide}));
  hg.name = 'head-protector'; hg.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(HEAD.radius, 36, 10, 0, Math.PI * 2, 0, CROWN), hg.material); crown.castShadow = true; hg.add(crown);   // over the crown and the forehead; the face stays open
  const local = new THREE.Vector3(chestPos.x + HEAD.centre[0], chestPos.y + HEAD.centre[1], chestPos.z + HEAD.centre[2]).applyMatrix4(new THREE.Matrix4().copy(head.matrixWorld).invert());
  hg.position.copy(local); hg.quaternion.copy(head.getWorldQuaternion(new THREE.Quaternion()).invert()); head.add(hg);
  // The protector's shell is snug: the hair it covers is pressed in to just under it (it stood up to 15 mm out through the
  // back of the shell); the ponytail still comes out behind. Only these fighters' own copy of the hair changes.
  const c = new THREE.Vector3(chestPos.x + HEAD.centre[0], chestPos.y + HEAD.centre[1], chestPos.z + HEAD.centre[2]), v = new THREE.Vector3(), under = HEAD.radius - .004;
  root.traverse(o => { if (!o.isSkinnedMesh || o.name !== 'hair') return; const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c); const r = v.length();
      if (r > under && r < HEAD.radius + .02 && (Math.abs(Math.atan2(v.x, v.z)) > .5 && Math.acos(v.y / r) < Math.PI * .64 || Math.acos(v.y / r) < CROWN + .06)) { v.multiplyScalar(under / r).add(c); P.setXYZ(i, v.x, v.y, v.z); } }
    P.needsUpdate = true; });
  return hg;
}

/* The gold flash where a blow landed, for .6 s from the contact, growing as it fades. Seen from the far side a hit is behind the fighter
   it landed on: a fainter copy shows through, so its place is never hidden. */
export function contactMarker() {
  const gold = 0xffc83d, marker = new THREE.Mesh(new THREE.SphereGeometry(.045, 20, 12), new THREE.MeshBasicMaterial({color: gold, transparent: true}));
  const ghost = new THREE.Mesh(marker.geometry, new THREE.MeshBasicMaterial({color: gold, transparent: true, depthTest: false, depthWrite: false})); ghost.renderOrder = 5; marker.visible = ghost.visible = false;
  /* `age`: seconds since the contact; `place()`: where the struck spot is now. */
  function show(age, place) {
    marker.visible = ghost.visible = age >= 0 && age <= .6; if (!marker.visible) return;
    for (const m of [marker, ghost]) { m.position.set(...place()); m.scale.setScalar(1 + 1.5 * age); }
    marker.material.opacity = .9 * (1 - age / .6); ghost.material.opacity = .4 * marker.material.opacity;
  }
  return {marker, ghost, show};
}

export function createArena(canvas, {onReady = () => {}, onError = () => {}, onFrame = () => {}} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe8edf1); scene.fog = new THREE.Fog(0xe8edf1, 10, 22);
  const camera = new THREE.PerspectiveCamera(FOV, 1, .05, 60), floor = arenaFloor(); scene.add(floor); const lights = createLights(scene, {wide: true});
  const flash = contactMarker(); scene.add(flash.marker, flash.ghost);
  const fighters = {}, hogu = {}; let loaded = 0, scenario = null, time = 0, playing = false, rate = 1, last = 0, frame = 0, span = {from: 0, to: 0};
  for (const side of ['blue', 'red']) {
    const actor = createAvatar({onReady() { addHeadGear(actor.root, COLOURS[side]); hogu[side].visible = true; if (++loaded === 2) { onReady(); request(); } }, onError});
    actor.root.name = side + '-fighter'; scene.add(actor.root); fighters[side] = actor;
    hogu[side] = trunkProtector(COLOURS[side]); hogu[side].name = side + '-trunk-protector'; hogu[side].visible = false; scene.add(hogu[side]);
  }
  // Orbit camera around the pair, framed for the whole exchange (js/referee/framing.js): drag to turn; pinch, the
  // wheel or the zoom buttons to look closer. At zoom 1 (the default, every preset and Reset view) both fighters stay
  // whole in the picture at any angle, from the first frame to the last.
  const view = {...HOME};
  let frameFit = null;
  const input = attachCameraInput(canvas, {onDrag(dAz, dEl) { view.azimuth += dAz; view.elevation = Math.max(2, Math.min(70, view.elevation + dEl)); request(); }, onPinch(f) { setZoom(view.zoom * f); }});
  function setZoom(z) { view.zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, z)); request(); }
  function poses(t) { return {blue: solveFighter(stateAt(scenario.keys.blue, t)), red: solveFighter(stateAt(scenario.keys.red, t))}; }
  function draw() {
    frame = 0; if (!scenario) return;
    const p = poses(time);
    for (const side of ['blue', 'red']) { fighters[side].applyPose(p[side]); placeProtector(hogu[side], p[side]); }
    lights.follow(p.blue.pelvis.map((v, i) => (v + p.red.pelvis[i]) / 2));   // both fighters' shadows, also at the edge of the area
    const cam = cameraFor(frameFit, view, camera.aspect);
    camera.position.set(...cam.position); camera.lookAt(...cam.target);
    // The flash stays on the spot that was struck as that fighter moves; the boundary line turns red once a foot is over it.
    const c = scenario.contact;
    flash.show(c ? time - scenario.tc : -1, () => { const hit = poses(scenario.tc); return carried(c.region, hit[c.on], p[c.on], strikePoint(hit[c.by], c.limb)); });
    const over = scenario.boundary && pastBoundary(p[scenario.boundary.fighter].legs[scenario.boundary.side], scenario.boundary.line) > 0;
    floor.userData.lineMaterial.color.set(over ? 0xff3b3b : 0xffffff);
    renderer.render(scene, camera);
    onFrame({time, playing, scenario});
  }
  function request() { if (!frame) frame = requestAnimationFrame(tick); }
  function tick(now) {
    frame = 0;
    if (playing) { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; time = Math.min(scenario.duration, time + dt * paceAt(time, rate, span)); if (time >= scenario.duration) playing = false; }
    last = playing ? now : 0; draw(); if (playing) request();
  }
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); request(); }
  const sizer = new ResizeObserver(resize); sizer.observe(canvas); resize();
  return {
    load(s) { scenario = s; frameFit = framing(s); span = moving(s); time = 0; playing = false; request(); },
    play() { if (!scenario) return; if (time >= scenario.duration) time = 0; playing = true; last = 0; request(); },
    pause() { playing = false; request(); },
    replay() { time = 0; this.play(); },
    seek(t) { time = Math.max(0, Math.min(scenario?.duration || 0, t)); playing = false; request(); },
    setRate(r) { rate = r; },
    zoom(factor) { setZoom(view.zoom * factor); },
    resetView() { Object.assign(view, HOME); request(); },
    setView(name) { if (PRESETS[name]) Object.assign(view, PRESETS[name], {zoom: 1}); request(); },
    get state() { return {time, playing, rate, duration: scenario?.duration || 0, view: {...view}}; },
    get ready() { return loaded === 2; },
    destroy() { input.detach(); sizer.disconnect(); renderer.dispose(); }
  };
}
