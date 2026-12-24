/* Builds the pages with the events of one place or organization (events/*.html) from data/competitions.json, their entries in layout/pages.json
   and the list of them at the end of competitions.html, and the sentence about the calendar on the home page.

   A US state, a Canadian province, another country or an organization gets its page once the list has three events of it that are still to
   come. From then on it stands in layout/event-places.json and keeps its page, also when nothing is left: people have links to it. This
   script adds new places there by itself and never takes one out.

   The files depend only on the list, never on the day or the machine: "today" is the list's lastReviewed. What is over by the visitor's own
   date is moved to the past events by js/pages/event-place.js.

   Only the region between the <!-- event-place --> markers is made here (in competitions.html: <!-- event-places -->, in index.html: <!-- events-teaser -->). Head, header and footer
   are filled in by scripts/sync-layout.mjs, which has to run after this script (npm run sync does).

   Usage: node scripts/build-event-pages.mjs           write the files
          node scripts/build-event-pages.mjs --check   fail if one is stale, missing or left over */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEFAULT_FILTERS, LABELS, LEARNING, NO_DATE, REGION_NAMES, disciplineName, disciplinesTitle, entryNote, eventFiltersToParams, regionName } from '../js/lib/events.js';
import { eventChecklist } from '../js/lib/tournament-guide.js';
import { calendarFeeds } from '../js/lib/event-calendar.js';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
export const PLACES = 'layout/event-places.json', PAGES = 'layout/pages.json', LIST = 'competitions.html', HOME = 'index.html';
export const pageFile = (place) => `events/${place.slug}.html`;
const ENOUGH = 3;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ── places ── */

/** The states and provinces that touch each other. The codes of the two countries are all different. */
export const NEIGHBORS = Object.fromEntries(`AL FL GA MS TN|AK BC YT|AZ CA CO NM NV UT|AR LA MO MS OK TN TX|CA AZ NV OR|CO AZ KS NE NM OK UT WY|CT MA NY RI|DE MD NJ PA|DC MD VA|FL AL GA
GA AL FL NC SC TN|HI|ID BC MT NV OR UT WA WY|IL IA IN KY MO WI|IN IL KY MI OH|IA IL MN MO NE SD WI|KS CO MO NE OK|KY IL IN MO OH TN VA WV|LA AR MS TX|ME NB NH QC
MD DC DE PA VA WV|MA CT NH NY RI VT|MI IN OH ON WI|MN IA MB ND ON SD WI|MS AL AR LA TN|MO AR IA IL KS KY NE OK TN|MT AB BC ID ND SD SK WY|NE CO IA KS MO SD WY|NV AZ CA ID OR UT|NH MA ME QC VT
NJ DE NY PA|NM AZ CO OK TX UT|NY CT MA NJ ON PA QC VT|NC GA SC TN VA|ND MB MN MT SD SK|OH IN KY MI PA WV|OK AR CO KS MO NM TX|OR CA ID NV WA|PA DE MD NJ NY OH WV|PR
RI CT MA|SC GA NC|SD IA MN MT ND NE WY|TN AL AR GA KY MO MS NC VA|TX AR LA NM OK|UT AZ CO ID NM NV WY|VT MA NH NY QC|VA DC KY MD NC TN WV|WA BC ID OR|WV KY MD OH PA VA
WI IA IL MI MN|WY CO ID MT NE SD UT|AB BC MT NT SK|BC AB AK ID MT NT WA YT|MB MN ND NU ON SK|NB ME NS PE QC|NL QC|NS NB PE|NT AB BC NU SK YT|NU MB NT|ON MB MI MN NY QC
PE NB NS|QC ME NB NH NL NY ON VT|SK AB MB MT ND NT|YT AK BC NT`.split(/[|\n]/).map((row) => { const [code, ...next] = row.split(' '); return [code, next]; }));

