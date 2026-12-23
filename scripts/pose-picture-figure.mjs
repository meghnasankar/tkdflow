/* Browser-only: draws the pictures of the poses for scripts/build-pose-pictures.mjs. The figure, its light and its poses are the lessons'.
   Nothing here is posed by hand. The camera has no perspective, so that a foot in front is as large as a foot behind and every picture has
   the same scale: a low stance is lower on the paper too. */
import * as THREE from '/vendor/three/three.module.js';
import {createAvatar} from '/js/animation/avatar.js';
import {createLights, createContactShadows} from '/js/animation/stage.js';
import {createFormMotion} from '/js/animation/form-motion.js';
import * as original from '/js/animation/taegeuk-1-motion.js';

const RAD = Math.PI / 180, SHARP = 2;   // drawn twice as large and made smaller: clean edges
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), {width, height});

/** The edges of the figure on its transparent canvas, in pixels of the picture; the canvas is wider than the picture. */
function edgesOf(canvas) {
  const {width, height} = canvas, copy = canvasOf(width, height).getContext('2d', {willReadFrequently: true});
  copy.drawImage(canvas, 0, 0);
  const {data} = copy.getImageData(0, 0, width, height);
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 30) {
    left = Math.min(left, x); right = Math.max(right, x + 1); top = Math.min(top, y); bottom = Math.max(bottom, y + 1);
  }
  return [left, top, right, bottom].map((v) => v / SHARP);
}

async function open({width, height, scale, ground, tilt, background, quality}) {
  const wide = width * 2;   // room to find the middle of a figure that reaches far to one side
  const canvas = canvasOf(wide * SHARP, height * SHARP), renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true});
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(), lighting = new THREE.Group(), floor = createContactShadows(), place = new THREE.Group();
  createLights(lighting); scene.add(lighting, place);
  const actor = await new Promise((done, fail) => { const a = createAvatar({onReady: () => done(a), onError: fail}); });
  place.add(actor.root, floor.root);
  const camera = new THREE.OrthographicCamera(-wide / 2 / scale, wide / 2 / scale, height / 2 / scale, -height / 2 / scale, .1, 30);
  let known = '', motion = null;
  /** One picture: the address of its data, and the edges of the figure in it. */
  return async ({form, pose, from}) => {
    if (known !== form) { motion = form === 'taegeuk-1' ? original : createFormMotion(await (await fetch(`/data/lessons/${form}.json`)).json()); known = form; }
    const p = motion.poseAtIndex(pose), a = from * RAD, e = tilt * RAD;
    actor.applyPose(p); floor.update(p); place.position.set(-p.pelvis[0], 0, -p.pelvis[2]);
    lighting.rotation.y = motion.referencePlans[pose].after.facing * RAD;
    // The floor below the hips is always on the same line of the picture.
    const middle = (height / 2 - (height - ground)) / scale / Math.cos(e), back = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const aim = new THREE.Vector3(0, middle, 0);
    camera.position.copy(aim).addScaledVector(back, 10); camera.lookAt(aim);
    floor.root.visible = false; renderer.render(scene, camera);
    const [left, top, right, bottom] = edgesOf(canvas), x = Math.round((left + right) / 2 - width / 2);
    // A foot high in the air throws no shade: here its wide, faint one would only be a stain in the empty corner.
    ['left', 'right'].forEach((side, i) => { floor.root.children[i].visible = p.legs[side].ankle[1] < .2; });
    floor.root.visible = true; renderer.render(scene, camera);
    const picture = canvasOf(width, height), ctx = picture.getContext('2d');
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, x * SHARP, 0, width * SHARP, height * SHARP, 0, 0, width, height);
    return {url: picture.toDataURL('image/webp', quality), edges: [left - x, top, right - x, bottom].map((v) => Math.round(v))};
  };
}
globalThis.openStudio = async (look) => { globalThis.drawPose = await open(look); return true; };
