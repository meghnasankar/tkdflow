/* QR codes for links, drawn on this device: no library and no outside service ever sees the link.
   Written from ISO/IEC 18004:2006. Only what a link needs: byte mode, error correction level M (a code can still be read with
   about 15 % of it damaged) and versions 1 to 20. A code of version 20 has 97 squares on each side; more would be too fine for
   a camera that looks at a screen across a room.
   A code is a list of rows; each row is a list of 1 (dark) and 0 (light). */

/** Table 9, level M, version 1 first: error correction codewords in each block, number of blocks, data codewords in all. */
const BLOCKS = [
  [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 64], [24, 2, 86], [16, 4, 108], [18, 4, 124], [22, 4, 154], [22, 5, 182], [26, 5, 216],
  [30, 5, 254], [22, 8, 290], [22, 9, 334], [24, 9, 365], [24, 10, 415], [28, 10, 453], [28, 11, 507], [26, 13, 563], [26, 14, 627], [26, 16, 669],
];
/** Table E.1: rows and columns where the small squares stand. */
const SMALL_SQUARES = [
  [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
];
export const MAX_VERSION = BLOCKS.length;
/** The most bytes a version holds. The kind of data and the number of bytes come first: 12 bits, from version 10 on 20 bits. */
export const capacity = (version) => BLOCKS[version - 1][2] - (version < 10 ? 2 : 3);

/* ---------- codewords ---------- */

// Arithmetic in the field of 256 elements (6.5.2): powers of 2 and their logarithms.
const POWER = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { POWER[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0b100011101; }
const times = (a, b) => (a && b ? POWER[(LOG[a] + LOG[b]) % 255] : 0);

/** The error correction codewords of one block: the remainder of a division. */
export function errorCorrection(data, count) {
  let generator = [1];
  for (let i = 0; i < count; i++) generator = [...generator, 0].map((g, j) => g ^ times(generator[j - 1] || 0, POWER[i]));
  const rest = [...data, ...new Array(count).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const factor = rest[i];
    for (let j = 0; j <= count; j++) rest[i + j] ^= times(generator[j], factor);
  }
  return rest.slice(data.length);
}

/** Byte mode (0100), the number of bytes, the bytes, the end (0000), then 236 and 17 in turn until the code is full. */
function dataCodewords(bytes, version) {
  const halves = [4], push = (value, n) => { while (n--) halves.push((value >> (4 * n)) & 15); };
  push(bytes.length, version < 10 ? 2 : 4);
  for (const byte of bytes) push(byte, 2);
  halves.push(0);
  const out = [];
  for (let i = 0; i < halves.length; i += 2) out.push(halves[i] * 16 + halves[i + 1]);
  for (let i = 0; out.length < BLOCKS[version - 1][2]; i++) out.push(i % 2 ? 17 : 236);
  return out;
}

/** Cut into blocks (the shorter ones first), and one codeword taken from each block in turn (6.6). */
function interleave(data, version) {
  const [ecCount, blockCount] = BLOCKS[version - 1], short = Math.floor(data.length / blockCount), longer = data.length % blockCount;
  const blocks = [], checks = [], out = [];
  for (let b = 0, at = 0; b < blockCount; b++) {
    const size = short + (b >= blockCount - longer ? 1 : 0);
    blocks.push(data.slice(at, at += size));
    checks.push(errorCorrection(blocks[b], ecCount));
  }
  for (let i = 0; i <= short; i++) for (const block of blocks) if (i < block.length) out.push(block[i]);
  for (let i = 0; i < ecCount; i++) for (const check of checks) out.push(check[i]);
  return out;
}

/* ---------- the picture ---------- */

/** `bits` followed by the remainder of its division by `divisor`: how the format and the version protect themselves (annexes C and D). */
function withRemainder(bits, divisor, length) {
  let rest = bits << length;
  for (let i = 31 - Math.clz32(rest); i >= length; i--) if ((rest >> i) & 1) rest ^= divisor << (i - length);
  return (bits << length) | rest;
}

const MASKS = [
  (r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3),
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
];

/** Everything that is the same in all codes of a version. What stays null is for the data. */
function frame(version) {
  const size = 17 + 4 * version, code = Array.from({ length: size }, () => new Array(size).fill(null));
  const square = (row, col, reach, dark) => {
    for (let r = -reach; r <= reach; r++) for (let c = -reach; c <= reach; c++) {
      if (code[row + r]?.[col + c] !== undefined) code[row + r][col + c] = dark(Math.max(Math.abs(r), Math.abs(c)));
    }
  };
  for (let i = 0; i < size; i++) code[6][i] = code[i][6] = i % 2 ? 0 : 1;
  for (const [row, col] of [[3, 3], [3, size - 4], [size - 4, 3]]) square(row, col, 4, (ring) => (ring === 2 || ring === 4 ? 0 : 1));
  const at = SMALL_SQUARES[version - 1], last = at.length - 1;
  at.forEach((row, i) => at.forEach((col, j) => {
    if ((i === 0 && (j === 0 || j === last)) || (i === last && j === 0)) return;   // the large squares are there
    square(row, col, 2, (ring) => (ring === 1 ? 0 : 1));
  }));
  if (version >= 7) {
    const bits = withRemainder(version, 0b1111100100101, 12);
    for (let i = 0; i < 18; i++) code[Math.floor(i / 3)][size - 11 + (i % 3)] = code[size - 11 + (i % 3)][Math.floor(i / 3)] = (bits >> i) & 1;
  }
  writeFormat(code, 0);   // holds its places
  return code;
}

/** Level M (00) and the mask, twice, beside the large squares (6.9). */
function writeFormat(code, mask) {
  const size = code.length, bits = withRemainder(mask, 0b10100110111, 10) ^ 0b101010000010010;
  for (let i = 0; i < 15; i++) {
    const bit = (bits >> i) & 1;
    code[i < 6 ? i : i < 8 ? i + 1 : size - 15 + i][8] = bit;
    code[8][i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i] = bit;
  }
  code[size - 8][8] = 1;
}

/** How hard a code is to read (6.8.2): long runs, blocks of one color, anything like a corner square, too dark or too light. */
function penalty(code) {
  const size = code.length;
  let points = 0, dark = 0;
  const line = (at) => {
    let run = 0, seen = 0;
    for (let i = 0; i < size; i++) {
      run = i && at(i) === at(i - 1) ? run + 1 : 1;
      if (run === 5) points += 3; else if (run > 5) points += 1;
      seen = ((seen << 1) | at(i)) & 0b11111111111;
      if (i >= 10 && (seen === 0b10111010000 || seen === 0b00001011101)) points += 40;
    }
  };
  for (let n = 0; n < size; n++) { line((i) => code[n][i]); line((i) => code[i][n]); }
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    dark += code[r][c];
    if (r && c && code[r][c] === code[r - 1][c] && code[r][c] === code[r][c - 1] && code[r][c] === code[r - 1][c - 1]) points += 3;
  }
  return points + 10 * Math.floor(Math.abs(dark / (size * size) - 0.5) * 20);
}

/** The finished code for data codewords. Without a mask, the one that is easiest to read is taken. */
export function drawCode(version, data, mask) {
  const plain = frame(version), size = plain.length, words = interleave(data, version), places = [];
  // Two columns at a time from the right, upward and downward in turn, leaving out the column with the dotted line (6.7.3).
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) for (const col of [right, right - 1]) {
      const row = up ? size - 1 - i : i;
      if (plain[row][col] === null) places.push([row, col]);
    }
  }
  const masked = (m) => {
    const code = plain.map((row) => [...row]);
    places.forEach(([row, col], i) => { code[row][col] = (((words[i >> 3] || 0) >> (7 - (i % 8))) & 1) ^ (MASKS[m](row, col) === 0 ? 1 : 0); });
    writeFormat(code, m);
    return code;
  };
  if (mask !== undefined) return masked(mask);
  return MASKS.map((_, m) => masked(m)).map((code) => ({ code, points: penalty(code) })).reduce((best, next) => (next.points < best.points ? next : best)).code;
}

/** The smallest code that holds the text, or null if it would be too fine to read. */
export function qrCode(text, { mask } = {}) {
  const bytes = new TextEncoder().encode(text);
  for (let version = 1; version <= MAX_VERSION; version++) {
    if (bytes.length <= capacity(version)) return drawCode(version, dataCodewords(bytes, version), mask);
  }
  return null;
}

/** The dark squares as the path of an SVG picture, with the empty edge of four squares that a code needs around it. */
export function qrPath(code) {
  let path = '';
  code.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue;
      const from = c;
      while (row[c + 1]) c++;
      path += `M${from + 4} ${r + 4}h${c - from + 1}v1h-${c - from + 1}z`;
    }
  });
  return { size: code.length + 8, path };
}
