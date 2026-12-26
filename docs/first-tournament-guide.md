# First tournament guide (`/first-tournament.html`)

Written 2026-11-17. Updated 2026-12-23: ATA, how forms are judged, and the AAU handbook in effect since November 1, 2026. Updated 2026-12-24: the part for parents, the choice beside the checklists, and folds; the first sparring match, one checkbox for each piece of sparring gear, and a choice for a school’s own tournament. Updated 2026-12-26: the day in order, and one page on paper for the bag and the day.

## What it is

A public, static guide for a first USA Taekwondo (USAT/USATKD), AAU Taekwondo, American Taekwondo United (ATU) or ATA Martial Arts (ATA) tournament.

- **Content:**
  - for parents, at the top: what it costs, what to bring, is it safe, how the day goes, may a beginner enter. Chips with the same names lead to the answers. With an organization chosen, this part begins with its costs, its day and its rules; what others do stays in the folds;
  - five staged checklists: choose an event, before you pay, after you register, pack, and the day in order. The choice of organization and of what one enters stands at their beginning, and the parts after them follow it. The second list asks “What will you or your child enter?” instead of “Discipline”, nearly as the events calendar does;
  - the day in order (step 5, `#ft-s5`): one list from the door to the medals, ten points, nine for one discipline. It is the only place with the order of the day. "How the day goes" for parents leads to it and has only what the list cannot say: when the plans we read begin, how early to be there, and five real plans;
  - what you do in the ring with a form, step by step, and what happens after a mistake: ATA, USA Taekwondo with World Taekwondo, AAU, ITF. The part of the chosen organization is open;
  - your first sparring match (`#ft-match`): seven steps from the check of the gear to the end, what gives points, what costs points, and what to do when something hurts. The open part is Olympic-style, from USA Taekwondo’s rules; ATA’s point sparring is a fold, and stands alone when ATA is chosen. A link to `#ft-match` leaves that fold closed unless ATA is chosen; a link to a place inside it opens it. Details stay in the referee guide. The same words about contact to the head stand here, in the referee guide above its points table and, with the table, in the part for parents;
  - how local/open, qualifying and national events differ;
  - one card per organization, keeping ATU, ATA and the Asian Taekwondo Union apart;
  - forms (traditional forms vs sport poomsae) and sparring formats;
  - how forms are judged: score parts, deductions, time limit and a new start, one part per organization, the forms for each belt with links to the lessons, what judges look at in every WT form and in ITF patterns (made from `data/form-judging.json`, see `docs/form-judging.md`), and what that means for practice;
  - questions for the coach and the organizer;
  - a glossary and a dated source list.
- **Without JavaScript:** everything is shown and readable. The organization and discipline selector and the checklist tools appear only when the script runs; a `<noscript>` note explains this.
- **Folds:** what few readers need is in `<details class="ft-fold">`: the examples of prices and plans, the details of an organization, score tables, questions, glossary and source list. A link into a fold, or to a part with one fold, opens it; printing opens all of them and closes them again.
- **Words for one organization:** `data-chosen="ata"` marks words that are shown only when just that organization is chosen, `data-chosen="all"` those for no choice. The ITF part under “How forms are judged” and its link are of the second kind: ITF is not one of the four organizations, so it is not shown to somebody who has chosen one. The lessons of the ITF patterns link to it without a choice. In the page the first kind has `hidden`, so without JavaScript nothing is said twice. Every fact in such words also stands in a fold, with its source. In the day in order these are the words about the check-in, the staging, the awards and the medals; their folds are "Five real plans" and the steps in the ring at ATA.
- **The plan for the weeks before** is not in this guide. It is the plan of the belt test page with `?for=tournament` (`docs/belt-test-guide.md`). With ATA chosen, the links to it (`data-to="plan"`) add `org=ata`.
- **With JavaScript:**
  - native `<select>` controls filter by organization (`org=all|school|usatkd|aau|atu|ata`) and discipline (`discipline=both|forms|sparring`);
  - the URL updates without reloading, so links are shareable, and back/forward works. The part for parents above the lists changes its height with the choice; the script puts the list that was used back to its place, because Safari does not;
  - `org=school` is “A school’s own tournament, or I don’t know yet”. The checklist then leaves out every item that only one organization asks for. The other parts of the page show what they show without a choice, because nobody knows whose rules the school uses (`pageOrg` in `js/lib/tournament-guide.js`);
  - Copy link shares the view, never the ticks;
  - "Print all checklists" prints only the chosen context, with a context line and one address for the sources.
  - "Print one page: bag and day" (`data-print="day"`) stands in the row at the top, at the checklists, at the bag and at the day. It prints steps 4 and 5 and lines for the time, the ring, the meeting point, the coach and the coach's phone (`body.prints-day`). Without an organization (`all` and `school`) the paper leaves out every item of single organizations, says so, and names the pieces of gear to ask the coach about (`body.prints-any`). It has to stay one page, on A4 and on Letter, for every choice. The classes stay until the next press or key, because a phone may draw the paper later.
