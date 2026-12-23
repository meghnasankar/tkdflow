/* Event listings: timezone-aware status, independent filters, one ticker. */

/** One formatter for each time zone: making one takes longer than everything else here, and the list asks for more than a thousand. */
const clocks = new Map();
function clockOf(timeZone) {
  if (!clocks.has(timeZone)) clocks.set(timeZone, new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }));
  return clocks.get(timeZone);
}
/** UTC instant for a wall-clock time in an IANA time zone. */
export function zonedToUtc(dateStr, timeStr, timeZone) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [hh, mm, ss = 0] = (timeStr || '00:00').split(':').map(Number);
  let guess = Date.UTC(y, mo - 1, d, hh, mm, ss);
  const fmt = clockOf(timeZone);
  // Two passes converge for every real-world offset, including DST edges.
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(fmt.formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
    const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    guess += Date.UTC(y, mo - 1, d, hh, mm, ss) - asUtc;
  }
  return new Date(guess);
}

export function eventWindow(ev) {
  if (!ev.start || !ev.end) return { start: null, end: null };
  const start = zonedToUtc(ev.start, '00:00', ev.timezone);
  const endDay = new Date(Date.UTC(...ev.end.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n)))));
  endDay.setUTCDate(endDay.getUTCDate() + 1);
  const end = zonedToUtc(endDay.toISOString().slice(0, 10), '00:00', ev.timezone); // exclusive
  return { start, end };
}

export function eventStatus(ev, now = new Date()) {
  if (['cancelled', 'postponed'].includes(ev.status)) return ev.status;
  if (!ev.start || !ev.end) return 'announced';
  const { start, end } = eventWindow(ev);
  if (now >= end) return 'past';
  if (now >= start) return 'ongoing';
  return 'upcoming';
}

/** Past, or canceled and its days have gone by. A postponed event is never over: its new date is still to come. */
export function isOver(ev, now = new Date(), status = eventStatus(ev, now)) {
  return status === 'past' || (status === 'cancelled' && Boolean(ev.end) && now >= eventWindow(ev).end);
}

/** 'event-finished' | 'registration-closed' | 'unverified' | 'see-organiser'.
 *  A passed registration deadline is NOT the same as a finished event. */
export function registrationState(ev, now = new Date()) {
  if (eventStatus(ev, now) === 'past') return 'event-finished';
  if (ev.registrationDeadline) {
    const deadlineEnd = eventWindow({ ...ev, start: ev.registrationDeadline, end: ev.registrationDeadline }).end;
    if (now >= deadlineEnd) return 'registration-closed';
  }
  if (!ev.source) return 'unverified';
  return 'see-organiser';
}

/** True while any event can still change state (starts, ends or closes
 *  registration) — the page keeps its single timer running until then. */
export function needsTicking(events, now = new Date()) {
  return events.some((ev) => ['upcoming', 'ongoing'].includes(eventStatus(ev, now)));
}

/** A real calendar date in YYYY-MM-DD form (rejects 2026-02-30, 2026-13-01). */
export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export const DEFAULT_FILTERS = Object.freeze({ status: 'upcoming', style: 'all', level: 'all', country: 'all', state: 'all', type: 'all', month: '', q: '', year: 'all', region: 'all', organization: 'all', major: false, kind: 'all', unstated: false });

/* US and Canadian places end in two letters ("Allen, TX, United States"); people search for the full name. */
export const REGION_NAMES = {
  US: {AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',PR:'Puerto Rico',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming'},
  CA: {AB:'Alberta',BC:'British Columbia',MB:'Manitoba',NB:'New Brunswick',NL:'Newfoundland and Labrador',NS:'Nova Scotia',NT:'Northwest Territories',NU:'Nunavut',ON:'Ontario',PE:'Prince Edward Island',QC:'Quebec',SK:'Saskatchewan',YT:'Yukon'},
};
/** The state or province of a US or Canadian event, or ''. */
export function regionName(ev) {
  return REGION_NAMES[ev.countryCode]?.[/, ([A-Z]{2})(?:,|$)/.exec(ev.location || '')?.[1]] || '';
}

