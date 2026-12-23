/* The events of one place or organization (events/*.html, made by scripts/build-event-pages.mjs). The page was right on the day the list was last
   checked. What is over since then goes to the past events here, so that nothing old looks like a coming event.
   Without this script every event still has its date and its year.
   An ordinary script right behind the lists, no module: a module runs after the first picture of the page, and the list would jump. */
'use strict';
{
const $ = (id) => document.getElementById(id);
// The day it is where a day ends last on earth (UTC-12). A visitor in Seoul is a day ahead of an event in Texas that is still going on.
const today = new Date(Date.now() - 12 * 36e5).toISOString().slice(0, 10);
const months = $('ep-months'), past = $('ep-past'), list = past.querySelector('.ep-events');

for (const words of document.querySelectorAll('.ep-cheapest')) if (words.dataset.until < today) words.remove();   // the last day to register stays
// A last day to register that is behind us is told as such, also for an event that is still to come.
for (const line of months.querySelectorAll('[data-register-by]')) if (line.dataset.registerBy < today) line.textContent = line.textContent.replace('Last day to register:', 'The last day to register was') + '.';

const over = [...months.querySelectorAll('.ep-event')].filter((item) => item.dataset.lastDay && item.dataset.lastDay < today);   // a postponed one has no last day
for (const item of over) {
  // The page of an ATA tournament is taken down soon after it, and who may enter matters only before.
  for (const link of item.querySelectorAll('a[data-goes]')) { link.querySelector('[aria-hidden]').remove(); link.before(...link.childNodes); link.remove(); }   // without the arrow of a link
  for (const source of item.querySelectorAll('.ep-source')) source.hidden = false;
  for (const note of item.querySelectorAll('.ep-entry, .ep-guide')) note.remove();
  for (const words of item.querySelectorAll('[data-past]')) words.textContent = words.dataset.past;
  const below = item.querySelector('h4'), name = document.createElement('h3');   // below “Past events” now, no longer below a month
  name.append(...below.childNodes); below.before(name); below.remove();
  list.prepend(item);   // the newest first
}
if (over.length) {
  for (const month of months.querySelectorAll('.ep-month')) if (!month.querySelector('.ep-event')) month.remove();
  $('ep-past-count').textContent = list.children.length;
  past.hidden = false;
  const none = !months.querySelector('.ep-event');
  $('ep-none').hidden = !none;
  $('ep-check').hidden = none;
}
}
