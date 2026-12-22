/* What the sources say about sizes and heights, written down apart from js/animation/stances.js and techniques.js.
   Stances, in the units the sources use: the
   performer's own foot length, shoulder width (outside to outside) and standing height. A range covers what the sources give and
   what was measured on high-ranked performers. Ways of measuring (the stance's own directions, the lead foot ahead):
   overall: rear foot's hindmost point to the front toes; toes: big toe to big toe, front to back; heels: ankle to ankle, front to
   back; gap: between the inner edges, sideways; insteps: middle to middle, sideways; edges: outer edge to outer edge; turn: how far
   a foot points out from the way the stance faces (minus: in); bend: how far a knee is from straight; share: where the hips are
   between the feet (0 over the rear one); rearHip: how far the rear leg's hip joint is ahead of its ankle. A size the source calls
   approximate has a tenth either way. */
export const FOOT = .26, SHOULDERS = .50, HEIGHT = 1.85;   // this performer's, m (checked against the drawn figure)
const ft = (a, b) => [a * FOOT, b * FOOT], sw = (a, b) => [a * SHOULDERS, b * SHOULDERS], tall = (a, b) => [a * HEIGHT, b * HEIGHT], STRAIGHT = [0, 15], AHEAD = [-6, 6];
export const SOURCES = {
  kukkiwon: 'https://web.archive.org/web/20101125103015/http://www.kukkiwon.or.kr:80/viewfront/eng/data/technique_basic2.jsp',
  wt: 'https://d17nlwiklbtu7t.cloudfront.net/983/document/Poomsae_scoring_guidelines.pdf',
  dtu: 'https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf',
  medallists: 'https://www.kci.go.kr/kciportal/landing/article.kci?arti_id=ART002119499',   // front stance measured on 20 national medallists
  horse: 'https://www.koreascience.or.kr/article/JAKO201420947476351.pdf',                 // knee angles leaving the horse stance
  itf: 'https://tigertkd.co.nz/wp-content/uploads/2020/06/Technqiues-Handbook-2017.pdf',
  itfText: 'https://www.caterhamschool.co.uk/wp-content/uploads/2016/10/Taekwon-Do-Information-Sheets-10-09-29.pdf',
  itfEssay: 'https://members.itkd.co.nz/reference/essays/13-stances.pdf',
  ata: 'https://www.youtube.com/watch?v=NmkRXAISXfs',                                       // measured on the ATA's own videos: its sheets give no sizes
  ataBack: 'https://www.youtube.com/watch?v=bqw0A128zAg',
  itfBlocks: 'https://www.kidokwan.org/articles/technical-taekwon-do-articles/blocking-in-taekwon-do/',
  itfTheory: 'https://itftkdtheory.com/practice-guide.html',
  ataSheets: 'https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf',
};
export const SIZES = {
  wt: {
    parallel: {gap: ft(.75, 1.2), leadTurn: AHEAD, rearTurn: AHEAD, leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['kukkiwon', 'wt']},
    closed: {gap: ft(-.05, .1), toes: ft(-.05, .05), leadTurn: AHEAD, rearTurn: AHEAD, leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['kukkiwon']},
    walking: {overall: ft(2.65, 3.2), gap: ft(-.25, .35), leadTurn: AHEAD, rearTurn: [0, 32], leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['kukkiwon', 'wt']},
    front: {overall: ft(4, 4.75), gap: ft(.3, 1), leadTurn: AHEAD, rearTurn: [15, 32], leadBend: [38, 58], rearBend: STRAIGHT, share: [.5, .72], from: ['wt', 'medallists', 'dtu']},
    back: {overall: ft(2.8, 3.3), leadTurn: AHEAD, rearTurn: [84, 96], leadBend: [12, 38], rearBend: [50, 70], rearHip: [-.05, .13], from: ['kukkiwon', 'wt', 'dtu']},
    horse: {gap: ft(1.75, 2.4), leadTurn: AHEAD, rearTurn: AHEAD, leadBend: [45, 65], rearBend: [45, 65], share: [.4, .6], from: ['kukkiwon', 'wt', 'horse']},
    cat: {heels: ft(.75, 1.15), rearTurn: [20, 36], leadBend: [45, 75], rearBend: [45, 75], share: [0, .3], onBall: 'lead', from: ['kukkiwon', 'wt', 'dtu']},
    'wide-parallel': {gap: ft(1.75, 2.4), leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['dtu']},
    left: {square: [84, 96], leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['wt']},
    right: {square: [84, 96], leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['wt']},
  },
  itf: {
    parallel: {edges: sw(.9, 1.1), leadTurn: AHEAD, rearTurn: AHEAD, leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['itf']},
    closed: {gap: ft(-.05, .1), toes: ft(-.05, .05), leadTurn: AHEAD, rearTurn: AHEAD, leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['itfEssay']},
    walking: {toes: sw(1.35, 1.65), insteps: sw(.85, 1.1), leadTurn: AHEAD, rearTurn: [19, 31], leadBend: [28, 48], rearBend: STRAIGHT, share: [.4, .65], from: ['itf', 'itfText']},
    back: {overall: sw(1.35, 1.65), leadTurn: [-21, -9], rearTurn: [69, 81], leadBend: [8, 28], rearBend: [25, 48], share: [.2, .42], from: ['itf', 'itfEssay']},
    fixed: {toes: sw(1.35, 1.65), leadTurn: [-21, -9], rearTurn: [69, 81], leadBend: [15, 45], rearBend: [15, 45], share: [.4, .6], from: ['itfText', 'itfEssay']},
    horse: {gap: sw(1.35, 1.65), leadTurn: AHEAD, rearTurn: AHEAD, leadBend: [35, 60], rearBend: [35, 60], share: [.4, .6], from: ['itfText', 'itfEssay']},
    'rear-foot': {smallToes: sw(.75, 1.1), leadTurn: [-31, -19], rearTurn: [69, 81], rearBend: [18, 45], leadBend: [18, 45], share: [0, .3], onBall: 'lead', from: ['itfText', 'itfEssay']},
    low: {toes: [1.5 * SHOULDERS + FOOT - .06, 1.5 * SHOULDERS + FOOT + .06], insteps: sw(.85, 1.1), leadTurn: AHEAD, rearTurn: [19, 31], leadBend: [35, 60], rearBend: STRAIGHT, from: ['itfText']},
  },
  ata: {
    parallel: {insteps: tall(.23, .33), leadBend: STRAIGHT, rearBend: STRAIGHT, from: ['ataBack']},
    front: {heels: tall(.40, .49), insteps: tall(.14, .34), leadTurn: AHEAD, rearTurn: [20, 50], rearBend: STRAIGHT, leadBend: [35, 65], from: ['ata']},
    back: {heels: tall(.27, .48), leadTurn: AHEAD, rearTurn: [80, 96], leadBend: [5, 30], rearBend: [50, 75], share: [.15, .42], from: ['ataBack']},
    horse: {insteps: tall(.49, .60), leadTurn: [-6, 20], rearTurn: [-6, 20], leadBend: [40, 65], rearBend: [40, 65], share: [.4, .6], from: ['ata']},
  },
};