/** What a state is called in the countries whose events can be narrowed to one. */
export const STATE_WORDS = { 'United States': ['State', 'All states'], Canada: ['Province', 'All provinces'] };

/** The words for the codes in the list, on the cards and on the pages of the places. */
export const LABELS = {
  style: { wt: 'WT / Kukkiwon', itf: 'ITF', ata: 'ATA', open: 'Open / all styles' },
  level: { local: 'Local / regional', national: 'National', international: 'International', unspecified: 'Level not specified' },
  type: { poomsae: 'Poomsae', patterns: 'Patterns / traditional forms', sparring: 'Sparring', para: 'Para taekwondo', breaking: 'Breaking', 'special-techniques': 'Special techniques', 'power-test': 'Power test' },
};
/** What each style calls the forms that are not Kukkiwon poomsae. */
const PATTERNS = { itf: 'Patterns / tul', ata: 'Songahm forms', wt: 'Traditional forms' };
export const disciplineName = (ev, type) => (type === 'patterns' && PATTERNS[ev.style]) || LABELS.type[type] || type;

/** The event's own page, or null where it is gone: ATA takes the page of a tournament down soon after it, and its few lasting pages
 *  (Worlds, Fall Nationals) are about the next edition by then. The calendar it was listed in stays, as `source`. */
export function eventPage(ev, now = new Date()) {
  return ev.organization === 'ATA' && eventStatus(ev, now) === 'past' ? null : ev.eventUrl || ev.source || null;
}

/** Who may enter, where the organizer limits it. ATA's tournament rules keep a Class C event to the students of one school owner, or of
 *  owners who combine their schools for it; its event pages say "only school owner students can compete in this tournament". */
export function entryNote(ev) {
  return ev.organization === 'ATA' && ev.organiserClass === 'Class C'
    ? 'Class C is an in-school tournament: students can compete only if their school’s owner is hosting or co-hosting it. Ask your school before planning.' : '';
}
/** An event's own notes, without the "ATA Class C." that the entry note already says. */
export function otherNotes(ev) {
  return entryNote(ev) ? String(ev.notes || '').replace(/^ATA Class C\.\s*/, '') : ev.notes || '';
}