const STATES = { 'United States': REGION_NAMES.US, Canada: REGION_NAMES.CA };
const codeOf = (place) => Object.entries(STATES[place.country]).find(([, name]) => name === place.name)[0];
const stateOf = (code) => { const [country, names] = Object.entries(STATES).find(([, all]) => all[code]); return { kind: 'state', country, name: names[code] }; };

/** Organizations with a name or a sentence of their own. Any other keeps the name it has in the list. The sentences say what the first-tournament
 *  guide and the history page say, with their sources there. */
const ORGANIZATIONS = {
  USATKD: { name: 'USA Taekwondo', also: ['USATKD', 'USAT'], about: 'USA Taekwondo (USATKD) is the national governing body for Olympic-style taekwondo in the United States.' },
  AAU: { heading: 'AAU taekwondo', also: ['AAU taekwondo', 'Amateur Athletic Union'], about: 'AAU is short for Amateur Athletic Union, an organization for many sports with its own membership.' },
  ATA: { also: ['American Taekwondo Association', 'ATA Martial Arts'], about: 'ATA Martial Arts, also called the American Taekwondo Association, runs tournaments for its own members. It is not ATU (American Taekwondo United).' },
  ATU: { also: ['American Taekwondo United'], about: 'ATU is short for American Taekwondo United. It is not ATA (American Taekwondo Association).' },
  WT: { name: 'World Taekwondo', also: ['WT'], about: 'WT is short for World Taekwondo. These events are from its calendar.' },
  'ITF (Vienna)': { also: ['ITF'], about: 'More than one organization is called ITF (International Taekwon-Do Federation). These events are from the calendar at itf-tkd.org.' },
  'ITF (itftkd.sport)': { slug: 'itf-sport', also: ['ITF'], about: 'More than one organization is called ITF (International Taekwon-Do Federation). These events are from the calendar at itftkd.sport.' },
  PATU: { name: 'Pan American Taekwondo Union', also: ['PATU'] },
  ETU: { name: 'European Taekwondo Union', also: ['ETU'] },
  NCTA: { name: 'National Collegiate Taekwondo Association', also: ['NCTA'] },
};
const organizationName = (id) => ORGANIZATIONS[id]?.name || id;
/** In a sentence: “the European Taekwondo Union”. */
const saidOrganization = (name) => (/(?:Union|Association)$/.test(name) ? `the ${name}` : name);

/** Not a place: the country is not known yet, or there is none. */
const NOWHERE = ['To be announced', 'Online'];
const WITH_THE = /^(?:United |Netherlands|Philippines|Dominican Republic|Republic of|Democratic Republic|District of|Northwest Territories|Bahamas|Gambia|Maldives)/;
/** “the United Kingdom”; and the state of Georgia is not the country. */
const said = (place) => (place.kind === 'state' && place.name === 'Georgia' ? 'Georgia, USA' : WITH_THE.test(place.name) ? `the ${place.name}` : place.name);

/** What people call it, for the site's search. */
const ALSO = { 'United Kingdom': ['UK', 'Great Britain', 'England'], 'South Korea': ['Korea'] };
export const placeNames = (place) => (place.kind === 'organization' ? [organizationName(place.name), ...(ORGANIZATIONS[place.name]?.also || [])] : [place.name, ...(ALSO[place.name] || [])]);

export const eventsOf = (place, events) => events.filter((ev) => (place.kind === 'organization' ? ev.organization === place.name
  : place.kind === 'state' ? ev.country === place.country && regionName(ev) === place.name : ev.country === place.name));

/** Is it over on `day`? A postponed event never is: its new date is still to come. */
const isOver = (ev, day) => ev.status !== 'postponed' && lastDay(ev) < day;
/** An edition without dates is over with its year. */
const lastDay = (ev) => ev.end || `${ev.year}-12-31`;
/** What the event list calls “Upcoming”. */
const isComing = (ev, day) => !isOver(ev, day) && !['cancelled', 'postponed'].includes(ev.status);

