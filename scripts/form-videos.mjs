/* The videos in which a person performs a whole form, from data/form-videos.json: the line below the player of a lesson and the list on videos.html,
   both written by scripts/sync-layout.mjs. How to replace a video: docs/form-videos.md. */
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../data/form-videos.json', import.meta.url), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const seconds = (time) => time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

/** The video of a form, or null where the file says why there is none. A form the file does not know stops the build. */
export function formVideo(form) {
  const video = data.forms[form.id];
  if (!video) throw new Error(`data/form-videos.json: nothing about ${form.id}`);
  return video.none ? null : video;
}

/** The link begins where the form does: before it stand titles or single parts. */
export const videoHref = (video) => `${video.url}&t=${seconds(video.start)}s`;

/** What else is in the video, so that nobody wonders why YouTube shows a longer time: a minute of form can stand in a lesson of twenty. */
function aroundIt(video) {
  if (seconds(video.video) - seconds(video.start) - seconds(video.length) > 5) return ' The link starts at the form. Explanations follow it.';
  return seconds(video.start) > 10 ? ' The link starts at the whole form. Single parts come before it.' : '';
}

export function renderLessonVideo(form) {
  const video = formVideo(form);
  if (!video) return '';
  return `      <p class="lesson-video">See a person perform it: <a href="${esc(videoHref(video))}" target="_blank" rel="noopener noreferrer">${esc(form.name)} by ${esc(video.by)}, ${video.length} (opens YouTube)</a>.${aroundIt(video)}${video.watch ? ` ${esc(video.watch)}` : ''}</p>`;
}

/** “Taegeuk Sam Jang” is “Taegeuk 3” to many. */
const byNumber = (form) => form.id.replace(/^taegeuk-(\d)$/, 'Taegeuk $1');
const numbered = (form) => (byNumber(form) === form.id ? '' : ` (${byNumber(form)})`);

/** What people type to find the list on videos.html: “koryo video”, “taegeuk 3 video”. */
export const askedFor = (forms) => forms.filter(formVideo).flatMap((form) => [form.name, ...(numbered(form) ? [byNumber(form)] : [])].map((name) => `${name} video`));

const GROUPS = [
  { style: 'wt', title: 'WT / Kukkiwon', from: 'the Kukkiwon', note: 'All on the YouTube channel of the Kukkiwon. After the form, each video goes on with explanations.' },
  { style: 'itf', title: 'ITF', from: 'an ITF', note: 'All on the YouTube channel ITF HQ. Each video shows single parts first. The link starts at the whole pattern.' },
  { style: 'ata', title: 'ATA', from: 'ATA', note: 'On the YouTube channel of ATA Martial Arts.' },
];

/** The list on videos.html, by style. A form without a video is named, or its visitors would look for it. */
export function renderFormVideos(forms) {
  const row = (form) => {
    const video = formVideo(form), name = esc(form.name);
    return `    <li><span class="vg-form">${name}${numbered(form)}</span> <span class="vg-links"><a href="${esc(videoHref(video))}" rel="noopener">Watch<span class="sr-only"> ${name} on YouTube</span>: ${esc(video.by.replace(/^the | for ITF HQ$/g, ''))}, ${video.length}</a> <a href="/${form.lessonUrl}">Lesson<span class="sr-only">: ${name}</span></a></span></li>`;
  };
  const lists = GROUPS.map(({ style, title, from, note }) => {
    const own = forms.filter((form) => form.category === style), shown = own.filter(formVideo), none = own.filter((form) => !formVideo(form)).map((form) => esc(form.name));
    return [`   <h3 id="whole-forms-${style}">${title}</h3>`,
      ...(shown.length ? [`   <p>${note}</p>`, '   <ul class="vg-forms">', ...shown.map(row), '   </ul>'] : []),
      ...(none.length ? [`   <p>We found no video of ${none.join(', ').replace(/, ([^,]*)$/, ' or $1')} from ${from} itself.</p>`] : [])].join('\n');
  });
  return `  <section class="vg-whole" id="whole-forms" aria-labelledby="whole-forms-title">
   <h2 id="whole-forms-title">Whole forms, performed by a person</h2>
   <p>See a whole form at its real speed, without a stop. The time beside each link is how long the form takes.</p>
${lists.join('\n')}
  </section>`;
}
