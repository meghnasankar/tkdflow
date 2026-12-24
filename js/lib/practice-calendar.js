/* The practice plan as a calendar file: one all-day entry for each practice day that is still to come, and one for the test itself. */
import { calendarEntry, calendarFile, stampOf } from './event-calendar.js';
import { AIMS, linesOf, plainWords } from './practice-plan.js';

const SITE = 'https://tkdflow.com', PAGE = `${SITE}/practice-plan.html`;

export function planCalendar({ sessions }, choice, forms, today, now = new Date()) {
  const stamp = stampOf(now), ahead = sessions.filter((s) => !s.done && s.day >= today);
  if (!ahead.length) return null;
  const line = (pieces) => [plainWords(pieces), ...pieces.filter((p) => p.href).map((p) => SITE + p.href)].join('\n');
  const day = (uid, date, summary, description) => calendarEntry({ uid: `practice-${uid}`, stamp, start: date, end: date, summary, link: PAGE, description });
  return calendarFile([], [
    ...ahead.flatMap((s) => day(s.day, s.day, `Taekwondo practice, about ${s.minutes} minutes`, [...linesOf(s.tasks, forms, choice.aim).map(line), 'From your practice plan on TKDflow. This entry does not change when you change the plan.'])),
    ...(choice.aim === 'none' ? [] : day(`day-${choice.date}`, choice.date, AIMS[choice.aim], ['The day you gave in your practice plan on TKDflow.'])),
  ]);
}
