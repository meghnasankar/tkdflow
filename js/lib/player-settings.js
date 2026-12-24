/* How a visitor likes to practice, kept in this browser for the next lesson: the speed, the voice, the effects, “One move at a
   time” with its pause, the countdown and the side the camera looks from. Nothing else is kept, and nothing is sent anywhere. */
import { SPEEDS } from '../animation/lesson-timeline.js';
import { SIDES, BEHIND_HER } from '../animation/camera-rig.js';
import { PAUSES } from './practice.js';

export const SETTINGS_KEY = 'tkdflow.player.v1';
const onOff = (value) => typeof value === 'boolean';
const VALID = { speed: (value) => SPEEDS.includes(value), voice: onOff, effects: onOff, step: onOff, pause: (value) => value === 0 || PAUSES.includes(value), count: onOff, side: (value) => value === BEHIND_HER || Object.keys(SIDES).includes(value) };

export function createPlayerSettings(source = () => globalThis.localStorage) {
  /** What was kept, without anything an older version or another hand has left there. */
  function read() {
    let kept = null;
    try { kept = JSON.parse(source().getItem(SETTINGS_KEY)); } catch { /* storage refused or not readable: the usual settings */ }
    return Object.fromEntries(Object.keys(VALID).filter((name) => VALID[name](kept?.[name])).map((name) => [name, kept[name]]));
  }
  return {
    read,
    /** Keeps one setting. The others are read again first: another open lesson may have changed them. */
    keep(name, value) {
      try { source().setItem(SETTINGS_KEY, JSON.stringify({ ...read(), [name]: value })); } catch { /* it holds for this visit only */ }
    },
  };
}
