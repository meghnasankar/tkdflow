/* Browser-only: draws the pictures of “Find the mistake” for scripts/render-mistake-pictures.mjs. The figure and its light are the lessons'. The camera has no
   perspective and stands at the same place for both poses of a pair, so that nothing but the mistake is different. */
import * as THREE from '/vendor/three/three.module.js';
import { createAvatar } from '/js/animation/avatar.js';
import { createLights, createContactShadows } from '/js/animation/stage.js';

const RAD = Math.PI / 180, SHARP = 2;   // drawn twice as large and made smaller: clean edges
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

/** The edges of the figure on its transparent canvas, in pixels of the picture. */
function edgesOf(canvas) {
  const { width, height } = canvas, copy = canvasOf(width, height).getContext('2d', { willReadFrequently: true });
  copy.drawImage(canvas, 0, 0);
  const { data } = copy.getImageData(0, 0, width, height);
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 30) {
    left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  return [left, top, right, bottom].map((v) => Math.round(v / SHARP));
}

globalThis.openStudio = async ({ width, height, background, quality }) => {
  const canvas = canvasOf(width * SHARP, height * SHARP), renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(), lighting = new THREE.Group(), floor = createContactShadows();
  createLights(lighting); scene.add(lighting);
  const actor = await new Promise((done, fail) => { const a = createAvatar({ onReady: () => done(a), onError: fail }); });
  const place = new THREE.Group(); place.add(actor.root, floor.root); scene.add(place);
  /** One picture: the address of its data, and the edges of the figure in it. `aim` is the middle of the picture in the room, `from` and `tilt` where the camera stands. */
  globalThis.drawFigure = ({ pose, aim, from, tilt, scale, light }) => {
    const camera = new THREE.OrthographicCamera(-width / 2 / scale, width / 2 / scale, height / 2 / scale, -height / 2 / scale, 0.1, 30), a = from * RAD, e = tilt * RAD, at = new THREE.Vector3(0, aim[1], 0);
    actor.applyPose({ t: 0, ...pose }); floor.update(pose); place.position.set(-aim[0], 0, -aim[2]); lighting.rotation.y = light * RAD;
    camera.position.copy(at).addScaledVector(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), 10); camera.lookAt(at);
    floor.root.visible = false; renderer.render(scene, camera);
    const edges = edgesOf(canvas);
    // A foot high in the air throws no shade: here it would only be a stain in the empty corner.
    ['left', 'right'].forEach((side, i) => { floor.root.children[i].visible = pose.legs[side].ankle[1] < 0.2; });
    floor.root.visible = true; renderer.render(scene, camera);
    const picture = canvasOf(width, height), ctx = picture.getContext('2d');
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, 0, 0, width, height);
    return { url: picture.toDataURL('image/webp', quality), edges };
  };
  return true;
};