/** The published places and the ones that have enough events now, in a fixed order. */
export function allPlaces(doc, published) {
  const found = new Map(published.map((place) => [`${place.kind} ${place.country || ''} ${place.name}`, place])), slugs = new Set(published.map((p) => p.slug));
  const add = (place) => {
    const key = `${place.kind} ${place.country || ''} ${place.name}`;
    if (found.has(key) || eventsOf(place, doc.events).filter((ev) => ev.start && isComing(ev, doc.lastReviewed)).length < ENOUGH) return;
    const plain = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let slug = (place.kind === 'organization' && ORGANIZATIONS[place.name]?.slug) || plain(place.kind === 'organization' ? organizationName(place.name) : place.name);
    if (slugs.has(slug)) slug += `-${place.kind}`;   // Georgia is a state and a country
    slugs.add(slug); found.set(key, { slug, ...place });
  };
  for (const ev of doc.events) {
    if (STATES[ev.country]) { if (regionName(ev)) add({ kind: 'state', country: ev.country, name: regionName(ev) }); }
    else if (!NOWHERE.includes(ev.country)) add({ kind: 'country', region: ev.region, name: ev.country });
    if (ev.organization) add({ kind: 'organization', name: ev.organization });
  }
  const rank = (p) => (p.kind === 'state' ? (p.country === 'Canada' ? 1 : 0) : p.kind === 'country' ? 2 : 3), order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return [...found.values()].sort((a, b) => rank(a) - rank(b) || order(a.slug, b.slug));
}

/* ── words ── */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function dateWords(start, end = start) {
  const [a, b] = [start, end].map((iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m: MONTHS[m - 1], d }; });
  if (start === end) return `${a.m} ${a.d}, ${a.y}`;
  if (a.y !== b.y) return `${a.m} ${a.d}, ${a.y} – ${b.m} ${b.d}, ${b.y}`;
  return a.m === b.m ? `${a.m} ${a.d}–${b.d}, ${a.y}` : `${a.m} ${a.d} – ${b.m} ${b.d}, ${b.y}`;
}
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
/** People look for tournaments; a page that has mostly courses and seminars says “events”. */
const kindWord = (events) => (events.filter((ev) => LEARNING.includes(ev.kind)).length * 2 > events.length ? 'events' : 'tournaments');
const yearsOf = (doc) => `${doc.years[0]}–${doc.years.at(-1)}`;