/** "U.K." and "H.U. Lee" are also written "UK" and "HU Lee", and "Women's" "Womens". */
const joined = value => String(value ?? '').replace(/\b([a-z])\.(?=[a-z]\b)/gi,'$1').replace(/(\p{L})['’]s(?!\p{L})/giu,'$1s');
const searchText = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const CODES = new Set([...Object.keys(REGION_NAMES.US), ...Object.keys(REGION_NAMES.CA), 'UK'].map(code => code.toLowerCase()));
const REGIONS = Object.values(REGION_NAMES).flatMap(names => Object.values(names)).map(searchText).sort((a, b) => b.length - a.length);
/** Words that say something of their own when they are not followed by the rest of a state's name: "India" is not Indiana, and "South
 *  America" not South Dakota. */
const NOT_A_STATE = ['india', 'mexico', 'south', 'british'], partOfState = term => term.length > 2 && !NOT_A_STATE.includes(term);
/** Words around a place or a discipline ("next events in Texas") that fit every listing here, so that they say nothing about one. */
const FILLERS = ['taekwondo','tkd','tournament','tournaments','event','events','competition','competitions','in','near','around','at','the','next','upcoming','coming'];
/** The full names of the organizations, which the cards give by their initials. WTF was World Taekwondo's name until 2017. The words of a
 *  name are no words of the event: "American" is not every ATA event, nor "world" every one of WT's. So a name counts as a whole, or from
 *  its third word on while it is being typed. */
const ORGANIZATION_NAMES = [
  ['ATA', 'american taekwondo association'], ['WT', 'world taekwondo federation'], ['WT', 'wtf'], ['USATKD', 'usa taekwondo'],
  ['AAU', 'amateur athletic union'], ['ATU', 'american taekwondo united'], ['PATU', 'pan american taekwondo union'], ['ETU', 'european taekwondo union'],
  ['ITF', 'international taekwondo federation'], ['NCTA', 'national collegiate taekwondo association'], ['USCDKA', 'united states chung do kwan association'],
];
/** Asked for in the plural, where a listing has the singular. */
const PLURALS = { __proto__: null, camps:'camp', championships:'championship', courses:'course', festivals:'festival', olympics:'olympic', seminars:'seminar', womens:'women' };
/** What people call the big championships. Only the event's name counts: "national" as a level is half the list, and a World Cup is no Worlds. */
const SHORT_NAMES = { __proto__: null, nationals:/\bnational (?:\S+ ){0,3}championships?\b/, worlds:/\bworld (?!cup )(?:(?!world |cup )\S+ ){0,4}championships?\b/ };
const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
/** True if the event has a day in the month ("march", "mar") or the year ("2027") that the word names. */
function fallsIn(ev, term) {
  if (/^20\d\d$/.test(term)) return ev.start ? ev.start.slice(0, 4) <= term && ev.end.slice(0, 4) >= term : String(ev.year) === term;
  const month = term.length > 2 ? MONTHS.findIndex(name => name.startsWith(term)) + 1 : 0;
  return month > 0 && Boolean(ev.start) && [ev.start, ev.end].some(day => overlapsMonth(ev, `${day.slice(0, 4)}-${String(month).padStart(2, '0')}`));
}
/** "Tae Kwon Do" and "Taekwon-Do" are one word here, also while the end of it is being typed. */
const askedWords = query => searchText(joined(query)).replace(/\btae ?kwon(?: ?do\b|(?: d)?$)/g, 'taekwondo');
const NEARBY = /(?:^| )(?:(?:near|around|by|close to) me|nearby)(?= |$)/;
/** "Tournaments near me": the page does not know where anyone is, and "me" is not Montenegro (ME) or Maine here. */
export const asksNearby = query => NEARBY.test(askedWords(query));
const isOf = (ev, initials) => String(ev.organization || '').split(' ')[0] === initials;
/** The search without its fillers. If nothing else is left, "tournaments" still means tournaments, and "taekwondo events" means all.
 *  "in" at the end is Indiana ("Columbus, IN"), unless only fillers stand before it: then a place is about to follow. */
function withoutFillers(terms, organization) {
  const last = terms.length - 1, rest = terms.filter((term, i) => !FILLERS.includes(term) || (term === 'in' && i === last && !terms.slice(0, i).every(t => FILLERS.includes(t))));
  if (organization && (!rest.length || rest.join() === 'in')) return [];   // "USA Taekwondo tournaments" is what "USATKD tournaments" is: all of its events
  if (rest.length || terms.length === 0) return rest;
  return terms.length === 1 && terms[0] === 'in' ? terms : terms.some(term => term.startsWith('tournament')) ? ['tournament'] : [];
}
/** Search the visible event vocabulary, accepting accents, punctuation and any word order. A full state or province name is looked up
 *  as one name, longest first: "North Carolina" is not "Carolina" in "North America", "Virginia" is not West Virginia and "Kansas" not
 *  Arkansas, even where an event's title has the longer name. A name that is still being typed ("calif", "south car") and part of one
 *  ("carolina") count too. One or two letters are a word of their own, such as a state's code or ATA's "Class C". At the end of the
 *  search, where the word may not be finished ("te"), they also find every word that starts so, unless they are a code or follow "class".
 *  "Near me" says nothing about a place: other words count without it, and alone it finds nothing (the page says why). */
export function matchesEventQuery(ev, query) {
  const aliases = {US:'USA United States America',GB:'UK Great Britain United Kingdom',KR:'Korea South Korea',AE:'UAE United Arab Emirates'};
  const said=askedWords(query),asked=said.replace(NEARBY,'').trim(),full=ORGANIZATION_NAMES.find(([,name])=>` ${asked} `.includes(` ${name} `));
  const onlyFillers=words=>words.split(' ').every(word=>!word||FILLERS.includes(word));
  if(asked!==said&&onlyFillers(asked))return false;
  if(` ${asked} `.includes(' world taekwondo ')&&onlyFillers(` ${asked} `.replace(' world taekwondo ',' ')))return isOf(ev,'WT');
  if(full&&!isOf(ev,full[0]))return false;
  if(asked.split(' ').length>2&&ORGANIZATION_NAMES.some(([initials,name])=>name.startsWith(asked)&&isOf(ev,initials)))return true;
  const text=searchText([ev.name,joined(ev.name),ev.organiserClass,ev.location,joined(ev.location),ev.country,ev.countryCode,aliases[ev.countryCode],ev.organization,ev.region,ev.kind,ev.style,{wt:'Kukkiwon',ata:'Songahm',itf:'Chang Hon'}[ev.style],ev.level,ev.level==='local'?'regional':'',...(ev.eventTypes || []).map(type=>({poomsae:'poomsae forms',patterns:'patterns tul traditional forms'}[type]||type))].join(' '));
  const terms=withoutFillers((full?` ${asked} `.replace(` ${full[1]} `,' '):asked).split(' ').filter(Boolean),Boolean(full)),q=terms.join(' ');
  const words=text.split(' '),region=searchText(regionName(ev)),named=REGIONS.find(name=>` ${q} `.includes(` ${name} `));
  if(named&&region!==named&&!` ${text} `.split(` ${region} `).join(' ').includes(` ${named} `))return false;
  const starts=term=>region.split(' ').some(word=>word.startsWith(term)),typed=/[\p{L}\p{N}]$/u.test(query)&&terms.at(-2)!=='class'&&terms.at(-1);
  // "Texas eve" is on its way to "Texas events": the list does not go empty in between.
  const filling=term=>term===typed&&(terms.length>1||full)&&(named||!CODES.has(term))&&FILLERS.some(word=>word.startsWith(term));
  const found=term=>filling(term)||(term.length<=2||term==='india'?words.includes(term)
      ||(term===typed&&term.length<=2&&!CODES.has(term)&&(starts(term)||words.some(word=>word.startsWith(term))))
    :text.includes(term)||(PLURALS[term]&&text.includes(PLURALS[term]))||SHORT_NAMES[term]?.test(searchText(ev.name))||fallsIn(ev,term)||(partOfState(term)&&starts(term)));
  // The last words may be the beginning of a state's name: "Simpsonville, South Car".
  if(terms.some((_,i)=>{const tail=terms.slice(i).join(' ');return partOfState(tail)&&region.startsWith(tail)&&terms.slice(0,i).every(found);}))return true;
  return (named?` ${q} `.replace(` ${named} `,' '):q).split(' ').filter(Boolean).every(found);
}
/** True while an event's official pages name no disciplines, or only some of them: nobody can tell from here whether it has the chosen one. */
export const disciplinesOpen = ev => !ev.eventTypes?.length || ev.eventTypesPartial === true;
function matchesEvent(ev,f,status,skip) {
  if(skip!=='status') {
    if(f.status==='upcoming'&&!['upcoming','ongoing','announced'].includes(status))return false;
    if(f.status==='announced'&&status!=='announced')return false;
    if(f.status==='past'&&status!=='past')return false;
  }
  if(skip!=='year'&&f.year!=='all'&&!(ev.start?ev.start.slice(0,4)<=String(f.year)&&ev.end.slice(0,4)>=String(f.year):String(ev.year)===String(f.year)))return false;
  for(const key of ['region','organization','kind','style','level','country'])if(skip!==key&&f[key]!=='all'&&ev[key]!==f[key])return false;
  if(skip!=='state'&&skip!=='country'&&f.state!=='all'&&regionName(ev)!==f.state)return false;
  if(skip!=='major'&&f.major&&!ev.major)return false;
  if(skip!=='type'&&f.type!=='all'&&!(ev.eventTypes||[]).includes(f.type)&&!(f.unstated&&disciplinesOpen(ev)))return false;
  if(skip!=='month'&&f.month&&!overlapsMonth(ev,f.month))return false;
  if(skip!=='q'&&f.q&&!matchesEventQuery(ev,f.q))return false;
  return true;
}
/** A shared status snapshot avoids repeated time-zone calculations across facets. */
export function eventStatuses(events,now=new Date()) { return new Map(events.map(ev=>[ev,eventStatus(ev,now)])); }
/** The next event first, and past ones newest first. With all dates, and among the saved events (the page passes only those, whatever their
 *  dates), everything that is still to come precedes what is over. A postponed event whose old days have gone by is still to come for
 *  whoever saved it. */
export function filterEvents(events, filters, now = new Date(), statuses = eventStatuses(events,now)) {
  const f={...DEFAULT_FILTERS,...filters},found=events.filter(ev=>matchesEvent(ev,f,statuses.get(ev)));
  const soonest=(a,b)=>(a.start||`${a.year}-99-99`).localeCompare(b.start||`${b.year}-99-99`),newest=(a,b)=>(b.start||'').localeCompare(a.start||'');
  if(f.status!=='all'&&f.status!=='saved')return found.sort(f.status==='past'?newest:soonest);
  const over=new Set(found.filter(ev=>{const status=statuses.get(ev);return isOver(ev,now,status)||(f.status==='all'&&status==='postponed'&&ev.end&&now>=eventWindow(ev).end);}));
  return [...found.filter(ev=>!over.has(ev)).sort(soonest),...[...over].sort(newest)];
}
/** How many more events the chosen discipline leaves out only because their pages do not say whether they have it. */
export function unstatedCount(events, filters, now = new Date(), statuses = eventStatuses(events,now)) {
  const f={...DEFAULT_FILTERS,...filters};
  return f.type==='all'?0:events.filter(ev=>disciplinesOpen(ev)&&!ev.eventTypes?.includes(f.type)&&matchesEvent(ev,f,statuses.get(ev),'type')).length;
}
/** Counts keep every other selection; zero-result options remain visible. Only the countries are counted without the chosen state, because
 *  another country lets go of it. */
export function eventFacetCounts(events,filters,facet,now=new Date(),statuses=eventStatuses(events,now)) {
  const f={...DEFAULT_FILTERS,...filters},counts={all:0};
  const any=facet==='type'&&f.unstated?[...new Set(events.flatMap(ev=>ev.eventTypes||[]))]:null;   // while they are included, an open event counts for every discipline
  for(const ev of events) {
    if(!matchesEvent(ev,f,statuses.get(ev),facet))continue;
    counts.all++;
    let values;
    if(facet==='status') {const status=statuses.get(ev);values=[...(['upcoming','ongoing','announced'].includes(status)?['upcoming']:[]),...(['past','announced'].includes(status)?[status]:[])];}
    else if(facet==='type')values=any&&disciplinesOpen(ev)?any:ev.eventTypes||[];
    else if(facet==='year') {values=[];for(let year=Number(ev.start?.slice(0,4)||ev.year);year<=Number(ev.end?.slice(0,4)||ev.year);year++)values.push(String(year));}
    else values=[facet==='state'?regionName(ev):ev[facet]];
    for(const value of new Set(values.filter(v=>v!==null&&v!==undefined&&v!=='')))counts[value]=(counts[value]||0)+1;
  }
  return counts;
}
export function eventFiltersFromParams(params,events) {
  const p=params instanceof URLSearchParams?params:new URLSearchParams(params), f={...DEFAULT_FILTERS};
  for(const key of ['style','level','country','region','organization','kind'])if(events.some(ev=>ev[key]===p.get(key)))f[key]=p.get(key);
  if(STATE_WORDS[f.country]&&p.get('state')&&events.some(ev=>ev.country===f.country&&regionName(ev)===p.get('state')))f.state=p.get('state');
  if(events.some(ev=>String(ev.year)===p.get('year')))f.year=p.get('year');
  if(events.some(ev=>ev.eventTypes?.includes(p.get('type'))))f.type=p.get('type');
  f.unstated=f.type!=='all'&&p.get('unstated')==='1';
  if(['upcoming','saved','past','all','announced'].includes(p.get('status')))f.status=p.get('status');
  if(/^\d{4}-(0[1-9]|1[0-2])$/.test(p.get('month')||''))f.month=p.get('month');
  f.major=p.get('major')==='1'; f.q=(p.get('q')||'').slice(0,120);
  return f;
}
export function eventFiltersToParams(filters) {
  const p=new URLSearchParams();for(const [key,value]of Object.entries(filters))if(value!==DEFAULT_FILTERS[key]&&String(value).trim())p.set(key,value===true?'1':value);return p;
}

export function overlapsMonth(ev, month) {
  if (!ev.start || !ev.end) return false;
  const first = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return ev.start < next && ev.end >= first;
}

export function currentMonth(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function countdownParts(target, now = new Date()) {
  const diff = target - now;
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
  };
}

/** A single shared timer. start() is idempotent; stop() always clears it. */
export function createTicker(onTick, { intervalMs = 30000, setIntervalImpl = setInterval, clearIntervalImpl = clearInterval } = {}) {
  let id = null;
  return {
    start() { if (id === null) id = setIntervalImpl(onTick, intervalMs); },
    stop() { if (id !== null) { clearIntervalImpl(id); id = null; } },
    get running() { return id !== null; },
  };
}

export function eventRecordProblem(ev) {
  for (const k of ['id', 'name', 'level', 'style', 'timezone', 'location', 'country']) {
    if (typeof ev[k] !== 'string' || !ev[k]) return `${ev.id || '?'}: "${k}" is required`;
  }
  const tba = ev.dateStatus === 'tba' && ev.start === null && ev.end === null && Number.isInteger(ev.year);
  if (!tba && (!isCalendarDate(ev.start) || !isCalendarDate(ev.end) || ev.end < ev.start)) return `${ev.id}: start/end must be real dates (YYYY-MM-DD), end on or after start`;
  for (const k of ['registrationDeadline', 'lastChecked']) {
    if (ev[k] != null && !isCalendarDate(ev[k])) return `${ev.id}: "${k}" must be a real date (YYYY-MM-DD) or null`;
  }
  if (ev.registrationDeadline && (!ev.end || ev.registrationDeadline > ev.end)) return `${ev.id}: registrationDeadline is after the event ends`;
  if (ev.eventTypes != null && !Array.isArray(ev.eventTypes)) return `${ev.id}: eventTypes must be a list`;
  if (ev.eventTypesPartial != null && (ev.eventTypesPartial !== true || !ev.eventTypes?.length)) return `${ev.id}: eventTypesPartial is true beside the disciplines that are stated, or absent`;
  try { new Intl.DateTimeFormat('en-US', { timeZone: ev.timezone }); } catch { return `${ev.id}: bad timezone`; }
  if (ev.eventUrl != null && !/^https:\/\//.test(ev.eventUrl)) return `${ev.id}: eventUrl must be an https URL`;
  if (ev.source != null && !/^https:\/\//.test(ev.source)) return `${ev.id}: source must be an https URL`;
  if (ev.source && !ev.lastChecked) return `${ev.id}: a source needs a lastChecked date`;
  for (const banned of ['contact', 'entryFee', 'registrationLabel', 'registrationStatus']) {
    if (banned in ev) return `${ev.id}: "${banned}" must come from a verified source, not be hard-coded`;
  }
  return null;
}
