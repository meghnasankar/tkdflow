/* The practice plan as a calendar file: one all-day entry for each practice day that is still to come, and one for the test itself. */
import { calendarEntry, calendarFile, stampOf } from './event-calendar.js';
import { AIMS, aimOf, lasting, linesOf, plainWords, planCode } from './practice-plan.js';

const SITE = 'https://tkdflow.com', PAGE = `${SITE}/practice-plan.html`;

export function planCalendar({ sessions, code }, choice, forms, today, now = new Date()) {
  const stamp = stampOf(now), ahead = sessions.filter((s) => !s.done && s.day >= today);
  if (!ahead.length) return null;
  const whose = choice.name ? `${choice.name}: ` : '';
  const line = (pieces) => [plainWords(pieces), ...lasting(pieces).filter((p) => p.href).map((p) => SITE + p.href)].join('\n');
  // Two plans in the calendar of a family must not replace each other: the same id would be the same entry. The code of a plan stays when the plan is changed,
  // so that a calendar that goes by the id can put the new entry of a day in the place of the old one.
  const own = planCode({ code, choice });
  const day = (uid, date, summary, description) => calendarEntry({ uid: `practice-${own}-${uid}`, stamp, start: date, end: date, summary: whose + summary, link: PAGE, description });
  return calendarFile([], [
    ...ahead.flatMap((s) => day(s.day, s.day, `Taekwondo practice, about ${s.minutes} minutes`, [...linesOf(s.tasks, forms, aimOf(choice)).map(line), 'From your practice plan on TKDflow. This entry does not change when you change the plan.'])),
    ...(choice.aim === 'none' ? [] : day(`day-${choice.date}`, choice.date, AIMS[choice.aim], ['The day you gave in your practice plan on TKDflow.'])),
  ]);
}
