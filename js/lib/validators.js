/* Shape checks for the JSON content files. Used by the pages (to show a
   clear error instead of a broken panel) and by `npm test`. The one for the events is in events.js: many pages check the forms, and the
   calendar's own rules are ten times as much as this file. */
import { formRecordProblem } from './catalog.js';

export function validateForms(d) {
  if (!Array.isArray(d)) return 'expected a list of forms';
  return d.map(formRecordProblem).find(Boolean) || null;
}

export function validateForum(d) {
  if (!d || !Array.isArray(d.categories) || !Array.isArray(d.topics)) return 'expected discussion categories and topics';
  const ids=new Set(d.categories.map(c=>c.id));
  for(const t of d.topics)if(!/^[a-f0-9-]{36}$/.test(t.id)||!ids.has(t.category)||typeof t.title!=='string'||typeof t.body!=='string')return 'invalid discussion guide';
  return null;
}

export function validateCommunity(d) {
  if (!d || !Array.isArray(d.posts)) return 'expected { posts: [...] }';
  for (const p of d.posts) {
    for (const k of ['id', 'category', 'kind', 'title', 'body']) if (typeof p?.[k] !== 'string') return `post ${p?.id} missing ${k}`;
    if (!Array.isArray(p.tags)) return `post ${p.id} tags`;
    for (const banned of ['author', 'likes', 'comments', 'mediaSrc', 'liked']) {
      if (banned in p) return `post ${p.id} has unsupported "${banned}" (needs real members/media)`;
    }
  }
  return null;
}
