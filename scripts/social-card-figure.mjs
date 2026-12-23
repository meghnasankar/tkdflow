/* Browser-only: draws the figures of the link preview pictures that the forms library has no picture of. The page around it
   is made and photographed by scripts/build-social-cards.mjs. Poses, camera and character are those of the lessons and of
   referee practice; nothing is posed by hand here. */
import * as THREE from '/vendor/three/three.module.js';
import {createAvatar} from '/js/animation/avatar.js';
import {createLights} from '/js/animation/stage.js';
import {createFormMotion} from '/js/animation/form-motion.js';
import * as original from '/js/animation/taegeuk-1-motion.js';
import {createArena} from '/js/referee/arena.js';
import {sceneOf} from './social-card-scene.mjs';

const frames = async (n) => { for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame); };

/** The edges of what is drawn on a transparent canvas, in the pixels of the picture. */
function edges(canvas) {
  const {width, height} = canvas, copy = Object.assign(document.createElement('canvas'), {width, height}).getContext('2d');
  copy.drawImage(canvas, 0, 0);
  const {data} = copy.getImageData(0, 0, width, height), at = canvas.getBoundingClientRect(), out = {left: width, top: height, right: 0, bottom: 0};
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 30) {
    out.left = Math.min(out.left, x); out.right = Math.max(out.right, x + 1); out.top = Math.min(out.top, y); out.bottom = Math.max(out.bottom, y + 1);
  }
  return {left: out.left + at.left, top: out.top + at.top, right: out.right + at.left, bottom: out.bottom + at.top};
}

/** One performer in a pose of a lesson, fitted to the height of the canvas. The foot nearest the camera is drawn larger than the
    box around the pose allows for; the factor 1.22 leaves room for it. */
async function drawFigure(canvas, {form, pose, angle}) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true});
  renderer.setSize(width, height, false); renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), lighting = new THREE.Group(); createLights(lighting); scene.add(lighting);
  const actor = await new Promise((resolve, reject) => { const a = createAvatar({onReady: () => resolve(a), onError: reject}); });
  scene.add(actor.root);
  const motion = form === 'taegeuk-1' ? original : createFormMotion(await (await fetch(`/data/lessons/${form}.json`)).json());
  const p = motion.poseAtIndex(pose), facing = p.chestYaw ?? p.yaw;
  actor.applyPose(p); actor.root.position.set(-p.pelvis[0], 0, -p.pelvis[2]); actor.root.updateMatrixWorld(true);
  lighting.rotation.y = facing * Math.PI / 180;
  const box = new THREE.Box3().setFromObject(actor.root, true), target = box.getCenter(new THREE.Vector3()), a = (facing + angle) * Math.PI / 180;
  const camera = new THREE.PerspectiveCamera(20, width / height, .1, 30), tall = box.max.y - box.min.y;
  camera.position.copy(target).addScaledVector(new THREE.Vector3(Math.sin(a), .1, Math.cos(a)).normalize(), tall / 2 / Math.tan(Math.PI / 18) * 1.22);
  camera.lookAt(target); renderer.render(scene, camera);
  return edges(canvas);
}

/** Two fighters in the arena of referee practice, at one moment of a scenario. */
async function drawArena(canvas, {time, view, zoom, ...scene}) {
  const arena = await new Promise((resolve, reject) => { const a = createArena(canvas, {onReady: () => resolve(a), onError: reject}); });
  arena.load(sceneOf(scene)); arena.setView(view); arena.zoom(zoom); arena.seek(time);
  await frames(5);
}

try {
  for (const canvas of document.querySelectorAll('canvas[data-figure]')) document.body.dataset.edges = JSON.stringify(await drawFigure(canvas, JSON.parse(canvas.dataset.figure)));
  for (const canvas of document.querySelectorAll('canvas[data-arena]')) await drawArena(canvas, JSON.parse(canvas.dataset.arena));
  await document.fonts.ready; await frames(3);
  document.body.dataset.ready = 'true';
} catch (error) { document.body.dataset.error = error.stack || String(error); }