- **Ticks** are browser-only (`localStorage` key `tkdflow.tournamentChecklist.v1`), kept separately for each organization/discipline view. Only known item IDs are stored, never personal data. Storage behaviour is honest:
  - **Blocked storage:** ticks stay in memory and a notice says they will be lost.
  - **Corrupt data:** ignored, with an explanation, and replaced only when a tick changes.
  - **Other tabs:** stay in sync.
- **The count** reads "N of M items checked …". It never says or implies the visitor is eligible, registered or ready.
- **No account client, network request, cloud service or package is used.** Organization-specific items carry an **Organizer rule** badge only when that organization's own rules or official page state the rule. Event-specific examples are labelled as such, and everything else is editorial advice.
- **Discoverability:**
  - "Checklist for this AAU event" on each coming tournament card and each item of the state pages, except team trials (`eventChecklist` in `js/lib/tournament-guide.js`), which opens the checklists with the organization chosen. The first line there leads back up to the answers for parents;
  - a link in the Events page notice;
  - a "Competition guide" entry in Community learning resources;
  - a footer link under Community;
  - an entry in the sitemap and page manifest (navigation key `events`).

## Sources (checked 2026-12-23, except AAU's website: 2026-11-17)

| Source | Edition / scope | Used for |
|---|---|---|
| [USAT athlete: how to register](https://www.usatkd.org/athlete-how-to-register-for-an-event) | Current page | Sport:80 member-profile registration, belt details, SafeSport for athletes aged 18+, events team if not listed, extra documents for some nationals (not general) |
| [USAT coach: how to register](https://www.usatkd.org/coach-how-to-register-for-an-event) | Current page | Separate coach registration; discipline course through USA Taekwondo University |
| [USAT poomsae rules (PDF)](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt6408541822f2137a/6b05a22f32e090392a98e689/USATKD_Poomsae_Rules.pdf) | In effect from January 1, 2027 | Score parts, deductions, time limit, ties, and the forms for each belt and age |
| [USAT traditional poomsae rules (PDF)](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/bltef58111bc05dfda6/6b229b5f81cc6bf75032c59a/USATKD_Traditional_Poomsae_Rules.pdf) | In effect from January 1, 2027 | Side-by-side judging by a raised hand, the divisions, the forms for each belt, and the limit for black belts at bigger events |
| [USA Taekwondo sparring rules (PDF)](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/bltd8cd03055749b57d/6b05a22eafd7866f9ab3c23a/USATKD_Kyorugi_Rules.pdf) | In effect from January 1, 2027; read 2026-12-24 | The first sparring match (Arts. 4.5, 7, 10–12, 14 and 19) and the pieces of gear |
| [AAU Taekwondo handbook](https://drive.google.com/file/d/1POLryUPZUwdIX03Texak8eYgY9vKfxx2/view?usp=sharing) | In effect since November 1, 2026 | Events, qualifiers, age and rank, coach certification, how combined forms and sport poomsae are judged, a new start, how forms are drawn, and which forms each rank may do |
| [AAU Taekwondo](https://aausports.org/taekwondo/), [future dates](https://aausports.org/taekwondo/future-dates/), [certification](https://application.aausports.org/stw/defaultce.asp) | **Read on 2026-11-17**; the site could not be opened on 2026-12-23 | Program link; 2027 dates still to be announced; 2027 online certification available |
| [Arizona AAU tournament information](https://www.aautkdaz.com/tournament-information/) | One 2027 qualifier | Labeled example: AAU membership required, may not be included in entry, not always instant; current online coach certification plus an event coaching pass |
| [ATU original site](https://americantaekwondounited.com/), [current site](https://www.joinatu.com/), [event info and registration](https://www.joinatu.com/eventinfo) | Current pages | Where to start; 2027 Nationals on May 28–29 in Duluth, Georgia |
| [2026 ATU Nationals packet (PDF)](https://storage.googleapis.com/mailerlite-uploads-prod/1358458/9skn6kz5FfhhjjpiErxu64zlAjKpUhAhIxRqoNcr.pdf) | 2026 event; the 2027 packet was not out yet | Labeled past example: divisions, fees, weigh-in, safety equipment, forms for each belt |
| [ATU spectator tickets](https://joinatu.online/) | 2026 ticket site | Spectator tickets are separate from athlete entry and coach passes |
| [AAU Ohio District Qualifier 2027 (flyer)](https://image.aausports.org/dnn/tkd/2027%20Ohio%20District%20Qualifier%20pg%202.pdf), [AAU Georgia State Championship 2027 (flyer)](https://image.aausports.org/dnn/tkd/AAU%20GEORGIA%20STATE%20Taekwondo%20Championship.pdf) | One event each; read 2026-12-24 | For parents: examples of fees, membership, tickets, gear and times |
| [USA Taekwondo Florida State Championship 2027 (packet)](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt8058a57cf6791b81/6b201f35f31439de43841549/FL_Info_Packet.pdf), [American Open East 2027 (packet)](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt352f0111b0193188/6b2adb0417e4b79edad939f5/2027_American_Open_East_Information_Packet_-_Event_Colors.pdf) | One event each; read 2026-12-24 | For parents: examples of fees, tickets, refunds, weigh-in, report times, belts |
| [USA Taekwondo head contact rules (PDF)](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt5089793bfec99d7c/6b0d93669d4b522ca649394a/USATKD_Kyorugi_Modified_Head_Contact_Rules_11302026.pdf) | In effect from January 1, 2027; read 2026-12-24 | For parents: head contact by age and belt, what "light" means, what happens after a hard hit |
| CDC HEADS UP: [signs](https://www.cdc.gov/heads-up/signs-symptoms/index.html), [what to do](https://www.cdc.gov/heads-up/response/index.html), [sheet for parents (PDF)](https://www.cdc.gov/heads-up/media/pdfs/youthsports/parents_eng.pdf) | Current pages; read 2026-12-24 | For parents: signs of a concussion, stop for the day, who decides, when to call 911 |
| [ATA tournament rules](https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/), [first-time competitors](https://atamartialarts.com/events/first-time-competitor/), [questions and answers](https://atamartialarts.com/events/tournament-faqs/) (read again 2026-12-26), [code of conduct for parents and spectators](https://www.ataezsignup.com/code-of-conduct/) (read 2026-12-26), [ATAezsignup](https://www.ataezsignup.com/) | Season 2026–2027 | Classes of tournaments, when to be at the ring (10 to 15 minutes before), who may enter, registration and its closing date, equipment, coaching from the side, what you do in the ring, point sparring and injuries, and how traditional forms are judged |
| ATA flyers: [Tennessee, February 2026](https://atamartialarts.com/media/shvgyl1e/schedule-cordry.pdf), [Alabama, February 2027](https://atamartialarts.com/media/kelniiq1/updated-flyer-mccraine.png), [Kentucky, January 2027](https://atamartialarts.com/media/04rj23ft/2abacf76-30ea-45d0-9834-0522efaa6e13-update.jpeg), [Indiana, September 2025](https://atamartialarts.com/media/mhwfewp3/2025-evansville-tournament-1.pdf) | One event each; read 2026-12-24 | For parents: the one public price list that we found (Tennessee), and four plans of the day. The Alabama flyer prints 2026 above its schedule, but its event is in 2027 |
| [World Taekwondo poomsae rules (PDF)](https://www.worldtaekwondo.org/att_file/documents/Poomsae%20Competition%20Rules%20and%20Interpretation%20(In%20force%20as%20of%20September%2030%202024).pdf) | In force since September 30, 2024; read 2026-12-24 | The commands in the ring (Article 13) |
| [ITF rules of competition (PDF)](https://itftkd.sport/wp-content/uploads/2026/01/Official-ITF-Rules-of-Competition-Version-2026-1.pdf) | Version 2026-1 of itftkd.sport, for its World Championships and World Cups; read 2026-12-24 | What you do in the ring with a pattern (p. 25, p. 66, p. 134). Page 89 describes the bow for sparring and is not used |

ATU does not publish its own steps for a sparring match, so the page sends its readers to the organizer.

Not known, and said so on the page: whether parents may film (nothing about spectators who film stands in the rules, packets and flyers of the four organizations in this table, nor in ATA’s code of conduct; looked for on December 26, 2026); a time to be there for a USA Taekwondo event other than the opening of the doors and the first report time; how ATU scores forms and what it asks of you in the ring; whether an ATA student bows again or says the name of the form after the name is called; which ITF rules an event uses; and the price and plan of a coming ATA event (the school or host decides; on December 24, 2026 none of the pages of 75 coming ATA events gave an entry price in its text). The closing date for a regional ATA tournament is known: 8:00 a.m. Central Time on the Wednesday before (last chapter of the ATA rules, “Major Changes”).

USA Taekwondo and AAU each have two lists of forms, and the page keeps them apart, because a form from the wrong list can mean disqualification: USA Taekwondo poomsae (drawn) and traditional poomsae (chosen); AAU sport poomsae (drawn) and combined forms (chosen). The drawn lists are also in `data/form-draws.json`, for “Draw a form” (`form-draw.html`), with the ages of adults; a test compares them with this page, so change both when a new edition of the rules comes out.

USA Taekwondo's traditional list for 2027 prints Taegeuk 1 and 2 for green belts, where the 2026 list had 3 and 4. The page tells green belts to ask the organizer. Look at this again when a new edition appears.

## Maintaining it

- Re-check the sources before each season.
- For every number in "How forms are judged", compare the rule book, article and page given under it. A new edition can move or change them.
- Update the dates in the page's Sources section and in this table.
- The prices and times for parents are examples of single events. When all of them are over, replace them with coming ones, with the day they were read. The first sentence under "What it costs" gives the range of the examples: change it with them. The plan of the day for ATA names the earliest call for a beginner (8:00 a.m. in Tennessee): never give a later time as the first one.
- What AAU allows to the head stands in the referee practice too (`js/referee/rules.js`); a test compares the two. Compare the other rows with their rules each season. The signs of a concussion come only from the CDC: do not add advice of our own.
- Keep the page as short on a phone as it is. On December 26, 2026 it is 29,235 px high at a width of 390 px without a choice, 21,115 px with ATA, and 34,404 px at 320 px without a choice. The sparring match itself is to stay within two phone screens (1,308 px at 390 px). On paper all checklists have 4 pages without a choice (3 for forms alone), and 3 with one organization or a school’s own tournament (2 for forms alone), on A4 and on Letter; the bag and the day have one. After a change to the lists or to the print rules, print all 18 choices on both papers: no last page may hold two lines only. `css/tournament.css` is shared by five pages, so a print rule for this page alone names an id of it, such as `#ft-tools`. The sparring match is not printed. A source that only an unprinted part uses has the class `ft-read-here` and is not printed.
- Keep paraphrases brief.
- Never present an example from one event or edition as a rule for others. Keep "Organizer rule" badges for statements an official organizer page makes.
- The pieces of sparring gear stand in one group (`.ft-gear`). `pack-equipment` is the older item for all of it: it keeps its id and its meaning, so an old checkmark says nothing about a single piece.
- Add checklist items as `<li data-item="id" [data-org="usatkd|aau|atu|ata"] [data-discipline="forms|sparring"]>`. IDs must stay stable, because saved ticks refer to them. In the day in order each label begins with a short `<strong>` lead, and may have a few words for one organization (`data-chosen`); no link stands in a label, because a press on a label sets its checkmark. Other parts of the page use the same attributes; `data-org="usatkd aau"` shows a part for both.
- `tests/first-tournament.test.mjs` checks:
  - IDs, scopes and that every stage is non-empty in each view;
  - that sources are official and listed;
  - the content guardrails;
  - the print rules;
  - the absence of account, network or cloud use;
  - discoverability.

## Limits and open questions

- English only. There are no event-specific packets, and no automatic updates from organizers.
- The guide does not choose divisions, check eligibility, or recommend equipment brands, methods for counting age or qualification routes.
- **Owner/reviewer questions:**
  - Should a qualified instructor or official review the checklist wording?
  - Can an ATA instructor or school owner read the ATA card and the ATA judging part?
  - Should future seasons add more organizations?
