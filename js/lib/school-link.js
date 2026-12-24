/* A school's list of forms as a link. The whole list stands in the address after the "#": browsers do not send that part to a
   server, so TKDflow never gets the list. How the address is written is described in docs/school-links.md.

   Everything read from an address is untrusted: anyone can write any address. It passes the same checks as an imported file
   (validateLevels), and what does not fit makes the link a broken one. */
import { LIMITS, cleanText, validateLevels } from './school-planner.js';

/** Which number stands for which lesson: its place in this list, from 1. Links that were sent are read with it for ever:
 *  never change the order and never take one out; new lessons come at the end. */
export const LESSON_CODES = Object.freeze([
  'taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8',
  'koryo', 'keumgang', 'taebaek', 'pyongwon', 'sipjin', 'jitae',
  'chon-ji', 'dan-gun', 'do-san', 'won-hyo', 'yul-gok', 'joong-gun',
  'songahm-1', 'songahm-2', 'songahm-3',
]);
/** One message in Discord holds 2,000 characters, and Windows cuts some addresses after 2,083. This leaves room for a few words
 *  beside the link. Sources, and where a link can be cut earlier: docs/school-links.md. */
export const MAX_LINK = 1900;
const PREFIX = '#list=';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/* ---------- bytes and letters (also for js/lib/carry.js) ---------- */

export function toLetters(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const three = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    for (let j = 0; j < Math.min(4, bytes.length - i + 1); j++) out += LETTERS[(three >> (18 - 6 * j)) & 63];
  }
  return out;
}
export function fromLetters(text) {
  const out = [];
  for (let i = 0, bits = 0, held = 0; i < text.length; i++) {
    bits = ((bits << 6) | LETTERS.indexOf(text[i])) & 0xffff;
    held += 6;
    if (held >= 8) { held -= 8; out.push((bits >> held) & 255); }
  }
  return out;
}
/** CRC-16 (the CCITT polynomial), as four hexadecimal digits. It finds a link that was cut or changed by accident; it is no lock. */
export function checksum(bytes) {
  let crc = 0xffff;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc.toString(16).padStart(4, '0');
}

/* ---------- version 1 ---------- */

/** Number of levels; for each level its name, the number of forms and the forms. A form is the number of a lesson, or 0 and a name.
 *  A name is the number of its bytes in UTF-8 (at most 240: 60 characters of 4 bytes) and the bytes. */
function writeV1(list) {
  const out = [list.levels.length], name = (text) => { const bytes = new TextEncoder().encode(text); out.push(bytes.length, ...bytes); };
  for (const level of list.levels) {
    name(level.label);
    out.push(level.forms.length);
    for (const form of level.forms) {
      if (form.kind === 'lesson') out.push(LESSON_CODES.indexOf(form.lesson) + 1);
      else { out.push(0); name(form.name); }
    }
  }
  return out;
}
function readV1(bytes) {
  let at = 0;
  const next = () => { if (at >= bytes.length) throw new Error('cut'); return bytes[at++]; };
  const name = (max) => {
    const size = next();
    if (at + size > bytes.length) throw new Error('cut');
    return cleanText(new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes.slice(at, at += size))), max);
  };
  const levels = [];
  for (let n = next(); n > 0; n--) {
    const level = { label: name(LIMITS.label), forms: [] };
    for (let m = next(); m > 0; m--) {
      const code = next();
      if (code > LESSON_CODES.length) return { newer: true };   // a lesson that came later
      level.forms.push(code ? { lesson: LESSON_CODES[code - 1] } : { name: name(LIMITS.name) });
    }
    levels.push(level);
  }
  if (!levels.length || at !== bytes.length) throw new Error('shape');
  return { levels };
}
/** A later way of writing gets a new number here. The old ones stay, so that links in old messages still open. */
const READERS = { 1: readV1 };

/* ---------- links ---------- */

/** What stands after the "#". Also tells whether two lists are the same. */
export function listHash(list) {
  const bytes = writeV1(list);
  return `${PREFIX}1.${toLetters(bytes)}.${checksum(bytes)}`;
}

/** The link to a list: { link }, or { tooLong: true } if it has more characters than MAX_LINK. */
export function listLink(list, origin) {
  const link = `${origin}/school-forms.html${listHash(list)}`;
  return link.length > MAX_LINK ? { tooLong: true } : { link };
}

/**
 * Read the part of an address after the "#". Returns null if it is no link to a list (nothing, or the place of a heading),
 * { list }, or { problem: 'broken' | 'newer' }. Never throws.
 */
export function readListHash(hash) {
  const text = String(hash || '');
  if (!text.startsWith(PREFIX)) return null;
  if (text.length > 2 * MAX_LINK) return { problem: 'broken' };   // longer than any link made here
  // What a mail program or a sentence around the link can add: line breaks inside it, a period or a bracket after it.
  const code = text.slice(PREFIX.length).replace(/%(?:20|0[ad])|\s/gi, '');
  const [, version, letters, sum] = /^(\d{1,4})\.([\w-]*)\.([0-9a-f]{4})(?![0-9a-z])/i.exec(code) || [];
  if (!version) return { problem: /^\d{1,4}\./.test(code) && !READERS[parseInt(code, 10)] ? 'newer' : 'broken' };
  if (!READERS[Number(version)]) return { problem: 'newer' };
  try {
    const bytes = fromLetters(letters);
    if (checksum(bytes) !== sum.toLowerCase()) return { problem: 'broken' };
    const read = READERS[Number(version)](bytes);
    if (read.newer) return { problem: 'newer' };
    const { list } = validateLevels(read.levels);
    return list ? { list } : { problem: 'broken' };
  } catch { return { problem: 'broken' }; }
}
