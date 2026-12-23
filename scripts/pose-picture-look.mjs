/* How the pictures of the poses look and where they are: for the script that draws them (build-pose-pictures.mjs) and the one that writes the
   pages they are on (build-companions.mjs). */
export const FOLDER = 'assets/poses';
export const pictureFile = (form, n) => `${FOLDER}/${form}/${n}.webp`;

/* `scale` is pixels for one meter, the same for every picture of the site: the widest kick just fits. `ground` is the line of the floor below
   the hips, `tilt` how far the camera looks down (degrees). The background is a little darker than the uniform, so that a printer keeps its edge. */
export const LOOK = Object.freeze({ width: 320, height: 400, scale: 190, ground: 372, tilt: 9, background: '#e3e9ee', quality: 0.75 });
