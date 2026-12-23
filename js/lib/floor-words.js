/* The words that go with a floor pattern (floor-map.js), for the text versions and the lesson: how the form goes over the floor, and how the
   map is read. tests/floor-pattern.test.mjs compares what they say with the motion data. */
const THREE_LINES = 'You walk three lines from side to side, each one farther ahead, and the line that joins them.';
const FAR_LINE_FIRST = 'You walk a line from side to side at the start, then straight ahead to another one at the far end. On the way back you walk a third one, between the two.';
const LETTER_I = 'The lines look like a capital letter I. You walk a line from side to side at the start, a long line ahead, and another one from side to side at the far end. After the long way back you walk the first line again.';
/* Where the figure stays on one side of the middle and the diagrams go to both: the map follows the figure, so the words say it. */
const oneSide = (line, side) => `In this lesson ${line} lies only on the ${side}. Diagrams in books draw it to both sides.`;
const HOME = 'You end where you began.', BEHIND = 'In this lesson you end behind the place where you began.';

export const FLOOR_WORDS = {
  'taegeuk-1': `${THREE_LINES} Then you walk straight back. ${HOME}`,
  'taegeuk-2': `${THREE_LINES} Then you walk straight back. ${oneSide('the far line', 'right')} ${HOME}`,
  'taegeuk-3': `${THREE_LINES} Then you walk straight back. ${oneSide('the second of these lines', 'left')} ${HOME}`,
  'taegeuk-4': `${FAR_LINE_FIRST} In this lesson the second and the third of these lines lie only on the right. Diagrams in books draw them to both sides. ${HOME}`,
  'taegeuk-5': `${FAR_LINE_FIRST} ${HOME}`,
  'taegeuk-6': `${THREE_LINES} On the way back you step backward and keep facing ahead. ${oneSide('the far line', 'left')} ${HOME}`,
  'taegeuk-7': `${THREE_LINES} Then you walk straight back. ${HOME}`,
  'taegeuk-8': `You go straight ahead first, to a line from side to side at the far end. On the way back you walk two more: one in the middle, and one at the start. ${oneSide('the line at the start', 'left')} ${HOME}`,
  koryo: `You walk a line from side to side at the start, then a long line ahead that goes past a second one. You walk that second line on the way back. ${HOME}`,
  keumgang: `The lines look like the Chinese character for mountain: one line from side to side, with three lines going up from it. You walk the middle one first, then the one on the left, then the one on the right. ${HOME}`,
  taebaek: `${LETTER_I} ${HOME}`,
  pyongwon: `The whole form stays on one line from side to side. You go to the left first, then to the right. ${HOME}`,
  sipjin: `The lines cross like a plus sign, and books draw its four arms equally long. You go to the left and to the right, then a long way back, and then ahead past the start. ${BEHIND}`,
  jitae: `You walk a line from side to side at the start, then a long line ahead. The way back goes past the start, to a short line behind it. ${BEHIND}`,
  'chon-ji': `The lines cross like a plus sign, with the start in the middle. You go out to each of the four sides twice. ${HOME}`,
  'dan-gun': `${LETTER_I} ${HOME}`,
  'do-san': `You walk straight ahead, from a line at the start to a line at the far end. There you go out on two slanting lines, first back to the right, then back to the left, and walk back to the first line. ${HOME}`,
  'won-hyo': `${LETTER_I} ${HOME}`,
  'yul-gok': `After a step to each side you go out on two slanting lines, like a letter V: first ahead to the right, then ahead to the left. Then a long line goes up the middle, past a line from side to side, and back to the start. ${HOME}`,
  'joong-gun': `${LETTER_I} ${HOME}`,
  'songahm-1': `The whole form stays on one straight line. You begin in the middle of it, go ahead to one end, back past the start to the other end, and back to the middle. ${HOME}`,
  'songahm-2': `You walk around a rectangle that lies on your left. The start is in the middle of its right side. You go ahead, to the left, back, and to the right. ${HOME}`,
  'songahm-3': `You walk around a rectangle that lies on your right. The start is in the middle of its left side. You go ahead, to the right, back, and to the left. ${HOME}`,
};

/** How to read the map: the same for every form, except for the dashed line. */
export const readMap = (map) => 'You see the floor from above. The top of the map is the way you face at the start. Each number stands beside the spot where that movement ends, and the point on its label shows the way your stance faces there. In most side kicks it shows the way the kick goes. Your eyes may look another way.'
  + (map.steps.length ? ' The dashed line is a step across, from one line to another.' : '') + ' The map follows the figure in the lesson, so your own steps can be longer or shorter.';

/** How the books of each style show the same map: [text, address and title of an example]. */
export const BOOKS = {
  wt: ['Some books print the map the other way up.', 'https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf', 'Poomsae cards of the German Taekwondo Union'],
  itf: ['ITF booklets name the directions with letters: D is ahead of you at the start, C behind you, B on your left and A on your right.', 'https://itf-d.de/files/itf-d/downloads/taekwondo/english/Tul/01%20Chon-Ji%20Tul%20booklet.pdf', 'Chon-Ji booklet of ITF Germany'],
  ata: ['ATA sheets name the directions like a compass: east is ahead of you at the start, west behind you, north on your left and south on your right.', 'https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf', 'Songahm 1 sheet of ATA Martial Arts'],
};
