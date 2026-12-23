# Weekly event-calendar maintenance

The owner requested a Sunday-evening update of current-year and next-year taekwondo events and authorized publication of verified event changes. The Codex automation `update-tkdflow-event-calendar` runs Sundays at 7 p.m. in the user's Eastern time zone. It continues in this chat; it is not a website-side scraper or a guarantee that private/unannounced events will be found.

## Data contract

`data/competitions.json` contains `lastReviewed`, `years`, a truthful coverage `note`, and `events`. Each listing records a stable id, name, year, dateStatus, start/end calendar dates or null for an officially announced date-TBA edition, venue/country/region, organization, style, level, format (`kind`), supported disciplines, major flag, source, eventUrl, sourceTitle and lastChecked. Registration deadlines remain null unless the organizer publishes an actual entry deadline; do not turn a discount date into a deadline.

Never invent a future edition or dates from last year's pattern. Announced but undated entries belong in Dates TBA and never count down or match a specific month. Cancelled/postponed entries retain that state and are omitted from Upcoming. Keep previous editions archived. Do not silently resolve conflicting official dates: use the current organizer's event page where possible and record the discrepancy in notes.

Major flags are for major championships/circuits, particularly ATU Nationals, AAU Nationals, USATKD Nationals, ATA nationals/worlds and international championships. Courses and camps are not major championships. For USATKD, AAU and ATU, whose majors have shortcuts on the page, `major` is true exactly for championships and selections (`kind`) of national or international `level`; a test checks it. Preserve ATA Class A/B/C labels as organiserClass (the card of an upcoming Class C listing and its calendar file then say by themselves that students can compete only if their school’s owner is hosting or co-hosting it, as ATA’s [tournament rules](https://atamartialarts.com/events/tournament-rules/) and Class C event pages do; the sentence is `entryNote` in `js/lib/events.js`); class tiers alone do not establish a local/national/international level. Keep ITF organizations/circuits distinct. Keep separate para, poomsae, kyorugi or age-group events when their official entries are distinct.

### Disciplines

`eventTypes` lists only what an official page, information packet or rule book of the organizer states for that event: `sparring`, `poomsae`, `patterns`, `para`, `breaking` and so on. Leave it empty where nothing is stated; a badge, a logo or last year's edition is not a statement. Where the pages name some disciplines and leave the rest open ("details to follow"), list those, set `eventTypesPartial: true` and say in `notes` that "other disciplines are not stated yet" or "full program not published yet"; a test compares the two.

The page tells visitors about the gap: with a discipline chosen, a line says how many more events do not state theirs (empty or partial) and includes them on request. An event that wrongly claims a discipline is worse than one that says nothing.

ATA is filled in by rule. The [2026–2027 tournament rules](https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/) have traditional forms and sparring at every sanctioned tournament, so each ATA tournament that starts from July 14, 2026 to April 24, 2027, the season these rules cover, has `["sparring","patterns"]`. New ATA tournaments of that season get the same. (One passage of the rule book says April 25; its cover and the rules page say Saturday, April 24, and the 25th is a Sunday.) Leave later ones empty until ATA publishes the rules for their season, then extend the dates in `SEASONS` in `tests/events.test.mjs`, which checks both sides of the limit, and in the coverage `note`.

"Traditional Poomsae" and traditional forms of other styles at a USA Taekwondo event are `patterns` ("Traditional forms" on the card), beside `poomsae` for the World Taekwondo forms. So are "Traditional Forms" and plain "Forms" on an AAU flyer, where "Sport Poomsae" is `poomsae`. AAU flyers are PDFs or pictures at each listing's `eventUrl`: read them, because the calendar page beside them names no disciplines. ITF's power breaking is `breaking`.

Known initial coverage is broad published-calendar coverage, not every local event worldwide. Sources include WT/para, ETU, ITF Vienna, ITF sport, ITF Union, Australian Taekwondo, USATKD, AAU, ATU, ATA, PATU, Taekwondo Canada, NCTA and USCDKA. Source evidence and endpoint details are in `docs/event-source-evidence-2026-11-16.md`. The initial source JSON was checked November 16, 2026: 440 listings in 74 countries with known locations (334 for 2026, 106 for 2027). Null/unknown countries stay unknown. Venue dates are not session schedules. `timezoneEstimated` identifies a regional fallback where an exact host timezone cannot be established; no event start-time countdown is displayed.

## Weekly process

1. Read local instructions. Inspect `main` and the worktree before editing. The user's main checkout may contain unrelated pending work; publish from a clean independent release checkout, preserving that work.
2. Revisit official source calendars and event pages for the current and following year. Use the organizations' public calendar data endpoints when their pages load dynamically. Search for newly announced editions, revised venue/date information, cancellations and registration links. Follow the primary evidence rather than search snippets.
3. Deduplicate by official event URL, dates, organization and discipline, checking likely title/country duplicates manually. Do not merge separate divisions merely because they share dates/venue. Retain all checked-source evidence; do not put credentials or private attendee information in the repository.
4. Update listings, coverage totals and evidence notes. Preserve past records as an archive and roll the year filters forward when appropriate. Do not replace a verified date with a guess after a source outage; retain the prior verification date and describe the uncertainty.
5. Run `node --test tests/events.test.mjs`, then `npm run check`. Inspect a representative desktop and phone preview: year, country, region, organization, major, discipline, format, TBA and month filters, link destinations, pagination and empty states. Check at least AAU, ATU and USATKD major-event records.
6. Use the isolated `/Users/visakh/projects/tkdflow/.git/tkdflow-gh` profile only (Meghna). Commit the event changes, push a review branch, create a PR and attach it to the chat. Wait for CI and the hosting preview, then merge verified event changes. If the production webhook does not start, use the authenticated hosting dashboard to deploy main or promote the verified preview only after its code tree is confirmed identical to main; do not change project security or account settings. Do not change account/cloud settings or other product features as part of this routine.
7. Verify production JSON matches the released data, the events page loads correctly, links use HTTPS and no temporary files are public. Synchronize only the released changes into the original checkout with before-hash checks and a backup.
8. Report material additions, corrections, cancellations, major-event announcements and coverage gaps. If access, source conflicts or tests block publication, keep the last verified release live and report the concrete blocker.

## Weekly review log

### 2026-12-06

Starting point: `main` 11292370, 570 listings (361 for 2026, 209 for 2027), 88 countries with known locations. Result: 619 listings (382 for 2026, 237 for 2027), 88 countries with known locations. `lastChecked` moved to 2026-12-06 only for the listings re-verified today.

Verified by standard public HTTP unless stated:

- World Taekwondo calendar endpoint, 2026 and 2027 (TW and PT): no events added or removed; all 224 keyed listings re-verified. Three 2027 corrections, with the stored calendar date text updated to the current rows:
  - German Open (Wiesbaden, poomsae) now September 25 (previously February 27).
  - Asian Junior & Cadet Championships now end July 26 (previously July 27). The notes give the per-discipline days: Poomsae July 21–22, cadet Kyorugi July 23–24, junior Kyorugi July 25–26.
  - Russian Open: in-person Kyorugi on September 25 and a separate virtual event on September 27 under the same listing.
- The four explained calendar differences from earlier weeks are unchanged.
- ITF Vienna current calendar: 26 listings re-verified. Added: Rostov Region Championship and Junior Championship (January 23–24, 2027, Rostov-on-Don). Excluded: one Local Tournament row (Johor).
- AAU 2026-27 licensed events (official public page read by the reviewing coordinator through web retrieval). Each linked flyer was downloaded and read before adding; 11 added, all non-major:
  - AAU × USA Taekwondo Joint Training Camp (December 12, 2026, Rock Hill, SC; registration by December 8).
  - Tournament of Champions (December 13, 2026, Fort Myers, FL).
  - Georgia State Championship (February 6, 2027, Austell).
  - Super Regional South (February 6, 2027, Northlake, TX).
  - Super Regional East (February 13, 2027, Sarasota, FL).
  - Ohio State District Qualifier (April 3, 2027, Liberty Township; late registration closes March 29).
  - Gulf District Championships (April 3, 2027, Huntsville, TX).
  - Tennessee State Championship (April 17, 2027, Clarksville).
  - Red River Qualifier – Oklahoma State Championship (April 17, 2027; the flyer says "Southern Oklahoma (TBA)", so the location is To be announced).
  - Indiana State Championship (May 1, 2027, Columbus).
  - Colorado State Championship (May 1, 2027, Aurora).
- AAU flyers not added:
  - The Niagara flyer is for May 9, 2026, and the PNW flyer for March 28, 2026. Both are past 2026 events, and no 2027 edition is inferred. The season page lists PNW on April 10 without a year, which conflicts with its flyer.
- AAU majors: unchanged. The 2027 Nationals and Team Trials location conflicts stay To be announced.
- USA Taekwondo (season page and calendar read in a browser by the reviewing coordinator):
  - The six 2027 majors, three upcoming camps and seven 2026 archive listings are unchanged.
  - The 2027 Team Trials city is now Memphis, TN, from the official 2027 Team Trials schedule linked from USA Taekwondo's season page; no venue is named.
  - The December 5 Poomsae Seminar has left the upcoming list; its listing is kept as an archive record, not marked canceled.
- ATU: the 2027 Nationals stay Dates TBA (countdown May 27; announcement May 28–29).
- ATA schedule: the five 2027 majors are unchanged, with the stale "2026 Worlds" label note kept. Regional events were compared by their own event links, and dates were taken from the rendered schedule rows, not the link slugs:
  - 56 existing listings matched.
  - Highland, IN (Class C, same host): previously recorded January 30, now shown February 6, 2027. A separate March 27 Highland event by the same host also stays listed.
  - Galveston, TX: previously April 9, now shown April 10, 2027.
  - Eagan, MN: previously September 25–26, now shown September 24–25, 2027.
  - Sandusky, OH: now Class B, as the current schedule and its event page show (previously recorded as Class A); the link was corrected to match.
  - No separate rescheduling notices were found for these moves; the notes say only what the schedule shows. The reviewing coordinator confirmed the dates and hosts independently.
  - 36 new Class A/B/C tournaments added from their own links, all non-major. A new test checks that each ATA regional's title, class badge, notes and event link name the same class. Three Class B events list "TBD" with no country (the schedule includes Canadian events), so their country is To be announced.
- ETU, Australian Taekwondo and Taekwondo Canada event APIs: the 11, 18 and 4 URL-matched listings are unchanged. Nothing was added:
  - The ETU European U21 Championships duplicate WT 27268.
  - The Canada French-language pages duplicate existing listings.
  - The Oakville Assistant Instructor Workshop is today.
- ITF Union, Lanzarote: April 1–4, 2027, with registration until February 28, 2027, unchanged.
- ITF sport (partial; the API returns HTTP 403 to plain requests). The reviewing coordinator read the first two upcoming pages (12 events) through web retrieval:
  - 11 existing listings re-verified, including IIC USA, Argentina and Malaysia. Master Chand Seminar 2027 stays Dates TBA.
  - 1 added: Kyrgyzstan Technical and Sparring Seminar (Bishkek). The header shows February 24, but the description schedules both seminars on February 24–25, which is the range used.

- Asian Taekwondo Union calendar page: fetched; it still links only the 2026 event schedule PDF (no 2027 calendar). Nothing changed; World Taekwondo remains the primary source for Asian events.

Not re-verified this week (previous check dates kept): PATU (its events API and pages return HTTP 403 to plain requests), the rest of the ITF sport listings beyond its first two pages, and AAU state events other than this week's flyers and the five added November 29. Raw evidence, flyers and parsers are kept outside the release.

### 2026-11-29

Starting point: `main` f845eb2, 556 listings (355 for 2026, 201 for 2027). Result: 570 listings (361 for 2026, 209 for 2027), 88 countries with known locations. `lastChecked` moved to 2026-11-29 only for the 326 listings re-verified today.

Verified by standard public HTTP unless stated:

- World Taekwondo calendar endpoint, 2026 and 2027 (TW and PT): no events added or removed; 224 keyed listings re-verified. Date differences against the calendar are explained and unchanged: Asian Games ranking wording, the Asian Para Games multi-sport range vs. the taekwondo window, and two TBC items kept as Dates TBA.
- ITF Vienna current calendar: 24 existing listings re-verified (the Ulan-Ude, Tammisaari and Tallinn rows already existed under the same URLs). 5 added: Campeonato Navideño 2026 (Honduras), "Шумкар" (Bishkek), Krasnodar Krai Championships (Sochi), St. Petersburg ITF Open Veteran Championship, and ROMA OPEN 2027 (Anagni). Pernik, Ratmir and ANTID no longer appear on the current page; their listings keep their previous check dates.
- AAU 2026-27 licensed events (official public page read by the reviewing coordinator through web retrieval; each linked flyer was downloaded from image.aausports.org and read before adding): 5 state events added, all non-major: NJ State Hanmadang & Sport Poomsae Qualifier (January 16, 2027, Elmwood Park), Oregon State Qualifier (February 27, 2027, Portland), New York Metropolitan State Championships (March 12–13, 2027, Carle Place), New England District Qualifier (April 10, 2027; no venue on the flyer, so To be announced), NJ State Championship (May 15, 2027, Hackensack). Season-only rows without a flyer year were not added.
- AAU majors: the four listings were re-verified against Future Dates (official public page read by the reviewing coordinator through web retrieval). Conflicts between AAU pages are recorded in notes, not resolved by guessing: the 2027 Nationals (Future Dates: coming soon; licensed page: Fort Lauderdale, dates TBD) stay To be announced. The 2027 Team Trials (Future Dates: Houston; licensed page: Des Moines) now show location To be announced.
- USATKD: the six 2027 majors are unchanged, with the city still TBA. 4 non-major programs added from the official USATKD calendar as rendered for the reviewing coordinator (each linked event page returns HTTP 200): Poomsae Seminar (December 5, 2026, Fort Worth), Cadet & Junior Sparring Camp (December 10–13, 2026, Los Angeles), Aspiring Athlete Sparring & Poomsae Camp (January 23–24, 2027, Charlotte), Level Up Sparring Camp (February 13–14, 2027, Chatsworth). Pan Am Club 2026 stays October 22–25, Daytona Beach per its event page and calendar; the outdated homepage banner (Dayton, October 21) is not used.
- ATU: the 2027 Nationals stay Dates TBA (the countdown still says May 27, the announcement May 28–29).
- ATA: the five 2027 majors are unchanged (Spring Nationals March 17–20, Fort Worth; Euro April 23–25, Lisbon; Worlds July 19–24, Phoenix, with the stale "2026" label note kept; Fall Nationals October 6–9, St. Louis; H.U. Lee Classic December 10–11, Little Rock).

- ETU, Australian Taekwondo and Taekwondo Canada event APIs (`/wp-json/tribe/events/v1/events`): the 11, 18 and 4 URL-matched listings are unchanged. Nothing was added: the ETU European U21 Championships duplicates WT 27268 (Split), the Canada French-language pages duplicate existing English listings, and the Assistant Instructor Workshop (QC) ends today.
- ITF Union, Lanzarote World Championships: still April 1–4, 2027. The registration deadline is now recorded as February 28, 2027, which the page states explicitly. The December 15 date applies to hotel rates and is not used.
- PATU (partial): plain requests return HTTP 403. The reviewing coordinator read the public upcoming page, which lists one event. Only that listing, the Technical Taekwondo Festival (December 3–6, 2026, Santiago, Chile), is re-verified.
- ITF sport (partial): the API returns HTTP 403 to plain requests. The reviewing coordinator read the default upcoming page, which lists six events. All six match existing listings and are re-verified: 50 years of TKD in Sri Lanka, AIITA Nationals 2026, Rwanda Seminar (December 29, 2026, Bugesera), International Do Course (Spanish, February 2027), Master Chand Seminar 2027 (stays Dates TBA despite a February 7 placeholder) and IIC New Zealand 2027.
- Asian Taekwondo Union, limited review: only a 2026 calendar PDF is published, with no 2027 calendar. Cancellation rows could not be matched reliably from the extracted text, so nothing was changed.

Not re-verified this week (previous check dates kept): the rest of the PATU and ITF sport listings, the 71 non-major ATA listings, and the AAU listings outside the majors and the five new flyers. The aausports.org pages still return HTTP 403 to plain requests. Evidence hashes are kept outside the release.

### 2026-11-22

Starting point: `main` 4545951, 441 listings (334 for 2026, 107 for 2027), 74 countries with known locations. Result: 556 listings (355 for 2026, 201 for 2027), 88 countries with known locations. `lastChecked` was moved to 2026-11-22 only for the 290 listings re-verified against their official source today; every other listing keeps its previous check date.

Verified by standard public HTTP (no authentication, no access-control bypass):

- World Taekwondo calendar endpoint (`/calendar/event-calendar/page?year=Y&typeCd=TW|PT&q=`), 2026 and 2027: all 136 existing WT listings are still listed with matching dates and locations. 88 added: 82 regular and 1 para listing for 2027 (14 of the 2027 additions have dates still TBD/TBC or month-only on the calendar and are marked Dates TBA with the calendar wording in notes), and 5 for 2026 without an existing counterpart (2026 South American Games, ISF U18 Gymnasiade 2026, US Open Para Taekwondo, Brazil Open Para Taekwondo Poomsae and Kyorugi). The other 11 WT 2026 Americas listings were not added: they duplicate existing PATU, USATKD and Taekwondo Canada records, as in the November import. Major flags follow the existing precedent (world-level WT events, senior continental championships, continental multi-sport games): European Games 2027, Pan American Games, 14th All African Games, European Olympic Weight Categories, Chuncheon 2027 World Cup Team Championships Series. WT lists several 2027 events twice under distinct keys (two German, Finnish, Austrian and Belgian Opens, two University Games listings); they differ in city or dates and are kept as listed, with a note where one has no location.
- Correction: the 2027 World Cadet Championships moved from Athens to Heraklion (WT detailsKey 26889).
- European Taekwondo Union and Australian Taekwondo WordPress event APIs: the 11 and 18 existing URL-matched listings are unchanged. No new ETU-only or Australian-only events; the remaining entries duplicate WT listings (the 11th Croatia Poomsae Open stays omitted for the conflict noted on November 16).
- ITF Vienna current calendar: 22 existing listings unchanged; 10 added (national and regional competitions in the Dominican Republic, Chile and Russia). Local Tournament rows remain excluded.
- Taekwondo Canada event pages: the Kukkiwon ITM and TPE Examiners Course now links to its own page and records the published registration deadline (December 18, 2026 at 5 p.m. EST; the date is stored, the time is in notes); the 2027 National Championships and Canada Open link to their own 2027 pages (dates unchanged).
- ATU (joinatu.com): the 2027 National Championships stay Dates TBA. The official page still disagrees with itself (countdown May 27, 2027; announcement May 28–29, 2027).
- ITF Union: Lanzarote World Championships still April 1–4, 2027.
- USATKD 2027 season (https://www.usatkd.org/2027-usa-taekwondo-competition-season): the page renders its dates by script, so they were read from the rendered page in Chrome by the reviewing coordinator (not from fetched page text). Team Trials January 14–17, U.S. Open March 18–21, American Open East May 7–9, American Open West June 18–20, U.S. National Championships July 7–11, Season Final September 3–5, all 2027; all six match the existing listings. No cities or venues are stated, so they stay TBA (hotel links are not used to infer a venue). Evidence file SHA-256 b5e6814af1b091052e5c76d289b94a4107eb5ed884b8eea851d4442763fab028.
- AAU Future Dates (https://aausports.org/taekwondo/future-dates/), partial: the page returns HTTP 403 to plain requests, so it was read from the rendered page in Chrome by the reviewing coordinator (no challenge control clicked, no consent changed). 2026 Nationals June 28–July 4, Fort Lauderdale; 2027 Nationals location and dates coming soon; 2027 Junior Olympic Games and Team Trials dates TBD, Houston, Texas. The four matching major listings are re-verified; AAU state events are not. The page still shows the 2026 Junior Olympic Games and Team Trials as dates TBD, so they remain omitted (no past dates are invented). Evidence file SHA-256 b370abd4e188b6971d6618facf350f829d488940f62e6c6324eb947aa6a524d3.
- ITF sport (https://itftkd.sport/events/), partial: plain requests return HTTP 403; the reviewing coordinator read the site's public events API JSON in a browser (the passive check completed on its own; no challenge control was used). Only the 21 entries ending November 22, 2026 or later were taken, not the 74-entry archive. 4 match existing listings by official URL (IIC New Zealand, IIC Belgium, AETF European Championships, ITF World Championships 2027) and are re-verified; 17 added (instructor courses, Do courses, seminars, talks, AIITA Nationals 2026, 50 years of TKD in Sri Lanka, and the Central American & Caribbean Ultimate Taekwon-Do Championship 2027). Only explicitly stated locations are used; unstated locations stay To be announced. The API's default Europe/Madrid timezone and template venues are not treated as host data. Master Chand Seminar 2027 is Dates TBA: the API carries a February 7 placeholder, but the description says the exact date is to be announced. Evidence file SHA-256 6202622b51a556406087ac990d4462b3fb3967d79680d7501d6bad7789f37a60.

Major flag criterion (WT and ETU listings; applied to existing and new listings alike, 25 changed to major, none removed): major means (1) a World Taekwondo world-level event — world championships of any age group or discipline including para, the WT Grand Prix series/Challenge/Final, Grand Slam and World Cup Team Championships; (2) a continental union's official championship for any age group, discipline or para class (European, Asian, African, Pan American, Oceania — including cadet, junior, under-21, poomsae, para and Olympic weight categories); or (3) world or continental multi-sport games — Olympic, Youth Olympic and Paralympic Games, FISU World University Games, Virtus Global Games, and continental Games and their para counterparts (Asian, Asian Para, European, Pan American, Parapan American, African, Pacific, South American Games). Not major: club championships, opens (including ETU Grand Prix Open ranking events), President's Cups and cups, sub-regional, school, beach and university-federation events, ETU Multi European Games, regional Virtus games, qualification tournaments, courses and camps. Other organizations' flags are unchanged.

Not re-verified this week (previous check dates kept): AAU state events; PATU (patutkd.org returned HTTP 403 to standard requests); the ATA calendar loads and still shows the stale "2026 Worlds" panel label beside the 2027 Tournament of Champions section (conflict note kept), but its 76 listings were not individually re-checked.


### 2026-12-14

Based on main `f2404c538c12b78170ee1314564526a1038162ad`. Calendar coverage is now **638 listings: 384 in 2026 and 254 in 2027, across 90 countries with known locations**. Nineteen listings were added; no archived editions were removed. 377 listings were re-verified on this date; other listings retain their earlier check dates.

Official sources reviewed:

- World Taekwondo TW/PT endpoints for both years: 15 new 2027 listings, including Muju World Virtual Championships (June 11–13), Australian Open (June 17–18), Oceania President’s Cup (June 19–20), a separately listed January 23 classifier refresher session, and 11 para events. Para editions remain separate from non-para opens even when their cities or dates overlap. The existing Bangkok Virtus Asia/Oceania Games now links to replacement key 27734, preserving its ID and dates rather than duplicating the edition. The January 16 classifier refresher date is now confirmed; venue remains TBA. Virtus Global Games remains Dates TBA because WT still says PTKD TBC within the overall games window. Asian Games ranking text and the broader Asian Para Games window do not change the established taekwondo dates.
- ITF Vienna: two new competitions (Moscow Championship, Benalmadena Cup); a second Galata Cyprus National Championship calendar row matches the existing December 20 edition and is recorded as an alternate official link instead of a duplicate. Matching current-calendar rows were date-checked. Two newly listed Local Tournament rows remain outside the existing import scope.
- ITF sport: first upcoming page reviewed via web retrieval (plain HTTP returns 403). Added Uganda Seminar & Grading (December 21–23, Kibuli) and Burundi Technical Seminar (January 2–3, Bujumbura). Four matching existing entries re-verified. Later pages and archive were not re-verified. https://itftkd.sport/events/
- ATA: current schedule read, 93 matching regional rows and three known TBD-location rows found; the five 2027 majors remain unchanged. Sandusky’s schedule now says Class A but its event-specific page and URL say Class B. Retained Class B and documented the unresolved conflict instead of changing the badge. Past majors were not marked re-verified merely because a reused URL appears. https://atamartialarts.com/events/event-schedule/ and https://atamartialarts.com/events/event-schedule/class-b/1015-162027-oh-class-b/
- USATKD: six 2027 major dates unchanged on the official season page. No venue inferred from hotel links. https://www.usatkd.org/2027-usa-taekwondo-competition-season
- ATU: Nationals remains Dates TBA; official homepage still says May 27 in its countdown and May 28–29 in its announcement. https://www.joinatu.com/
- AAU: Future Dates reviewed via web retrieval. No material changes; Nationals and Team Trials retain their prior multi-page verification dates because the conflicting licensed-events page could not be accessed this run. https://aausports.org/taekwondo/future-dates/
- Taekwondo Canada: three upcoming English-language listings checked via its calendar (ITM/TPE January 11–17, Nationals March 2–4, Canada Open March 5–7). Registration deadline for ITM/TPE remains December 18. https://taekwondo-canada.com/events/
- ETU API: European U21 December 15–18 remains a duplicate of WT 27268, so no second entry. Australian API has no upcoming rows in the requested window; no old verification dates were advanced. Asian union page retrieved; no new edition inferred.

Coverage gaps: PATU and Canada API HTTP 403; AAU licensed-events page inaccessible; ITF sport review limited to the first upcoming page. Existing source registry in docs/event-source-evidence-2026-11-16.md remains applicable. Raw public fetch evidence and change review are preserved outside the deployment under outputs/tkdflow-events-weekly-2026-12-14. This is broad published-calendar coverage, not a complete worldwide inventory.

## Sunday review, December 20, 2026 (Eastern)

Based on main at 11799be. The calendar now has **653 listings across 92 countries with known locations**. There are 384 records for 2026 and 269 for 2027. This review checked 371 listings, added 16 and consolidated one future duplicate. All 2026 records remain. Last checked refers to the calendar or event evidence reviewed, without implying full registration or division verification. Coverage excludes many local and unpublished events.

### Source registry and decisions for this review

- [ATU](https://www.joinatu.com/) now says May 28 in the countdown and May 28–29 in the 2027 announcement, with Gas South Convention Center in Duluth. The [daily schedule](https://www.joinatu.com/event-schedule) and [registration page](https://www.joinatu.com/eventinfo) still show 2026 details. Use only the 2027 announcement for the dates, venue and disciplines. No registration deadline inferred. Updated the tournament guide and date, filter and export tests.
- [USA Taekwondo season](https://www.usatkd.org/2027-usa-taekwondo-competition-season) and [calendar](https://www.usatkd.org/calendar) agree with the [U.S. Open](https://www.usatkd.org/2027-u-s-open-taekwondo-championship). Westgate Event Center in Las Vegas, March 18–21, matches WT 27542. The USATKD listing now links to both sources and uses February 25 for regular registration. Retired duplicate wt-2027-27542. [Team Trials](https://www.usatkd.org/2027-u-s-national-taekwondo-team-trials) confirms Renasant Convention Center, Memphis. Athlete and coach deadlines differ, so both are in notes only. Added Florida and Minnesota from their linked state pages. Nationals remains July 7–11, city pending.
- [ATA schedule](https://atamartialarts.com/events/event-schedule/) and [Classic page](https://atamartialarts.com/events/hu-lee-classic/) moved Little Rock to December 3–4. [Greenville](https://atamartialarts.com/events/event-schedule/class-a/0924-252027-sc-class-a/) now starts September 24 and ends September 25. IDs retained. Sandusky still shows Class B on its event page despite Class A on the schedule. Wilsonville's March 6 schedule and March 7 event page conflict, so no date added.
- [World Taekwondo](https://www.worldtaekwondo.org/calendar/event-calendar/list?year=2027&typeCd=TW) TW/PT calendars for 2026 and 2027 compared with the prior review. Updated host names on four Games entries. [Riyadh 27309](https://www.worldtaekwondo.org/calendar/event-calendar/view?detailsKey=27309&typeCd=TW&year=2027) is listed in 2027 with 2026 in the title. The taekwondo dates remain TBA. No cancellation inferred from a missing row.
- [PATU calendar](https://www.patutkd.org/en/events/) and both event pages confirm separate February congresses in Aguascalientes and online. The PATU API returned 404. The European and Australian calendar APIs returned zero upcoming rows through 2027. The Asian union calendar showed no material changes. No fresh direct Africa or Oceania continental calendar could be verified.
- [ITF Vienna](https://itf-tkd.org/events/) added seven listings, including Belgrade Europeans, separate instructor and technical events in Moscow and Kinghorn, and local events in Chile and Malaysia. Held Moscow 14006 pending clarification of overlap with 13987 on December 27. [ITF sport](https://itftkd.sport/events/) pages 1–4 and selected detail pages added the Kyrgyzstan Cup, Finland IIC and the Adapted World Cup in Asunción. The latter runs alongside the World Championships. The Master Chand description still says the day is pending. [ITF Union](https://www.itfunion.com/world-championships-lanzarote-2027/) confirms the Lanzarote international event and links to the India instructor course. These circuits remain separate.
- [AAU Future Dates](https://www.aausports.org/taekwondo/future-dates/) and the [licensed events directory](https://aausports.org/taekwondo/2026-27-season-licensed-events/) were available only as indexed excerpts. The Nationals and Trials location discrepancies persist. AAU dates and lastChecked remain unchanged. Canada returned 403 and cached calendar results were stale, so those records also retain prior verification dates.

The dated registry above supplements docs/event-source-evidence-2026-11-16.md. Public source snapshots and check records are stored outside the site in outputs/tkdflow-events-weekly-2026-12-20.
