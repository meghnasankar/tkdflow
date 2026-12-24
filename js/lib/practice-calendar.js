/* The practice plan as a calendar file: one all-day entry for each practice day that is still to come, and one for the test itself. */
import { calendarEntry, calendarFile, stampOf } from './event-calendar.js';
import { AIMS, linesOf, plainWords } from './practice-plan.js';

const SITE = 'https://tkdflow.com', PAGE = `${SITE}/practice-plan.html`;

/** A short code for what a plan is made of: the same plan gives the same one. */
function codeOf(what) {
  let code = 5381;
  for (const letter of JSON.stringify(what)) code = (code * 33 + letter.codePointAt(0)) % 4294967296;
  return code.toString(36);
}

export function planCalendar({ sessions }, choice, forms, today, now = new Date()) {
  const stamp = stampOf(now), ahead = sessions.filter((s) => !s.done && s.day >= today);
  if (!ahead.length) return null;
  const line = (pieces) => [plainWords(pieces), ...pieces.filter((p) => p.href).map((p) => SITE + p.href)].join('\n');
  // Two plans in the calendar of a family must not replace each other: the same id would be the same entry.
  const own = codeOf([Object.entries(choice.forms).sort(), choice.aim, choice.date, choice.from]);
  const day = (uid, date, summary, description) => calendarEntry({ uid: `practice-${own}-${uid}`, stamp, start: date, end: date, summary, link: PAGE, description });
  return calendarFile([], [
    ...ahead.flatMap((s) => day(s.day, s.day, `Taekwondo practice, about ${s.minutes} minutes`, [...linesOf(s.tasks, forms, choice.aim).map(line), 'From your practice plan on TKDflow. This entry does not change when you change the plan.'])),
    ...(choice.aim === 'none' ? [] : day(`day-${choice.date}`, choice.date, AIMS[choice.aim], ['The day you gave in your practice plan on TKDflow.'])),
  ]);
}
