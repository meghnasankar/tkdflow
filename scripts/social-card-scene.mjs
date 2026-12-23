/* The moment of referee practice that a link preview picture shows. Used by the script that makes the pictures and by the page
   that draws them, so that both speak of the same scene. */
import { scenarioById } from '../js/referee/scenarios.js';

/** With `swap` each fighter plays the other's part: the scenarios have red on the left, a scoreboard has blue there. */
export function sceneOf({ scenario, swap }) {
  const s = scenarioById(scenario);
  if (!swap) return s;
  const other = { blue: 'red', red: 'blue' };
  return { ...s, keys: { blue: s.keys.red, red: s.keys.blue }, contact: s.contact && { ...s.contact, by: other[s.contact.by], on: other[s.contact.on] } };
}