export const heading = (place, events) => (place.kind === 'organization' ? `${ORGANIZATIONS[place.name]?.heading || organizationName(place.name)} ${kindWord(events)}` : `Taekwondo ${kindWord(events)} in ${said(place)}`);
/** The organizations of the events, the one with the most first: [[name, number]]. */
function organizers(events) {
  const counts = new Map();
  for (const ev of events) counts.set(organizationName(ev.organization), (counts.get(organizationName(ev.organization)) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

/** The entry of a page in layout/pages.json. */
export function pageEntry(place, doc) {
  const events = eventsOf(place, doc.events), head = heading(place, events), title = `${head}, ${yearsOf(doc)}`, known = organizers(events).slice(0, 3).map(([name]) => name).join(', ');
  const shown = [title, title.replace('tournaments', 'events')].map((t) => `${t} — TKDflow`).find((t) => t.length <= 60) || title;   // what a list of search results has room for
  const start = `${/tournaments/.test(shown) ? head : head.replace('tournaments', 'events')} by month, ${yearsOf(doc)}: dates, `, descriptions = place.kind === 'organization'
    ? [`${start}places, what you can compete in, and links to the official event pages.`]
    : [`${start}cities, organizations (${known}) and links to the official event pages.`, `${start}cities, organizations and links to the official event pages.`];
  return { file: pageFile(place), card: 'events', key: 'events', path: `/${pageFile(place)}`, sitemap: true,
    title: shown,
    description: descriptions.find((d) => d.length <= 155 && !d.includes('()')) || descriptions.at(-1) };
}

function intro(place, events, doc) {
  const n = events.length, coming = events.filter((ev) => isComing(ev, doc.lastReviewed)).length, checked = dateWords(doc.lastReviewed);
  const where = place.kind === 'organization' ? '' : ` in ${said(place)}`, what = place.kind === 'organization' ? `${organizationName(place.name)} event` : 'taekwondo event';
  const orgs = organizers(events), named = orgs.length > 4 ? orgs.slice(0, 3) : orgs, others = n - named.reduce((sum, [, count]) => sum + count, 0);
  const from = !n || place.kind === 'organization' ? '' : orgs.length === 1 ? `, ${n > 1 ? 'all ' : ''}from ${saidOrganization(orgs[0][0])}` : `: ${and([...named.map(([name, count]) => `${count} from ${saidOrganization(name)}`), ...(others ? [`${others} from other organizations`] : [])])}`;
  const were = n === 1 ? (coming ? 'it was' : 'it was no longer') : coming === n ? 'all of them were' : `${coming || 'none'} of them ${coming > 1 ? 'were' : 'was'}`;
  return `TKDflow lists ${n || 'no'} ${what}${n === 1 ? '' : 's'}${where} for ${yearsOf(doc)}${from}. ${n ? `${were[0].toUpperCase()}${were.slice(1)} still to come on ${checked}, when the list was last checked.` : `The list was last checked on ${checked}.`}`;
}

/* ── the page ── */

const listAddress = (filters) => `/${LIST}?${eventFiltersToParams({ ...DEFAULT_FILTERS, ...filters })}`;
/** The same choice in the event list. */
export const inTheList = (place) => listAddress(place.kind === 'organization' ? { organization: place.name } : place.kind === 'state' ? { country: place.country, state: place.name } : { country: place.name });

const outside = (href, text, more = '') => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer"${more}>${text}<span aria-hidden="true">&nbsp;↗</span></a>`;
function eventItem(ev, over, own) {
  const tag = over ? 'h3' : 'h4';   // the coming ones stand below their month, the past ones directly below “Past events”
  // ATA takes the page of a tournament down soon after it (eventPage in js/lib/events.js). The script lets go of such a link
  // when the event is over, and shows the link to ATA's calendar instead.
  const goes = ev.organization === 'ATA', page = goes && over ? null : ev.eventUrl || ev.source, name = esc(ev.name);
  const status = { cancelled: 'Canceled', postponed: 'Postponed' }[ev.status], entry = over ? '' : entryNote(ev), learning = LEARNING.includes(ev.kind);
  const when = !ev.start ? `${ev.year}, no date yet` : status === 'Postponed' ? `Was planned for ${dateWords(ev.start, ev.end)}` : dateWords(ev.start, ev.end);
  const types = (ev.eventTypes || []).map((type) => disciplineName(ev, type)), level = ev.organiserClass || (ev.level === 'unspecified' ? '' : LABELS.level[ev.level]);
  // The script changes the words that are only true before the event (js/pages/event-place.js).
  const title = disciplinesTitle(ev, over || status === 'Canceled'), after = disciplinesTitle(ev, true);
  const about = types.length ? `${title !== after ? `<span data-past="${after}">${title}</span>` : title}: ${esc(types.join(', '))}${ev.eventTypesPartial ? '; others not stated' : ''}` : learning ? '' : 'What you can compete in is not stated.';
  const cheapest = ev.cheapestUntil && !over ? `<span class="ep-cheapest" data-until="${ev.cheapestUntil}">Cheapest until ${dateWords(ev.cheapestUntil)}. </span>` : '';
  const guide = over || learning || status === 'Canceled' ? null : eventChecklist(ev);
  return `<li class="ep-event"${ev.status === 'postponed' ? '' : ` data-last-day="${lastDay(ev)}"`}>
<p class="ep-date">${when}</p>
<div><${tag}>${page ? outside(page, name, goes ? ' data-goes' : '') : name}</${tag}>${status ? ` <p><span class="badge badge-red">${status}</span></p>` : ''}
<p>${esc(ev.location)}</p>
<p>${esc([(!own && LABELS.organization[ev.organization]) || organizationName(ev.organization), level, learning ? ev.kind : ''].filter(Boolean).join(' · '))}</p>
${about ? `<p>${about}</p>\n` : ''}${ev.registrationDeadline && !status ? `<p${over ? '' : ` data-register-by="${ev.registrationDeadline}"`}>${cheapest}Last day to register: ${dateWords(ev.registrationDeadline)}</p>\n` : ''}${entry ? `<p class="ep-entry">${esc(entry)}</p>\n` : ''}${guide ? `<p class="ep-guide"><a href="${guide.href}">${guide.text}</a></p>\n` : ''}${goes ? `<p class="ep-source"${over ? '' : ' hidden'}>${outside(ev.source, 'Calendar source')}</p>\n` : ''}</div></li>`;
}
/** `own`: the page is about one organization, and tells its full name once at the top. */
const listOf = (events, over, own) => `<ul class="ep-events" role="list">\n${events.map((ev) => eventItem(ev, over, own)).join('\n')}\n</ul>`;

/** Links with the number of events that were still to come. */
const placeLinks = (links) => `<ul class="ep-places" role="list">\n${links.map(({ href, name, coming }) => `<li><a href="${esc(href)}">${esc(name)}</a> (${coming})</li>`).join('\n')}\n</ul>`;

/** Where else to look: the states around with coming events, on their page or in the list; the pages of the same part of the world; the other
 *  organizations. The list knows only countries and regions that have an event: a link to another one would open the whole world. */
export function nearby(place, places, doc) {
  const link = (other) => {
    const own = places.find((p) => p.kind === other.kind && p.name === other.name && p.country === other.country);
    return { href: own ? `/${pageFile(own)}` : inTheList(other), name: other.kind === 'organization' ? organizationName(other.name) : other.name, coming: eventsOf(other, doc.events).filter((ev) => isComing(ev, doc.lastReviewed)).length };
  };
  const all = (filters, name) => (doc.events.some((ev) => Object.entries(filters).every(([key, value]) => ev[key] === value)) ? { href: listAddress(filters), text: `All coming events in ${name}` } : null);
  if (place.kind === 'state') return { title: `Near ${said(place)}`, links: NEIGHBORS[codeOf(place)].map(stateOf).map(link).filter((l) => l.coming), all: all({ country: place.country }, said({ name: place.country })) };
  if (place.kind === 'country') return { title: `More in ${place.region}`, links: places.filter((p) => p.kind === 'country' && p.region === place.region && p !== place).map(link), all: all({ region: place.region }, place.region) };
  return { title: 'Other organizations', links: places.filter((p) => p.kind === 'organization' && p !== place).map(link), all: null };
}

export function renderPlace(place, places, doc) {
  const today = doc.lastReviewed, events = eventsOf(place, doc.events), soonest = (a, b) => (a.start || '').localeCompare(b.start || '') || (a.id < b.id ? -1 : 1);
  const past = events.filter((ev) => isOver(ev, today)).sort((a, b) => soonest(b, a)), ahead = events.filter((ev) => !past.includes(ev)).sort(soonest);
  const months = new Map(), open = (ev) => !ev.start || ev.status === 'postponed';
  for (const ev of ahead.filter((e) => !open(e))) { const month = ev.start.slice(0, 7); months.set(month, [...(months.get(month) || []), ev]); }
  const parts = [...months].map(([month, list]) => [`${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`, list]);
  if (ahead.some(open)) parts.push([NO_DATE, ahead.filter(open)]);
  const near = nearby(place, places, doc), feed = calendarFeeds(doc.events).find((f) => f.name === (place.kind === 'organization' ? place.name : place.country)), about = ORGANIZATIONS[place.name]?.about;
  const own = place.kind === 'organization', guide = own ? eventChecklist({ organization: place.name }) : null;
  const where = place.kind === 'organization' ? `of ${saidOrganization(organizationName(place.name))}` : `in ${said(place)}`;
  // Without any event of the place the list does not know its name, and would show all events under the link.
  const button = events.length ? { href: inTheList(place), text: 'Open in the event list' } : { href: `/${LIST}`, text: 'Open the whole event list' };
  const elsewhere = near.links.length ? `Look at the ${place.kind === 'organization' ? 'other organizations' : 'places nearby'} below, or in the` : 'Look in the';
  return `<div class="page-hero ep-hero"><div class="container">
<p class="ep-back"><a href="/${LIST}">All events</a></p>
<h1>${esc(heading(place, events))}</h1>
<p>${esc(intro(place, events, doc))}</p>
<p><a class="btn btn-secondary" href="${esc(button.href)}">${button.text}</a></p>
</div></div>
<div class="container ep-main">
${guide ? `<p class="ep-first">First tournament? <a href="${guide.href}">Checklists for ${esc(organizationName(place.name))} events</a></p>\n` : ''}${own && about ? `<p>${esc(about)}</p>\n` : ''}<p>${events.length ? 'In the event list you can filter these events, save them and add them to your calendar. ' : ''}TKDflow lists what organizations publish in their calendars. That is not every local event.</p>
<section aria-labelledby="ep-coming-title">
<h2 id="ep-coming-title">Coming events</h2>
<p id="ep-none"${ahead.length ? ' hidden' : ''}>The list has no coming events ${esc(where)} now. ${elsewhere} <a href="/${LIST}">whole event list</a>.</p>
<p id="ep-check"${ahead.length ? '' : ' hidden'}>The name of an event opens its official page. Read that page before you register or travel: dates and places can change.</p>
<div id="ep-months">
${parts.map(([title, list]) => `<section class="ep-month">\n<h3>${title}</h3>\n${listOf(list, false, own)}\n</section>`).join('\n')}
</div>
</section>
<details class="ep-past" id="ep-past"${past.length ? '' : ' hidden'}>
<summary><h2>Past events (<span id="ep-past-count">${past.length}</span>)</h2></summary>
${listOf(past, true, own)}
</details>
<section aria-labelledby="ep-near-title">
<h2 id="ep-near-title">${esc(near.title)}</h2>
${near.links.length ? `${placeLinks(near.links)}\n<p class="ep-numbers">The number says how many events were still to come on ${dateWords(today)}.</p>\n` : ''}<p>${near.all ? `<a href="${esc(near.all.href)}">${esc(near.all.text)}</a>. ` : ''}<a href="/${LIST}#by-place">All pages by state, country and organization</a>.</p>
</section>
<section aria-labelledby="ep-help-title">
<h2 id="ep-help-title">Before you go</h2>
<p>First tournament? Our <a href="/first-tournament.html">guide with checklists</a> says how to enter, what to bring and how forms are judged at USA Taekwondo, AAU, ATU and ATA events.</p>
${feed ? `<p>For your calendar app: <a href="/${feed.path}">a calendar file with all ${place.kind === 'organization' ? `${esc(organizationName(place.name))} events` : 'events in the United States'} that have firm dates</a>. A file that you download is a copy and does not change later.</p>\n` : ''}</section>
</div>`;
}

/** The list of the pages at the end of competitions.html. */
export function renderIndex(places, doc) {
  const groups = [['United States', (p) => p.country === 'United States'], ['Canada', (p) => p.country === 'Canada'], ['Other countries', (p) => p.kind === 'country'], ['Organizations', (p) => p.kind === 'organization']];
  const link = (place) => ({ href: `/${pageFile(place)}`, name: place.kind === 'organization' ? organizationName(place.name) : place.name, coming: eventsOf(place, doc.events).filter((ev) => isComing(ev, doc.lastReviewed)).length });
  return `<p>These pages list the events of one place or organization, month by month. The number says how many were still to come on ${dateWords(doc.lastReviewed)}. For other places, use the filters above.</p>
${groups.filter(([, has]) => places.some(has)).map(([title, has]) => `<h3>${title}</h3>\n${placeLinks(places.filter(has).map(link))}`).join('\n')}`;
}

/** The sentence on the home page. The number is a round one, because some events are over before the calendar is updated again. The page used to
    load the whole calendar only to count them. */
export function renderTeaser(doc) {
  const coming = doc.events.filter((ev) => isComing(ev, doc.lastReviewed)), countries = new Set(coming.map((ev) => ev.country).filter((name) => !NOWHERE.includes(name))).size;
  const number = coming.length < 20 ? String(coming.length) : `About ${Math.floor(coming.length / 10) * 10}`;
  return `${number} coming events in ${countries} countries, each with the organizer’s official page. Look by state, by organization, and by what you want to enter.`;
}

/* ── files ── */

const SKELETON = `<!DOCTYPE html>
<html lang="en-US"><head>
<!-- layout:head -->
<!-- /layout:head -->
<link rel="stylesheet" href="/css/event-places.css">
<link rel="preload" href="/js/pages/event-place.js" as="script">
</head><body data-page="events">
<!-- layout:header -->
<!-- /layout:header -->
<main id="main" tabindex="-1">
<!-- event-place -->
<!-- /event-place -->
<script src="/js/pages/event-place.js"></script>
</main>
<!-- layout:footer -->
<!-- /layout:footer -->
</body>
</html>
`;
function fill(html, marker, content, file) {
  const re = new RegExp(`(<!-- ${marker} -->)[\\s\\S]*?(<!-- /${marker} -->)`);
  if (!re.test(html)) throw new Error(`${file}: missing <!-- ${marker} --> markers`);
  return html.replace(re, (m, open, close) => `${open}\n${content}\n${close}`);
}

/** Path → text of every file this script makes or fills. */
export function outputs(doc = JSON.parse(read('data/competitions.json')), published = existsSync(new URL(PLACES, ROOT)) ? JSON.parse(read(PLACES)).places : []) {
  const places = allPlaces(doc, published), layout = JSON.parse(read(PAGES)), others = layout.pages.filter((p) => !p.file.startsWith('events/'));
  others.splice(others.findIndex((p) => p.file === LIST) + 1, 0, ...places.map((place) => pageEntry(place, doc)));
  return new Map([
    [PLACES, `${JSON.stringify({ note: 'Places and organizations with a page in events/. scripts/build-event-pages.mjs adds new ones. Never remove one: people have links to its page.', places }, null, 1)}\n`],
    [PAGES, `${JSON.stringify({ ...layout, pages: others }, null, 2)}\n`],
    [LIST, fill(read(LIST), 'event-places', renderIndex(places, doc), LIST)],
    [HOME, fill(read(HOME), 'events-teaser', renderTeaser(doc), HOME)],
    ...places.map((place) => { const file = pageFile(place); return [file, fill(existsSync(new URL(file, ROOT)) ? read(file) : SKELETON, 'event-place', renderPlace(place, places, doc), file)]; }),
  ]);
}

function main() {
  const files = outputs(), folder = new URL('events/', ROOT);
  const stale = [...files].filter(([file, text]) => !existsSync(new URL(file, ROOT)) || read(file) !== text).map(([file]) => file);
  // Never deleted by itself: a page without a place in the list is a mistake in the list.
  const left = existsSync(folder) ? readdirSync(folder).map((name) => `events/${name}`).filter((file) => !files.has(file)) : [];
  if (left.length) { console.error(`Pages that ${PLACES} does not name: ${left.join(', ')}. Put their places back.`); process.exit(1); }
  if (process.argv.includes('--check')) {
    if (stale.length) { console.error(`Event pages out of date: ${stale.join(', ')} (run: npm run sync)`); process.exit(1); }
    console.log('Event pages are in sync.');
    return;
  }
  mkdirSync(folder, { recursive: true });
  for (const file of stale) writeFileSync(new URL(file, ROOT), files.get(file));
  console.log(stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing to update.');
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