/* Heights, over the hips, of this performer's own landmarks (checked against the drawn figure). */
export const MARKS = {belt: .04, solar: .27, shoulder: .455, chin: .58, philtrum: .65, eyes: .70, forehead: .76};
export const FIST = .095;   // the width of a fist, the unit of the guidelines
/* Technique → the point that is measured (fist: its middle; tip: the end of the fist; fingers: the fingertips; wrist), the landmark it
   is level with, and by how much it may be below or above it; `arm`: the angle inside the elbow; `face`: how far the wrist is from the
   head, skin to skin on the drawn figure; `other`: the same for the other hand; `thigh`: how far the fist is from the thigh, skin to skin, in a front stance
   (the guideline's picture; in a walking stance the thigh is upright and further off). An arm the guideline calls straight is drawn with
   the elbow up to 30 degrees short of it: a sleeve's worth, so that no elbow snaps straight. */
const bent = [88, 126], straight = [150, 181], level = [-.06, .07];
export const HEIGHTS = {
  wt: {
    'middle-punch': {point: 'fist', mark: 'solar', by: level, arm: straight, from: ['wt']},
    'side-punch': {point: 'fist', mark: 'solar', by: level, arm: straight, from: ['wt']},
    'high-punch': {point: 'fist', mark: 'philtrum', by: level, arm: straight, from: ['wt']},
    'low-block': {point: 'fist', mark: 'belt', by: [-.08, .04], arm: straight, thigh: [1.4 * FIST, 2.6 * FIST], from: ['wt']},
    'high-block': {point: 'wrist', mark: 'forehead', by: [-.05, .12], face: [.6 * FIST, 1.5 * FIST], from: ['wt']},
    'knifehand-high-block': {point: 'wrist', mark: 'forehead', by: [-.05, .12], face: [.6 * FIST, 1.5 * FIST], from: ['wt']},
    'inside-block': {point: 'tip', mark: 'shoulder', by: [-.05, .05], arm: bent, from: ['wt']},
    'outside-block': {point: 'tip', mark: 'shoulder', by: [-.05, .05], arm: bent, from: ['wt']},
    'knifehand-block': {point: 'fingers', mark: 'shoulder', by: level, arm: bent, from: ['wt']},
    'knifehand-side-block': {point: 'fingers', mark: 'shoulder', by: level, arm: bent, from: ['wt']},
    'double-knifehand-block': {point: 'fingers', mark: 'shoulder', by: level, arm: bent, other: {point: 'wrist', mark: 'solar', by: [-1.6 * FIST, .03]}, from: ['wt']},
    'backfist': {point: 'fist', mark: 'philtrum', by: [-.08, .05], arm: bent, from: ['wt']},
  },
  itf: {
    'middle-punch': {point: 'fist', mark: 'shoulder', by: level, arm: straight, from: ['itfTheory']},
    'high-punch': {point: 'fist', mark: 'eyes', by: level, arm: straight, from: ['itfBlocks']},
    'low-block': {thigh: [.13, .27], arm: straight, from: ['itfTheory']},   // (20 cm over the thigh)
    'outside-block': {point: 'tip', mark: 'eyes', by: level, from: ['itfBlocks']},
    'inner-forearm-outward-block': {point: 'tip', mark: 'shoulder', by: level, from: ['itfBlocks']},
    'knifehand-block': {point: 'fingers', mark: 'shoulder', by: level, from: ['itfTheory']},
    'forearm-guarding-block': {point: 'tip', mark: 'shoulder', by: level, from: ['itfBlocks']},
  },
  // The ATA's sheets name the section only: high is the face, middle the trunk, low at the belt and below.
  ata: {
    'middle-punch': {between: [MARKS.belt, MARKS.shoulder], from: ['ataSheets']},
    'high-punch': {between: [MARKS.chin, MARKS.forehead], from: ['ataSheets']},
    'low-block': {between: [-.12, .06], from: ['ataSheets']},
  },
};

