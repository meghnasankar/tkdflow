/* What a place in a form is called. People count movements (“Taegeuk 2 has 18, I stopped at movement 10”), so that is the number they read. A movement
   with more than one picture says in a word which one it is: “Movement 10 (kick)”. The number of the picture stays in addresses and in the data. */

/* The last word of a name says what is done. These alone would say too little. */
const LONGER = { break: 'knee break', chamber: 'grasp', ready: 'diamond ready', release: 'wrist release', turn: 'wrist turn' };

/** The words for the pictures of one movement, from their names. Two that would be the same are counted: “kick”, “punch 1 of 2”, “punch 2 of 2”. */
export function pictureWords(names) {
  const words = names.map((name) => { const last = name.split(' + ')[0].split(' ').at(-1).toLowerCase(); return LONGER[last] ?? last; });
  return words.map((word, i) => { const many = words.filter((w) => w === word).length; return many > 1 ? `${word} ${words.slice(0, i + 1).filter((w) => w === word).length} of ${many}` : word; });
}

/** The label of a pose, “Movement 4”, “Movements 5–6” or “Movement 14 (kick)”; null for the ready position and the return to it. */
export function officialLabel(pose) {
  if (!pose.official) return null;
  const nums = pose.official;
  const base = nums.length > 1 ? `Movements ${nums[0]}–${nums.at(-1)}` : `Movement ${nums[0]}`;
  return pose.subpose ? `${base} (${pose.subpose})` : base;
}

/** The label with the number of movements in the form: “Movement 10 of 18 (kick)”. */
export const ofTotal = (label, total) => label.replace(/^Movements? \S+/, `$& of ${total}`);
/** The label for the middle of a sentence; a pose without one is the ready position, or at the end the return to it. */
export const placeName = (label, index) => (label ? label.replace('Movement', 'movement') : index ? 'the return to ready' : 'the ready position');
/** The label where there is little room, as on a printed chart: “14 (kick)”. */
export const shortLabel = (label) => label.replace(/^Movements? /, '');

/** The labels where somebody is asked for the move: “Movement 14 (kick)” would tell the answer, so it becomes “Movement 14 (picture 1 of 2)”. */
export function testLabels(labels) {
  const bases = labels.map((text) => text.replace(/ \([^)]+\)$/, ''));
  return labels.map((text, i) => (bases[i] === text ? text : `${bases[i]} (picture ${i - bases.indexOf(bases[i]) + 1} of ${bases.filter((base) => base === bases[i]).length})`));
}