/* Where the scoring guidelines have both hands before the technique goes out (their "preparatory position"). Heights are over the
   hips, `by` below and above; places in the chest's own frame: `across` (m, + to the working hand's own side), `ahead`. `near`: within
   that far of a point (the other shoulder; the other arm's elbow or armpit). `palm`: up, down. */
const atShoulder = {height: [MARKS.shoulder - 1.1 * FIST, MARKS.shoulder + .10]}, atHip = {height: [-.02, .14], ahead: [-.12, .16], palm: 'up'};
export const PREPARED = {
  'low-block': {me: {near: ['otherShoulder', .18]}, other: {height: [MARKS.belt, .20], palm: 'down'}},
  'high-block': {me: {height: [0, .16], across: [-.16, .04], palm: 'up'}, other: {...atShoulder, palm: 'down'}},
  'inside-block': {me: {height: [MARKS.shoulder, MARKS.shoulder + .15], arm: [70, 110]}, other: {ahead: [.30, .60], across: [-.12, .12]}},
  'outside-block': {edge: 'outer', me: {near: ['otherElbow', .16], palm: 'up'}, other: {...atShoulder, palm: 'down'}},
  'knifehand-block': {me: {near: ['otherElbow', .16], palm: 'up'}, other: {...atShoulder, palm: 'down'}},
  'knifehand-side-block': {me: {near: ['otherElbow', .16], palm: 'up'}, other: {...atShoulder, palm: 'down'}},
  'double-knifehand-block': {me: {height: [MARKS.belt, .20], across: [-.16, .08], palm: 'up'}, other: {...atShoulder, ahead: [-.25, .10]}},
  'middle-punch': {me: atHip, other: {height: [MARKS.solar - FIST, MARKS.solar + FIST], ahead: [.30, .60]}, stepping: true},
  'high-punch': {me: atHip, other: {height: [MARKS.philtrum - 1.2 * FIST, MARKS.philtrum + FIST], ahead: [.30, .60]}, stepping: true},
  'backfist': {me: {near: ['otherArmpit', .26], palm: 'down'}, other: {...atShoulder, palm: 'down'}},   // (a hand's width in front of it: any closer, the drawn sleeves cut into each other on the way out)
};
