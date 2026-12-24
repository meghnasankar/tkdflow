# Improvement backlog — 18 November 2026

This file tracks the extended improvement session that started from `main` at `d5ad883` (homepage member banner, PR 23).

- **Batch 1 (learner foundations): published.** PR 24 merged as `main` `62d5ac5`. Codex verified it live: all 47 public files match source, security headers match, development paths return 404, the live Start here page has its 10 sections, and "Koryeo" finds Koryo. All 480 checks and the browser review passed: 9 widths, the 769–900 px header without wrapping, and native cross-tab sign-in, sign-out and token refresh with focus kept.
- **Batch 2 (technique finder): published.** PR 25 merged as `main` `fde815c`. Codex verified it live: 47/47 public files byte-match, headers match, development paths return 404, the live finder works, and all 503 checks passed.
- **Batch 3 (public Community reading): published.** PR 26 merged as `main` `47bee71`. Codex verified it live:
  - 7/7 public scripts and config byte-match, headers match, and development paths return 404;
  - the live resources view loads 3 guides with no account-library script;
  - an existing signed-in teen moderator still has moderation but no composer;
  - no errors, and all 527 checks passed.
- **Batch 4 (keyboard and focus continuity): published.** PR 27 merged as `main` `d0fc54e`. Codex verified it live: 6/6 files match, headers and development 404s are correct, and Show more focuses the 25th event.
- **Follow-up (Community initial focus): published.** PR 28 merged as `main` `9f5d5fd`, including the test-only CI timing fix `8835291`. Codex verified it live: source and header checks pass, the public heading keeps focus, and a teen moderator still has moderation but no public composer.
- **Batch 5 (read and print companions): published.** PR 29 merged as `main` `e86803d`. Codex verified it live: 69/69 public files, headers and development 404s; the live index lists all 23; Koryo shows its 52 poses; print works; the header uses root-absolute profile links.
- **Batch 6 (age-aware header): published.** PR 30 merged as `main` `dc05c83` (CI success). Codex verified 5/5 source files, headers and development 404s, and a normal member's UI live.
- **Batch 7 (saved-learning keyboard focus): published.** PR 31 merged as `main` `57fd990`. Codex verified 6/6 public files, headers and development 404s, plus the live tabs in native Chrome.
- **Batch 8 (opt-in search of spoken instructions): published.** PR 32 merged as `main` `16260de`. Codex verified it live: 7/7 public files, security headers and development 404s; Koryo "throat" shows the 4 exact instructions; no account SDK loads.
- **Batch 9 (full spoken instruction in Study view): published.** PR 33 merged as `main` `d77f81b`. Codex verified it live: 2/2 public files, headers and development 404s; real Chrome at 320×700 shows the caption at 47/47 and a 253 px canvas with the full body, controls visible without scrolling, and no errors.
- **Batch 10 (My school’s forms, a private organizer): published.** PR 34 merged as `main` `665c3ff`. Codex verified it live: 72/72 public files, all headers and development 404s.
- **Batch 11 (faster avatar garment construction): published.** PR 35 merged as `main` `0d0a340`. Codex verified it live: 2/2 public files, headers and development 404s; Sipjin ready in native Chrome with 0 errors.
- **Batch 12 (homepage Explore by learner task): published.** PR 36 merged as `main` `4412fcf`.
- **Batch 13 (library search ranking and belt note): published.** PR 37 merged as `main` `aab06f8`. Codex verified it live: 5/5 files, headers and development 404s; Won-Hyo is first for “Won”.
- **Batch 14 (Community pages of 50): published.** PR 38 merged as `main` `102ebdc`. Codex verified it live: 7/7 public files, headers and development 404s; 9 topics shown; real anonymous API reads (new topics 9, after the cursor 8, replies 0), with no errors and no writes.
- **Batch 15 (Replay move): published.** PR 39 merged as `main` `fda0dc9`. Codex verified it live: 29/29 files, 6 headers and development 404s; in native Chrome the Replay button and pose were healthy, with 0 errors.
- **Batch 16 (read-only live checker, deploy exclusions and current docs): published.** PR 40 merged as `main` `1bff3c5`. In production, `npm run check:live` passed 194/194, including a 404 for `/.gitattributes`.
- **Batch 17 (Community search by every word): published.** PR 41 merged as `main` `1a5d72c`. In production, live checks passed 194/194, and Codex's native query checks passed.
- **Batch 18 (Clear confirmation and other tabs): published.** PR 42 merged as `main` `8cb2551`. The full suite passed 687/687, and 247/247 live checks passed, including all 53 public JSON files.
- **Batch 19 (school planner recovers from a failed save): published.** PR 43 merged as `main` `1e017ac`. Codex verified it in production: main CI succeeded, 194 live checks passed and the source matched.
- **Batch 21 (header Log out): published.** PR 44 merged as `main` `bc4c677`. Codex verified it in production: the source files match exactly, and the live member header shows Log out.
- **Batch 20 (no tool credits on public pages): published.** PR 45 merged as `main` `10a5496`. Codex verified it in production: the 72 changed public paths match (including the old catalog now answering 404), 246/246 live checks pass, the live print wording is clean, and the header Log out is visible.
- **Batch 22 (compare two forms): published.** PR 46 merged as `main` `aed2905`. Codex verified it live: main CI passed, the 10 changed public files match, and the live Forms → Compare link works with Taegeuk Il Jang and Chon-Ji cards and no errors.
- **Batch 23 (search and shareable filters for learning resources): published.** PR 47 merged as `main` `ac23656`. Codex verified it live: main CI passed, the 5 changed public files match, the live query "print read" shows 1 result, the search input is 44 px, the discussion guides are below the resources, and there were 0 errors.
- **Batch 24 (2027 ATU National Championships, dates TBA): published.** PR 48 merged as `main` `5d65fec`. Codex verified it in production: main CI passed, the 2 changed source files match, and the live ATU card shows dates TBA with no calendar export and 0 errors.
- **Batch 25 (first-tournament checklist recovers from failed saves): published.** PR 49 merged as `main` `44f573a`. Codex verified it in production: main CI passed, hosting is healthy, the 3 changed source files match, and security headers and private-path 404s pass.
- **Batch 31 (Log out is reported only when it's proven): published.** PR 50 merged as `main` `d634ce8`. Codex verified it in production: main CI passed, the 5 changed source files match, security headers and private-path 404s pass, and the live signed-in header shows Log out with 0 errors.
- **Batch 26 (Community Refresh recovery and an honest submissions limit): published.** PR 51 merged as `main` `00d1366`. Codex verified it in production: main CI passed, the 6 changed source files match, security headers and private-path 404s pass, and the public resources view has 0 errors.
- **Batches 27 and 30 (unsent reply drafts, and a session recheck after Back/Forward): published.** PR 52 merged as `main` `b4c97e2`. Codex verified it in production: main CI passed, the 3 source files checked match, and security headers and private-path 404s pass.
- **Batches 28 and 29 (Taekwondo words explained, and one compact Forms tool row): published.** PR 53 merged as `main` `17278e9`. Root reported main CI run 44394381798 passing, 779 tests and 256 live checks. Codex's browser review results are in each batch's section. Scope: items 49 and 50.
- **Batch 35 (a free lesson camera with Whole body, Armwork and Footwork): published.** PR 54 merged as `main` `0c90d64`. Root reported production serving all 32 changed files exactly as in source, security headers and private-path 404s passing, and the in-app browser preview passing. Scope: item 58.
- **Batch 36 (camera focus transitions keep the body in frame): published.** PR 55 merged as `main` `97f75f9`. Root reported:
  - production source, security headers, private-path 404s and rapid-focus browser checks passing;
  - main CI run 44467609454 succeeding.
  - Scope: item 59.
- **Batch 37 (grounded feet stand flat):** on `feat/detailed-avatar-2026-11-19`, cut from `97f75f9`. Codex's review passed on 19 November (results in the batch section); awaiting root's release. Scope: item 60.
- **Closeout:** batches 32, 33A and 34 are prepared but not published, and 33B isn't implemented. See "Closeout — prepared, not published" at the end.

Older documents (`audit-tracker.md`, `RELEASE.md`, `site-usability-2026-11-17.md`) record history; their blockers are not assumed current unless re-checked below.

**Status values:**
- **Published:** live on `main` and verified.
- **Batch 37:** implemented locally and reviewed by Codex; awaiting root's release.
- **Open:** not started.
- **Verify:** needs browser or live measurement before it counts as reproduced.
- **Blocked:** needs an owner decision, an account or a cloud change.

## Priorities

| # | Item | Evidence | Priority | Status |
|---|---|---|---|---|
| 1 | Library search misses official and common spellings | Reproduced with `matchesQuery` on `data/forms.json`. These returned nothing: Kukkiwon's own "Shipjin", ATA's sheet title "Songahm #1", "Cheon-Ji", "Koryeo", "Geumgang", "Jung-Geun", "Taeguk 1" and "tul". "poomsae" missed all eight Taegeuk forms. `normalize` did not strip `#`, and there was no alias or style vocabulary. | P2 usability | Published (PR 24) |
| 2 | Typing a full form name returned other forms | "Taegeuk Il Jang" returned Taegeuk 1, 2 and 7, because the short words "il" and "jang" match inside other text. | P2 usability | Published (PR 24) |
| 3 | Header account link went stale after another tab signed in or out, and after a Back/Forward restore | `js/site.js` called `renderAccountNav()` once per load, while the homepage banner subscribes to live state. A cross-tab sign-out could show the guest banner beside "My profile". Codex's review added: re-rendering with an unchanged state must keep the focused link. | P1 usability | Published (PR 24); native cross-tab check passed |
| 4 | No beginner orientation | `main` has no Start here page. Style differences, pose vs count and performer's left/right were explained only inside individual lessons. | P1 content | Published (PR 24) |
| 5 | Header labels wrap on narrow desktops (769–900 px) | Codex browser measurement, signed out at 769 px: no horizontal overflow, and the header fits 69 px high. But "Forms Library" wraps (62 px link height), and Log in / Join free become two-line buttons 52.6 px tall. Normal at 900 px. Fix: for 769–900 px only, hide the decorative Korean logotype, trim nav and account-button padding, and keep labels on one line. Mobile menu and other breakpoints unchanged. "Start here" stays out of the top nav. | P2 layout | Published (PR 24); no wrapping at 769–900 px |
| 6 | Technique and term finder across lesson poses | Library search works at form level only; "low block" correctly returns 5 forms. The 22 data-driven lessons hold 89 structured action types (`data/lessons/*.json` `sequence[].actions[].type`) plus stances and turns, and lessons accept `?pose=N`. A static index could link straight to every pose using a technique, with style filters. Enhancement, not a defect. | P2 feature | Published (PR 25, `/techniques.html`) |
| 7 | Lessons do not link to the shared explanation of poses and directions | Each lesson says "Views are fixed to the starting stance…" but offers no further help. A small "How to read this lesson" link to `/start-here.html#sh-reading` would serve all 23 lessons. | P2 content | Published (PR 29) |
| 8 | The lesson keyboard hint says "Home End first/last" | `taegeuk-1.html` `#player-keys` does not say whether these mean pose or time. Check `lesson-player.js` behaviour, then make the hint specific. | P3 accessibility | Published (PR 29; confirmed: Home and End select the first and last pose) |
| 9 | Library belt filter vs school differences | Belt facets are colour buckets across styles. The hub now says labels are typical, not rules; the library has no such note. Consider one line beside the belt facet. | P3 content | Published (PR 37) |
| 10 | Lesson content items marked unresolved | `unresolved` notes with `reviewStatus: pending` in do-san, joong-gun, koryo, pyongwon, sipjin, songahm-3, taebaek and yul-gok. Motion or sequence changes need primary-reference confidence and must keep the approved avatar look. | P2 content accuracy | Open; needs owner/Meghna for any instructor input |
| 11 | Search ranking for partial words | Partial multi-word searches ("Il Jang") still match broadly and are sorted by curriculum, not relevance. Acceptable now that exact names win. | P3 | Published (PR 37) |
| 12 | Community author controls, notifications, pagination | From the 17 November usability review. Needs SQL and RLS work, a staging apply and owner release approval.  Pagination needs no schema change and is batch 14; author controls and notifications still need SQL, RLS and an owner staging apply. | P2 feature | Pagination published (PR 38); the rest Open (backend) |
| 13 | School directory coverage and picker compactness | 334 sourced records, explicitly incomplete. | P3 | Open |
| 14 | Performance and accessibility pass on live pages | No current measurements in the repo. Needs live Lighthouse or axe runs. | P2 | Verify (Codex browser) |
| 15 | Old "Start here" draft in the original checkout | Unmerged and out of scope. The new hub was written from current `main` and official sources, not imported. The owner can discard or compare it. | P3 | Owner decision |
| 16 | Parent-managed child profiles | Policy says it is a future feature with its own consent design. | — | Blocked (owner, legal/consent) |
| 17 | Moderator assignment for a named helper | The 17 November note says it was waiting for account confirmation. Current state not re-checked. | — | Blocked (account owner) |
| 18 | Engine-worded technique names are shown to learners | The finder and lesson pose lists show the animation's type wording. Examples: "small hinge", "large hinge", "grasp chamber", "wrist turn", "covered ready", "bending ready", "rock pushing", "tongmilgi". Learner-friendly names need a primary terminology source and would also change the lesson display. Do not invent them. | P2 content | Open; needs a source and Meghna's review |
| 19 | Korean pose names exist for Taegeuk Il Jang only | The 22 data-driven lessons carry no Korean terms (0 of 688 actions), and Taegeuk Il Jang's mapping is marked draft in its data file. The finder states this coverage. | P3 content | Open; needs sourced terms |
| 20 | Optional search of spoken instructions | Narration cues line up one-to-one with poses in all 23 lessons (about 47 KB). Searching them would help ("chamber", "knee") but is noisy by default. Candidate: an opt-in "also search spoken instructions". | P3 feature | Published (PR 32) |
| 21 | Stance indexing in the technique finder | The finder indexes only the techniques named in pose labels, not stances. The 22 data-driven lessons record a `stance` per sequence entry (walking, back, horse, front, crane, rear-foot, low, closed, fixed, parallel, cross, wide-parallel, cat), but Taegeuk Il Jang has stance only in description text. Adding stances needs source-backed stance names per style and a Taegeuk Il Jang mapping. Do not derive them from description prose. | P3 feature | Open; needs sourced stance terms |
| 22 | Community started the account service in a known under-13 tab | `forum.js` `connect()` and `community.js` `loadGuides()` called `getAccountService()` without checking this tab's age screen. That started the SDK client, which can restore a stored session (for example someone else's on a shared device) and offer reporting, submissions, posting or moderation. My learning, lesson help (page and widget), profile and sign-in already guarded this. | P1 privacy/policy | Published (PR 26) |
| 23 | Header account link in a known under-13 tab | `site.js` shows "My profile" whenever a session is stored, including in an under-13 tab; the profile page then shows the public guidance. Harmless, but an owner/UX decision. Batch 3 deliberately leaves the header unchanged. | P3 UX | Published (PR 30) |
| 24 | Signed-out eligible visitors start the account service to read Community | Needed today to notice a sign-in. A lazier start (read publicly, start the client on a session-key `storage` event) changes sign-in timing and needs its own review. | P3 | Open |
| 25 | Events: Show more and background renders lose keyboard focus | Reproduced live by Codex after batch 2: with 24 of 164 events shown, Show more rendered 48 cards but focus became `<body>`, and the next Tab reached the first existing card, not the first new one. In code, `render()` rebuilt every card and every select's options on filter changes, the one-minute ticker, tab visibility and Back/Forward. A focused card control or an open select could be replaced by the timer; that case was not reproduced live. | P2 accessibility | Published (PR 27) |
| 26 | Community: opening and closing a discussion, categories and refreshes lose focus | Codex observed live: opening a guide replaced the focused list link and left focus on `<body>`. The next Tab did reach "All topics", so it was usable, but the heading was not announced. In code, "All topics" removed itself; category buttons and the list were rebuilt on every click or refresh; and a preserved reply draft was re-attached after the replies loaded, losing its focus. | P2 accessibility | Published (PR 27) |
| 27 | Printable lesson companions | Narration (748 cues, about 47 KB), pose names, count labels, turns and reference editions exist for all 23 lessons. Agreed direction: separate generated static pages with TKDflow's own narration verbatim. Held until batch 4 is reviewed. | P2 content | Published (PR 29) |
| 28 | Community: the first session arriving removed focus from an opened guide's heading | Found live after PR 27: on a fresh signed-in load, a visitor who opened a bundled guide immediately had its heading focused. About 1 s later the session arrived, `applyConnection` called `clearPrivate()` and emptied the detail panel before `detail()` could keep focus, so focus fell to `<body>`. Reproduced in the real page harness with a deferred account service. | P2 accessibility | Published (PR 28) |
| 70 | Gallery time stamps were plain text, and filter choices couldn't be shared | The ten verified moments in the gallery's notes were text, so learners had to find each moment by hand. The filter choice was lost on reload, couldn't be shared, and Back didn't return to it. About's privacy notice described saved forms but not the separate referee-practice results. | P3 learning | Batch 46 |
| 69 | Two staged moves still dragged a foot, and staged footwork could float | Batch 39 left Won-Hyo 27 (land, then turn: the standing foot was dragged 7.8 cm round its ankle while the kicking foot landed) and Yul-Gok 36 (jump back: the support foot slid 2.7 cm as it took off and landed). The same stage code also let a planted foot finish its turn on the floor (Taegeuk Pal Jang 11) and lifted both feet at once in non-jump staged moves (Won-Hyo 27 and Taegeuk Pal Jang 16, 45 frames each). | P1 animation | Batch 47 |
| 68 | CI used movable action tags on the deprecated Node 20 runtime | `.github/workflows/check.yml` used `actions/checkout@v4` and `actions/setup-node@v4`, which run on Node 20 and produce GitHub's Node 20 deprecation notices. Version tags can also be moved. | P3 maintenance | Batch 45 |
| 67 | Referee practice felt like a long article, not a practice tool | On desktop, the arena, the evidence and the answers sat one under another, so learners scrolled between watching and answering. On a 390 × 844 phone, the answers were several screens below the fighters. Saved progress was raw JSON read straight from localStorage, with no validation. The page never said where progress was kept, and there was no way to reset it. | P2 learning | Batch 44 |
| 66 | Fixed-view wording and hard-to-find learning pages | A public-site audit after Batches 40–42. The 22 data-driven lessons, 23 lesson descriptions, the home page and a Community post still promised "camera views" from the fixed-view era, and lessons mentioned "camera labels" that only screen readers hear. Outside the footer, the history page was linked from one page, the video gallery from two, and the referee guide and practice from three, mostly each other. | P3 consistency | Batch 43 |
| 65 | No guided way to learn from video | Learners were left to search YouTube, where the results mix official, independent and mislabelled uploads, and auto-translated captions often get techniques and history wrong. Nothing said who published a video, which rules a match was fought under, or what to look for. | P2 content | Batch 42 |
| 64 | No way to learn or practise how sparring is officiated | Parents, athletes and new referees met 1/2/3/4/6 points, Gam-jeom, the PSS and "Kal-yeo" at their first tournament with no plain explanation. The scoring and penalty rules changed again on 1 November 2026, and summaries online often double every penalty in the last ten seconds or mix up what the PSS, the judges and the centre referee each decide. | P2 content | Batch 41 |
| 63 | No history of taekwondo on the site | Learners met three traditions (WT/Kukkiwon, ITF, ATA) without the dates behind them. Origin stories online often present one organization's account, or an unbroken ancient lineage, as settled. | P2 content | Batch 40 |
| 62 | Feet slid on the floor: pivots drifted and steps dragged before lifting | Codex's motion audit and a heel-and-ball contact scan of all 22 data-driven lessons at 30 fps on the published motion: 100.1 m of floor slip in total. Turning support feet blended ankle position and yaw separately, so the ball wandered up to 48 cm mid-turn although it was the same point at both ends. Steps lifted on `sin²`, which is flat at the start, so the foot travelled about 6 cm along the floor before it was 1 cm up. Footwork-sequence steps, kick supports that move, and returns to ready slid without lifting. | P2 accuracy | Batch 39 |
| 61 | The lesson character was a simple procedural figure | `js/animation/avatar.js` built the character from spheres, cylinders and two generated garments: blob hands with sliding knuckle spheres (no fingers or thumb, so fists, knife-hands and spear-hands all looked alike), oval feet, and a collar and belt floating on the chest. The motion data already carried open hands, wrist roll, foot pitch and knee frames the figure couldn't show. | P1 learning | Batch 38 |
| 60 | A foot standing on the floor could keep the previous kick's pitch | `js/animation/form-motion.js` cloned the feet from the previous pose into kick, bending-ready and kept-feet stance plans, and reset the supporting foot's yaw and position but not its pitch. A leg that had just kicked then stood on the floor with the toes tipped up 50° or 85°. A read-only scan of `97f75f9` by root found 10 held poses: Taegeuk Sa Jang 10, Taegeuk Pal Jang 5 and 28, Pyongwon 8 and 21, Jitae 31–33, and Songahm 3 5 and 27. Separately, a landing foot finished flattening up to 0.7 s after touching down (Won-Hyo 28, Joong-Gun 4, Taegeuk Pal Jang 17). The new detailed avatar's real feet made it visible; the current character receives the same values. | P2 accuracy | Batch 37 |
| 59 | A quick focus change could crop the head on its first frames | Root caught it live after PR 54: Armwork → Footwork → Whole body pressed quickly showed the head outside the canvas with Whole body selected. The aim and distance were still easing from the low Footwork view, and the safety net only protected Footwork's feet. Settled views fitted; the first transition frames didn't. | P2 learning | Published (PR 55) |
| 58 | The lesson camera offered only five fixed views | All 23 lessons used `js/animation/lesson-view.js` with Front, Back, Left, Right and 3/4 buttons, each fitted only for its own direction. There was no way to turn freely, zoom or move in on the arms or feet. | P2 learning | Published (PR 54) |
| 53 | A Community page restored by Back/Forward kept a signed-out member's private controls | A read-only audit with the real pinned SDK (2.119.0) and the real connection code, offline and synthetic, found the gap: a sign-out made in another tab while this page sat in the back/forward cache wasn't noticed on restore. `pageShown` rechecked only under-13 tabs, and the SDK's visibility recovery returns without any event when the stored session is gone. The composer, Your submissions and the moderation queue stayed. An account switch was noticed. This is synthetic SDK evidence only; it hasn't been shown in a real browser, which may evict the cached page instead. No production leak is claimed. | P2 privacy | Published (PR 52) |
| 52 | Profile Log out could report a sign-out it hadn't proved | `js/pages/profile.js` passed `stillSignedIn: () => hasStoredSession()`, which returns false when storage can't be read, so `logout()` treated unreadable storage as a verified sign-out and the page redirected home. Its auth listener said "You have been signed out" on any null session, even with a stored copy still present. Password recovery used the same weak proof for "signed out". Codex reproduced both profile cases in native Chrome with the synthetic fixture (`/private/tmp/tkdflow-profile-logout-fixture.mjs`). No live account was affected. | P2 accuracy | Published (PR 50) |
| 50 | The Forms library hero stacked three separate tool lines | Below the three primary buttons, `forms.html` had three `<p class="hero-companions">` lines (companions, school order, compare), each a full-width line, pushing the summary and style tabs down. Codex measured the hero before the change at 699/624/420/443 px high at 320/390/768/1280 px, with the style tabs at y=676/601/445/468 and no overflow (`/private/tmp/tkdflow-forms-tools-before.json`). | P3 layout | Batch 29 |
| 49 | Beginners and parents meet Korean taekwondo terms without a plain-English key | Lesson poses use words such as Chagi, Makgi and Junbi; the site had no short explanation of them. | P3 learning | Batch 28 |
| 48 | An unsent Community reply was lost when switching topics | `forum.js` kept a reply draft only across re-renders of the same open topic; opening another topic, All topics or Back replaced the panel and its text. | P3 usability | Published (PR 52) |
| 47 | "Your submissions" quietly stopped at 30 topics and 30 replies | `reviewSubmissions` used `.limit(30)` on each list with no indication that more existed. | P3 honesty | Published (PR 51) |
| 46 | Community Refresh couldn't recover from an unavailable account service | `getAccountService()` kept the first start-up result for the page, including `unavailable`, so **Refresh discussions** (and its "try refreshing" notice) could never succeed without reloading. | P3 reliability | Published (PR 51) |
| 45 | The first-tournament checklist stopped saving after one failed write, and another tab could replace unsaved ticks | `js/lib/tournament-guide.js` `set()` made any write error a permanent `unavailable` state; the notice said ticks would be lost on leaving, although a reload shows the last saved ticks; `first-tournament.js` rebuilt the store on every `storage` event; and each save wrote the whole in-memory object, so a stale tab could erase another tab's other views. | P2 data safety | Published (PR 49) |
| 44 | The 2027 ATU National Championships wasn't listed, and the 2026 note said no 2027 announcement existed | Codex rechecked the official sources on 18 November (evidence: root's `atu-announcement-source.json`). `https://www.joinatu.com/` announces the 2027 National Championships at the Gas South Convention Center, Duluth, Georgia. Its main announcement says May 28–29, 2027, but its countdown says May 27, 2027, and the linked `/event-schedule` still shows 2026 (May 22–23). | P3 content | Published (PR 48) |
| 43 | Community learning resources had no search, and the category couldn't be shared | The resources view (`community.html?view=resources`) kept its category in a page variable, so it wasn't in the address, wasn't shareable and wasn't restored by Back. It also had no search, unlike the discussions pane. | P3 usability | Published (PR 47) |
| 42 | No way to look at two forms side by side | The library shows one card per form; choosing between two meant switching pages. All the facts already exist: `data/forms.json` and each lesson's study poses and reference count, which the companions state. | P3 feature | Published (PR 46) |
| 41 | No visible Log out | The owner reported "I can't find a logout button". A signed-in member's header showed only My profile (`js/site.js`, member mode); the only Log out was `#btn-logout` inside `profile.html`. | P2 usability | Published (PR 44) |
| 40 | Public pages credited the tools used to make the voice and texture | At the owner's request, which reached Codex. Found by Codex and checked by scan: all 23 lesson pages had a `.voice-credit` paragraph ("Voice instructions generated with ElevenLabs using the stock Sarah voice."); all 23 read and print companions repeated it, from `VOICE` in `scripts/build-companions.mjs`; all 23 public narration manifests carried `provider`/`voice`/`model`; the public `data/narration/catalog.json` (read by no page) held the full generation record; and a comment in `js/animation/avatar.js` named the texture tool. | P2 owner request | Published (PR 45) |
| 39 | After one failed save the planner never retries in that visit, and the notice misdescribes reload | Code path: a throwing `setItem` (for example a full origin quota) sets `state = 'unavailable'` (`js/lib/school-planner.js:287`), so every later `save()`/`replace()` returns memory-only. The notice says the list lasts only until reload, but a reload shows the last saved, older list. Low likelihood (a valid list is at most about 105 KB). | P3 | Published (PR 43) |
| 38 | A stale Clear confirmation could delete another tab's newer school list | Reproduced in the final focused audit with the real planner page in the test DOM. Tab A opened "Clear all 2 levels, 0 forms?"; tab B saved a third level; tab A silently adopted it ("Updated with changes made in another tab.") with the confirmation and its old count still open. Yes then saved an empty list ("List cleared."). | P2 data safety | Published (PR 42) |
| 37 | Community search needed exact phrases | `js/pages/forum.js` filtered with one lower-cased substring of title plus body, so word order, hyphens, spacing and accents changed the results, unlike the library search. | P3 usability | Published (PR 41) |
| 36 | Release docs named a live checker that didn't exist, and production served `/.gitattributes` | SETUP.md and docs/RELEASE.md told the owner to run `npm run check:live`, but there was no such script. Codex's read-only live audit found `/.gitattributes` answering 200 (whitespace rules only, no credentials), while other dot-files returned 404. SETUP.md and RELEASE.md §8 still described the earlier accounts-off, report-only state as current. | P2 maintenance | Published (PR 40) |
| 35 | No way to watch one move again | Codex's plan audit: Play after choosing a pose already rewound to that move's start in some cases, but then played on to the end of the form. There was no "play this move once and stop". | P2 learning | Published (PR 39) |
| 34 | The homepage Explore cards hid the newer tools | Three of the six cards led to the forms library (the library, one lesson and the library filtered to lessons). Find a technique, the read and print companions, My school’s forms, the lesson answers and the first-tournament guide were reachable from the homepage only through the footer. Five of the six chips restated the section label. | P3 discoverability | Published (PR 36) |
| 33 | Every lesson page builds the avatar's garments in one long main-thread task | Codex's controlled foreground Chrome probe, same module: Taegeuk Il Jang rig construction 1411 ms (jacket 957, trousers 445); Sipjin 5234 ms (jacket 3649, trousers 1576), page visible throughout. The page can't respond to input during that task. Diagnostic only, not a device benchmark. | P2 performance | Published (PR 35) |
| 32 | No place to keep a school’s own order of forms | Schools use different belt names and orders, and the library’s belt filter is only a colour family. Learners had no private way to write down their own school’s list of levels and forms and print it. | P2 feature | Published (PR 34) |
| 31 | Study view cut off long spoken instructions | Reproduced by Codex in real Chrome at 320×700, Study view, Taebaek pose 10: the 130-character instruction needs 3 lines but was clamped to 2 (`clientHeight` 31 vs `scrollHeight` 47). Short landscape clamped to 1 line. The full text was only in the DOM for screen readers. | P2 readability | Published (PR 33) |
| 30 | Taebaek movement 14: the 180° right turn is shown as one stage | DTaF (physical p.58, printed p.52), root-verified: 14-1 is a closed stance facing Ma (back) and 14-2 faces Da2, so the turn is 90° then 90°. The site turns all 180° into pose 23 and none into pose 24; the final heading is the same. The school source gives a single 180°. A metadata-only split was modelled offline (pose 23 faces 180, pose 24 turns right 90°; narration timing still validates). Labels would need `cue.turn` updates, and pose 24's spoken text and audio don't mention the second turn. Details: `/private/tmp/tkdflow-taebaek14-followup.md`. | P3 content accuracy | Blocked (Meghna: source choice and any audio change) |
| 29 | Saved-learning controls lose keyboard focus while saving | Reproduced by Codex in a real browser with the synthetic fixture (account mode, 3 s server). (1) Library: keyboard Unsave on Taegeuk Il Jang rebuilt the button natively `disabled`, focus became `<body>` and stayed there after confirmation. (2) My learning, Saved: Unsave on the middle card (Chon-Ji) removed the card and focus became `<body>`. (3) Lesson widget: Mark as practised, same as (1). All real backend traffic was 0. | P2 accessibility | Published (PR 31) |

## Batch 1 — learner foundations (published, PR 24)

- **`start-here.html`** (new, with `css/start.css`). A static, account-free and script-free beginner hub. It covers:
  - three paths: new student, parent or guardian, returning learner;
  - WT/Kukkiwon, ITF and ATA differences, with sourced organization facts;
  - finding a form, including spelling variants;
  - pose numbers vs official counts;
  - the performer's left and right, relative to the fixed starting-stance cameras;
  - lesson tools: playback, speed, cameras, voice and effects, Study view with Escape, pose links;
  - saved learning and private help;
  - the first-tournament guide;
  - Community age rules;
  - a glossary and dated sources.

  It is linked from the homepage hero, library hero, footer (Learn), Community learning resources, the 404 page and the sitemap. It is not in the top nav (see item 5).
- **Search** (`js/lib/catalog.js`, `data/forms.json`):
  - `normalize` drops all punctuation and keeps Hangul;
  - optional, validated `aliases` hold Kukkiwon spellings, Revised Romanization and common Taegeuk spellings (since 23 December also other common spellings, see the last section);
  - each style's own word for forms (poomsae, tul or patterns, Songahm) is searchable;
  - an exact name, id, Korean name or alias match returns just that form, and facet counts use the same rule.
- **Narrow-desktop header** (`styles.css`): see item 5.
- **Header** (`js/site.js`):
  - `watchAccountNav` redraws on `storage` events for the session key (or a whole-storage change) and on `pageshow` from the Back/Forward cache;
  - `renderAccountNav` skips redrawing when the visible state (accounts on or off, member, signup, current page) is unchanged, so a token refresh keeps the existing focused link.

  It still uses no account client.
- **Tests:**
  - `tests/start-here.test.mjs` ties the hub to the catalogue, the real player controls, the library search, `AGE_POLICY`, the no-JS requirement, official sources and discoverability;
  - `tests/catalog.test.mjs` gains spelling, style-word, alias-validation and exact-name tests;
  - `tests/site-nav.test.mjs` runs the real `site.js` against a fake page through sign-in, a token refresh with focus kept, sign-out, unrelated keys, a cleared store and Back/Forward restore.
  - Mutation checks confirmed the tests fail without each fix: dedupe, the storage watch, the pageshow handler, the old normalize, exact match and style terms.

## Sources used by the hub (checked 18 November 2026)

| Source | Used for |
|---|---|
| [Kukkiwon introduction](https://www.kukkiwon.or.kr/eng/contents/view?contentsNo=78&menuLevel=2&menuNo=80) | Kukkiwon describes itself as the World Taekwondo Headquarters |
| [Kukkiwon poomsae pages](https://www.kukkiwon.or.kr/eng/board/list?boardManagementNo=55&page=1&menuLevel=3&menuNo=72) (p. 1–2) | Taegeuk 1–8 and Koryo to Ilyeo listed; the Pyongwon entry places Koryo, Keumgang and Taebaek after the Taegeuk series. Kukkiwon spells it "Shipjin" |
| [World Taekwondo Poomsae Competition Rules & Interpretation](https://www.worldtaekwondo.org/att_file/documents/Poomsae%20Competition%20Rules%20and%20Interpretation%20(In%20force%20as%20of%20September%2030%202024).pdf) | Only that WT publishes poomsae competition rules (title/edition); the body was not extracted, so no rule is paraphrased |
| [ITF Deutschland Chon-Ji tul booklet (2013)](https://itf-d.de/files/itf-d/downloads/taekwondo/english/Tul/01%20Chon-Ji%20Tul%20booklet.pdf) | Already the Chon-Ji lesson source; "tul" naming |
| [ATA Martial Arts](https://atamartialarts.com/) | American Taekwondo Association, Songahm taekwondo |
| [ATA Songahm #1 sheet (updated 8 Jan 2024)](https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf) | 18 numbered moves between the ready position and Bah Ro; compass directions on a diagram |

For ITF, the hub says only that ITF-style schools use tul (patterns) and should follow the named reference their school uses; it does not rank or describe ITF organizations. Practical advice is labelled TKDflow editorial guidance. No instructor review, endorsement or statistic is claimed.

## Known limits of batch 1

- Browser checks were done by Codex: 9 widths, the 769–900 px header, and native cross-tab behaviour with a synthetic-session fixture. All passed before publication.
- The direction explanation relies on the verified starting geometry: left joints at +x and the Front camera at +z. It deliberately says the fixed camera does not follow later turns.
- Spelling aliases are limited to Kukkiwon spellings, Revised Romanization of the Korean names and the common "Taeguk". Forms not in the catalogue (Chonkwon, Hansu, Ilyeo, Palgwe) still return the normal empty state. (Both changed on 23 December 2026, see the last section.)

## Batch 2 — Find a technique (`/techniques.html`)

### Page and index

A public, account-free index of every pose whose label names a block, strike, kick or other technique, in all 23 lessons. Stances and turns are not indexed (item 21). Each link opens the lesson paused on that pose (`/<lesson>.html?pose=N#player`, 1-based, as the lesson's own pose links use).

**Source and generation:** `scripts/build-technique-index.mjs` builds the index into `techniques.html`; it runs as part of `npm run sync`, and `npm run check` fails if it is stale. It reads the poses the lessons really play:
- Taegeuk Il Jang: its hand-written `POSES`, with English and Korean names, the counts and kick/punch sub-poses.
- The other 22 lessons: `createFormMotion(data/lessons/<id>.json).POSES`, with each pose's technique types from the matching `referencePlans` entry.

**What is included:**
- Only each lesson's opening ready and closing return are left out; mid-form ready techniques (bending ready, covered ready) stay.
- 702 study poses (748 minus 46 endpoints) in 89 lexical groups.
- Group names are the lesson's own wording with a leading Left/Right removed.
- A combined pose (for example Taegeuk Il Jang pose 6, "Low Block + Middle Punch", Movements 5–6) appears in each of its groups but is counted once.

**Page:**
- **Without JavaScript:** collapsed native `<details>` groups of plain links. Each pose list names its form for screen readers.
- **With JavaScript:** search, style and form controls, a live summary, a per-form limit of 10 poses with "Show all", up to 40 groups opened for a search, and an empty state linking to the forms library search.
- **Order on screen:** the hero, a one-line stats line and a short always-visible note (pose numbers are not movement counts; links open paused), then the search controls, then a collapsed native "About this index" panel with the longer scope, naming and Korean notes, then the results. On a phone, search is reachable right after the hero.
- **Disclosure cue:** results groups and the About panel use a decorative chevron drawn in CSS, with no text and no motion. It points right when closed and down when open. Native `<details>` keeps the semantics, and Enter and Space toggle natively.
- **Size:** about 153 KB raw, 13 KB compressed, with no extra download.

### Search (`js/lib/technique-finder.js`)

- Uses the library's `normalize`, so case, punctuation and spacing are ignored and Hangul is kept. Words are AND-matched over the group wording, the pose name, the Korean pose text and the form's own names.
- An exact group name is listed first, but related groups stay visible. For example, "low block" also shows "knifehand low block" as its own group, without claiming they are the same technique.
- A query that is exactly a form's name, id, Korean name or listed spelling ("Koryeo", "Songahm #1", "고려") selects that form.
- Form descriptions are never matched against poses.

### URL state and navigation

- `?q=&style=&form=` is validated: unknown values are ignored, a form outside the chosen style is dropped, and `q` is capped at 80 characters. It never carries pose numbers, so shared finder links survive lesson changes.
- Typing is debounced into a single `replaceState`; choices and Clear push a history entry.
- The controller holds the newest typed text as a pending query.
  - A style or form choice made inside the debounce carries that text with it, so the typed words are never dropped.
  - An explicit query (Clear, or submitting the box) wins over pending text.
  - Back/Forward discards pending text, so neither a late timer nor a later choice can bring it back.
- The box is rewritten only when the restored query really differs, ignoring surrounding spaces (`shouldReplaceInput`), so a space before the next word is never trimmed while typing.

### Links and other changes

- **Discoverability:**
  - Start here: "Find your form" and "Lesson tools";
  - the library hero, plus an empty library search, which offers the same words as a technique search;
  - Community learning resources;
  - the footer (Learn) and the sitemap;
  - a line under "All poses" in all 23 lessons.
- **Glossary:** "Form" is now defined as a set sequence of techniques performed as a pattern.
- **`showEmpty`** now accepts more than one action; existing single-action callers are unchanged.
- **Unchanged:** no animation, motion, narration, avatar, auth, backend, service, package or media change.

### Tests

`tests/technique-finder.test.mjs` has 23 tests:
- generator drift;
- every link checked against the real pose name, `officialLabel` and Korean text;
- full coverage with endpoints excluded;
- lexical grouping and once-only counting of combined poses;
- related groups kept, with the exact group first;
- Korean limited to Taegeuk Il Jang;
- whole-form names and spellings, with no matches from form descriptions;
- style and form filters;
- URL validation and round-trip;
- per-form limits, "Show all" and the open-group limit;
- readability without JavaScript and accessible structure;
- no account, network or storage use;
- intro honesty;
- discoverability;
- debounce, Back/Forward cancellation and link normalisation using a fake window and timers;
- a style or form choice right after typing, Clear and submit while text is pending, and Back while text is pending;
- the input-rewrite rule;
- copy that offers only named techniques (no stances);
- the decorative disclosure cue with native keyboard toggling;
- the phone-first order: note, then search, then the collapsed About panel, with a clean heading hierarchy.

Mutation checks confirmed failures without each of these: carrying pending text into choices, explicit `q` winning, Back discarding pending text, the input-rewrite rule, the popstate cancel, the exact-first order, the row cap, exact form matching, description isolation, once-only counting, the debounce, endpoint exclusion, and listing a combined pose in its second group.

### Known limits of batch 2

- I used no browser. Layout at 320 px and above, focus after "Show all", and real Back/Forward need Codex QA.
- The page script itself is exercised through the shared controller and the pure view function; its DOM wiring (reordering groups, show/hide, the "Show all" button) is not unit-tested.
- Technique wording and Korean coverage are inherited from lesson data (items 18 and 19).

## Batch 3 — public Community reading for known under-13 tabs

### Finding
See item 22. Anonymous readers already have exactly the needed access in `supabase/community.sql`:
- column grants on `discussion_topics(id,category,title,body,author_handle,editorial,status,created_at)`;
- column grants on `discussion_replies(id,topic_id,body,author_handle,status,created_at)`;
- RLS that shows anonymous readers only published topics, and only published replies of published topics.

A live public-only GET (`apikey` and `accept` headers only, no session or cookies) returned 200 for topics and guides. **No SQL, RLS, role, key or package change.**

### Change
- **`js/lib/public-read.js`** (new): the bounded, stateless transport extracted from `public-faq.js`. It sends only `apikey`, `accept` and (with a body) `content-type`, with `credentials:'omit'`, `cache:'no-store'` and `referrerPolicy:'no-referrer'`.
  - `public-faq.js` keeps its signature and behaviour; its existing tests pass unchanged.
- **`js/lib/public-discussions.js`** (new): published topics, editorial guides, one topic and replies.
  - URLs are built with `URLSearchParams` and name exactly the granted columns.
  - Each row is reduced to that allowlist and checked against the table's constraints: published, UUIDs, category list, title and body lengths, handle, boolean `editorial`, date.
  - Topic ids are validated before any request and lowercased (uppercase deep links work; malformed ids send nothing).
  - Absent topics (pending, hidden or deleted) return `data:null`; failures return errors.
- **`js/lib/community-connection.js`** (new): decides public or account mode before any network call.
  - **A known under-13 tab** (`INELIGIBLE` in this tab's age screen) never calls the account service. There is no session, no posting access, no sign-in listener and no member control.
  - **Account mode** keeps the existing order: service, session, access when signed in, feed, then a selected topic.
  - **Age screen rechecked:** after every account wait, a superseded request stops, and a tab whose age screen now says under 13 switches to public reading.
  - **Back/Forward cache:** a persisted `pageshow` after the age screen recorded under 13:
    - invalidates late account work (the `SessionGuard` generation);
    - unsubscribes the sign-in listener, whose callback is also ignored if the SDK still calls it;
    - stops the **existing** client's automatic token refresh once (`stopAutoRefresh`, best effort and contained);
    - clears private controls and data, and re-reads publicly.

    It never creates a client to stop it, never signs out and never touches stored credentials or other tabs. A client that arrives after the tab turned public is quieted without reading its session.
  - **Loading:** owned by the connection. Every start (refresh, sign-in callback, back/forward restore) sets it, and only the newest request clears it, so the refresh button always ends enabled.
- **`forum.js`** renders the connection state.
  - Member controls (report, composer, submissions, moderation, sign-in prompt) come from `communityControls()`, which returns none in public mode.
  - Public mode shows "Reading is open to everyone." and a neutral service line.
  - Topic links are lowercased on load and on Back/Forward.
- **`community.js`** reads discussion guides publicly for every visitor. The resources view never starts the account service.
- **Unchanged:** the global header (item 23), and adult, teen and moderator flows.

### Tests
`tests/community-public.test.mjs` has 24 tests:
- requests match the SQL grants and categories;
- headers, credentials and cache options;
- allowlist reduction and row checks;
- UUID validation and lowercasing (including uppercase deep links);
- absent, failing, malformed and timed-out responses;
- the public-answers transport;
- an under-13 tab: no account, auth or listener calls;
- the adult, teen, guest and moderator account path;
- back/forward restore and a pending account connection abandoned;
- the age screen changing during each account wait;
- refresh races, failures keeping the guides, selected and absent topics, hidden guides not reinserted;
- the loading lifecycle across refresh, sign-in callbacks (pending and idle) and restore, plus the page's single button writer;
- auto-refresh stopped once for a prior client and for a late client, never for ordinary refreshes, with failures contained;
- a teen moderator (moderator, not adult): queue and reports available, no public composer, and nothing in an under-13 tab;
- page wiring;
- every module that starts the account service checks the age screen first.

Mutation checks confirmed a failure without each guard. Two survivors are equivalent:
- reply topic comparison: `publicReplies` already lowercases;
- the stop-once set: a tab cannot return to account mode after an under-13 result.

### QA fixture (outside the repo)
`/private/tmp/tkdflow-community-public-fixture.mjs` serves the real pages and replaces `account-service.js` and `public-read.js` with clearly labelled fakes, so no request reaches Supabase.
- **Shows:** account-service starts, auto-refresh stops, sign-outs and public requests.
- **Scenarios:**
  - under 13 with a planted fake adult/moderator session;
  - under 13 without a session;
  - eligible adult, teen, adult moderator, teen moderator (16) and signed-out visitors; moderators see one synthetic pending topic and one open report;
  - slow, failing and malformed feeds, and a slow account service;
  - live sign-in and sign-out;
  - uppercase, hidden and malformed deep links;
  - the resources view;
  - a real Back test ("record under 13 on another page, then press Back"); a browser may reload instead of restoring from the cache, which still tests the first-load guard;
  - "Simulate cached return: under 13 (no reload)", which records under 13 and dispatches `pageshow` with `persisted:true` on the existing page, so the clearing of private controls and the stop/unsubscribe of the old client can be observed. It is labelled as a simulation.

Run it with `node /private/tmp/tkdflow-community-public-fixture.mjs --port 8931`.

### Known limits
- I used no browser. Real back/forward-cache behaviour, the layout and focus need Codex QA with the fixture.
- The age screen is per tab (sessionStorage). A new tab is unscreened, as documented in `account-age-policy.md`.
- **Withdrawing an editorial guide** needs two steps. A successful live feed already excludes hidden or rejected rows, but if the live read fails the page falls back to the guides bundled in `data/forum.json`, which stay publicly readable. So withdrawing a guide also means removing it from that file.

## Batch 4 — keyboard and focus continuity (Events, Community)

### Shared helper: `js/lib/focus-keep.js`
- Re-creatable controls carry a stable `data-fk` key.
- **`keepFocus(container, update)`** is synchronous. If focus was inside `container` and the update removed the focused element, it puts focus back on:
  - the same element, if it was re-attached (for example the preserved reply form), else
  - the element with the same key (with its text caret), else
  - the caller's bounded fallback.

  Focus that was elsewhere, or that survived, is never moved, so background updates never steal focus.
- **`focusTarget()`** is used only for explicit actions. It focuses with `preventScroll`, gives headings `tabindex="-1"`, and scrolls only when asked, honouring reduced motion.

### Events (`js/pages/events.js`)
- **Cards** are cached per event and reused while their status and registration state are unchanged. A reconcile step removes, adds and reorders only what changed, and never moves a card that is already in place (moving a focused node drops focus).
- **Select options** are updated in place (label and `disabled`) and only rebuilt when the set of values changes, which happens on first load only.
- **Show more** is one persistent button. After it, focus moves to the first newly shown card's title, without scrolling; the summary already announces the new count.
- **Both result branches** (cards and the empty state) run inside `keepFocus`. When a focused card leaves the list, for example at a status boundary under a filter or down to no results, focus goes to the card now at its position, else to the results summary.
- **Unchanged:** filters, URL, history and the advanced-filter state.

### Community (`js/pages/forum.js`, `community.html`)
- **Keys:** category buttons, topic links and Read buttons, the detail heading, Back, Copy, Report, reply Report buttons and the reply text box.
- **Opening a discussion** (link or Read button) focuses its heading (`#topic-detail-title`, `tabindex="-1"`, which labels the panel). It scrolls the panel into view below the sticky header (`scroll-margin-top`), smoothly or instantly under reduced motion.
- **"← All topics"** returns focus to the link or button that opened the discussion, else to the results summary.
- **No focus moves on:** deep links (`?topic=`, including uppercase), Back/Forward and background refreshes.
- **The detail panel** is built synchronously, including a preserved reply draft (text, focus and caret restored before any await). Only the replies area changes after replies load, so a later response never moves focus. A focused control that is rebuilt later (a reply's Report button) falls back synchronously to the heading.
- **Category clicks and refreshes** keep focus on the same category button or topic; a focused topic that disappears falls back to the results summary.
- **Help route:** a line under the Community guidelines points to public lesson answers and to private lesson questions for members aged 13 and over with a confirmed account and completed profile. It says private questions are not published. No posting rights change.
- **CSS** (`css/preview.css`): `scroll-margin-top` for event cards, discussion cards, the summaries and the topic heading, plus visible focus outlines for the heading and summaries.

### Tests (no browser; real page modules)
- **`tests/helpers/mini-dom.mjs`:** a test-only DOM in which removing or moving a focused element drops focus to `<body>`, as browsers do.
- **`tests/events-focus.test.mjs`** (7 tests) runs the real `events.js` with local data, a controllable clock and the page's own ticker callback. It covers:
  - Show more focus, without scrolling;
  - the ticker keeping the focused control and the card and option nodes;
  - in-place option updates;
  - a status change re-keying focus into the rebuilt card;
  - a card leaving the results, and the last result leaving (focus to the summary, but never taken from the search box);
  - Back/Forward.
- **`tests/community-focus.test.mjs`** (11 tests) runs the real `forum.js`. Public mode uses a fake fetch; account mode substitutes `account-service.js` through a module loader hook in that test process only. It covers:
  - heading focus with reduced motion;
  - return to the opener;
  - category focus;
  - refresh keeping focus, or never taking it;
  - the summary fallback;
  - deep links;
  - the focused heading surviving a rebuild;
  - the Report-button fallback with no delayed steal;
  - draft text, focus and caret restored before replies load;
  - an unkeyed draft checkbox;
  - the help-route copy.
- **`tests/focus-keep.test.mjs`** (4 tests) covers caret restore when focusing moves the caret, the no-steal rules, a one-time synchronous fallback, and scrolling only on request with reduced motion.
- **Assertions** on DOM nodes are identity checks, so a failure never formats a whole document tree.
- **Mutation checks** (25 s cap per run; a timeout counts as detected) confirmed a failure without each of these:
  - restore;
  - same-element restore;
  - caret restore;
  - heading focus, origin return and heading key;
  - the panel, summary and list fallbacks;
  - category focus;
  - Show more focus;
  - card and option reuse;
  - reduced motion.

  One survivor is equivalent: the "only when lost" guard, because updates are synchronous.
- **Updated:** two batch 3 structural assertions, for the new detail code.

### QA fixture (outside the repo)
`/private/tmp/tkdflow-navigation-fixture.mjs` serves the real pages with a labelled toolbar on Events and Community:
- a live focus readout;
- "Schedule background refresh in 2 s" (place focus first, then it runs the page's own background update);
- on Community: an eligible adult (reply form), public reading, and slow replies (3 s), with fake account and public modules, so there is no Supabase traffic.

Run it with `node /private/tmp/tkdflow-navigation-fixture.mjs --port 8941`.

### Known limits
- I used no browser. Real screen-reader announcements, smooth scrolling under the sticky header, and an open native select during the ticker need Codex QA.
- The test DOM models focus loss on removal and moving, but not every browser quirk; helper tests cover caret jumps separately.

## Follow-up — focus kept when the first session arrives (item 28)

### Fix (`js/pages/forum.js`, `applyConnection`)
- Before `clearPrivate()` empties private state on an account boundary, capture focus only if it is on a **public reading control** of the open discussion: its heading, "← All topics", "Copy discussion link" or the related-resource link.
- After the synchronous clear and render, restore that focus with the existing lost-focus guard, and only if the same discussion is still open.
- Private controls (reply drafts, reports, submissions, moderator items) are never carried over. A visitor who moved focus elsewhere, such as search, is never pulled back.
- No auth-policy, content or data change.

### Tests (`tests/community-focus.test.mjs`, real `forum.js`)
- Opening a bundled guide while the account service is deferred: after the session arrives, focus is on the rebuilt heading. This reproduced the bug (focus was `<body>`) before the fix.
- Moving to search during the wait: the session's arrival leaves focus in search.
- "← All topics" focused during the wait stays focused after the rebuild.
- A change to a different account: the previous account's reply draft is removed (a new empty form, the old node gone), and focus is not placed into the new form.

Mutation checks: removing the restore fails 3 tests, and carrying private keys fails 2. The "restore steals focus" mutant is equivalent, because focus elsewhere is never captured and the clear and restore are synchronous.

### Fixture
`/private/tmp/tkdflow-navigation-fixture.mjs` gains "Toggle slow account start (3 s)": choose an eligible adult, toggle it on, open a guide before the session arrives, and watch the focus readout.

### CI follow-up (PR 28): harness timing, not a product race
- **Symptom:** PR 28's push CI passed, but its pull-request CI failed 2 of 553 tests in `tests/community-focus.test.mjs`:
  - "a change to a different account removes the previous reply draft…": the reply form was `null`;
  - "other public reading controls (All topics)…": the guide link was missing.

  Both passed locally.
- **Root cause:** `settle()` in `tests/helpers/mini-dom.mjs` waited only for `setImmediate` rounds. The page reconnects after a sign-in change with `setTimeout(connect, 0)`, so on a runner with slower or coarser timers the reconnect had not run when the first test checked. Its late timer then fired during the next test and redrew that test's document, which removed the guide link. The product behaviour is correct: private state clears first, then the page reconnects.
- **Reproduced deterministically:** running the file with zero-delay timers held for at least 5 ms reproduced exactly the same two failures.
- **Fix (tests only):**
  - each `settle()` round now waits for a timer turn as well as an immediate, so earlier zero-delay page timers always run first;
  - teardown in both page harnesses awaits `settle()` before restoring globals, so no late timer can reach the next test.

  The account-isolation assertions are unchanged.
- **Coverage:** `tests/harness-timing.test.mjs`:
  - `settle()` drains an earlier zero-delay timer with timers slowed to 15 ms;
  - the Events and Community page harnesses run in a child process with timers slowed to 5 ms, and must report 0 failures and exit with status 0.

  Both tests fail with the old immediate-only `settle()`.
- **Validation:** two full `npm run check` runs passed 555/555. The page harnesses also pass with timers slowed to 5 ms and 15 ms, and `git diff --check` is clean.

## Batch 5 — read and print companions (items 27, 7, 8)

### Pages
- `/companions.html` (index) and `/companions/<lesson>.html` (23 pages). They are static, need no JavaScript and use the shared layout. They're listed in `layout/pages.json` (key `forms`) and the sitemap.
- **Each page:**
  - the form name and its Korean name;
  - "<style> · N study poses · M movements | reference counts in the reference", worded exactly as the lesson page words its count;
  - links to the full lesson, Lesson answers and All companions;
  - one short note that pose numbers aren't counts and that left and right are the performer's own;
  - an ordered list of every study pose (endpoints included): a link to the lesson paused on that pose (`?pose=N#player`, 1-based), the lesson's pose name (plus Korean for Taegeuk Il Jang only), the lesson's count label (endpoints: "Ready position" / "Return"), the narration turn in the lesson counter's wording, Kihap, and the spoken instruction verbatim;
  - Sources: the lesson's reference edition and links exactly as stored (PDF page ranges where recorded; Taegeuk Il Jang uses its page's reference link), plus the lesson's existing voice credit.
- No source document's content is copied. Per the reference audit, the stored titles and editions are kept and the Southbury "private use" PDFs are linked only.

### Generator and checks
- `scripts/build-companions.mjs` reads the real sources: Taegeuk Il Jang's `POSES` or `createFormMotion()`, `officialLabel()`, the narration cues, the lesson data and the lesson pages.
- It writes only the `<!-- companion -->` / `<!-- companion-index -->` regions and creates missing pages with layout markers.
- `npm run sync` now runs companions, then layout, then technique index. `npm run check` adds `build-companions.mjs --check`.

### Print and responsiveness
- `css/companion.css`: no fixed widths and `overflow-wrap:anywhere`.
- In print: header, footer, skip link, actions and the Print button are hidden; each pose has `break-inside: avoid`; headings don't break after; the lesson address prints once; text is black at 11pt with 14 mm margins.
- `js/pages/companion.js` unhides the optional Print button and calls `print()` only on click. Without JavaScript, the browser's own Print works the same.

### Links (items 7 and 8 included)
- **Every lesson:** "Read or print this lesson as text" (its companion) and "How to read poses, counts and directions" (`/start-here.html#sh-reading`).
- **Keyboard hint:** now "Home End first/last pose". `playerKeyAction` maps Home and End to `first()` and `last()`, which select pose 1 and the last pose. The hub's Lesson tools wording was updated to match.
- **Elsewhere:** the library hero, a hub "Read and print" entry, Community learning resources, the footer (Learn) and the sitemap.

### Tests (`tests/companions.test.mjs`, 9)
- **Generator drift**, and one page per lesson with no strays.
- **All 748 rows** against independently computed lesson data: the link, and that `parsePoseParam` accepts it; the name; the count label; kihap; the turn; the spoken text verbatim.
- **Korean** only where the lesson has it.
- **The heading count** worded as each lesson page.
- **Sources and editions** equal the lesson data or page.
- **Index order and counts**, plus manifest and sitemap.
- **No-JS and safety:** no inline code or styles; the Print button is hidden and prints only on click (fake window); compact size.
- **Print CSS rules.**
- **No review or verification claims.**
- **Lesson, hub, library, footer and community links**, and the keyboard hint against the real key mapping.

Mutation checks (pages regenerated with each defect; 25 s cap) are all caught: an off-by-one pose link, a wrong count label, a dropped Return pose, missing Taegeuk Il Jang Korean, swapped turn arrows, non-verbatim instructions, auto-print on load, and navigation visible in print.

### Limits
- I used no browser. Print layout, page breaks and the Korean font in print need Codex QA.
- No lesson data, sources, narration, motion, avatar or audio changed.
- The Sipjin, Taebaek and other source questions stay in `/private/tmp/tkdflow-source-accuracy-plan.md` for later visual review.

### Review fixes (batch 5)
- **Header account links** (`js/site.js`) are now root-absolute (`/auth.html`, `/auth.html?mode=register`, `/profile.html`) in every mode. On nested pages such as `/companions/…` they had resolved to `/companions/auth.html`.
  - A site-nav test resolves every mode against `/companions/taegeuk-1.html`.
  - Skipping the redraw when nothing changed, the cross-tab and back/forward refresh, and the no-account-library behaviour are unchanged.
- **Companion pose and index lists** carry `role="list"`, because `list-style: none` can drop list semantics in some browser and screen-reader combinations. Numbering stays in the visible "Pose N" text.
- **Print:** Kihap prints black.
- **Mutants:** relative links (fail 5–6), no list role (fail 1) and red Kihap in print (fail 1) are all caught.

## Batch 6 — age-aware header (item 23)

### Change
- **`js/lib/age-gate.js`:**
  - `sharedEligibilityStore()` gives one store per page, wrapping the unchanged `createEligibilityStore()`;
  - `onEligibilityChange(fn)` notifies only when the result in effect changes.
  - Every reader on a page then sees a result that could only be kept in memory (session storage blocked). There is no reset or test hook.
- **Age writers** record into the shared store. A review of every `.record(` call in `js/` found two pages; no code writes the age key directly.
  - `js/pages/auth.js`: the age screen and an under-13 age typed into a profile form;
  - `js/pages/profile.js` `showHeld()`: an account held for a recorded under-13 profile age. This one was missed in the first pass.

  Their behaviour, including the existing sign-out and hold, is unchanged. Pure readers (Community, lesson help, My learning) still create their own store; they only read at load and never record.
- **`js/site.js`:**
  - **New first rule:** when this tab's age screen says under 13, the header shows one neutral link, "About accounts" → `/start-here.html#sh-community`. It is root-absolute and takes precedence over a stored session, accounts off and signup off. The stored session is not read in that case.
  - **Unchanged:**
    - the unchanged-state check;
    - root-absolute links for eligible and unscreened tabs;
    - cross-tab `storage` and back/forward `pageshow` refresh.
  - **Same-page answers:** an answer recorded on the same page updates the header immediately through the change signal.
  - **Focus** moves to the new link only if it was on a header account link that was replaced.
- **No account library, sign-out, credential or storage writes, age-policy or backend change.**

### Tests
- `tests/age-nav.test.mjs` (7) runs each scenario in its own fresh Node process (`tests/helpers/age-nav-scenario.mjs`), so the shared store's state can't leak between cases. Covered:
  - an under-13 tab with a stored session (About only; the session is read 0 times);
  - accounts or signup off;
  - a same-page answer, where focus moves only from a replaced link and stays elsewhere otherwise;
  - the result is sticky;
  - unrelated session changes and back/forward restores keep the same node and focus;
  - blocked session storage, both a throwing getter and a throwing `setItem`: the header follows the shared store, and a separate store reads `null`;
  - eligible and unscreened links;
  - structural checks: `auth.js` uses the shared store, the header is read-only, and the age check comes before any session read;
  - **every age writer** shares the header's store: a source scan finds every `.record(` caller in `js/` (currently `auth.js` and `profile.js`), and each must use `sharedEligibilityStore()` and create no private store;
  - fresh processes (normal and blocked storage) record through `age-gate.js` exactly as a `js/pages/` writer resolves it, and confirm the same module and an immediate header switch.
- `tests/site-nav.test.mjs`: the fake element gains `contains` and `querySelector` for the focus rule; its 9 tests still pass.
- **Mutants caught:** ignoring age, reading the session first, no same-page listener, no dedupe, a relative About link, always moving focus, a private store in `auth.js`, a private store in the header, and a private store in `profile.js` (the review finding).

### QA fixture (outside the repo)
`/private/tmp/tkdflow-age-nav-fixture.mjs` serves the real pages on any path, including `/companions/…`. It uses a fake account module with no client or network. Its toolbar can:
- plant or remove a fake stored session;
- block session storage before `site.js` runs;
- record under 13 through the shared store (the same module the age screen uses);
- record through a separate store as a control;
- clear the tab's result.

It also shows a live readout of the header, the store, storage and focus.

Run it with `node /private/tmp/tkdflow-age-nav-fixture.mjs --port 8951`.

### Limits
- I used no browser. With the fake account module, the real `auth.html` age form and the profile hold can't reach the account service, so the same-page path is exercised through the shared store both of them use.
- With storage blocked, a new page load can't remember the answer. That's the age policy's existing per-tab, client-side limit.

## Batch 7 — keyboard focus through saved-learning changes (item 29)

### Fix
- **`js/lib/learning-ui.js`:** while a change is pending, Save, Mark as practised and Clear progress are **busy, not removed from focus**. They get `aria-disabled="true"` (already styled like disabled) instead of the native `disabled`, because a disabled button can't keep keyboard focus. Native `disabled` remains only where saving is impossible (`loading`, `unavailable`).
- **Live guards:** every click re-checks the service's mode and pending count first (`readyToSave`), before any confirm dialog and again before `update()`. So there is still no write while a change is pending, and a stale button can't bypass it. The saved and practised toggles read the live record.
- **Lesson widget:** restores focus with the shared `keepFocus` helper (keys `save:<id>`, `practised`).
- **`js/pages/learning.js`:**
  - tabs and cards are rebuilt inside `keepFocus`;
  - when the focused card leaves the current view (Unsave on Saved, un-practise on Practised, Clear progress on In progress), focus goes to the card now in its place, then the empty-state "Explore forms" link, then the summary;
  - focus on a tab or elsewhere is never moved;
  - Refresh and Import are busy (`aria-disabled`) rather than natively disabled while saving, with live guards; Refresh stays natively disabled only while loading.
- **Card names:** each card's primary link now has the accessible name "Resume lesson: <form>" or "Open lesson: <form>"; the visible text is unchanged and starts the name. A screen-reader user who lands there after a fallback hears which form it is.
- **Library (`forms.js`):** unchanged. Its existing keyed refocus works once the button can take focus.
- **`styles.css`:** "Clear progress" is a link-style button, not `.btn`, so it gets its own busy style (`.reset-learning[aria-disabled="true"]`: dimmed, not-allowed cursor, no underline).
- **Transient controls** (found in Codex native QA after the first fix): a keyboard-activated Retry hid itself as its retry started (`hidden = !error`), so focus fell to `<body>` during and after the retry.
  - New `setHidden` and `setDisabled` in `js/lib/focus-keep.js`: if the control (or something inside it) **had focus** when it is hidden or natively disabled, focus moves synchronously to the nearby status message. Otherwise nothing moves.
  - **Used for:** the Library Retry (to `#forms-learning-status`); My learning's Retry, Refresh (natively disabled while the list reloads) and Import panel (all to `#learning-status`); the lesson widget's Retry (to the widget status).
  - Retry semantics are unchanged: a failed, still-pending change stays retryable, and Retry isn't gated by `readyToSave`.
  - **Import assessed:** `importBrowser()` doesn't clear browser saves, so the panel normally stays and its button stays focusable while busy. The handoff covers the panel disappearing while focused.
- **`LearningState`:** unchanged (pending map, generation and owner checks, drain, error and retry, account switching). No backend or data-store change.

### Test model and tests
- **`tests/helpers/mini-dom.mjs`:** `focus()` now refuses natively disabled `button`, `input`, `select` and `textarea`, as browsers do; `aria-disabled` controls still take focus. It also gains `before()`. A focused element that becomes hidden, or a focused form control that becomes disabled, drops focus to `<body>` (browser focus fix-up). All existing suites pass under the stricter model.
- **`tests/learning-focus.test.mjs` (19)** runs the real Library, My learning and lesson widget against the **real `LearningState`** with a fake account client whose server replies the test releases. Only `getLearningService()` is substituted, in this test process. Covered:
  - the model check;
  - Library Unsave through pending and confirmation, with a second press and another card's Save writing nothing;
  - a failed save keeping focus and the busy state until Retry succeeds;
  - the widget's Mark as practised through confirm and fail;
  - My learning Saved: the middle card hands focus to the card now in its place, and the last card to the empty-state link;
  - tab focus never moved, and Refresh busy-not-disabled while saving;
  - an account switch discarding the old pending change, with a late reply ignored;
  - browser mode saving at once;
  - native `disabled` only when saving is impossible;
  - card link accessible names for both Resume and Open;
  - **Clear progress** with a fake `confirm`:
    - In progress: the cleared card hands focus to the card now in its place, and a press while saving neither asks nor writes;
    - Practised: clearing the last card focuses the empty-state link;
    - a cancelled confirmation writes nothing;
    - a save that starts while the dialog is open stops the reset (the second live check);
  - **Refresh and Import:** spy wrappers show no call while saving and exactly one each once ready;
  - the Clear progress busy style;
  - **real transient controls:**
    - Library Retry: confirm, fail again (focus not pulled back), retry again;
    - a background retry never takes focus from search;
    - My learning Retry and Refresh, with a reload started elsewhere not moving tab focus;
    - Import busy-but-focusable, and the panel disappearing while focused;
    - the widget Retry through confirm and failure.

  Teardown answers any still-waiting reply, so a failing test can't hang on a timer. Assertions on elements are identity checks.
- **Mutants caught** (25 s cap, full restore): native `disabled` while pending, no live guard, the widget without `keepFocus`, no My learning fallback, a fallback that steals focus, Refresh natively disabled while saving, a card link without its form name, and the old permissive focus model. Also caught: the Clear progress check before confirm, the check after confirm, unguarded Refresh, unguarded Import, and a missing Clear progress busy style. Also caught: plain `hidden`/`disabled` for each of the five transient controls, a helper that always moves focus, and a model without the focus fix-up.

### QA
The fixture `/private/tmp/tkdflow-learning-focus-fixture.mjs` (outside the repo, all Supabase traffic blocked) reproduces the original bugs and now exercises the fix.

### Limits
- I used no browser after the fix. Codex should re-run the three reproductions, plus fail and Retry, in Chrome.
- A natively disabled control that already had focus (not rebuilt) isn't modelled; the product no longer disables during pending.

## Batch 8 — opt-in search of spoken instructions (item 20)

### What changed
- **Data:** `scripts/build-technique-index.mjs` also generates **`data/technique-cues.json`** (`{"version":1,"cues":{"<lesson>:<pose>": text}}`).
  - It covers exactly the 702 indexed mid-form study poses (no opening ready or closing return), in lesson then pose order.
  - Each text is the lesson's own `data/narration/<id>.json` cue, byte for byte. There's no new teaching text.
  - Size: 60,256 bytes raw, about 6.2 KB gzipped.
  - `--check` (so `npm run check`) fails if either `techniques.html` or the cue file is stale.
- **Page (`techniques.html`, script-only controls):**
  - a checkbox, "Also search spoken instructions", with the hint "Finds poses whose spoken instruction uses your words, even if the technique has another name.";
  - a status line with "Try again";
  - one new note under "About this index".
  - The static index, the stats line and the no-JavaScript page are unchanged, and no cue text is in the HTML.
- **URL:** `?cues=1` (only `1` is accepted). Ticking the box uses the finder controller, so it is one history entry, carries any pending typed words, and Back/Forward restores it. **Clear** resets the search and filters but keeps the option, because it is a search option, not a filter.
- **Loading (`js/pages/techniques.js`):**
  - The file is fetched only when the option is on, from the same origin (`/data/technique-cues.json`), through the existing `loadJSON`. The 8 s timeout and the shape check (`cuesProblem`) apply.
  - The response is bounded by `maxLength` (200,000 characters). This is a new optional `loadJSON` parameter: a larger declared Content-Length is refused before download, and a longer body before parsing. Other callers are unchanged.
  - There is one request at a time, and the data is cached once loaded.
  - A reply only fills the cache. What is shown always follows the current state, so a reply that lands after Back, unticking or a filter change cannot bring cues back into a view that no longer asks for them.
- **While loading, or after a failure,** results stay named techniques only, and both the status line and the polite live summary say so: "Named techniques only for now: spoken instructions are loading." / "Named techniques only: spoken instructions could not load."
  - "Try again" makes one new request and re-renders at once, so the live summary switches to the loading wording together with the status line.
  - If Try again was focused, focus moves to the status message. If the message itself goes (Back, unticked, loaded), focus moves to the checkbox, never to `<body>`.
  - Ticking the box again after a failure also retries.
- **Matching (`js/lib/technique-finder.js` `selectView`):**
  - With the option off, or on without data, the output is identical to the named-technique search; this is tested over a 30-query corpus × 3 filters.
  - With data, each search word may match the pose's name hay **or** its instruction, so "koryo chamber" works.
  - Exact form names, style and form filters, row caps and group order are unchanged.
  - A pose found only through its instruction shows **"Spoken instruction:"** and the exact text, built as DOM text nodes (no `innerHTML`).
  - The summary adds "(N only in spoken instructions)", with counts deduplicated by (form, pose).
  - No-match text: "No study poses match in technique names or spoken instructions."
- When cue data arrives and groups reorder, a focused result link keeps focus.

### Tests
- `tests/technique-cues.test.mjs` (19), including **8 page-level tests**: the real `techniques.js` runs on the real generated `techniques.html` markup in the mini DOM (new test-only `tests/helpers/mini-html.mjs`), with a deferred fake fetch. They cover:
  - no request by default;
  - one same-origin request on opt-in, names-only wording while loading, and exact snippets afterwards;
  - a late reply after Back or untick, then cached re-use;
  - a filter chosen while loading;
  - 500, network, wrong-shape and oversize failures with Try again focus, and the summary's loading wording during the retry;
  - retrying Koryo "throat" (no named match): status and summary both say loading at retry start, focus is on the message, then 4 instruction-only poses;
  - Back with Try again focused, and Clear keeping the option;
  - focus kept across the reorder.
- `tests/technique-finder.test.mjs`: state expectations gain `cues:false`. The old "no network" contract is now "only the opt-in, same-origin, bounded cue file; no storage or account; no `innerHTML`".
- `tests/helpers/mini-dom.mjs`: anchors accept `href` assignment, which the page already does for the Library link.
- **18 bounded mutants, all killed:**
  - cues searched when off;
  - endpoints included;
  - altered or normalised cue text;
  - a late reply re-applying cues;
  - `innerHTML` snippets;
  - no Retry or status focus handoff;
  - no size bound;
  - no shape check;
  - Clear dropping the option;
  - no names-only wording;
  - loading without opt-in;
  - a repeat request;
  - an undeduplicated count;
  - loose `cues=` parsing;
  - Retry not re-rendering the summary;
  - no focus keep on reorder.
- `npm run check`: 612/612.

### Review fix R1 (root browser QA)
- **Found in real Chrome:** `?q=throat&form=koryo&cues=1`, a 500, then a 3 s delayed response and a keyboard Try again. Focus and the status line were correct, but `#tf-summary` kept "Named techniques only: spoken instructions could not load." until the reply arrived. The Retry handler started the load without re-rendering.
- **Fix:** the Retry handler calls `apply()` after starting the load. This is the only product change; there's a page-level regression and a mutant for it.
- **Already passed root's browser checks:**
  - 0 requests by default;
  - "chamber" 2 → 103 poses (101 found only through instructions);
  - Back/untick with the cached data is safe;
  - pending typed words carried into the choice;
  - Koryo "throat" → the 4 correct poses.

### Browser QA (Codex, real Chrome, synthetic local fixture)
Codex used `/private/tmp/tkdflow-technique-cues-fixture.mjs` (outside the repo, which chooses the cue response: normal, 3 s delay, 500, malformed). After the R1 fix:
- 0 requests by default.
- "chamber": 2 → 103 poses, 101 of them found only through instructions. Koryo "throat" shows 4 exact instructions.
- Pending typed words carry into the choice.
- **Failure and retry:** after a 500, keyboard Try again moves focus to the status message, and the status line and summary both say loading.
- **Back and Forward:** Back before the delayed reply stays names-only; Forward uses the cached data.
- 320, 390, 820 and 1280 px: no overflow. 0 backend requests.
- **Live after PR 32:** 7/7 public files, security headers and development 404s match; the live Koryo "throat" search shows its 4 exact instructions; no account SDK loads.

### Known limits
- The summary's announcement was not tested with a real screen reader. It uses the existing polite live region.
- There's no highlighting of matched words inside the instruction; the exact text is shown plain.
- Matching is literal substring matching after the catalogue's `normalize()`, with no stemming ("pivot" finds nothing).
- Spoken instructions describe stances and turns, so the option can find poses by those words, but the named index still does not index stances (item 21).
- `kihap` is a pose flag, not cue text.
- The cue file uses the browser's and Vercel's default caching for `/data` (no explicit Cache-Control rule), so freshness relies on default revalidation. Right after a deploy, a browser could pair a newer page with an older cached cue file, or the reverse. That file would still pass the shape check, but its instruction text or keys might not match the current lessons until it revalidates. There is no version check between the two.

## Batch 9 — full spoken instruction in Study view (item 31)

### Change (`css/lesson.css` only)
- **Clamps removed:** the Study view clamps on `.voice-caption` are gone, both the 2-line portrait clamp and the 1-line short-landscape clamp (`min-width:560px and max-height:560px`). The whole instruction always shows, and the flexible canvas row gives up the extra lines. The existing ResizeObserver in `lesson-view.js` re-fits the camera, so the full body stays framed, slightly smaller on poses with longer instructions.
- **Empty captions:** with the Study `display` override gone, the existing `.voice-caption:empty { display: none; }` applies in Study view too, so a lesson without narration doesn't keep an empty caption margin.
- **Large-text safety valve:**
  - the canvas row keeps a minimum, `minmax(min(140px, 25svh), 1fr)`, which is 80 px on a 320 px-high screen and 140 px on 568 px and taller;
  - `.lesson-study .player-card` is `overflow: hidden auto`, so it scrolls vertically only if the content can't fit (very large text). Before this change, the card's `overflow: hidden` would have clipped the bottom controls.
  - The new row rule follows the old one inside the same declaration block, so a browser without `svh` keeps the previous `minmax(0,1fr)` row.
- **Unchanged:** no new button, dialog or JavaScript; no reserved line heights; no content length limit. Narration text, audio, animation, avatar and the non-Study layout are untouched.

### Checks
- `npm run check`: 612/612. `git diff --check`: clean.
- This small, reversible CSS fix was implemented without CSS-mirroring tests or mutants. It is covered by the existing 612 checks plus Codex's independent browser review (below).

### Browser review (Codex, real Chrome, synthetic data only)
Measured on Taebaek pose 10, the longest instruction (130 characters). Before the change, at 320×700 the caption was 31 px high (`scrollHeight` 47) and the canvas 269 px.

| Viewport | Caption (`clientHeight`/`scrollHeight`) | Canvas | Card scroll |
|---|---|---|---|
| 320×700 | 47 / 47 (full) | 253 | none |
| 320×568 | full | 185 | none |
| 390×844 | full | 253 | none |
| 568×320 | full | 80 (at the `25svh` minimum) | none |
| 740×360 | full | 100 | none |
| 820×1180, 1280×800 | full | 354 | none |

- **All normal sizes:** full caption, no card scroll, all controls visible, no horizontal overflow.
- **Native Chrome page zoom at 200%** (zoom badge confirmed):
  - 1280×800 physical (640×400 CSS): full caption 31 px, canvas 140, all controls visible, no scroll;
  - extreme 320×700 physical (160×350 CSS): full caption 109 px and canvas 88. The card scrolls (511 px of content in 332), and keyboard focus on Speed scrolls it into view. No horizontal overflow.
- **Escape, re-entry and rendering:** after resetting to 100%, Escape exits Study view and focuses the Study view button, and re-entry works. The connected rig's whole body was visually confirmed. No errors and 0 real backend requests.

### Known limits
- This was not a real screen-reader test or a text-only zoom test; the 200% checks above are page zoom.
- The canvas height varies a little more between poses (1, 2 or 3 caption lines), and the avatar is re-framed, as it already was between 1- and 2-line poses. No line-height reserve was added.
- At 568×320 the canvas is at its minimum (80 px) with the longest instruction. A longer future instruction, or larger text, there would make the card scroll rather than shrink the canvas further.
- There is no fixed content-length limit. Longer future instructions take more lines; the canvas gives up space down to its minimum (`min(140px, 25svh)`), and beyond that the card scrolls.

## Batch 10 — My school’s forms, a private organizer (item 32)

### What it is
- **`/school-forms.html`** (new; registered in `layout/pages.json`, so it is in the sitemap), with `css/planner.css`, `js/lib/school-planner.js` (model, validation, storage) and `js/pages/school-planner.js` (page).
- **Content:**
  - It starts **empty**: no templates, sample schools or suggested orders.
  - The visitor adds their own belt or level names, in their order, and for each level adds TKDflow lessons (any of the 23, grouped by style) or **their own form name**. Their own names are shown as plain text labelled "Your entry · no TKDflow lesson", with no link and no guessed match to a lesson.
  - Lesson entries are stored by lesson id only. Their names and links come from `data/forms.json`, the page's only request.
- **Copy:** one short invitation, plus one line saying the list is saved only in this browser, isn't part of the account and is separate from saved forms and progress. A hint asks for belt or level names only, not people's names or personal details. There are no personal-data fields and no reviewer or author banners.
- **Discoverability:**
  - a line in the library hero;
  - Start here ("Keep your school’s order");
  - a Community learning resource, with a new `clipboard` icon in `assets/icons.svg` (+ `icons.js`, `community.js`);
  - the shared footer.
  - Not in the top navigation, and not in lesson content.

### Editing, focus and Undo
- **Controls:** native buttons, inputs and selects only.
  - Levels and forms have Move up, Move down and Remove. Names carry context through `aria-labelledby` (for example "Remove Koryo"), and the level is the description.
  - The first and last Move buttons are `aria-disabled` and stay focusable; pressing them changes nothing.
- **Focus:**
  - After a move, focus stays on the moved item.
  - After a removal, focus goes to the item now in that place, else the previous one. Otherwise, for forms, it goes to the level's lesson choice; for levels, to the level name field.
  - Rebuilds keep focus through `keepFocus`.
- **Drafts:** typing or choices not yet submitted in any level (a rename, an own form name, a chosen lesson) are carried across every rebuild, whether add, move, remove, Undo or loading another tab's version. Only the submitted field is cleared.
- **Rename:** commits on Enter or on leaving the field, and updates in place without a rebuild.
- **Undo:** offered for the latest removal only. It **re-inserts** the item into the current list at its old position (clamped) and never restores an older copy of the whole list, so later edits can't be lost. Any other change retires it, and if Undo was focused, focus goes to the status message.
- **Clearing:** Clear the list asks first, with in-page buttons, and says an exported copy can be imported again.

### Saving, other tabs, export and import
- **Saving:**
  - `localStorage` key `tkdflow.schoolForms.v1`, `{version:1, rev, levels}`.
  - **Blocked or full storage:** the page works in memory and says the list lasts only until the page is left or reloaded, with Export to keep a copy.
  - **Unreadable data:** left untouched until the visitor changes something, and the page says so.
- **Other tabs:**
  - Every save re-reads storage first. If another tab saved since, nothing is written and a notice offers **Load the other version** or **Keep this tab’s version** (which also keeps a rename still being typed). Focus stays where the visitor is working.
  - A `storage` event while idle loads the other tab's version, with focus kept. While anything is being typed or an import preview is open, it shows the same notice instead of replacing anything.
- **Export:** a `Blob` download of `tkdflow-school-forms.json`, `{app, version, levels:[{label, forms:[{lesson}|{name}]}]}`. It contains no ids, dates or anything about the visitor.
- **Import:**
  - A file over **192 KB** is refused before it is read. That cap is above the largest valid export: 30 levels × 12 own names of 60 four-byte characters is 105,396 bytes, as root measured and as tested through the page's real file-size path.
  - Validation is strict, with plain reasons that never repeat file content. Objects are rebuilt from known fields only, ids are never imported, and unknown lessons are refused.
  - A preview with counts and the literal names comes first, then **Replace** or **Cancel**. An import never merges.
- **Text:** NFC; control characters, direction or isolate marks and unpaired surrogate halves are removed; whitespace is collapsed; at most 60 characters (code points). Everything is inserted as text, and links come only from validated lesson ids.
- **Print:** `window.print()` with print CSS. It shows a title, the numbered levels and their forms, with lesson URLs as text; controls and notices are hidden.

### Tests
- `tests/school-planner.test.mjs` (21). It covers:
  - the model;
  - Undo re-insertion with later edits kept;
  - export and import round trip;
  - the worst-case export re-importing for emoji, quote, backslash, accented and ASCII text;
  - hostile imports (prototype keys, markup, wrong app or version, over the caps, unknown lessons);
  - the store (blocked, quota, corrupt, two-tab conflict, replace, reload).
- It also has **10 page-level tests** that run the real page module on the real `school-forms.html` markup in the mini DOM, covering:
  - the empty default;
  - keyboard add with focus kept;
  - lesson links versus literal own names;
  - moves and edges;
  - remove focus and Undo;
  - drafts surviving add, move, remove, Undo and loading another version;
  - import (oversize before read, malformed, preview, Cancel, Replace, the largest list through the byte check);
  - export, print and clear;
  - blocked and corrupt storage;
  - idle and typing cross-tab changes, a held save, Keep and Load;
  - a focused Undo retired by an outside change;
  - lesson-list failure and Try again focus.
- **19 bounded mutants, all killed:**
  - Undo surviving later edits;
  - a snapshot Undo;
  - typing replaced by another tab;
  - a save overwriting a newer save;
  - corrupt data overwritten on load;
  - an unknown lesson imported;
  - an own name rendered as a link;
  - no pre-read size check;
  - import without preview;
  - no `keepFocus`;
  - no Remove fallback;
  - natively disabled edges;
  - direction marks kept;
  - lone surrogates kept;
  - a byte cap below a valid export;
  - drafts dropped on rebuild;
  - imported extra keys kept;
  - a missing memory-only notice;
  - no Retry focus handoff.
- Found and fixed while building: control-character removal ran before whitespace collapsing, so "Yellow↵belt" became "Yellowbelt". The editor had also written the regex's direction marks as literal invisible characters into the source; the regex now uses ASCII `\u` escapes, and a scan of the checkout finds no bidi characters.
- `npm run check`: 633/633. `git diff --check`: clean.

### Browser QA (Codex, real Chrome, synthetic lists only)
Codex used `/private/tmp/tkdflow-school-planner-fixture.mjs` (outside the repo; real `localStorage` by default, `?qa-storage=blocked` or `?qa-storage=corrupt`, a fake account service and a guard on backend requests). Every list was one Codex made up for the test.
- **Editing:** added 2 levels, a Taegeuk Il Jang lesson and an own name containing markup, which showed as literal text with no HTML or link. Another level's unsubmitted draft was kept across add, move, remove and Undo. Keyboard focus after reordering, and the fallback after removal, were correct.
- **Two real tabs:** a conflict kept the draft. Keep this tab's version and Load the other version both worked, and focused the status and the list heading.
- **Export:** a 305-byte file was actually downloaded.
- **Import:**
  - The extension's file API was blocked and no permission was changed; the native OS file picker worked.
  - An invalid lesson file was rejected and the current list was unchanged.
  - The real exported file previewed, and both Cancel and Replace worked.
  - A 105,396-byte Unicode file previewed as 30 levels and 360 forms and was accepted by the size check; Codex cancelled it, and the list was unchanged.
- **Print:** native Print preview was 1 page with 3 levels, 2 forms and the lesson URL, and no editing controls.
- **Layout:** 320, 390, 820 and 1280 px, no horizontal overflow.
- **Storage:**
  - Blocked storage: editing worked in memory, with the export notice.
  - Corrupt fixture: 0 writes until Add, then 1 write; the real stored list was untouched.
  - Clear: Cancel kept the list; confirming emptied it and focused the add-level field.
- 0 console errors and 0 real backend requests. Root's 21 targeted tests passed, and the full 633/633 passed.

### Known limits
- **Not tested:**
  - a real screen reader (names and announcements are checked only in the mini DOM);
  - the download in Safari or on iOS (only Chrome downloaded a file);
  - real school lists, since only Codex's own synthetic lists were used;
  - committing or printing the largest Unicode list, which was previewed and then cancelled.
- Input `maxlength="60"` counts UTF-16 units, so a field holds about 30 emoji, while the model and import allow 60 code points.
- `localStorage` has no transactions. Two tabs saving in the same instant could still race in the moment between the re-read and the write, a far smaller window than before. Different devices or browsers never sync, by design; use Export and Import.
- Undo covers only the latest removal, in memory, and is gone after reload. Import replaces and never merges.
- The organizer needs `data/forms.json` to open. If it fails, a Try again message is shown and nothing is lost.

## Batch 11 — faster avatar garment construction, byte-identical (item 33)

### Change (`js/animation/avatar-geometry.js` only)
`buildGarmentGeometry` builds the jacket and trousers once per lesson page by marching tetrahedra over a distance field. It now reuses work it used to repeat, with the same arithmetic:
- **Field values per lattice point, once:** a `Float64Array` holds the field at every grid point, instead of each cell evaluating its 8 corners. Each point is computed as `min + k*step` with an integer `k`, the same number the old `min + (x+c)*step` gave.
- **Gradients per exact point, once:** every emitted vertex used to recompute a 6-sample gradient, although the 63,504 jacket vertices have only 10,586 distinct positions. The cache key is the raw bits of the three coordinates, so `0` and `-0` never share an entry. It is created inside each build and is not shared between garments or calls.
- **Sort angles per point, once:** the polygon sort comparator used to build `Vector3`s and call `atan2` on every comparison. Each point's angle is now computed once, with the arithmetic of `Vector3.sub()` then `dot()`, so the comparisons and the resulting order are the same.
- **Scalar distance functions:** `ellipsoid` and `capsule` take coordinates instead of building arrays with `map`, spread and `reduce`, with the same operations in the same order (`Math.hypot` arguments in order, dot products summed left to right from 0).
- **Unchanged:** the exports (`buildGarmentGeometry`, `garmentField`, `garmentWeights`) and their signatures; attribute names, order, types and item sizes; the non-indexed layout and triangle order; `avatar.js`; motion, avatar look, artwork, materials, media, downloads and network.

### Tests (`tests/garment-geometry.test.mjs`, 8)
- **Frozen reference:** `tests/helpers/garment-reference.mjs` is a verbatim copy of the builder as published on `main` at `665c3ff`, marked test-only. Its source text is pinned by SHA-256, so editing it fails a test.
- **Same-engine byte comparison:** both builders run in the same JavaScript engine. For each garment the test requires the same attribute names and order, array types, item sizes, counts, normalized flags, no index, identical bytes in all five attributes, and the same draw range and bounding sphere.
- **Other spacings:** four other grid spacings are byte-identical too.
- **Independence:** a rebuild after another garment matches the first build, and no globals are left behind.
- **Field and weights:** `garmentField` and `garmentWeights` match the reference exactly (`Object.is`) at 412 points per garment, including `-0` coordinates.
- **Exports:** the same three exports as before.
- **Counts:** jacket 63,504 vertices and trousers 49,992, the same as Codex measured in Chrome.
- **Not asserted:**
  - No hash of the output is pinned, because another engine may compute the last bit of `Math.atan2` or `Math.hypot` differently. The test compares with the reference in whichever engine runs it.
  - No timing is asserted.
- **15 bounded mutants, all killed** (runner outside the repo, `/private/tmp/tkdflow-optA-mutants.mjs`):
  - a rounded (`toFixed(4)`) cache key, and a key that ignores z;
  - a corner point computed as `min + x*step + c*step`;
  - the lattice built with `spacing` instead of `step`, and read with y and z strides swapped;
  - a sort angle without the centre offset, and one with u and v swapped;
  - reversed triangle winding;
  - gradient components reordered;
  - `Math.hypot` arguments reversed in `ellipsoid` and in `capsule`;
  - `r` instead of `r*r` in the ellipsoid denominator;
  - the union smoothing term re-associated;
  - an extra export;
  - a leaked global.
- **Probes, reported rather than required:**
  - **Changes that left every output byte the same here, so the byte test can't see them:**
    - reordering the capsule dot product (every capsule lies along one axis);
    - a `toFixed(6)` key (no two distinct points lie within 1e-6);
    - merging `0` and `-0` in the key;
    - dropping the leading `0+` of the dot products;
    - `Math.sqrt` of a sum instead of `Math.hypot` (a last-bit double difference that disappears when stored as Float32);
    - reordering the sort-angle dot products;
    - removing the duplicate-point check;
    - `> 0` instead of `>= 0` in the empty-cell test.

    The product keeps the exact form of each anyway.
  - **Caught:** sharing the gradient cache between builds.

### Measurements (Node 24, this machine; a guide, not the claim)
| | Jacket | Trousers |
|---|---|---|
| Reference builder | 748 ms | 347 ms |
| New builder | 91 ms | 60 ms |

Output is identical: all five attributes match byte for byte in Node.

### Browser QA (Codex, foreground Chrome, same local diagnostic fixture before and after)
- **Code review:** Codex independently ran the 8 geometry tests. The frozen reference, from its first import, matches `origin/main` exactly. No runtime export or call site changed.
- **Rendering:** Taegeuk Il Jang pose 6 (front) and Sipjin pose 23 (right) show the same full body and approved look as the baseline screenshots, with 0 warnings or errors.
- **Measured runs** (raw data: `/private/tmp/tkdflow-geometry-reference-t1.json`, `…-reference-sipjin.json`, `…-optimized-t1.json`, `…-optimized-sipjin.json`, outside the repo):

| Page | Avatar rig construction | Avatar ready after navigation |
|---|---|---|
| Taegeuk Il Jang | 1411.3 → 155.5 ms | 1617.1 → 327 ms |
| Sipjin | 5234.0 → 186.7 ms | 5684.5 → 583 ms |

- **What this is:** local diagnostic runs on one machine, not a guarantee for every device and not a frame-rate measurement. The baseline itself varied 3.7× between pages, so no speed-up factor should be advertised. Release notes should quote only these measured before-and-after runs.

### Known limits
- Construction still runs once per page, as one main-thread task, only shorter. A module Worker (option B in `/private/tmp/tkdflow-garment-performance-plan.md`) is the next step if Codex still measures a noticeable task.
- Byte-identical means identical to what the same engine computed before. Engines may already differ from each other in the last bit of `Math.atan2` and `Math.hypot`; this change doesn't alter that.
- The same garment code took about 3.8 times longer on Sipjin than on Taegeuk Il Jang in Codex's baseline. The cause wasn't investigated (other work on the page or garbage collection are possibilities), so the gain on each page has to be measured, not assumed.

## Batch 12 — homepage Explore by learner task (item 34)

### Change (`index.html` Explore section, `assets/icons.svg`, `js/lib/icons.js`, `css/home.css`)
The six cards are now six distinct tasks, each with one sentence and one or two links:

| Card | Links |
|---|---|
| Study a form | Open the forms library |
| Find a technique | Find a technique |
| Read or print a form | Read and print companions |
| Plan your study | Open my learning · My school’s forms |
| Community | Visit the community · Lesson questions & answers |
| Events | View events · Your first tournament |

- **Sentences:** each restates the target page's own description; there are no fixed counts.
- **Removed:** the separate Taegeuk Il Jang and "All 23 lessons" cards, which still have their routes from the hero, Featured forms and the library. Also removed are the five generic chips.
- **Events card:** keeps `#events-state` and `#events-teaser` with the same elements, classes and static text, so `home.js` is unchanged.
- **Icon:** one new sprite icon, `page` (a sheet with a folded corner), for the read and print card. The other cards use existing icons.
- **CSS:** two rules for a wrapping row of links.
- **Unchanged:** the hero, stats, styles strip, Continue learning, Featured forms, founder teaser and member banner.

### Tests (existing `tests/site.test.mjs`)
- **Explore section:**
  - six cards, each with a sprite icon;
  - no destination offered twice;
  - links to the library, finder, companions, My learning, My school’s forms, Community, lesson answers, events and the first-tournament guide;
  - `#events-state` and `#events-teaser` exist once, stay on the Events card, and are still updated by `home.js`.
- **Icon references:** the existing local-link test now also requires every `assets/icons.svg#…` reference on a page to exist in the sprite.
- **Not pinned:** headings and sentences, so copy can change without editing tests. No mutants were run for this reversible copy and layout change. I checked by hand that renaming the `page` symbol, or repeating a destination, makes the tests fail.

### Browser QA (Codex, real Chrome, local fixtures with a synthetic account only)
Fixture on port 8994 with the real home and learning modules:
- **Layout:** 320, 390, 820 and 1280 px, with 0 horizontal overflow. Six cards in 3×2 on desktop and one column on phones. Links are at least 30.5 px high (53 px where wrapped at 820).
- **Icons:** all six render cleanly, including the new `page` icon at 26 px.
- **Keyboard:** the Tab order of the 9 links matches the visual order. Enter on Find a technique, Read and print companions and My school’s forms reached the right heading and URL.
- **Member and visitor:** a synthetic member sees Continue learning (Taegeuk Il Jang pose 5) and the Keep learning banner. After signing out, the banner offers Create a free account and Continue learning is hidden.
- **Events:**
  - Normal runtime text: 164 upcoming or announced events.
  - With a forced 503 (fixture on port 8995): the static "Worldwide" text and the events and tournament links stay.
- **Errors:** 0 on the ordinary path; the only error was the expected 503 on the failure fixture.
- **Diff review:** Codex confirmed only the Explore copy, 2 CSS rules, one SVG symbol and its registry entry, the test guard and docs changed. Hero, stats, Featured forms, founder teaser and member banner logic are unchanged.

### Known limits
- No real screen-reader test; link names and the Tab order were checked in Chrome only.
- Tested with a synthetic account and fixture data only, not live member data.

## Batch 13 — library search ranking and belt note (items 11 and 9)

### Search ranking (`js/lib/catalog.js`, `js/pages/forms.js`)
- **What changed:** with a search and the default order, results are ordered by how well the form's own names fit, and ties keep curriculum order. The names are the name, Korean name, id and listed spellings. In order:
  1. every word is a whole name word;
  2. every word starts a name word;
  3. every word is inside a name;
  4. the words are found only in other text, such as the meaning, description or belt.
- **Examples:**
  - "Won" now lists Won-Hyo first. Codex's live baseline showed 15 results with Won-Hyo last, because the 14 WT forms match through the word "Kukkiwon". It now leads, with its ITF series header first;
  - "do" lists Do-San first;
  - "sa" lists Sa Jang before Sam Jang;
  - "Il Jang" lists Il Jang before Chil Jang;
  - "geu" lists Keumgang (spelled Geumgang) before the Taegeuk forms.
- **Unchanged:**
  - the set of matching forms;
  - exact whole-name matches (still only that form);
  - facet counts;
  - every filter;
  - a chosen sort (name, difficulty, movements);
  - the URL (no new parameter).
- **Flat results while ranking:** a ranked search is shown as one flat grid in exactly the ranked order, like an explicit sort. Series groups (with their headers) are kept only for the plain curriculum view with no search. Each card's style badge still names its style.
  - **Review fix (root browser QA):** the first build kept series grouping while ranking, so `?q=sa` rendered Sa Jang, Sam Jang, then the other six Taegeuk forms before Do-San, although the ranked order put Do-San third.
- **Honest labels:** while a search is active with the default order:
  - the sort control's default option reads "Closest name match, then curriculum";
  - the summary adds "closest name matches first" when there is more than one result.

  Without a search, or with another sort chosen, the option reads "Curriculum order" as before. A chosen sort is never overridden.

### Belt note (`forms.html`, `css/forms.css`)
- One line under the belt colour filter: "A typical colour for each style, not a rule: every school sets its own belt order", with a link to My school’s forms.
- The belt fieldset is described by the note (`aria-describedby`).

### Tests (existing `tests/catalog.test.mjs`)
- **Ranking:** closest name first for 7 partial queries, the same match set as before, facet counts agreeing, Chil Jang ranked below Il Jang, and ties kept in curriculum order.
- **Unchanged behaviour:** a chosen sort still wins, the style filter still applies, exact names still return one form, no URL parameter is added, and no search keeps curriculum order.
- **Belt note:** the belt filter is described by the note, and it links to the school list.
- **Real page** (`tests/learning-focus.test.mjs`, which already runs the real `forms.js`):
  - `?q=sa`: the rendered card order equals `applyState`'s order, Do-San comes before the Taegeuk forms that match only in their text, and no series header is shown;
  - `?q=Won` shows Won-Hyo first, with the summary and the sort label;
  - `?q=Won&sort=name` keeps the name sort and the plain label.
- **Spot-checked:** removing each tier or the curriculum tie-break makes a catalogue test fail; turning ranking off, or restoring series grouping while ranking, makes a page test fail.

- **Live REST syntax:** Codex checked the production endpoint anonymously and read-only for the planned Community keyset filter (`created_at` and `id` together, both directions). Baseline, descending and ascending all returned HTTP 200, with no database change. That's for the next batch; nothing in this batch uses it.

### Browser QA (Codex, native Chrome, local)
- **Tests:** Codex independently ran the catalogue and learning-focus tests (39); the full suite is 647/647.
- **Ranking:**
  - `?q=Won`: Won-Hyo first, then Pyongwon, then the other WT forms;
  - `?q=sa`: Do-San is third in the rendered page, before the Taegeuk forms that match only in their text.
- **Unchanged behaviour:**
  - choosing the Name sort gives A–Z, and Back restores the previous state;
  - the ITF filter with "Won" gives only Won-Hyo;
  - Clear restores all 23 forms in grouped curriculum order;
  - the full name "Taegeuk Il Jang" gives exactly one form.
- **Layout:** 320, 390, 820 and 1280 px, with no overflow and no clipping of the belt note.
- **Errors:** 0 console errors on the ordinary path.
- **Diff review:** Codex reviewed the 7-file diff.

### Known limits
- Ranking uses names only. A form found only through its description is ranked by curriculum order among the others found that way.
- The option's value stays `curriculum`, so links that set `sort=curriculum` are unchanged; only its visible label changes during a search.
- No real screen-reader test of the sort label change or the belt note.

## Batch 14 — Community pages of 50 (item 12, pagination part)

### What changed (`js/lib/discussions.js`, `js/lib/public-discussions.js`, `js/lib/community-connection.js`, `js/pages/forum.js`, `community.html`, `css/preview.css`)
- **Before:** topics and replies were each read as one fixed list of 100, ordered by time only. A topic with more than 100 replies silently showed only the oldest 100, and search covered only those rows.
- **Now:** both are read 50 at a time, with "Load more discussions" under the list and "Load more replies" inside an open discussion.
- **Keyset:**
  - Order is by the full keyset, `created_at` then `id`: newest first for topics, oldest first for replies. 51 rows are requested to learn whether more exist.
  - A later page uses `or=(created_at.lt."<ts>",and(created_at.eq."<ts>",id.lt.<id>))`, with `gt` for replies. Any number of rows sharing one timestamp is walked exactly once.
- **Cursor values:**
  - The timestamp is the server's own string, keeping microseconds and offset; it is never parsed into a `Date`.
  - It must have a safe ISO shape, the id must be a UUID, and the timestamp is double-quoted in the filter.
  - The URL goes through `URLSearchParams`, so `+` and `:` are percent-encoded.
  - An unsafe cursor is refused before any request.
- **Cursor source:**
  - The cursor comes from the raw rows of the last feed page consumed. A row dropped as invalid never makes the next page skip posts.
  - A deep-linked older topic, read on its own, never moves the cursor. It is shown after the feed until a later page reaches it, then appears once in its own place.
- **Failures and late answers:**
  - A failed page keeps everything shown, says "Older discussions could not be loaded" and offers a retry. Two clicks make one request.
  - A page answered after a Refresh, a sign-in change or a switch to public reading is discarded.
- **Focus:** after an explicit Load more, focus moves to the first new topic link or reply, but only if the Load more button still has focus. A visitor who moved to search or a reply draft keeps their place. The button stays focusable while loading (`aria-disabled`).
- **Honest search wording:**
  - While older topics remain: "Showing the 50 topics loaded so far. Older discussions can be loaded."
  - With a search or category: "N of the 50 topics loaded so far match … Load more discussions to search older ones."
  - With everything loaded, the plain count as before.
  - The loaded total counts every distinct topic shown, including a deep-linked older one. The feed cursor stays independent of it.
  - **Review fix (root browser QA):** the first build counted only feed rows, so a deep link plus a search that matched everything read "51 of the 50 topics loaded so far".
- **Reply links:** a pending or rejected reply in "Your submissions" now links to the discussion it belongs to.
- **Under-13 tabs:** they keep reading publicly; Load more uses only the stateless public reader and never starts the account service.
- **Unchanged:** schema, grants, RLS and cloud settings; columns requested (`TOPIC_COLUMNS`, `REPLY_COLUMNS`); posting, reporting and moderation.
- **Production syntax:** Codex had already checked the compound keyset filter read-only on production: HTTP 200 for baseline, descending and ascending.

### Tests
- **New `tests/community-pagination.test.mjs` (13):**
  - **Cursors:** exact cursor strings and validation (microseconds, offsets, no `Date`, injection characters).
  - **Request syntax:** the exact emitted query in both directions, percent-encoded; the SDK path (`or`, both `order`s, `limit 51`); the cursor taken from raw rows.
  - **PGlite oracle:**
    - the real client walks every page against the real schema and row security as anonymous; a test-only parser (`tests/helpers/postgrest-filter.mjs`) turns the client's actual URL into SQL;
    - seeds include 70 published topics and 60 replies sharing one exact timestamp, rows a microsecond apart, equal instants written with other offsets, and pending or rejected rows;
    - the walk equals a plain ordered `SELECT`, each published row once, and unpublished rows never appear.
  - **Controller:** Load more and a deep link; a failed page and retry; double clicks; late answers after a Refresh and after an account switch.
- **`tests/community-focus.test.mjs` (+4, real `forum.js`):**
  - the harness now answers the client's real query (filters, keyset, order, limit);
  - Load more focuses the first new topic and the summary wording is right;
  - a slow page doesn't take focus from search;
  - the pending-reply link;
  - a deep-linked older topic plus a broad search: "51 of the 51", and after Load more each topic is listed once.
- **Updated:** `tests/community-public.test.mjs`, the request shape (`created_at,id` order, limit 51).
- **Six spot-checked mutants, all caught:**
  - a timestamp-only cursor;
  - unquoted timestamps;
  - a cursor taken from the kept rows only;
  - no late-answer check;
  - focus taken after a slow page;
  - a duplicated deep-linked topic.

### Browser QA (Codex, native Chrome, root's local fixture on port 9002; synthetic data only)
- **Tests:** Codex independently ran the 62 Community checks. They need permission to bind a local server; a run under the default scope failed only with `EPERM`. The full suite is 664/664.
- **Topics:**
  - 50 → 100 → 138, all unique, with no Load more at the end; focus moved to the first new topic each time;
  - a search for a word that occurs once: 0 of 50, then 0 of 100, then 1 when everything was loaded;
  - Retry after a failed page kept 50, then reached 100;
  - typing in search during a 2-second page kept focus in search.
- **Replies:** 50 → 100 → 130, unique. A failed last page plus Retry kept the reply draft and focus.
- **Links:** the pending reply's parent link opened topic 005. The deep link to topic 005 showed 51 of 51, then 101, then 130 for "Demo", with topic 005 listed once.
- **Under-13 public tab, with a planted moderator account:** 0 SDK or account queries; no composer, report, moderation or submissions controls; public replies reached 130.
- **Category plus "Demo":** 25 → 50 → 65 unique.
- **Sign-out:** a page that arrived after signing out kept 50 topics, and private controls stayed hidden.
- **Layout:** 320, 390, 820 and 1280 px, retry controls included, no overflow.
- **Errors:** 0 on the ordinary path.
- **Not completed:** a native check of repeated key presses while busy (the control had changed); the unit guards cover it. No real screen reader or Safari.

### Known limits
- Search and category still filter only the loaded topics; the wording now says so. A server-side search would need a new query or index.
- A topic published between two page loads, newer than the first page, appears only after Refresh. One hidden meanwhile disappears from the list on Refresh.
- No real screen-reader or Safari test. The native repeated-keypress-while-busy check wasn't completed; the unit guards cover it.
- Author controls (edit or withdraw) and notifications remain open. They need SQL, RLS and an owner staging apply.

## Batch 15 — Replay move (item 35)

### Change (`js/animation/lesson-timeline.js`, `js/pages/lesson-player.js`, `js/lib/lesson-nav.js`, `css/lesson.css`, all 23 lesson pages, `start-here.html`)
- **Replay move:** a button in the playback controls, and the R key while the player is selected. It plays the current move once, from the move's start through its pose and a short hold, then pauses on that pose.
- **One clock:** the replay runs on the lesson's single clock (`LessonTimeline.playMove`), so voice and effects follow it exactly as in normal play. Assets, motion and the avatar are unchanged.
- **Where it stops** (`replayWindow`, chosen by the product decision):
  - **Silent hold:** capped at 1 s after the pose, but it never cuts that move's own speech or effect.
  - **Ready pose:** keeps its whole hold, because its spoken instruction is there.
  - **Last pose:** plays to the end of the form.
  - **Next move:** the stop is always before the next move starts, so the lesson stays on the replayed pose.
- **Pause and navigation:** Pause keeps the stop, and resuming still stops on the pose. Speed changes keep it. Seeking, choosing a pose, Previous/Next/First/Last and frame steps clear it.
- **Normal Play is unchanged,** including the existing rewind to a chosen move's start.
- **Keys:** a held R doesn't restart the replay; R with a modifier or in a text field does nothing.
- **Announcements:** a separate screen-reader-only status (`#replay-status`) says "Replaying pose N: name." and "Paused on pose N: name." It never uses the voice error status.
- **Hints:** all 23 key hints and the Start here tools section name R and the button.
- **Phone Study view (≤400 px):** the controls grid has 5 columns, with Speed spanning 2 cells. The 8 buttons plus Speed make exactly two rows. The Replay button's text label is visually hidden there but stays its accessible name.
- **Short landscape Study view** (at least 560 px wide and at most 560 px high, e.g. 568×320 and 740×360): one compact row of 10 columns, with Play and Replay icon-only and Speed spanning 2. Outside Study view the controls are unchanged.
- **Review fixes (root browser QA, Taebaek `?pose=10`, the longest caption):**
  - at 320×700 the Speed select was only 16.68 px wide and its value unreadable;
  - at 568×320 the wrapped controls (111 px high) overlapped the caption by 25 px, and the card's `scrollHeight` didn't reveal it.

  Both are fixed by the grids above. A replay that is restarted now also resets the frame delta, as Play does, so it never uses an old frame's elapsed time.
  - after those fixes, at 568×320 `.move-info` measured `clientHeight` 70 against `scrollHeight` 74: the caption text ended at y=225.09, past the box's edge at 222. It was still readable, because the progress track sits lower.

  Study view's `.move-info` now uses `min-height: auto` instead of `0`. It still drops the normal 132 px minimum, but the grid can't size the box below its own text. The caption text and size are unchanged.
  - with the full caption (78 px) at 568×320, the 80 px canvas minimum pushed the controls' bottom to y=315.09, 7.1 px past the card's 308 (the card's `clientHeight` was 294 against a `scrollHeight` of 302). Codex saw everything fit at 320×568, 740×360 and 1280×800.

  In short-landscape Study view only, the canvas row's minimum is now `min(140px, 20svh)`: 64 px at 320 px high, 72 px at 360 px. Other sizes keep `min(140px, 25svh)`.

### Tests (`tests/replay-move.test.mjs`, 7)
- **Clock-driven, no timers:**
  - the replay starts at the move's start, stops exactly once on the replayed pose, and Play then continues normally;
  - Pause and speed changes keep the stop; seek, select, frame step and next clear it;
  - normal Play runs to the end.
- **All 23 real lessons with their narration and effects,** for every pose:
  - the start is correct and the stop is on the pose and before the next move;
  - speech and effects are never cut, and at least 1 s of hold is kept when available;
  - silent holds are capped, which happens in practice;
  - the ready pose's whole hold, and the last pose to the end.
- **Keys:** R inside the player only, no modifiers or fields, and repeats ignored.
- **Markup:** the button in all 23 pages' playback controls, the R hint, a separate status, and Start here.
- **Phone Study view:** a 5-column grid, 9 controls in two rows, and the label visually hidden rather than removed.
- **Spot-checked mutants:** Pause cancelling the stop, no 1 s cap, a shorter cap, and a held R restarting were each caught.

### Browser QA (Codex, native Chrome, local)
- **Replay:**
  - **Speeds:** normal speed ends exactly on the pose (Taegeuk Il Jang pose 6 at 30.684 s), with voice and effects paused. Pause and resume, then 0.5× and 0.25×, end on the same pose.
  - **After a replay:** Play continues to the next move.
  - **Long silent hold:** Jitae's is capped.
  - **Ready and last pose:** the ready pose stops at 2.458 s and the last at 104.639 s.
- **Keys and navigation:** R in a text field, or outside the player, is ignored; R inside the player starts a replay. A frame step cancels the stop.
- **Audio:** with both tracks muted the replay still works. Missing narration works, and failed audio keeps the voice error status.
- **Layout:** all six viewport layouts have a readable Speed value and no control overflow. The remaining caption-box overflow at 568×320 is fixed above.

### Known limits
- **Browser review:** Codex reviewed this in native desktop Chrome and with phone-size emulation.
  - **Final layout:** at 568×320, canvas 71.9 px, full caption 78/78, card 294/294, controls ending at 307 within 308. At 320×700 the caption and card fit, Speed 0.25× is readable, and there's no horizontal overflow.
  - **Study view:** Escape exits it and returns focus to the Study view button.
  - **Errors:** 0 console errors on the ordinary page.
- **Not tested:** Safari or iOS, a real screen reader, and how well the spoken audio lines up with the motion by ear.
- The existing implicit rewind on Play (after choosing a pose with narration on) is kept, as decided. Replay move is the explicit, bounded alternative.

## Batch 16 — read-only live checker, deploy exclusions and current docs (item 36)

### Change
- **`scripts/check-live.mjs` and `npm run check:live`:** read-only GET requests, with no cookies, credentials or account calls. It checks:
  - **Bytes:** every sitemap page, script and stylesheet, plus any named public files, against this checkout by SHA-256.
  - **Global headers:** the `vercel.json` headers, exactly, on the home page, `/styles.css`, `/favicon.svg` and `/favicon.ico`. Each sample must answer 200; a 404 or redirect carrying the same headers fails.
  - **Favicon headers:** the favicon-specific `Cache-Control`.
  - **`--csp`:** `--csp report-only` expects the report-only header instead and requires the enforcing one to be absent.
  - **Redirects:** each `vercel.json` redirect's status and destination.
  - **Private paths:** 404 for every `.vercelignore` entry (a real file inside each folder), `vercel.json` and every dot-file.
- **Input safety:** these are refused as usage errors (exit 2) before any request is made or any file hashed:
  - for `--base`: credentials, a path, query or fragment, plain http other than localhost, and protocol-relative values;
  - for named files: URLs, `//`, absolute paths, `..`, backslashes, `%`, `?` or `#`, dot-files, development paths, non-public file types, symlinks anywhere in the path, files outside the checkout and files over 25 MB;
  - more than 100 named files.
- **Resource bounds:**
  - a live body is read only up to the local file's size and abandoned beyond it;
  - header, redirect and private-path responses aren't read;
  - 8 requests at a time, 15 s each.
- **Options:** the ones docs/RELEASE.md already documents (`--base`, `--csp`, `--json`), with `--origin` as another name for `--base`.
- **`.vercelignore`:** adds `.gitattributes`, which production served, and `.gitignore`, explicit now although Vercel already skips it.
- **`SETUP.md`:**
  - the top describes the current source flags (`enabled`, `signupEnabled` and `googleEnabled` all true) and says production is verified with the checker;
  - the additive `supabase/*.sql` files are listed;
  - the generated-file drift checks are described;
  - "36 pages" becomes every page in `layout/pages.json`;
  - the lesson review-status location is corrected;
  - the CSP description matches `vercel.json`;
  - "Current restoration work" and "Restoring member accounts" are labelled historical reference; the headings are kept because RELEASE.md links to them. The dated owner sections are unchanged.
- **`docs/RELEASE.md` §8:** current state first (enforced in source, verified live with `npm run check:live -- --csp enforced`), then the 2026-11-15 report-only situation and switch procedure, labelled as history. No dashboard state is claimed.

### Tests (`tests/live-check.test.mjs`, 11)
- **Deploy exclusions:** every root dot-entry is in `.vercelignore` (this catches `.gitattributes`).
- **A matching deployment:** against the real preview server, every check passes, using GET only.
- **Tampering is reported:** changed bytes, a missing header, a wrong redirect status and a served dot-file each fail, and nothing else does.
- **Large responses and favicons:** an endless response is cut off early as larger; a wrong favicon `Cache-Control` fails; favicons get both the global and their own headers.
- **`--base`:** origin validation covers credentials, a path, query or fragment, plain http, other schemes and protocol-relative values.
- **Named files:** permitted public files are accepted; URLs, traversal, backslash and encoded traversal, dot-files and development paths are refused.
- **Symlinks:** a symlinked file or folder, including one leading outside the checkout, is refused, and nothing is fetched for a refused input. The test uses two new unique temporary directories and never touches any other file.
- **Non-200 samples:** a header sample answering 404 with the expected headers fails both its status and its headers, while the 200 samples still pass.
- **Command line:**
  - the CLI exits 0 against a matching deployment and 2 for each usage error;
  - the documented options parse;
  - an enforcing deployment fails a report-only expectation.
- **Docs:** every `npm run` script named in SETUP.md and docs/RELEASE.md exists.

### Known limits
- **First production run:** the checker hasn't run against production yet. Root runs `npm run check:live` from the deployed commit.
- **Named files under 25 MB:** a larger file is refused locally rather than compared.
- **Not corrected in this batch:** the comments in `supabase/preflight.sql` about the schools policy, and `supabase-setup.sql:222`, which points to a SETUP section that doesn't exist. These are SQL files, left for a later batch. The full SETUP rewrite plan is in `/private/tmp/tkdflow-setup-doc-plan.md`.

## Batch 17 — Community search by every word (item 37)

### Change (`js/pages/forum.js` only)
- **How it matches now:** every typed word must appear in the topic's title or body. Words are compared with the catalogue's existing `normalize()`, which ignores case, accents, spaces and punctuation, the same function the library search uses. Word order no longer matters.
- **Unchanged:**
  - category filtering;
  - the URL (`?q=` and `?category=`);
  - the 50-topic paging and the "loaded so far" wording;
  - focus handling;
  - the bundled guides shown when the feed is unavailable;
  - the "No topics match" message.
- **Not added:** ranking, fuzzy matching or server-side search.

### Observed on the real bundled guides (`data/forum.json`), before → after
| Query | Before | After |
|---|---|---|
| `pose link` | "What information makes a technique question useful?" | that guide, plus "How to study a difficult transition with TKDflow" (which says "pose-link") |
| `poselink` | none | the same two |
| `playback slow` | none | "How to study a difficult transition with TKDflow" (`slow playback` found it before and still does) |
| `packet information` | none | "A checklist for reading an event information packet" |
| `ÉVENT PACKET` | none | that checklist and "Keep rules discussions specific to the event" |
| `checklist venue` (title word plus body word) | none | "A checklist for reading an event information packet" |
| `checklist zzzz` | none | none ("No topics match") |
| `tournament first` | none (Codex also saw 0 results in production for `?q=tournament+first`) | "Which tournament organization should I look at first?" |

### Tests (`tests/community-focus.test.mjs`, +2, real `forum.js` with the real guides as the feed)
- hyphens and spacing, word order, case and accents, and words split across title and body;
- every word required, with the no-match message and summary;
- clearing the search shows every topic again;
- a `?q=` search applied from the URL, with categories still filtering.

With the previous substring search, both tests fail. The full suite passes 673/673 in the scratch copy.

### Known limits
- As in the library, normalized words are matched inside the joined text, so a word can match across a word boundary or inside a longer word ("poselink" matches "pose link").
- Search still covers only the topics loaded so far; the wording says so.
- **Browser review** (Codex: 34 independent targeted checks, plus native Chrome with the real Community page code and a synthetic feed):
  - **Search across pages:** `playback slow` gave 0 of 50, then 0 of 100, then 1 when all 138 were loaded.
  - **Real guides:** `pose link` and `poselink` each gave the 2 real guides; `ÉVENT PACKET` 2; `checklist venue` 1; `checklist zzzz` 0; `tournament first` 1.
  - **Categories:** Competitions 1, Forms 0, All 1, with focus kept on the category button.
  - **Clear:** 138 topics.
  - **Slow page:** typing "discussion learning" during a 2-second page kept focus in search at 100.
  - **Failed last page:** it kept 100 topics and the query. After the fixture recovered, Retry reached 130 unique topics, with the query preserved.
  - **Layout and errors:** no overflow at 320 px, and 0 errors on the ordinary path.
- **Not tested:** a real screen reader and Safari.

## Batch 18 — Clear confirmation and other tabs (item 38)

### Change (`js/pages/school-planner.js`)
- **Counts as editing:** `editing()` now also counts an open Clear confirmation. Another tab's save then shows the existing conflict notice instead of being adopted silently under it.
- **The confirmation closes when the list changes:** a new `dismissClear()` closes an open Clear confirmation whenever this tab's list changes:
  - every in-tab change through `commit()` (add, rename, move, remove, Undo, import);
  - **Load the other version**;
  - **Keep this tab's version**;
  - adopting another tab's save.

  A later Yes can therefore only clear the version whose count the visitor just saw. Focus moves to the Clear button only if it was inside the confirmation.
- **Root review fix:** with only the `editing()` change, Load the other version adopted the 3 levels but left the "Clear all 2 levels" confirmation open. Because the tab then knew the new saved value, that stale Yes could save an empty list. The dismissal closes this path.
- **Yes:** it now closes the confirmation before clearing, so focus still lands in the add-level field.
- **A Yes that arrives anyway:** if a stale Yes is pressed while the conflict is unresolved, `store.save()` returns a conflict ("List cleared. Not saved yet: choose which version to keep above."), and the other tab's list stays saved.
- **Not added:** automatic recovery, deletion or any new flow. No storage or quota change (item 39 stays backlog).

### Tests (`tests/school-planner.test.mjs`, +3 page tests on the real page and store)
- **Clear open for 2 levels, another tab saves a third:**
  - the conflict is shown and the confirmation is unchanged;
  - a stale Yes leaves White, Yellow and Black saved, with the "Not saved yet" status;
  - Load the other version shows all three.
- **After Load the other version:**
  - the old confirmation is closed and 3 levels are saved;
  - a fresh Clear says "Clear all 3 levels"; Cancel keeps all 3, and Yes clears.
- **In this tab:** an Add, and then a rename, each close an open confirmation, and a reopened one counts 3.
- **Old code:**
  - with no fix, the first test fails;
  - with only the `editing()` line, the second and third fail ("the confirmation for the old 2 levels is closed", "an add closes the confirmation").
- **Full suite:** 687/687.

### Known limits
- **Notice wording:** the conflict notice's existing sentence ("What you are typing is kept; choose which version to keep.") is reused unchanged, although here the visitor may have been confirming rather than typing.
- **Keep this tab's version:** after a stale Yes, choosing it still replaces the other version, as for any conflict; it's an explicit choice offered by the notice.
- **Browser review** (Codex: native Chrome, two real tabs on an isolated local port, synthetic QA levels only):
  - **Old code:** the bug reproduced. A's "Clear 2" confirmation stayed open after B's 3 levels were adopted, with no conflict.
  - **Fixed, stale Yes:** with A's confirmation for 3 open and B adding a 4th, A shows the conflict and still 3 levels. A stale Yes gives the "Not saved yet" warning, and B, reloaded, still has 4 stored.
  - **Fixed, Load other:** Load the other version gave a fresh 4. Then, with Clear open for 4 and B adding a 5th, Load the other version closed the confirmation, showed 5 and focused the list heading. A fresh Clear counted 5; Cancel kept 5 and focused Clear.
  - **Same tab:** an Add (6) closed an open confirmation; so did a rename.
  - **Normal Clear:** a fresh Clear for 6 saved 0, which persisted after B reloaded, and focus went to the add field.
  - **Errors:** 0 console errors.
- **Not tested:** a real screen reader and Safari.

## Batch 19 — school planner recovers from a failed save (item 39)

### Change (`js/lib/school-planner.js`, `js/pages/school-planner.js`)
- **Two different problems, now handled differently:**
  - **Unreadable storage** (the storage getter or a read throws) stays memory-only. Its notice now describes the latest changes rather than the whole list: "This browser isn't letting the page read or save its storage, so your latest changes are kept only on this page and are lost if you reload or leave. A list saved here earlier may come back if the browser allows storage again. Use Export to keep a copy."
  - **A failed write** (for example a full quota) gets its own `write-failed` state.
- **What happens after a failed write:**
  - the last successful save stays the known version (`knownRaw`/`knownRev` change only after a successful `setItem`);
  - the next explicit change, or **Keep this tab's version**, tries to save again;
  - a successful retry stores every current edit and the status adds "Your earlier unsaved changes are now saved too.";
  - continued failure keeps the warning on every change.
- **Honest notice:** "Your latest changes couldn't be saved in this browser (it may be out of space). They're still on this page, and the page tries again when you make your next change. If you reload or leave now, the list last saved here comes back without them. Use Export to keep a copy." The status after a failed change adds "Not saved in this browser: see the notice above."
- **Unsaved changes are tracked on their own:** a `dirty` flag records that this tab holds changes that aren't stored, whatever the reason: a failed write, unreadable storage or a conflict.
  - Any save or Keep sets it until that write succeeds.
  - Only a successful write, the initial load or adopting the stored version (Load the other version) clears it.
  - So a later read failure, for example Load failing to read and the storage becoming unreadable, can't make the page forget unsaved edits.
  - Read-blocked storage stays memory-only as before.
  - **Review fix (root, notice):** when Load the other version failed to read, the page didn't refresh the storage notice, so it kept promising a retry ("tries again…") although unreadable storage won't retry. A failed Load now refreshes the notice.
  - **Review fix (root):** the first version derived "unsaved" only from the `write-failed` state. A failed read afterwards changed the state to `unavailable` and lost that meaning, so a later storage event could have adopted another tab's list over the edits.
- **Other tabs:** while this tab holds unsaved changes, another tab's save is routed to the existing conflict flow ("…while your latest changes here weren't saved. They're kept on this page; choose which version to keep.") instead of being adopted silently. A later save in this tab still reports the conflict and never overwrites the other tab. **Load the other version** and **Keep this tab's version** work as before, and either clears the warning once a version is stored.
- **Unchanged:** the Clear protection from PR 42, import, export, blocked and corrupt storage.

### Tests (`tests/school-planner.test.mjs`, +5; the page harness gains a `faulty` storage mode whose writes throw a quota error on demand)
- **Store:**
  - one failed write, then a save stores all current edits, and the older list is untouched in between;
  - continued failure stays warned and retries every time; Keep also retries and reports failure;
  - unreadable storage stays memory-only.
- **Store and another tab:** another tab's save after a failed write is news; the next save is a conflict and doesn't overwrite; Load adopts and clears the warning.
- **Store, unsaved marking:**
  - starting blocked and empty claims no unsaved edits, and a change kept only in memory is unsaved;
  - after a failed write, a failed Load read and a save that can't read both keep the edits marked unsaved;
  - only adopting the stored version clears it.
- **Messages:**
  - the failed-write notice names the latest changes, the older list returning on reload, the retry and Export;
  - the unreadable-storage notice names the latest changes held only on this page and an earlier list possibly returning, with no retry promised;
  - neither claims the whole list disappears.
- **Real page:**
  - one failed add warns while the list keeps the change; the next add saves all three and says so; continued failure stays warned;
  - another tab's save after a failed add shows the conflict with the unsaved levels kept, a further add doesn't overwrite, and both Keep and Load work and clear the warning.
- **Real page, a failed write and then a failed read:**
  - Load failing to read refreshes the notice to the unreadable-storage message; then reads recovering and another tab saving again: the conflict is shown, the unsaved levels are kept, and the other tab isn't overwritten;
  - an add whose save can't read, then another tab saving: the conflict, not a silent adopt, and an explicit Load still adopts;
  - a tab with no changes still adopts another tab's save.
- **Updated:** the existing quota assertion now expects `write-failed` rather than `unavailable`.
- **Eight spot mutants, all caught:** a failed Load not refreshing the notice, "unsaved" derived only from `write-failed`, and Load not clearing the flag, plus:
  - a write failure made permanent (the old behaviour);
  - `knownRaw` updated before the write;
  - an external change adopted despite unsaved edits;
  - no status warning;
  - the old "lasts only until reload" message for failed writes.

### Known limits
- **Retry trigger:** the retry happens on the next explicit change or Keep, not on a timer.
- **Same-instant saves:** two tabs saving at exactly the same moment remain the documented `localStorage` limit.
- **Browser review** (Codex: 31 independent planner checks, plus native Chrome on an isolated storage-fault fixture with synthetic levels only; results saved as root's `browser-qa.json` for batch 19):
  - **One failed write:** 2 visible and 1 stored, then the next change persisted all 3.
  - **Continued failure:** 5 visible and 3 stored; after unblocking, Enter persisted all 6 and kept focus in the field.
  - **Another tab, Keep:** a save in another tab after a failed write kept the local edits and showed the conflict; an explicit Keep wrote this tab's version.
  - **Failed Load:** after a failed write, a failed Load read showed the updated unreadable-storage message. When reads recovered, another tab's update kept the unsaved draft; an explicit Load adopted the other version and cleared the warning.
  - **Initial blocked read:** 0 levels shown while an older 10 were still stored. One local edit plus a recovered external change protected the draft; an explicit Load adopted 11.
  - **Clear confirmation:** the PR 42 protection kept 11 while 12 were stored, and a normal Clear still worked.
  - **Layout and errors:** at 320 px the notice fits its 285 px width, with no horizontal overflow; 0 console errors and 0 Supabase calls.
- **Not tested:** a real screen reader and Safari.

## Batch 21 — header Log out (item 41)

### Change (`js/site.js`, `styles.css`)
- **The button:** in member mode the header shows **Log out** beside **My profile**, on every page, on desktop and in the mobile menu (the same `#nav-account` slot). Guest, accounts-off and under-13 modes are unchanged, with no button.
- **No account client until the click:**
  - `site.js` still imports only the storage helpers;
  - the account service and the existing bounded `logout()` (`js/lib/auth-flows.js`, local scope, the same helper Profile uses) are loaded with dynamic `import()` only inside the click path;
  - a page view never calls `getAccountService()`;
  - before starting, the click re-reads the age store: a tab now known to be under 13 re-renders the header and starts nothing.
- **Busy:** one attempt at a time; repeated clicks or key presses return without a second attempt. The button gets `aria-disabled="true"` and "Logging out…" and keeps keyboard focus.
- **Success:** only when a strict read proves that no stored session remains: signed out here, or already signed out (for example by another tab). Then it loads a fresh `/`.
  - **The strict read:** used only for this proof. It returns present, absent or unknown, and never writes. The navbar keeps its cheap `hasStoredSession` check unchanged.
  - **Unknown (storage unreadable):** counts as still signed in, both for the bounded helper's check and afterwards. The header shows "Couldn't confirm that you're logged out in this browser. Try again." and never navigates.
  - **Review fix (root):** the first version used `hasStoredSession`, which returns false on a read error, so blocked storage could have looked like a completed logout.
- **Stale attempts:** each attempt is numbered.
  - A Back/Forward restore, or an under-13 result recorded on the page, invalidates the attempt in flight.
  - After each await (loading the service, loading the helper, the sign-out answer), an outdated attempt stops without signing out, navigating, writing the status or unlocking a newer attempt.
  - The age is re-checked after the service loads.
  - **Boundary:** a sign-out request already sent can't be recalled; its late answer is ignored and doesn't touch the current header.
- **Failure:** this covers sign-out errors with the session remaining, a timeout (bounded by the helper), and an unavailable service.
  - A status next to the button: "Couldn't log out. Try again." (a click retries), or "Log out isn't available right now. Reload this page and try again." The account service keeps an unavailable result for the page, so only a reload can retry it.
  - The button is usable again, focus stays on it, and there's no navigation.
- **Not done:** global or other-device sign-out, and any wider storage clearing.
- **Other tabs and Back:**
  - another tab signing out during an attempt re-renders to guest links through the existing storage watcher, and focus moves to the first header link as before; the attempt then ends on `/`;
  - a page restored by Back/Forward resets any "Logging out…";
  - the token-refresh and Back/Forward focus guards are unchanged.

### Tests
- **New `tests/header-logout.test.mjs` (14):** the real `site.js` in the mini DOM, with `account-service.js` replaced in this test process only by a fake that re-exports the real storage helpers and counts `getAccountService()`; the real `logout()` runs against synthetic clients.
  - page views (member, guest, under-13) never start the client, and only members see the button;
  - success: busy state and focus, one service call, the session gone, then `/`;
  - failure keeps the session and the visitor here with a retryable message; a retry makes a new attempt;
  - a hanging client times out as a failure; an unavailable service says so;
  - double clicks give one attempt;
  - an under-13 result recorded before the click starts nothing;
  - another tab signing out mid-attempt;
  - Back/Forward reset;
  - Back/Forward while the service loads, then a second click: the old attempt never signs out, navigates or unlocks, and the newer one completes;
  - a restored page with no new click ignores the old attempt;
  - an under-13 result while the service loads stops before signing out;
  - a sign-out already sent before Back/Forward: its late failure doesn't unlock or report over the newer attempt;
  - no session left: it goes home rather than reporting a failure;
  - session reads blocked during the attempt, with either a failed or a successful sign-out answer: no navigation, the synthetic record still stored, and a retryable "couldn't confirm" message with focus kept.
- **Updated deliberately:**
  - `site-nav.test.mjs` and the age-nav scenario now list header **links** (anchors) separately from the new button, and assert that members see Log out while under-13 tabs see no button;
  - the `age-nav.test.mjs` string ban is replaced: still no `initAccountService|createClient|signOut|removeItem|.clear(|setItem` in `site.js`, no static import of the account client or logout, and the only references are the two lazy loaders in the Log out path. Behaviour is proven by the new tests.
- **Eleven spot mutants caught:** using the cheap `hasStoredSession` as proof (the review fix), and no check after the sign-out answer, no age re-check after the service loads, Back/Forward not invalidating, and a failure reported with no session left, plus the first six:
  - success without confirming the session is gone;
  - the client started on page view;
  - no one-attempt guard;
  - no Back/Forward reset;
  - no age re-check;
  - native `disabled`, which drops focus.
- **One redundant guard:** removing the check right after the service loads is still covered by the check after the helper loads.
- **Full suite on this branch:** 708/708 (`npm run check`).

### Known limits
- The failure status sits just below the header button on desktop (absolutely positioned) and full-width in the mobile menu.
- **Mobile menu (≤768 px):** the account buttons (My profile, Log out, Log in, Join free) are at least 44 px high. Codex had measured 40 px at 320 px.
- **Browser review** (Codex: native Chrome with a synthetic fixture and a fake account service, never the real owner account; Codex's targeted header tests passed 31/31 independently):
  - **Page view:** the real `about.html` made 0 account-service calls before the click, with 0 errors. A synthetic member saw Log out beside My profile.
  - **Mobile menu:** at 320 and 390 px there was no horizontal overflow. The buttons first measured 40 px; after the mobile `min-height: 44px` change they measured 44 px.
  - **769 px, member header:** it first overflowed (`scrollWidth` 771 once fonts settled, Log out's right edge at 771.38 against 769, about 800 before fonts loaded). After the CSS fix in the 769–900 px rule it fits once settled: `scrollWidth` 769, with Log out's right edge at 745. A fast viewport-resize loop briefly animates the padding but leaves no steady overflow.
  - **Wider desktops:** no overflow at 820, 900 and 1280 px.
  - **Keyboard:** a failure keeps focus, keeps the session and allows a retry. Success goes to a fresh home page. An unavailable service shows the honest "reload" message.
  - **Under 13:** a tab known to be under 13, with a fake session key, shows About accounts and makes 0 service calls.
  - **Not counted as error-free:** earlier forms and home page runs with a fake client showed expected fixture-only errors (an auth method the fake didn't implement).
- **Not tested:** a real screen reader and Safari.

## Batch 20 — no tool credits on public pages (item 40)

### Change
- **Lesson pages:** the `.voice-credit` paragraph is removed from all 23. No CSS rule used it.
- **Companions:** the generator's `VOICE` sentence is now "Instructions are the text of the lesson's spoken guidance.", and all 23 companions are regenerated. The generator's `--check` drift mode keeps them matching.
- **Narration manifests (`data/narration/*.json`):** `provider`, `voice` and `model` are removed. Nothing at runtime reads them. Audio sources, duration, chapters, cues and effects are byte-for-byte the same (each manifest loses exactly 3 lines).
- **Catalog:** `data/narration/catalog.json` moves to `docs/narration/catalog.json`, which is excluded from deployment. The tests and `scripts/assemble-narration.py` now read and write it there. The assembler no longer writes generation metadata into public manifests.
- **`js/animation/avatar.js`:** the comment says "the existing texture atlas" without the tool name.
- **Provenance kept:** `docs/narration/PROVENANCE.md` (development only) records the voice, models, effects, the texture record (`docs/animation-release-2026-11-16.md`) and the licence basis.
- **Unchanged:**
  - all 74 media files (narration, effects, animation, form images): SHA-256 checked before and after;
  - vendor code and its required notices;
  - Git history;
  - photo and binary metadata.

### Tests
- **New `site.test.mjs` guard:**
  - every deployable text file (not a dot-file, not excluded by `.vercelignore`, not vendor) is scanned for ElevenLabs, `eleven_*` model ids, Nano Banana, "stock voice", text-to-speech, "voice was generated", "generated with" and `voice-credit`;
  - the catalog is not deployed, and provenance remains in docs;
  - the companion generator can't add the credit back.
- **`narration.test.mjs`:** public manifests must have no `provider`/`voice`/`model`; the catalog is read from docs, and audio hashes are still checked.
- **`technique-accuracy.test.mjs`:** reads the catalog from docs.
- **Full suite on this branch:** 709/709 (`npm run check`).

### Licence basis
- **ElevenLabs' help centre** (read 18 November 2026): audio generated during a subscription keeps a commercial licence, while "audio generated outside of a subscription will always require attribution".
- **The owner confirmed on 18 November 2026** that the account was on a paid subscription when the audio was generated, and still is. This unblocked the batch.
- **No independent check:** one read-only subscription API check returned HTTP 500, a retry by root timed out, and a narrow invoice search returned nothing. So the docs record the owner's statement and don't claim billing proof. The full note is in `docs/narration/PROVENANCE.md`, which isn't deployed.

### Known limits
- **Review** (Codex: 30 targeted narration and site tests; native in-app browser on a local build):
  - **Data:** all 23 runtime narration objects are identical to `HEAD` once the 3 descriptive fields are removed, and the moved catalog is byte-identical.
  - **Taegeuk Il Jang companion:** 20 poses, its sources, the neutral instruction line, no tool credit, 0 errors.
  - **Taegeuk Il Jang lesson:** the voice and effects controls are available, and there's no `.voice-credit`.
  - **Playback:** Play brought both media to ready state 4 and playing. Time went from 0.18 s to 8.44 s, then both paused, the caption updated, and there were 0 console errors.
  - **Media:** no audio bytes changed, and no API generation happened.
- **Not tested:** a real screen reader and Safari.

## Batch 22 — compare two forms (item 42)

### Change
- **New `/compare.html`** (in `layout/pages.json` and the sitemap, `data-page="forms"`), with `js/pages/compare.js`, `js/lib/form-compare.js` and `css/compare.css`.
- **Choosing forms:** two labelled selects, grouped by style, plus Swap and **Copy comparison link**. If copying fails, a selectable, focused field shows the address.
- **The address:** the pair lives in it (`?a=<id>&b=<id>`), so it can be shared.
  - Unknown, overlong or repeated values and the same form twice are reported in plain words, and the address is rewritten to what is shown, without adding a history entry.
  - A choice adds a history entry, and Back restores the pair.
  - The selects are never rebuilt, so focus stays on them.
- **Each card:**
  - the approved thumbnail and its alt text, name, Korean name and meaning;
  - the form's existing catalogue description;
  - style, series, **Typical belt / level** (the existing `beltLabel`, such as "Yellow Belt", "10th Gup" or a black-belt rank, plus "(typical)"; no derived mapping), **Reference counts** and **Study poses**;
  - **Review fix (root):** the label was "Typical belt colour", which was wrong for entries such as Chon-Ji's "10th Gup" or black-belt ranks.
  - links to the lesson, the read-and-print companion and the library entry.
- **Not shown:** difficulty (not comparable across styles) and review status, at the owner's direction.
- **Shared line:** a neutral one appears only when both forms share a series or style ("Both are in the …"). There's no ranking or equivalence.
- **Counts note:** one line explains that study poses are the lesson's own steps (including the ready and return positions) while reference counts follow the form's reference, so the numbers differ. It links to Start here, "How lessons count poses" (`#sh-reading`). It's hidden when the counts file isn't available.
- **Copy results:** each copy is numbered. A copy that finishes after a newer copy, or after a different pair is chosen or restored by Back, shows no stale success or fallback and doesn't move focus.
- **School note:** "Belt colours and order vary by style and school; these are typical placements, not equivalents", linking to Start here and My school's forms.
- **Counts:** `data/form-facts.json` (study poses and reference counts) is generated by `scripts/build-companions.mjs` from the same lesson data as the companions, and kept current by its `--check` drift mode. Without it, the cards show the catalogue facts only.
- **Where it's linked:** a Forms library hero line, a Start here "Choose a form" item and a Community resource post (kind "Study guide"). The header is unchanged, and there's no per-card compare link for now.

### Tests (`tests/compare.test.mjs`, 11)
- **Address parsing:** valid pairs; the same form twice; a lone second form; unknown, traversal, case and overlong values; repeated parameters; extra parameters; canonical form.
- **Counts:** the generated counts equal what each published companion states (all 23); shape checks.
- **Card facts:** the facts and their order (no difficulty or review rows); catalogue-only facts without the counts; neutral shared lines only within a series or style.
- **Real page:**
  - a shared address shows the right facts, thumbnail, links (all existing files) and note;
  - choosing and swapping update the address with focus kept, and Back restores;
  - mistyped addresses are reported and rewritten;
  - copy success and the selectable fallback;
  - a missing counts file is tolerated;
  - each card's description, and the counts note with its link (hidden without counts);
  - with a deferred clipboard: a success or failure after the pair changes shows nothing and keeps focus on the select, and an older failing copy after a newer successful one leaves the newer result.
- **Discoverability:** library, Start here, Community and the sitemap link to it; the header doesn't.
- **Five spot mutants caught:** no stale-copy guard, plus:
  - no address rewrite;
  - difficulty shown;
  - no copy fallback;
  - the same form shown twice.

  One was equivalent: rebuilding the options inside the same select keeps focus.
- **Full suite on this branch:** 720/720 (`npm run check`).

### Known limits
- **Browser review** (Codex: native Chrome with a fake clipboard; the real clipboard was untouched):
  - **Passed:** the address pair, the selects, Swap and Back; unknown and duplicate values rewritten to the canonical address; a fake copy succeeding, and a denied copy showing the selected, focused address; a delayed old copy after a pair change ignored.
  - **Layout:** 320, 390, 820 and 1280 px with no overflow, 44 px tool controls, thumbnails loaded, 0 errors.
  - **Review fix (layout):** at 1280×1000 the full-size hero and full-width thumbnails pushed almost every fact below the fold, with only "Style" starting at about 980 px.
    - This page now has its own compact hero (28/24 px padding, a smaller heading). Other pages' heroes are unchanged.
    - Desktop thumbnails are 190 px high with the whole figure visible (`object-fit: contain`); phones keep the natural 16:9 ratio. The approved art is unchanged.
    - **Re-measured by Codex:**
      - at 1280×900 the hero is 193.5 px, the thumbnails 190 px, all facts end at 869 px and the links sit near 915 px (before, only "Style" began near 980 px);
      - at 320 px there's no overflow, the thumbnails keep their natural 16:9 ratio, and the four tool controls are 44 px;
      - Codex independently ran all 11 comparison tests, which passed.
- **Not tested:** a real screen reader and Safari.

## Batch 23 — search and shareable filters for learning resources (item 43)

### Change (`community.html`, `js/pages/community.js` resources part only, new `js/lib/community-resources.js`)
- **Search:** a "Search learning resources" field. Every typed word must appear in a resource's title, body, kind or tags, compared with the catalogue's `normalize()`, as in the library and discussions searches.
- **Category in the address:** `?view=resources&category=<slug>` (for example `forms-curriculum`), with the search in `&q=`.
  - A category click adds a history entry, typing replaces it, and Back/Forward restore both.
  - An unknown category in a shared link shows everything and says so. With a search active it says all categories are searched.
- **Typing before the data arrives:** only the address changes. The first render, with every category and its count, waits until the resources have loaded, and the typed search, focus and address are kept.
  - **Review fix (root):** an early render had built an All-only category list that never got rebuilt.
- **Buttons:** the category buttons are built once and then updated in place, with `aria-pressed` and counts that follow the search, so focus stays on them.
- **Summary:** "3 of 10 resources in Competitions match "guide"."; the plain count with no filter.
- **Clearing:** an empty state for searches with no match. **Show all resources** clears both filters and returns focus to the search field.
- **Unchanged:**
  - the discussions view: `forum.js` still handles it, and the resources code fetches and listens only in the resources view;
  - the public, stateless guide read and the age rules;
  - the card markup.
- **Not added:** a copy button for now; the address is shareable.

### Tests (`tests/community-resources.test.mjs`, 9, real `community.js` on the real `community.html` and `data/community.json`)
- slugs, address state (unknown category, long search clipped) and the all-word search on the real posts;
- the default view with counts;
- a category click: the address, the same button keeping focus, `aria-pressed`, and Back restoring category and search;
- typing: the address, matching titles, the summary and counts;
- no match, then clearing;
- an unknown category, with and without a search;
- typing while the data fetch is held back: the address updates, no partial category list is built, and on arrival every category appears with search-aware counts, the search text and focus kept;
- the discussions view: no resources fetch, and typing does nothing there.
- **Seven spot mutants caught:** rendering before the data arrives, plus:
  - buttons rebuilt (focus lost);
  - no address update;
  - no Back restore;
  - search ignoring kind and tags;
  - any word instead of every word;
  - Clear not returning focus.
- **Full suite on this branch:** 729/729 (`npm run check`).

### Known limits
- **Browser review** (Codex, native Chrome, synthetic local data):
  - **Typing while the data was held back:** "print read" updated the address and built no partial category buttons. After release, all 5 category buttons showed the right search counts, the field kept its text and focus, and there was one companion result.
  - **Passed:** the category filter, the empty state, keyboard Enter and focus, Back/Forward, and Clear (back to 10 resources, focus in search); 0 errors.
  - **Review fix (field):** `#resources-q` was a tiny unstyled 185.5×23.5 px input on desktop. It now reuses the site's `search-bar` (search icon, full available width, the existing focus ring), with a scoped minimum height of 44 px.
  - **Review fix (grammar):** the summary said "1 of 10 resources match…"; it now says "1 of 10 resources matches…" when one is shown.
  - **Review fix (phone order, real public page):** at 390 px the three discussion-guide cards above the resources grew to 873 px, so `#resources-q` sat at y=1623, nearly two screens down, even for a shared filtered link.
    - The guide section ("A good place to start", now headed **Discussion guides**) moved below the resources, filters and list in the resources pane. Its IDs, public guide reading and links are unchanged, and so is the discussions pane.
    - The search wrapper measured 46 px but the input itself 34 px, so `#resources-q` now has a scoped 44 px minimum height too.
    - **Re-measured by Codex:**
      - at 390 px with the page at the top, the search input is at y=709, 44 px high and 308 px wide (it was at y=1623), and the discussion guides are below the resource feed;
      - at 320, 390, 820 and 1280 px the input is 44 px, full available width, with no horizontal overflow;
      - an unknown category with `q=print` says all categories are searched and "3 of 10 resources match";
      - "print read" gives one companion with the singular "matches";
      - 0 console errors;
      - Codex independently ran the 9 resource tests, which passed.
- **Not tested:** a real screen reader and Safari.

## Batch 24 — 2027 ATU National Championships, dates TBA (item 44)

### Change (`data/competitions.json` only)
- **New listing:** `atu-atu-national-championships-2027`.
  - **Dates:** `dateStatus: "tba"`, with `start`/`end` null and year 2027.
  - **Place:** Duluth, GA, United States, on `America/New_York` time, marked `timezoneEstimated` because it comes from the location, as for 2026.
  - **Classification:** national, Championship, `major: true`, scheduled.
  - **Source:** the official homepage as both `source` and `eventUrl`, `lastChecked` 2026-11-18.
  - **`eventTypes: []`:** the page lists competition events, but alongside 2026 schedule links, so none are claimed.
  - **Notes:** the 2027 edition is announced at the Gas South Convention Center, and its dates are pending confirmation because the official pages disagree (May 28–29 versus May 27, with the schedule still showing 2026).
- **2026 record:** its dates are unchanged. Its stale sentence "No official 2027 edition/date announcement was located." is replaced with "The 2027 edition is listed separately."
- **Coverage note:** "441 listings…". `lastReviewed` stays 2026-11-16; only this record was rechecked.
- **Calendar export:** none for this listing. `canExportEvent` already requires confirmed dates.

### Tests (`tests/events.test.mjs`, +2)
- **The new listing:**
  - it passes the record rules, has TBA dates and is "announced";
  - it can't be exported to a calendar;
  - the source host is official;
  - the notes name both conflicting dates and "pending confirmation", and no event types are claimed;
  - it's found under ATU 2027, Dates TBA, a "duluth ATU" search and the major filter, but not under May 2027.
- **The 2026 record:** dates unchanged, and the stale sentence is gone.
- **Coverage note:** its count equals the number of listings, a consistency check rather than a fixed snapshot.
- **Full suite on this branch:** 731/731 (`npm run check`); the coverage count matches the 441 listings.

### Known limits
- The dates will need updating once ATU's pages agree. Root verified that the existing weekly events review (Sundays, 19:00 Eastern) is active and keeps TBA announcements and source conflicts under review, so no new automation or updater code was added.
- **Browser review** (Codex, the local events page on this branch):
  - **Filtered by ATU, 2027, major and all statuses:** exactly one ATU National Championships card. It shows MAJOR EVENT, Duluth, 2027 dates TBA, the source-conflict note and "Checked Nov 18", and links to the official `https://www.joinatu.com/`.
  - **No calendar export:** no buttons, download or calendar link on the card.
  - 0 console errors.
  - Codex independently ran the events tests, which passed 20/20.
- **Not tested:** a real screen reader and Safari.

## Batch 25 — first-tournament checklist recovers from failed saves (item 45)

### Change (`js/lib/tournament-guide.js`, `js/pages/first-tournament.js`)
- **States:**
  - `ok`;
  - `unavailable`: storage can't be read or used right now; the next tick tries again;
  - `write-failed`: the last save failed; the next tick tries again;
  - `corrupt`: the saved data couldn't be read when the page loaded, so the checklist started empty;
  - `damaged`: the saved data became unreadable after the page loaded. This tab keeps showing its ticks, with its own notice ("…became unreadable, so your latest tick wasn't saved. Your ticks are still shown here; ticking or unticking an item replaces the unreadable data.");
  - `unsaved`: another tab's readable save was adopted, but some ticks here still aren't stored ("Some of your latest ticks aren't saved in this browser yet…"). No cause is guessed.
  - In `corrupt` and `damaged`, unreadable data is replaced only by the visitor's next tick, after the notice has said so.
- **Unsaved views:** views changed here but not yet stored are tracked. A successful save stores all of them and clears the warning.
- **Merge on write:** each save re-reads what's stored and writes back only the views this tab changed, so another tab's ticks for **other** views are kept. For the **same** view the latest save wins; this isn't described as keeping every change.
- **Unreadable data:**
  - data that became unreadable after the page loaded is never overwritten unannounced: the save is skipped and the notice changes to the unreadable message;
  - the next tick replaces it, writing every view this tab knows.
- **Another tab's update:** a `storage` event adopts the other tab's views but keeps this tab's unsaved ones. Unreadable updates are ignored. (`localStorage.clear()` elsewhere is treated as an empty update.)
  - When readable data returns with nothing unsaved here, the warning clears to the normal notice. With unsaved ticks here it becomes `unsaved`, or stays `write-failed` if the last write failed.
  - **Review fix (root):** the first version kept a stale "unreadable" or "unavailable" warning after recovery, and used the "started empty" wording for data damaged after load.
- **Best effort:** saving re-reads, merges and writes, so a **different** view already stored by another tab is kept. Two truly simultaneous saves can still end with whichever was written last. No locking is added.
- **Honest notices:**
  - **Failed write:** "Your latest ticks couldn't be saved in this browser (it may be out of space). They're still shown here, and the page tries again when you tick or untick an item. If you reload or leave now, the ticks last saved here come back without them."
  - **Unavailable storage:** names the latest ticks kept only on this page, and earlier saved ticks possibly coming back.
- **Unchanged:** the Reset confirmation, which still clears only the current view and doesn't promise to keep other changes made to that view elsewhere.

### Tests (`tests/first-tournament.test.mjs`, +8; two existing assertions updated to the new meaning)
- **Recovery:** one failed save, then a tick stores every unsaved view, with the older saved ticks untouched in between; a failed read while saving is retried.
- **Two stale tabs:** both keep their different views, and the latest save wins for the same view.
- **Another tab's update:** adopted for saved views, kept back for unsaved ones; unreadable updates are ignored.
- **Data damaged after load:** left as it is, with the `damaged` notice (not "started empty"); the next tick replaces it with every known view.
- **Recovery:** readable data coming back clears the warning (clean), or reports `unsaved` while keeping the unsaved view (dirty); the next tick then stores everything.
- **Real page, both recovery cases:**
  - unreadable at load, then another tab's readable save: the warning clears and the other tab's tick shows;
  - ok, damaged, a refused tick, then another tab's readable save: the `unsaved` notice and the tick kept, and the next tick stores all.
- **Real `first-tournament.js` page with injected write faults:** the honest notice after a failed tick; the next tick saves both; another tab's update keeps this tab's unsaved ticks.
- **Six spot mutants caught:** no warning recovery, plus:
  - a permanent failure;
  - no merge;
  - another tab replacing unsaved views;
  - unreadable data overwritten unannounced;
  - unsaved views forgotten after a failure.
- **Found while testing:** replacing unreadable data with only the unsaved views would have dropped earlier saved views. It now writes every view this tab knows.
- **Full suite on this branch:** 739/739 (`npm run check`).

### Known limits
- **Simultaneous saves:** two truly simultaneous saves can still end with whichever was written last; there's no locking.
- **Browser review** (Codex, native Chrome, two tabs on a local storage-fault fixture; screenshot and JSON in Codex's batch-25 notes):
  - **A failed write**, then the next tick stores both ticks.
  - **Separate views** (AAU forms and USAT sparring) keep both tabs' contexts.
  - **Damaged data** isn't overwritten by the first tick.
  - **Another tab's readable save while AAU ticks were unsaved:** the unsaved ticks are kept, the notice says they're unsaved, and the next tick stores everything.
  - **A blocked read**, then storage allowed: the next tick recovers.
  - **The same view in two tabs:** the latest save updates the other tab.
  - 0 app errors in both tabs.
  - Codex independently ran `tests/first-tournament.test.mjs`, which passed 20/20.
- **Not tested:** a physical phone, Safari and a screen reader.

## Batch 31 — Log out is reported only when it's proven (item 52)

### Change
- **One strict, SDK-free proof** (`js/lib/account-service.js`):
  - `storedSessionState()` returns `present`, `absent`, or `unknown` when the stored session can't be read (no key, no storage, a throwing getter). It only reads.
  - `logoutVerdict(state, kind)` counts a Log out as done only on `absent`.
  - `LOGOUT_MESSAGES` holds the shared wording:
    - "Couldn’t confirm that you’re logged out in this browser. Try again."
    - "Log out isn’t available right now. Reload this page and try again."
    - "Couldn’t log out. Try again."
  - The navbar's cheap `hasStoredSession()` is unchanged.
- **Header** (`js/site.js`): it now uses the shared helper and verdict instead of its private copy. Its behaviour and messages are unchanged; batch 21's tests pass as they were.
- **Profile** (`js/pages/profile.js`):
  - **Log out loads the home page only when the stored session is confirmed absent.** Otherwise the page stays, with the header's wording.
  - **The identity guard** (root review correction): the attempt keeps the page's `SessionGuard` token (user and generation). Its answer is used only if the identity is unchanged, or changed exactly once, to signed out (the expected effect of this sign-out).
    - After any other change it is dropped silently, with no redirect and no message, and the auth listener's state stands. Examples: signed out then back in as the same account; another account; another account then signed out.
    - This protects the page and its redirect from a stale answer. It can't recall a sign-out request the SDK has already started.
  - **The age guard:** an under-13 result recorded in this tab meanwhile shows the public route, with no redirect.
  - **After the page's session ends** (this tab or another), private fields are hidden at once, as before. The notice says only what the stored state confirms:
    - **absent:** "You have been signed out";
    - **a stored copy remains:** "You’re signed out on this page. This browser may still keep your sign-in. Reload this page to check.";
    - **unknown:** "You’re signed out on this page. Couldn’t confirm that you’re logged out in this browser. Reload this page to check."
  - **The listener's age guard:** in an under-13 tab it shows the public route, never an account state.
  - **The held-account paths:** their background sign-outs use the strict proof too. Nothing visible changes.
- **Password recovery** (`js/pages/auth.js`): "signed out" now needs the strict proof. Otherwise it says "Password updated, but we couldn’t confirm that you’re logged out in this browser. Sign in with your new password."
- **Never:**
  - page code removing a stored key;
  - a global sign-out;
  - an automatic retry.
  - Only the SDK's local `signOut` is used.
- **Unchanged:**
  - the auth page's under-13 background sign-out (`becomeIneligible`), whose result isn't shown;
  - every other auth flow.
- **Test helper:** `tests/helpers/mini-dom.mjs` gains `after()`, which the profile's school picker uses.

### Tests (`tests/profile-logout.test.mjs`, new, 11)
- **The proof itself:** present, absent, and unknown for a throwing getter, no storage or a bad config, with no writes. The verdict never treats unknown as signed out.
- **The real `profile.js` on the real `profile.html`** (a fake client through the same module-substitution pattern as the header tests; synthetic session text, no network):
  - **Success:** a redirect to `/`; only `scope: 'local'`; no key removed by page code.
  - **Failure:** it stays, with "Couldn’t log out. Try again.", and the profile is still shown.
  - **Unreadable storage:** no redirect; private fields hidden; "You’re signed out on this page" with the unknown text; never "You have been signed out".
  - **A stored copy left behind:** no redirect; the "may still keep" text.
  - **Another tab's sign-out:** "You have been signed out" only when the stored copy is gone.
  - **Guards** (a deferred sign-out):
    - **This page's own sign-out seen by the listener before the answer:** private fields hidden at once, then the home page loads.
    - **Signed out and back in as the same account:** no redirect, no message, and the profile is shown again.
    - **Another account, and another account then signed out:** no redirect and no message.
    - **An under-13 result during the attempt:** no redirect, and the public route.
- **Source and unit guards:**
  - the header, profile and recovery all use the strict proof;
  - no private copy of the proof remains;
  - the profile no longer uses `hasStoredSession`;
  - none of the three removes keys or signs out globally;
  - `updatePassword` reports `signedOut` only when absence is proven.
- **Twelve spot mutants caught:**
  - redirecting on unknown;
  - the listener always saying "signed out";
  - the previous id-only guard (caught by same-account re-login and another account then signed out);
  - accepting any change to signed out;
  - accepting only an unchanged identity (the page's own sign-out then fails);
  - no identity check;
  - no age guard in Log out;
  - no age guard in the listener;
  - unreadable storage counted as absent;
  - the verdict trusting unknown;
  - the header redirecting without proof;
  - recovery back on the cheap check.
- **Full suite on this branch:** 750/750 (`npm run check`), and `git diff --check` is clean.

### Known limits
- **Before the change (Codex):** in native Chrome, the synthetic fixture reproduced both issues, with 0 errors:
  - with a stored copy kept, the page said "You have been signed out";
  - with storage reads blocked, Log out redirected to `/`.
- **After the change** (Codex, native Chrome, the same synthetic fixture on port 9012, no live account; `browser-qa.json` and a screenshot in Codex's batch-31 notes):
  - **Blocked storage:** Log out stays on the page; the profile hides its fields and says it couldn't confirm the sign-out.
  - **An SDK sign-out failure:** it stays; the profile fields stay, with "Couldn’t log out. Try again."
  - **A sign-out event with the stored copy kept:** the fields are hidden, and the notice says this browser may still keep the sign-in.
  - **The page's own SDK sign-out with the stored copy left behind (remove-fails):** the same honest notice, and no redirect.
  - **A confirmed sign-out:** a redirect to `/`.
  - 0 console errors.
  - Codex independently ran `tests/profile-logout.test.mjs` and `tests/header-logout.test.mjs`, which passed 25/25, including the generation cases.
- **Not tested:** a physical phone, Safari and a screen reader.

## Batch 26 — Community Refresh recovery and an honest submissions limit (items 46, 47)

### Change
- **`js/lib/account-service.js`:** the shared start-up now comes from a small `createServiceCache(start)`.
  - `getAccountService()` is unchanged in behaviour.
  - The new `retryAccountService()` restarts **only** an attempt that has finished as `unavailable`. An attempt in progress, a ready client or switched-off accounts are returned unchanged, so a healthy client is never created twice, and simultaneous retries share one attempt.
- **Community** (`js/lib/community-connection.js`, `js/pages/forum.js`): after an unavailable start-up, the next start (**Refresh discussions**) uses the retry. The notice now says "…could not be connected. Use Refresh discussions to try again." Under-13 public reading still never calls either.
- **Your submissions** (`js/lib/discussions.js`, `js/pages/forum.js`): each list requests 31 and shows at most 30.
  - A line appears only for the list actually cut short: "Showing your 30 most recent unpublished topics.", "…replies.", or both.
  - Newest-first order and the reply parent links are unchanged.
- **Not changed:** the database.

### Tests
- **New `tests/account-retry.test.mjs` (2):**
  - an unavailable result is retried once, the retry is shared and becomes the cached result;
  - ready, disabled and in-progress attempts are never restarted.
- **`tests/community-focus.test.mjs` (+2, real `forum.js`):**
  - an unavailable start-up, then Refresh, retries once and loads the member feed; a healthy service is reused;
  - submissions with 31+2, 2+31, 31+31 and 30+30 items: the right line, or none, and the right number of cards.
- **Test fakes:** the two test-only account-service fakes now export `retryAccountService`.
- **Spot mutants:**
  - **Caught (three):** retry restarting a ready client; Refresh never retrying; both lists claimed when one is cut.
  - **Equivalent (one):** a guard against a stale attempt's result, which can't happen because only settled attempts are replaced. It's kept as defence.
- **Full suite on this branch:** 754/754 (`npm run check`).
- **Rebase note:** batch 23's committed `css/preview.css` had gained lines after `.forum-more`, so this branch's copy of the patch appends the same `.submissions-limit` rule after them; nothing else changed. It applied unchanged on top of batch 31.

### Known limits
- **Browser review** (Codex, native Chrome, synthetic fake-service fixture on port 9015; JSON and a screenshot in Codex's batch-26 notes):
  - **Refresh recovery:**
    - The start-up is unavailable: attempt 1.
    - Making the fake service healthy doesn't retry by itself.
    - Refresh makes attempt 2, which recovers the feed and the private controls.
    - A later Refresh stays at 2 attempts, because the healthy client is reused.
  - **Submissions limit:**
    - 31 topics and 2 replies give 32 cards and the topics-only notice.
    - 2 topics and 31 replies give 32 cards and the replies-only notice.
    - 31 and 31 give 60 cards and the notice for both.
    - 30 and 30 give 60 cards and no notice.
  - **Phone width:** no overflow at 390 px.
  - **Under 13:**
    - a simulated cached return hides the private controls;
    - a reload in a known under-13 tab makes zero account-service attempts.
  - 0 app errors.
  - Codex independently ran `tests/account-retry.test.mjs` and `tests/community-focus.test.mjs`, which passed 25/25.
- **Not tested:** a physical phone, Safari and a screen reader.
- **Not wired to the retry yet:** the header Log out and the learning service.

## Batch 27 — keep unsent replies while switching topics (item 48)

### Change (`js/pages/forum.js` only)
- **Page memory only:** a map keyed by account and topic holds unsent reply text. It's never written to browser storage or sent anywhere, so it doesn't survive a reload or a closed page.
  - It's saved on each input in the reply field.
  - It's restored when the same account opens the same topic again, including by Back/Forward, with the note "Your unsent reply is kept while this page stays open."
  - The consent checkbox is never restored, so the visitor confirms again before sending.
- **Typing while a submission is sending** (root review fix): the fields stay editable while the request is in flight, and the old success path reset the whole form, erasing anything typed meanwhile.
  - The page now keeps the values that were sent. On a successful response for the current account, it clears only the fields that still equal what was sent.
  - Newer text stays where it is, with its caret and focus, and stays in the reply draft map. A new topic's category stays with its unsent text.
  - The consent box is always cleared.
  - The message then says: "Your earlier version was submitted for moderation. What you typed while it was sending is still here and has not been sent." An unchanged success shows the usual "Submitted for moderation…".
  - The same rule covers the new-topic composer (title, body, category). No topic drafts are stored.
  - **Topic switched while sending:** for a reply, the form now on the page for that topic is the one checked, so a copy restored from the draft is cleared once that exact text is saved. A reply's draft is removed only if it still equals the sent text.
  - **Another topic open when the answer arrives** (root review fix): the message names the discussion instead of saying "still here".
    - With text typed while sending: "Your reply to “…” was submitted for moderation. What you typed while it was sending is kept as an unsent reply for that discussion."
    - With nothing new: "Your reply to “…” was submitted for moderation. Your username will appear with the text after a moderator approves it."
    - The open topic's field is untouched, and the newer text comes back when that discussion is reopened.
  - **Account changed while sending:** the existing guard means a late response changes nothing.
- **One submission at a time per account and target** (root review; reproduced first): during a slow reply, switching topics and back rebuilt that topic's form, restored the sent text, and left Submit enabled. A second submit sent a second request (the harness counted 2).
  - Now a form rebuilt for the same account and topic while its earlier submission is in flight stays locked: Submit is disabled, with "Your earlier submission is still sending.", and a submit attempt sends nothing.
  - When the earlier request settles, success or failure, the form now on the page is unlocked. On success the copy of what was saved is cleared; on failure the text is kept.
  - Other topics' forms and drafts aren't affected. The same lock covers the new-topic composer if it's rebuilt while a topic is sending.
  - **Cross-account correction (root review):** when an earlier request settles, it always releases its own lock, even if stale. The forms on the page then show the **current** account's state for that target.
    - A late answer for account A can't unlock account B's pending reply to the same topic.
    - After signing out and back in as A while A's old reply is sending, the new form stays locked until it settles, then unlocks without bringing the old text back or showing a message.
  - **Limit:** this is page-level only; nothing stops two tabs from each sending once.
- **Cleared:**
  - that topic's draft once its exact text is saved;
  - every draft whenever private state is cleared: sign-in, sign-out (even back into the same account), an account switch, or switching to public reading.
- **Kept:** a failed send keeps the draft.
- **Unchanged:** the server and public mode (which has no composer).

### Tests (`tests/community-focus.test.mjs`, +11, real `forum.js`, synthetic accounts)
- **Switching:** type in topic A; topic B shows nothing; back in A the text returns with consent unchecked and the note shown; Back/Forward keep it; no draft is written to browser storage.
- **Sending and accounts:** a failed send keeps the draft, a successful send clears it, and another account never sees it.
- **Same account:** signing out and back in as the same account clears drafts.
- **Typing while sending** (deferred submission RPC in the harness):
  - **Reply edited while sending:** after success the newer text, focus and caret stay; consent is cleared; the "earlier version" message shows. After switching topics and back, the newer text is restored as a draft.
  - **Reply unchanged while sending:** the field, the draft and the note are cleared, with the usual message.
  - **Reply sent, then topics switched:** the restored copy is cleared on success; another topic's draft is untouched.
  - **New topic:** a body edited while sending stays, with its category, while the sent title is cleared; an unchanged one returns every field to its default.
  - **An account change while sending:** no success message, and the new account sees no draft.
  - **A form rebuilt while its reply is sending** (success and failure): it's locked with the note; a submit attempt makes no second request (1 counted); it unlocks when the reply settles; the text is cleared on success and kept on failure; another topic's draft is kept.
  - **Two accounts, two pending replies to one topic** (separate deferred answers): A's late answer leaves B's form busy, with no message and no duplicate request; B's own answer releases it.
  - **Signed out and back in as the same account while sending:** locked until it settles, then released; the old text never returns.
  - **Another topic opened before the answer:** the discussion is named; the open topic's text is untouched; the newer text is restored on reopening; an unchanged send keeps nothing.
- **`tests/community-public.test.mjs`:** two source guards that pin the gated reply composer now name the new `withReplyDraft(composer(…))` expression. It's still gated by `controls().composer`.
- **Spot mutants:**
  - **Caught (twenty):**
    - no clear on an auth change (by the same-account test);
    - the draft kept after a successful send;
    - no restore;
    - clearing every field unconditionally on success;
    - deleting the draft unconditionally;
    - checking only the submitted form;
    - keeping consent;
    - resetting the category despite newer text;
    - no account guard on the response;
    - always showing the usual message;
    - treating the topic as always open;
    - clearing through another topic's form;
    - no in-flight check on submit;
    - a rebuilt form left unlocked;
    - a rebuilt form never unlocked;
    - one lock for every topic;
    - a lock never released;
    - an unconditional unlock (the previous version);
    - a stale lock not released;
    - only the submitted form updated.
  - **Equivalent (one):** keying drafts by account is covered by clearing on every auth change, and is kept as defence.
- **Full suite on this branch (with batch 30):** 773/773 (`npm run check`).

### Known limits
- **Browser review** (Codex, native Chrome, synthetic fixture on port 9015, no remote calls; JSON and a screenshot in Codex's batch-27-30 notes):
  - **Drafts:** a per-topic draft is restored with consent unchecked; a failed send keeps the body.
  - **Typing during a slow successful reply:** the newer text stays and consent is cleared.
  - **A reply form reopened while its reply is pending:** it's locked, and a failure unlocks it.
  - **A successful reply after moving to another topic:** the message names the original topic, and the current topic's draft is left alone.
  - **An unchanged success:** the draft is cleared.
  - **Two accounts:** A's late answer leaves B's pending reply to the same topic locked, with no stale message. B's failure unlocks it and keeps the body.
  - **An account switch:** drafts are cleared.
  - **New topic** (isolated run): success clears the sent title, keeps the newer body and category, and clears consent. An earlier slow manual run hit the 8 s request timeout and kept the text, as expected.
  - **Phone width:** the pending note has no overflow at 390 px.
  - 0 console errors.
  - Codex independently ran `tests/community-focus.test.mjs` and `tests/community-public.test.mjs`, which passed 66/66.
- **Back/Forward wording, bounded:**
  - opening a topic uses `replaceState`, and Codex verified switching topics and All topics in the browser;
  - `popstate` restores are covered by unit tests only;
  - a real return to a cached page isn't verified yet. This batch doesn't change history behaviour.
- **No persistent copy:** drafts are never written to browser storage, so they don't survive a reload or a closed page. While a browser keeps the page in its back/forward cache, page memory, drafts included, can come back with it; batch 30 rechecks the session on such a restore.
- **Not tested:** a physical phone, Safari and a screen reader.

## Batch 30 — Community rechecks the session after a Back/Forward restore (item 53)

### Change (`js/lib/community-connection.js` only)
- **A restored page in account mode** (`pageshow` with `persisted`), once it has an account client, reads the stored session once through the same `account.currentSession(client)` that a start uses.
  - **The same account (or still signed out):** nothing is published and nothing else is fetched, so reply drafts, focus and a pending feed stay as they are.
  - **Signed out, or another account:** private state is cleared (`privateCleared`, as for an auth-listener change), and the feed is re-read for the new state.
  - **The check fails** (an error or timeout): fail closed. Private state is cleared, the notice is the existing "We could not check your sign-in. Refresh to try again…", loading ends, and there's no reconnect.
- **Stale answers are dropped:**
  - **Overlapping restores:** a restore has its own sequence, so only the newest restore's answer counts (root review correction). An older restore's late sign-out or error can't undo a newer same-account confirmation, and an older same-account answer can't undo a newer sign-out.
  - **Same-account restores leave the feed request alone:** a same-account restore doesn't bump the feed `request`, so a pending Refresh still completes.
  - **A newer start or a sign-in change** (request or guard token) also wins.
  - **An under-13 result recorded meanwhile** switches to public reading, as before.
- **Unchanged:**
  - **Before a client exists** (the service still starting), there's no recheck; that start reads the session itself.
  - the under-13 restore path;
  - nobody is signed out;
  - no stored session is touched.

### Tests (+8)
- **`tests/community-public.test.mjs`** (connection level, +7):
  - **Signed out while cached:** private state is cleared, only Sign in remains, the feed is re-read, and there's no sign-out call.
  - **The same account:** exactly one session read, nothing published, the guard token still current, and a normal load never rechecked.
  - **Another account:** the switch, with access read again.
  - **A failed check:** fails closed, with the session-error notice, no loading and no further reads.
  - **Stale answers:** a sign-in change, a newer Refresh and an under-13 result each win over a pending recheck.
  - **A failed check while a Refresh is loading:** loading ends, and that Refresh's late answer can't bring the old session back.
  - **Overlapping restores:**
    - an old error or sign-out answered after a newer same-account confirmation clears nothing;
    - a newer sign-out wins over an old same-account answer;
    - a same-account restore while a Refresh waits for the feed: that feed still completes.
- **`tests/community-focus.test.mjs`** (real `forum.js`, +1):
  - a same-account restore keeps the same reply field, its draft and focus;
  - after a sign-out made while cached, the restore removes the reply composer, hides the topic composer, Your submissions and moderation, and empties the loaded lists;
  - the draft doesn't survive.
- **Spot mutants:**
  - **Caught (nine):**
    - no account-mode recheck;
    - the same account still clearing;
    - a failure keeping private state;
    - no stale guard;
    - no request guard;
    - no age check after the read;
    - a failure leaving loading on;
    - no restore sequence;
    - a same-account restore bumping the request.
  - **Removed:** a redundant client-identity guard whose mutant survived; the request guard covers it.
- **Full suite on this branch (with batch 27):** 773/773 (`npm run check`).

### Assumptions and limits
- **Evidence:** the bug is synthetic. The pinned SDK, offline, with the cross-tab message removed, as the HTML spec allows for a cached document. Real browsers may instead evict the page when that message arrives, in which case Back loads a fresh page and this code path isn't reached. That's harmless.
- **Who is signed in:** the restore check reads the SDK's stored session; it doesn't ask the server who is signed in. That matches how a start decides.
- **What it covers:** this protects what the page shows. It doesn't revoke anything or sign anyone out.
- **Browser review** (Codex, native Chrome, synthetic fixture on port 9015; the restores were **simulated** by the fixture dispatching persisted `pageshow` events):
  - **The same account A:** the draft is kept.
  - **A quiet sign-out:** the composers and private cards are cleared.
  - **A quiet switch to B:** A's draft is cleared.
  - **Overlapping restores:** a newer A confirmation wins over an older failure.
  - **A failed read:** private UI is cleared and the page asks for a Refresh.
  - **Under 13:** private UI is hidden.
  - 0 console errors.
- **Not yet verified:** a real browser back/forward cache lifecycle. Whether native Chrome keeps or evicts the page with the real SDK is the pending native baseline (batch 33, part B).
- **Reproduction script** (outside the repo): `/private/tmp/tkdflow-research/scripts/community-bfcache-repro.mjs`.

## Batch 28 — Taekwondo words explained (item 49)

### Source
- **One publisher reference:** Kukkiwon, *Taekwondo Technical Terminology* (English edition, first published 31 December 2011; preface dated 1 March 2012), `https://research.kukkiwon.or.kr/homepage/boardMedia/11621` (96 PDF pages).
  - Every term, spelling and Hangul comes from it: contents on PDF page 11, introduction on pages 4–5, and entries on pages 12, 15, 22, 23, 33, 40, 44, 61 and 76.
  - Each entry links to its page with `#page=N`.
- **Wording:** the explanations are short paraphrases, 84 words across the entries, under the 200-word budget with the reference line.
- **Not reproduced:** no pages, images, audio or long quotations, and no tool credits.
- **Hangul:** none is shown for Poomsae or Gyeorugi, because the source doesn't give either as a standalone entry.

### Change
- **New `/glossary.html`, "Taekwondo words explained"**, generated from the new `data/glossary.json` by the new `scripts/build-glossary.mjs`.
  - **Generator:** it joins `npm run sync`, and `npm run check` adds its `--check` drift mode.
  - **Without JavaScript:** the page is complete, with a stable anchor per term (`#ap-chagi`, `#junbi-jase` and so on).
  - **Hero:** compact, like the comparison page.
  - **Title (root review):** "Taekwondo words explained" rather than "Words in the lessons", because Gyeorugi and Gyeokpa have no form-lesson examples. The same name is used in the page title, the Start here link and the Community resource.
  - **Intro:** the terms and spellings come from Kukkiwon's *Taekwondo Technical Terminology* (English edition, 2011); some, such as Gyeorugi and Gyeokpa, aren't part of the form lessons; other styles and schools may use different names. No equivalence is claimed.
  - **Unchanged by the retitle:** the 12 terms, their wording and the scope. No new translations.
- **12 entries:** Poomsae, Gyeorugi, Gyeokpa, Junbi-jase, Seogi, Makgi, Jireugi, Chigi, Chagi, Ap-chagi, Dollyeo-chagi and Yeop-chagi.
  - **Chigi:** "Strikes, including knife-hand and back-fist techniques" (PDF page 23).
- **Examples:** only where they're verified.
  - **Finder links:** block, punch, kick, front kick, roundhouse kick.
  - **Direct poses:** Junbi-jase → Taegeuk Il Jang pose 1 "Junbi — Ready stance"; Chigi → Taegeuk Sam Jang pose 10 "Right knifehand strike"; Yeop-chagi → Taegeuk Sa Jang pose 9 "Left side kick".
  - **Library:** Poomsae → the forms library.
  - **None:** Gyeorugi, Gyeokpa and Seogi (the lessons have none, and stances aren't indexed).
- **Search** (`js/pages/glossary.js`, shown only with JavaScript): Korean, romanized or English words, with every word required and any order, using the catalogue `normalize()`. `?q=` goes in the address, plus a summary, an empty state with "Show all words", and focus back in the field.
- **Where it's linked:** a note in Start here's "Reading a lesson" section and a Community resource (kind "Study guide"). The header is unchanged.

### Tests (`tests/glossary.test.mjs`, 6)
- **Source fidelity:** spellings and a Hangul allowlist exactly as the source prints them, PDF pages within 1–96, labelled by vintage (no "latest"), and the publisher's host.
- **Budget:** the word budget (at most 200).
- **Examples:**
  - every link resolves;
  - for each finder link, every pose it shows has the words in its group or pose name;
  - each direct pose's label matches the real companion pose name;
  - no examples for terms without one.
- **Generated page:** `glossary.html` equals the generator's output, every anchor and page link is present, and the search appears only with JavaScript.
- **Real page:** search by "앞차기", "front kick", "ap chagi" and "KICK FRONT"; "kick" gives 4; `?q=`; the empty state and clear with focus; a Korean address query.
- **Discoverability:** Start here and Community link to the page, and the header doesn't.
- **Five spot mutants caught:**
  - invented Hangul;
  - the wrong example pose;
  - an empty finder example;
  - a hand-edited page (drift);
  - any-word search.
- **Found while building:** a "block" finder link also shows a pose named "knifehand high block + knifehand strike". The check therefore looks at each pose's own name as well as its group.
- **Full suite on this branch (with batch 29):** 779/779 (`npm run check`).

### Browser review (Codex, 18 November)
- **Tests:** `tests/glossary.test.mjs` passed 6/6 when Codex ran it independently.
- **Search, in the in-app browser:**
  - "kick front" gives 1 result, Ap-chagi;
  - "막기" gives 1, Makgi;
  - "junbi jase" gives 1, Junbi-jase;
  - a nonsense query gives 0.
  - **Show all words** restores all 12 and puts focus back in the search field (`gl-q`). The query survives a reload.
- **Example link:** Chigi's Taegeuk Sam Jang pose 10 example loads the actual "Right knifehand strike".
- **Layout:** no overflow at 320, 390, 768 and 1280 px, and the search field is 44 px high.
- **Source links:** each p. N link's href was checked. The source PDF and its page numbers were researched when the batch was built.
- **Evidence:** root's `fivehour/batch-28-29` artifacts (JSON and screenshots).

### Known limits
- **Not retested:** that a browser's PDF viewer opens each p. N link at its anchor.
- **Not checked in a browser:**
  - reading without JavaScript (covered by the generated-page test only);
  - the other example links (Junbi-jase, Yeop-chagi and the finder links), which the tests check against the real pose names.
- **Not tested:** a physical phone, Safari and a screen reader.

## Batch 29 — one compact tool row in the Forms library hero (item 50)

### Change (`forms.html`, `css/forms.css`)
- **One list replaces the three paragraphs**, directly after the primary buttons: `<ul class="hero-tools" aria-label="More forms tools">` with "Text and print companions", "Your school’s order of forms" and "Compare two forms", in the same order as before.
  - No `<nav>`, so no extra landmark.
  - No glossary link yet.
- **CSS:**
  - one wrapping flex row (gaps of 4 × 20 px), with no bullets;
  - the existing white, bold, underlined link style at .95 rem;
  - each link a 24 px minimum target.
  - The two `hero-companions` rules are removed; nothing else used them.
- **Unchanged:** the three primary buttons ("My saved forms & progress", "New here? Start here", "Find a technique"), the summary, the style tabs, the header and every destination page.

### Tests
- **Pins updated:**
  - `tests/companions.test.mjs`: the library links `/companions.html` as "Text and print companions";
  - `tests/compare.test.mjs`: it links `/compare.html` as "Compare two forms".
  - `tests/school-planner.test.mjs` still finds `/school-forms.html` unchanged.
- **No new tests (root review):** a layout-only, reversible change; Codex's responsive and keyboard review is the meaningful check.
- **Full suite on this branch (with batch 28):** 779/779 (`npm run check`), and `git diff --check` is clean.

### Browser review (Codex, native Chrome, 18 November)
- **Layout:**
  - no overflow at 320, 390, 768 and 1280 px;
  - all three tool links are 28.32 px high;
  - the hero is about 59 px shorter at phone widths, and about 70 px shorter at desktop width, than Codex's earlier native baseline.
- **Keyboard:** Tab goes through the primary buttons, then the three tool links, then All styles. Each has a visible focus state with a solid outline.
- **Accessibility name:** the list is named "More forms tools".
- **Console:** 0 errors.
- **Evidence:** root's `fivehour/batch-28-29` artifacts (JSON and screenshots).

### Known limits
- **Not tested:** a physical phone, Safari and a screen reader.

## Closeout — prepared, not published (18 November)
The work below stays in the backlog. None of it is on this branch, and none of it is published. The patch files are outside the repository, in `/private/tmp`.
- **Batch 32, item 56 (operational docs current state):**
  - `/private/tmp/tkdflow-ops-docs-current-state.patch`, docs-only plus one runbook consistency test;
  - 779/779 on `b4c97e2` plus batches 28 and 29;
  - to apply after this branch is committed.
- **Batch 33A, item 57 (working retries on Lesson help, the lesson panel and saved learning):**
  - `/private/tmp/tkdflow-private-pages-retry.patch`;
  - 762/762 alone, with 19 spot mutants caught;
  - not tested in a browser.
- **Batch 34, item 55 (CI actions pinned to release SHAs):**
  - `/private/tmp/tkdflow-ci-actions-pin.patch`;
  - 750/750 alone;
  - the real check is a GitHub Actions run.
- **Together:** 32, 33A and 34 on `b4c97e2` plus 28 and 29 passed 787/787 in scratch, and `git diff --check` was clean.
- **Batch 33B (Back/Forward restore checks on the other private pages): not implemented.**
  - **Codex's clean native Chrome baseline:** after a same-user Back, Chrome restored the cached profile document. When a sign-out happened while the profile page was cached, Chrome evicted it (`notRestoredReasons`: `broadcastchannel-message`). The fresh load went to sign-in with no private fields shown.
  - **Result:** no stale profile was reproduced.
  - **Not tested:** Safari, which could use `/private/tmp/tkdflow-bfcache-native-baseline-fixture.mjs` later.
- **Known test flake, not fixed:** batch 21's header Log out test "a sign-out already sent before Back/Forward…" failed once under load.

## Batch 35 — a free lesson camera with three focus options (item 58)

### Change (one shared implementation for all 23 lessons)
- **New `js/animation/camera-rig.js`** (pure math, no renderer):
  - **Angles:** azimuth around the performer (0 in front of the starting stance, 90 on the performer's left), a tilt from level to 70°, and zoom from 0.75× to 2.5×.
  - **Position, not turns:** the camera follows where the performer stands, never the way they face.
  - **Default:** front-left, 18° up, as the old 3/4 view.
- **Framing without zoom pumping:**
  - **Whole body and Armwork:** for each lesson, one distance per focus and screen shape fits every sampled point of the whole form from every allowed angle (5° steps, 3.5% margin). Turning, tilting and playback never change it. Only zoom, a focus change or a new screen shape does.
  - **Whole body** includes the head, both hands, both feet and every joint, kicks included.
  - **Armwork** covers the head, shoulders, elbows, wrists, hands and the pelvis.
  - **A per-angle table** is built once per focus (about 30 ms for the longest form in Node), so a resize is a lookup.
- **Footwork follows both knees and feet, kicks included** (root review: it must not hide the kicking foot).
  - It looks from 0.25 s before to 0.75 s after the current lesson time and fits those leg points from any angle.
  - It backs out quickly (80 ms easing) and moves back in slowly (450 ms), and it's never wider than one steady whole-lesson framing of the legs.
  - Its distance depends only on lesson time, so orbiting never changes it.
  - **With reduced motion,** it holds that steady framing instead.
  - **Safety net for jumps (root review, 19 Nov):** easing alone could clip a foot. Root found this after Next, a list pick or a seek from a low stance straight to a kick (Taegeuk Sa Jang pose 4 → 7: the first frame reached 1.089 of the frame edge at a 0.85 aspect).
    - **The check:** after easing, every Footwork frame checks with a conservative any-angle bound that the current pose's knees and feet fit at the current aim and distance.
    - **If they might not,** the camera moves straight out to the goal's aim, at the larger of the current and goal distances. Moving back along the view axis only widens the view, so nothing is clipped.
    - **Also covered:** choosing Footwork from another focus, a screen-shape change (which reframes at once), and `at()`.
    - **Steady playback still eases:** across all 23 lessons at 60 fps the net moved the camera on at most 4 frames per lesson (≤0.05%). The largest per-frame distance change was about 0.1 m.
- **Easing:** key and button moves ease (about 0.3 s) by the short way round, with no overshoot. Drag and pinch follow the pointer at once. Reduced motion snaps every change.
- **New `js/animation/camera-input.js`:**
  - **Drag:** the full canvas width turns the camera 180°, and the full height tilts it 90°. Dragging right moves the camera left, as if grabbing the scene.
  - **Zoom:** two-finger pinch, or Ctrl/Cmd with the wheel (a trackpad pinch). A plain wheel still scrolls the page.
  - **Phones:** `touch-action: pan-y`, so sideways drags turn the camera and vertical swipes scroll. Study view takes every direction.
  - **Ending a drag:** a cancelled touch, a lost capture or a window blur ends it.
- **Keys** (with the player selected; never with Ctrl, Cmd or Alt, in fields or during IME):
  - A and D move around 15°, and Shift with A or D goes to the next named side;
  - W and S raise or lower;
  - + and - zoom;
  - 0 resets;
  - 1, 2 and 3 choose Whole body, Armwork or Footwork.
  - They don't overlap the playback keys (arrows, Home, End, Space, K and R).
- **Lesson pages (all 23):**
  - **Focus group:** the five view buttons are replaced by "Camera focus" (Whole body, Armwork, Footwork; `aria-pressed`).
  - **Camera buttons, so dragging is never required:** "Move the camera" has seven labelled buttons (left and right go to the next named side; raise; lower; zoom out; zoom in; Reset).
  - **Status:** a polite `camera-status` line announces the camera once it settles ("Camera back-left, slightly above. Armwork."). Drags in progress aren't read out.
  - **Text:** the key hint, the view note and the hero sentence are updated.
  - **If the 3D view fails,** the camera controls are disabled.
- **`js/animation/lesson-view.js`:**
  - uses the rig and attaches the input;
  - exposes `camera` to the page;
  - keeps `setView(name)` presets for the QA lab;
  - writes `data-azimuth`, `data-elevation`, `data-zoom`, `data-focus`, `data-camera-distance` and a direction name in `data-view` for review.
- **Start here and the homepage** describe the new controls.
- **Layout:** at 320 px the toolbar rows may shrink inside the card. The Voice/Effects/Study row already overflowed the card by 6 px at 320 px on `main`; it now wraps its label below 360 px.

### Framing compared with before
- **Default Whole body,** measured as figure size against the old fixed 3/4 fit, across all 23 lessons:
  - desktop-shaped canvas (1.74): 91–101%, median about 96%;
  - phone-shaped canvas (0.85): 83–101%, median about 95%.
- **Why it's smaller in some lessons:** the drop comes from front kicks seen side-on, which a fixed 3/4 view never had to fit. It isn't caused by the 70° tilt; each tilt from 0° to 70° needs about the same distance. Zoom goes up to 2.5×.
- **Footwork:** typically about 0.5–0.6× the Whole body distance during steps and stances, widening to at most about 1.06× at high kicks.

### Tests (`tests/lesson-camera.test.mjs`, new, 19; `tests/start-here.test.mjs` updated)
- **Whole body, all 23 lessons:**
  - samples offset from the rig's own grid (in-between frames);
  - 24 azimuths × 6 tilts × 2 screen shapes;
  - every joint, hand and foot stays on screen.
- **Footwork, all 23 lessons,** played at 60 fps (frames checked every 1/30 s) at two screen shapes:
  - both knees and feet of the current frame stay on screen from five angles;
  - the median distance is under 0.75× Whole body;
  - the peak is under 1.1×.
- **Footwork jumps, all 23 lessons, at two screen shapes:**
  - settled at every other pose, then jumping 1 or 3 ahead, 1 or 4 back, to the first pose and to the last pose;
  - a seek while playing;
  - 2,000+ jumps in all.
  - The first frame and the settled frame are each checked from six angles.
- **Footwork, focus and shape changes:** chosen from Whole body or Armwork at each of Taegeuk Sa Jang's kicks, then resized to 0.5, 2.4 and 0.85; a rotate-and-jump together; and a direct `at()`.
- **Steady playback:** safety snaps stay at or under 1% of frames.
- **Armwork:** on screen from every tested angle, and under 0.75× Whole body.
- **Rig behaviour:**
  - no pumping while orbiting, including Footwork;
  - reduced motion gives steady Footwork with every kick in frame;
  - easing takes the short way round with no overshoot, and stops asking for frames once settled;
  - focus changes move in steadily;
  - drag and pinch are immediate;
  - the limits hold, and the next-side steps go 90, 135, 180, −135 and back 45, 0, −45, −90;
  - the labels read as expected;
  - a new screen shape reframes at once.
- **Input:**
  - the key map and its exclusions, and no overlap with the playback keys;
  - drag direction and scale, pointer capture, and right-click ignored;
  - a plain wheel left alone, while Ctrl+wheel zooms;
  - pinch;
  - cancel, lost capture and blur;
  - detach removes every listener.
- **The real `js/pages/lesson-player.js` page,** with only the WebGL view and the account widgets substituted:
  - camera keys move the camera, while arrows still step a frame;
  - the time slider and Ctrl keep their keys;
  - the focus and camera buttons work, and `aria-pressed` follows;
  - the announcement arrives after settling, and drags aren't announced;
  - a 3D failure disables all 10 camera controls.
- **Markup:** all 23 pages have the focus group, the seven labelled buttons with real keys, the status line, the key hint and the note.
- **Spot mutants caught (12):**
  - distance depending on angle;
  - no Footwork cap;
  - Footwork zoom-out slowed to 600 ms with no look window;
  - zoom-out slowed to 5 s;
  - Footwork need cut by 20%;
  - drag sign flipped;
  - the wheel always zooming;
  - Shift taking letters;
  - the page ignoring camera keys;
  - no disabling on error;
  - drags announced;
  - a focus change keeping the zoom.
- **After the jump fix, one bounded mutant:** removing the per-frame safety check fails both new jump tests (Taegeuk Il Jang pose 15 → 16 reached 1.455; Armwork → Footwork reached 1.321).
- **Survived (stated plainly):**
  - with the look-ahead removed, or the zoom-out slowed to 900 ms, every tested frame stays in view, because the any-angle bound is already conservative. The look-ahead is kept so the camera widens before a kick rather than during it.
  - **Helper:** `tests/helpers/mini-dom.mjs` gains `firstElementChild`.
- **Full suite:** 798/798 (`npm run check`), and `git diff --check` is clean.

### Browser check (Claude, in-app browser on root's local preview, port 8899)
- **Taegeuk Yi Jang:** a drag turned the camera, with the distance unchanged.
- **Koryo:** Shift+D twice, W and 2 gave back-left, 28° and Armwork. The status read "Camera back-left, slightly above. Armwork.", and 3 switched to Footwork.
- **Taegeuk Sa Jang:**
  - Footwork held both feet through the left side kick (pose 9) and the right front kick (pose 7);
  - at the knifehand block (pose 4) it moved in to 3.06 against 4.83 for Whole body.
- **Layout:** at 320 px wide there's no page overflow. The focus and camera rows sit inside the card, with 32–48 px buttons that are 40 px high.
- **Console:** no errors from the camera. The two 401 resource errors per page load come from account reads on the local preview and also appear without any camera action.

### Codex review (19 November)
- **Tests:** `tests/lesson-camera.test.mjs` passed 19/19 when Codex ran it independently (28.85 s), and `git diff --check` is clean.
- **All 23 lessons linked from the library (native Chrome):**
  - each loaded the connected 3D canvas;
  - each switched between Armwork, Footwork and Whole body with keyboard activation.
- **Focus buttons with a mouse:** a click works once the page has settled. A first click during the browser's smooth auto-scroll was unreliable in automation, with no JavaScript error; Enter and a settled click work.
- **Mouse drag:** azimuth 50 → 18.6 and tilt 18 → 7.9, with the distance unchanged at 4.622 and the lesson time still 0.
- **Keys:** A, D, W and 2 changed the camera. ArrowRight advanced the time by 0.033 s without turning it. The time slider kept the A key.
- **Emulated real touch:** a pinch zoomed from 1× to 1.67×, and Reset restored it. Touch emulation was switched off afterwards.
- **Keyboard focus:** Armwork showed a 3 px solid blue outline.
- **Study view:** at 320×780, 390×844, 768×1024, 1280×800, 844×390 and 640×320 there was no horizontal overflow, and every camera control was on screen.
  - At 640×320 the canvas is 64 px high and the playback container ends at y = 321.5, so the card's existing scrolling applies there.
  - Not every text was checked at that size: the real buttons with long captions weren't checked, so this makes no claim that all text fits.
- **Evidence:** root's `camera-route-checks.json` in the session outputs.

### Known limits
- **Not tested:** a physical phone, Safari or a screen reader.
- **Short landscape Study view (640×320):** the camera rows leave a 64 px canvas. The card scrolls to its playback controls; long captions at that size aren't verified.
- **Focus buttons during smooth auto-scroll:** a first mouse click could be missed in automation. A settled click and Enter work.
- **Mesh and motion are unchanged here.** The avatar and motion improvement is the next stage.

## Batch 36 — camera focus transitions keep the body in frame (item 59)

### Change (`js/animation/camera-rig.js`)
- **One exact framing guard for every focus** replaces the Footwork-only safety net.
  - **When it runs:** after each easing step, and after each drag, pinch or resize.
  - **What it checks:** the current pose's points for the active focus (Whole body: head, hands, feet and joints; Armwork: head and arms; Footwork: knees and feet), projected at the current angle, the current (possibly still-easing) aim and the screen shape.
  - **What it does:** if any point would fall outside the frame (with a 5 cm pad), the camera moves straight back along its current line of sight by exactly enough. It doesn't snap the aim or zoom out further than needed.
  - Because it's exact for the view on screen, it never moves the camera in settled Whole body or Armwork, so the body stays as large as before.
- **A manual zoom-in past 1× is left to crop,** as the learner asked. A focus change still resets zoom to 1×, so the guard applies again.
- **Shared points:** `focusPoints(pose)` now supplies the per-pose points both for the whole-lesson fit and for the guard.
- **Resize:** a new screen shape keeps the larger of the current and new distances and then eases in, instead of cutting.
- **Unchanged:** Footwork's look-ahead and its easing rates, the keys, the buttons and the pages.

### Tests (`tests/lesson-camera.test.mjs`, now 23)
- **All 23 lessons, two screen shapes:** six focus changes each (Armwork → Footwork, Footwork → Whole body, Armwork → Whole body, Whole body → Armwork, Footwork → Armwork, Whole body → Footwork). Every one of the first 30 frames (first frame, while easing and settled) keeps the new focus's points on screen; more than 8,000 frames are checked.
- **Rapid presses** in six lessons (all three styles), at two screen shapes and three times each: Armwork → Footwork → Whole body → Armwork → Whole body → Footwork → Whole body, 0–3 frames apart. Each frame is checked, then Whole body from five angles.
- **Resizing mid-transition:** to 0.5, 2.4, 0.85 and 1.3 for five focus pairs. A 2.5× manual zoom still crops Whole body and isn't undone, and the next focus change resets zoom and is framed.
- **Exactness:** in steady Whole body and Armwork (6 lessons, playback and three angles), the guard never moves the camera.
- **Existing tests:** the Footwork playback test now counts guard pushes (at most 1% of frames). The jump, focus, resize, keys, pointer and page tests pass unchanged.
- **One bounded check:** restricting the guard to Footwork, as before, fails the new transition and rapid-press tests. Taegeuk Il Jang Footwork → Whole body reached 1.624 of the frame edge on its first frame, the head leaving the canvas as root saw. With no guard at all, Armwork → Footwork reached 1.372.
- **Full suite:** 802/802 (`npm run check`), and `git diff --check` is clean.

### Codex review (19 November)
- **Tests:** `tests/lesson-camera.test.mjs` passed 23/23 when Codex ran it independently (37.9 s), and `git diff --check` is clean.
- **Rapid focus keys in native Chrome,** in the order 2, 3, 1, 2, 1, 3, 1, on:
  - Taegeuk Il Jang at the ready position;
  - Taegeuk Sa Jang pose 7 (front kick);
  - Koryo, Chon-Ji and Songahm 3.
  - The immediate screenshots show no head crop.
- **Phone size:** Songahm 3 at a real 390×844 inner size, with rapid focus switches. The full head and body are visible in Whole body.
- **Evidence:** root's `camera-focus-corrected-local.jpg` and `camera-focus-corrected-phone.jpg` in the session outputs.
- The browser viewport was reset afterwards.

### Known limits
- **Not tested:** a physical phone, Safari or a screen reader.

## Batch 37 — grounded feet stand flat (item 60)

### Change (`js/animation/form-motion.js` only)
- **A foot that ends a move on the floor gets pitch 0** (its ankle at or below 7.5 cm, the 7 cm ankle height plus a margin). This applies to kick plans (the supporting foot), bending-ready and every plan that keeps the previous feet.
- **A foot coming down from a kick** finishes flattening as it reaches the floor: its pitch progress is at least as far as its descent. It no longer lands with the toes up and flattens afterwards.
- **Unchanged:**
  - **Feet in the air:** a front kick keeps −50° and a side kick −85° at the kick, and in-between frames still ease.
  - **Everything else:** across all 82,997 frames of the 22 data-driven lessons, sampled at 30 fps, nothing changes except foot pitch (4,714 values). Foot and joint positions, timing, chapters, the 728 poses, counts and narration are identical. Taegeuk Il Jang uses its own motion file and is untouched.
- **Read-only audit after the fix:** zero frames, in any lesson, where a foot on the floor is pitched more than 5°.
- **Pyongwon thumbnail** (`assets/forms/pyongwon.webp`, `data/form-thumbnails.json`): it shows pose 8, one of the corrected poses, so the existing thumbnail test caught the changed pose.
  - **How it was re-rendered:** by the documented thumbnail studio process (`docs/form-thumbnails.md`), with the unchanged renderer and avatar.
  - **What changed in the image:** the supporting right foot now stands flat instead of tipped up.
  - **Manifest record:** only Pyongwon's changed: its new pose fingerprint, render proof (bounds 353/752/124/834, 77,800 pixels), 17,918 bytes and image hash.
  - **The other 22 thumbnails** rendered in the same session reproduced their recorded bounds and pixel counts exactly, and their files are untouched.

### Tests (`tests/foot-pitch.test.mjs`, new, 3; `tests/form-thumbnails.test.mjs` passes with the new Pyongwon record)
- **All 23 lessons, every frame at 30 fps:** a foot on the floor is never pitched more than 5° (more than 100,000 grounded feet checked).
- **Consecutive opposite-leg kicks:** root's 10 flagged held poses stand flat on the floor. In Taegeuk Sa Jang 9 → 10, the left leg side-kicks at −85°, then supports the right side kick at 0°.
- **Kicks and landings:** the front kick keeps −50° and the side kick −85° in the air. Won-Hyo 28, Joong-Gun 4 and Taegeuk Pal Jang 17 land flat, within 5° at touchdown.
- **Against the unpatched file:** all 3 tests fail.
- **Full suite:** 805/805 (`npm run check`), and `git diff --check` is clean.

### Codex review (19 November)
- **The release lesson player, current character:**
  - Taegeuk Sa Jang pose 10 in Whole body and Footwork;
  - Jitae pose 31 in Whole body;
  - at desktop and at a real 390×844 size.
  - The supporting feet stand flat, and the whole character fits.
- **Independent before/after comparison** of 29,815 sampled frames and pose endpoints across all 23 forms:
  - all pose state other than foot pitch, plus the chapters and duration, is identical;
  - the largest pitch on a grounded foot is 0.557°.
- **Evidence:** root's `support-foot-independent-review.json` in the session outputs.

### Known limits
- **The scan finds geometry, not technique.** It isn't an instructor's check of foot technique.
- **The detailed avatar** (the new mesh, the fitted feet and the side-kick foot frame) stays in scratch for further review and isn't part of this batch.

## Batch 38 — detailed lesson avatar (item 61)

### Change
- **A detailed, clothed character** (`assets/animation/avatar-v2.json` and `.bin`, 666,624 bytes raw, 483,666 bytes gzipped after the review fix below, 34,058 triangles, 50 bones), built from the CC0 Blender Studio Human Base Meshes v1.4.1. Only the head and neck, hands and feet are kept as skin; the rest is a fitted dobok with a flat black V collar cut into the jacket surface, a belt raycast onto the jacket with its knot and tails ("Sankar"; the emblem and two gold bars), hair, brows and eyes. No photograph is used. Provenance: `assets/animation/AVATAR-SOURCE.md`.
- **`js/animation/avatar-core.js` (new)** builds the avatar from the binary and poses it from each lesson's own joint positions:
  - upper arm, forearm, thigh and shin on the lesson's joints, turned by the same elbow-plane and knee frames the runtime uses;
  - shoulder and elbow helper bones at half the joint's turn, so the sleeve folds round a raised or chambered arm instead of tearing into fins;
  - feet at the lesson's yaw and pitch, corrected for the mesh foot's own rest heading and toe drop, with a uniform 8.9 mm lift for its deeper sole;
  - side kicks: the smallest extra turn that points the sole along the shin, easing in as the foot rises and turns, so it never snaps;
  - fingers from baked hand shapes (fist, knife-hand, spear-hand, palm, ridge-hand), blended by how open the hand is and, while an open hand changes technique, between the two shapes (review fix 2).
- **Hand shapes, checked up close against the technique descriptions:**
  - **Knife-hand:** fingers straight and closed together (the knuckles drawn in toward the middle finger, so no splay), thumb bent along the edge of the palm.
  - **Spear-hand:** the knife-hand with the middle finger flexed so the fingertips line up.
  - **Palm** (supporting, covering and pushing hands): fingers together, slightly bent.
  - **Ridge-hand:** knife-hand fingers with the thumb tucked against the palm below the index knuckle (see the review fix).
  - **Fist:** fingers folded, thumb lying across the index and middle fingers (see the review fix).
  - The thumb's base no longer tears when it tucks: it follows its own chain joint to joint, and its pad follows the thumb's root bone.
- **`js/animation/form-motion.js`:** each open hand now also carries a `shape` label (knife-hand by default; spear-hand, palm or ridge-hand where the technique says so; the supporting hand of an assisted, target or spear technique is a palm; Koryo's tongmilgi ready uses two knife-hands; covered and overlapped ready hands are palms). **Nothing else changes:** positions, angles, open, roll, timing, chapters, counts and narration are identical (`tests/helpers/motion-digests.json`, computed from the published motion at `79c4124`).
- **`js/animation/avatar.js`:** `createAvatar()` keeps its contract (`root`, `applyPose`, `ready`, `onReady`, `onError`) and loads the detailed avatar. **If the asset fails** (network error, missing file, wrong length or checksum, bad JSON or ranges), it shows the earlier procedural avatar, now `createProceduralAvatar()`. `onError` fires only if neither can be shown. The detailed face has no mouth rig yet, so the kihap cue changes nothing on it.
- **`js/animation/media.js`:** the asset's same-origin paths. It's the only network read in `js/animation/`; `tests/animation.test.mjs` now allows exactly that one `fetch` in `avatar.js`.
- **Weighting fixes found by the new tests** (before integration):
  - **belt cinch:** cloth under the belt band follows the torso only; a raised knee had lifted the band 2.9 cm off the waist;
  - **feet:** everything below the ankle follows the foot alone; in back stances the heel had twisted 10–15° with the shin.
- **Thumbnails and social image:** all 23 library thumbnails were re-rendered with the detailed avatar by the documented studio process (`docs/form-thumbnails.md`), with the same 23 poses and camera angles. Every pose fingerprint is unchanged except for the new `shape` field: with it removed, all 23 match the previous records. The social card (`assets/social-card.svg`) embeds the new Taegeuk Sa Jang thumbnail and was re-exported to `assets/og-animation-v2.png` and `assets/og-image.png`. `docs/social-card-render.json` records the SVG and PNG hashes.
- **Build tools** (`tools/avatar/`, not deployed): the Blender scripts, the packaging script and a README describing the pipeline. `tools` is in `.vercelignore` and in the local preview server's private list (`scripts/serve.mjs`); the live checker now also probes it.

### Tests (`tests/detailed-avatar.test.mjs`, new, 15 with the review fixes; `tests/animation.test.mjs`, `tests/site.test.mjs` and the thumbnail manifest updated)
- **Asset:** within budget (at most 1 MB raw, 600 KB gzipped, 40,000 triangles); its length and checksum match; a truncated, altered, wrong-format or out-of-range asset is rejected before anything is built.
- **Real skin weights:** every vertex sums to 1; torso cloth carries no arm weight (under 5% from smoothing); sleeves never follow the hips; the trousers' crotch seam never follows both legs; feet below the ankle follow the foot alone; no thumb vertex mixes the thumb tip and the palm; the collar shares its outline with the jacket.
- **Feet, all 23 lessons, all 748 held poses (1,372 grounded feet):** soles within 0.07 mm of the floor (limit 12 mm), heel and ball within 3 mm of each other (limit 12 mm), heading within 0.02° (limit 8°); the ready stance at 0/90/180/270°; all 26 side kicks present the sole within 35° of the kick.
- **Retargeting, all 23 lessons at 30 fps (85,151 frames):** shoulders, elbows, wrists, hips, knees and ankles land within 1 mm of the lesson's joints; no tracked bone turns more than 45° between frames.
- **Hands, every held pose:** 1,186 closed hands are fists; every open hand has a technique shape (164 knife, 90 palm, 14 spear, 2 ridge), reaches out, has its fingers together and its thumb tucked.
- **Cloth and trim in 9 review poses** (ready, punch, high block, front kick, knife-hand, double knife-hand block, kicks): no edge stretched more than 10× and longer than 3 cm; trim within 2 cm of the body surface (the knot, 3 cm deep by design, within 6 cm).
- **Motion unchanged:** all 23 lessons sampled at 10 fps match the published motion's digests.
- **Fallback:** with the real asset the lesson shows `detailed-v2`; on a network error, a missing file, a truncated or altered binary or bad JSON it shows `procedural-fallback`, which still poses (kihap included). It reports an error only when neither avatar can be shown.
- **Social image:** the PNG and SVG match their recorded export hashes.
- **Full suite:** 820/820 (`npm run check`, after both review fixes), and `git diff --check` is clean.

### Browser check (Claude, in-app browser)
- **Release preview (port 8899):** Taegeuk Sa Jang loads `avatar-v2.json` and `.bin` and no procedural atlas; the lesson plays with the camera, focus buttons and pose links. The only console line was a 401 resource error in that local preview session, which also appeared on its About page. It is specific to that local context: root did not reproduce it on the production About page.
- **Fallback in the real browser:** an offline load and a truncated binary both give `procedural-fallback`; the normal load gives `detailed-v2`.
- **Close-ups:** the knife-hand (Taegeuk Sam Jang 10–12), spear-hand with the supporting palm (Taegeuk Sa Jang 3 and 5), Koryo's tongmilgi ready, the chambered elbow and raised arm from behind, back-stance feet, and front and side kicks.

### Review fix (19 November): ridge-hand thumb web and fist thumb
- **Found by root:** in the ridge-hand (Sipjin 28 and 44) the thumb web showed a pointed flap on the right hand and a serrated lip on the left, and the fist read as an open loop from the thumb side. Fresh close-ups of the packaged asset confirmed both; the earlier review sheets predated the last re-bake but showed the same hand shapes.
- **Causes:**
  - **Ridge-hand:** the thumb curled into the palm's centre (99–102° at its first joint), so the web skin, which switches from the thumb's root bone to its first joint within 2–3 mm, folded over.
  - **Rolled wrists** (150° in the ridge-hand poses): palm skin up to 9 cm from the wrist kept 11–47% forearm weight and twisted.
  - **Fist:** the stiff thumb root made the thumb reach by bending, so its middle joint stood 2.4–3.8 cm off the fingers; the left solve also wrapped further than the right.
- **Fixes** (shape and weights only; joint targets, lesson motion and timing are unchanged):
  - the ridge-hand thumb tucks against the palm just below the index knuckle (first joint 44°);
  - the thumb pad's weight fades out smoothly toward the knuckles instead of stopping at a hard edge;
  - the palm takes forearm weight only in a band at the wrist;
  - the fist thumb's middle joint rests against the thumb side of the folded index (root swing capped at 14°), its tip turns most of the way across the middle finger, and the left thumb mirrors the right.
- **Measured on the real asset at every held pose of all 23 lessons** (skin edges round the thumb and palm, stretch against rest length):
  - ridge-hand: worst 2.5× with 1 edge over 2.5× (Batch 38 as frozen: 5.8× with 52–57);
  - knife-hand, spear-hand and palm: worst 2.75× with 3 edges;
  - fist: worst 6.1× with at most 18 edges, a crease at the thumb web (frozen: 91 edges on the right hand); the thumb's middle joint at most 1.26 cm and its tip about 0.5 cm from the index and middle finger axes, i.e. resting on them (frozen: 2.3–3.8 cm).
- **New test** (`tests/detailed-avatar.test.mjs`, now 14): open hands stay under 3× with at most 5 stretched edges; the fist stays under 6.5× with at most 25, its thumb's middle joint within 1.8 cm of the fingers and its tip within 2.2 cm. It fails on the frozen Batch 38 asset (the fist thumb 2.3 cm off the fingers; the ridge-hand 5.8×).
- **Still visible:** from a low thumb-side angle, a narrow gap under the curled index finger (the curl itself, unchanged); the thumb no longer bows out.
- **Asset:** 666,624 bytes raw, 483,666 bytes gzipped, 34,058 triangles. All 23 thumbnails were re-rendered (same poses, fingerprints and camera angles; new images and hashes), and the social card was re-embedded and re-exported.

### Review fix 2 (19 November): fingers no longer jump when an open hand changes technique
- **Found by root:** a scan of every finger joint in all 23 lessons at 30 fps found 3 one-frame jumps over 45°, all in Sipjin: 106.6 s and 110.2 s (`thumb2.L` about 103–116°) and 184.0 s (`thumb2.R`). In each, an already-open hand changed shape (ridge-hand to knife-hand, palm to ridge-hand) and `mixArms` switched the shape label at once. The earlier no-flip test tracked the hand bones but not the fingers.
- **Fix:**
  - `js/animation/form-motion.js`: while an open hand moves from one shape to another, the arm carries `shapeFrom` and `shapeMix` (0 → 1) alongside `shape`, on the same eased phase as the arm. They appear only while the change is under way (2,047 of 83,011 frames), so every held pose and its fingerprint is unchanged.
  - `js/animation/avatar-core.js`: the two baked presets, and their knuckle offsets, are blended by `shapeMix` before the fist blend. The blend is computed from the time alone, so seeking and frame stepping give the same fingers.
- **Unchanged, checked against the frozen source:**
  - all 728 held poses of the 22 data-driven lessons are byte-identical;
  - all 83,011 frames at 30 fps match apart from the two blend fields;
  - chapters, durations, counts and narration are unchanged;
  - the posed bones and skin at all 748 held poses are bit-identical (0 difference). The poser now skips slerping a preset to itself, because three's `slerp` re-normalises even at 1.
  - So the 23 thumbnails and the social image are still exact and were not re-rendered.
- **Tests** (`tests/detailed-avatar.test.mjs`, now 15):
  - every finger and thumb joint of both hands in all 23 lessons turns less than 20° per frame at 30 fps (largest now 8.1°);
  - the fingers join the hand bones in the 45° world-turn check;
  - Sipjin's shape-changing stretch, sampled in order and then shuffled, gives identical fingers;
  - held poses carry no blend.
  - On the frozen source the new checks fail at Sipjin 106.6 s (`thumb2.L` 103°, `thumb1.L` 27°).

### Root QA (19 November, independent final verification)
- **Focused tests:** 30/30 passed (log: `/private/tmp/tkdflow-root-avatar38-tests-final2.log`).
- **Finger scan:** every finger joint in all 23 lessons at 30 fps, with zero jumps over 45° in one frame. The largest is 8.08394° (Taegeuk Chil Jang, `thumb2.R`, 112.633 s).
- **Shape blend in the real player:** Sipjin pose 28 replayed at 0.25× speed in Armwork and Study view shows the hands blending between shapes.
- **Earlier reviews still valid:**
  - all 23 lesson routes in all 3 focus modes;
  - the phone check at 390×844;
  - the blocked-model check, where the procedural fallback works with the pose and camera controls;
  - the high-block front and back review and the phone side-kick review.

### Known limits
- **Simplified pieces:** no mouth or kihap expression; the hair is a sculpted cap and ponytail.
- **The raised-arm armpit** still creases a little (no tears).
- **The foot skin is low-poly** (about 54 vertices per foot); it reads correctly at lesson distance.
- **Not changed here:** the motion audit's pivot drift and step-start foot slide are a separate motion batch.

## Batch 39 — planted pivots and lifted steps (item 62)

### Change (`js/animation/form-motion.js` only)
- **Planted pivots:** a grounded foot that turns keeps whichever floor point (ball or heel) is the same at both ends of the move, and its ankle swings round that point.
- **Lifted steps:** a step rises over its first 35%, travels between 12% and 88%, and is set down over its last 35% (peak height unchanged, 6.5 cm). It is about 1.5 cm up before it travels, and it turns in the air.
- **The same applies to:** footwork-sequence steps, the two-part close-then-step (now one continuous lifted step), returns to ready, and kick plans whose support foot moves (an advance or a closing step, taken before the kick chamber).
- **Kicking feet:** they rise before they travel to the chamber, and on the way back reach their spot before they are set down. Their turn and toe pitch wait until they are clear of the floor, on the kick's own clock, and the roundhouse and crescent sweeps start from zero with the kick.
- **Deliberate slides kept:** the source's `slide-left`/`slide-right` (shifting or extending the front foot, 21 moves in 7 lessons) now stay on the floor as the notes describe. The published motion lifted them 6.5 cm.
- **Unchanged:**
  - every held pose (all joints, angles, hand shapes), chapter and duration in all 23 lessons, pinned by `tests/helpers/held-pose-digests.json` taken from the published Batch 38 motion;
  - counts and narration;
  - Taegeuk Il Jang (its own motion file).
  - The knee bend planes are still carried along the published foot paths, so the knees at every held pose are exactly as published. The thumbnails and social image are therefore unaffected.

### Measured (heel-and-ball contact, all 22 data-driven lessons, 30 fps)
- **Total floor slip:** 100.1 m published → 4.39 m. Of the 4.39 m, 3.2 m is the source's deliberate slides.
- **Plans with more than 2 cm of slip:**

  | Foot | Published | Batch 39 |
  |---|---|---|
  | Supports | 243 | 11 |
  | Steps | 326 | 22 (all slides or the two named below) |
  | Kick supports | 35 | 0 |
  | Returns | 36 | 0 |
  | Footwork-sequence steps | 7 | 0 |
  | Kicking feet (worst) | 0.7 cm | 0.04 cm |
- **The 11 supports over 2 cm** are feet the source endpoints themselves relocate without a step (14 foot-moves: Taegeuk Pal Jang's two "stay" 180° turns and Pyongwon's in-place 180° pivot keep the ankle fixed while the foot turns, and the Keumgang and Taebaek crane supports turn about the ankle). They slide no further than their endpoints require; planting them would mean moving reference endpoints.

### Tests (`tests/foot-contact.test.mjs`, new, 4; `tests/helpers/foot-contact.mjs`; `held-pose-digests.json`; transit digests in `motion-digests.json` re-recorded)
- **The measure itself:** a 35° roll onto the ball, a rock onto the heel and a 90° pivot on the ball measure 0 slip while the ankle moves; a pivot about the ankle and a 20 cm slide are caught; a lifted step is clean and the published `sin²` step is caught. Roles come from the plans (the moving and the planted foot of Taegeuk Yi Jang's first step).
- **All 22 lessons, every plan and foot:**
  - a planted foot slides at most 5 mm;
  - a foot that leaves the floor slides at most 1.5 cm around its step;
  - a foot the endpoints relocate without a step slides no further than they require, plus 1 cm;
  - deliberate slides are exempt.
- **Ball pivots:** every support that turns more than 20° on a ball that is the same at both ends keeps it within 3 mm through the turn (more than 50 turns).
- **Endpoints:** every held pose, chapter and duration matches the published digest.
- **Against the published motion:** both slip tests fail (Taegeuk Yi Jang's first step slides 2.9 cm; the ball pivots wander). The measure and endpoint tests pass.
- **Existing smoothness limits still hold:** joint speed under 3 m/s and acceleration under 18 m/s², both throughout and in narrated execution. A first version broke them in two roundhouse lessons and was fixed before freezing.
- **Full suite:** 824/824 (`npm run check` on `fix/natural-footwork-2026-11-19` from main `552a049`), and `git diff --check` is clean.

### Browser check (Claude, avatar lab on this checkout's code)
- **Taegeuk Yi Jang's 180° turning step (plan 3, 8.40–11.40 s), frames at 8.40, 9.10, 9.60, 10.10, 10.70 and 11.40 s, Footwork view:** the support foot turns in place, the stepping foot is clear of the floor in the middle of the step and is set down at its endpoint. The held pose at 11.40 s is the published one.
- **Not yet seen in the release player:** the same lesson at 0.25× speed (root's review).

### Root QA (19 November, independent checks)
- **Focused tests:** 58/58. That is 22 foot-contact, foot-pitch and avatar tests, plus 36 form-lesson and technique-accuracy tests.
- **Direct comparison against the published main (`552a049`):** all 728 held endpoints across the 22 data-driven forms, and every chapter and duration, are identical.
- **Release player, Taegeuk Yi Jang pose 4** (the turning step), replayed at 0.25× in Footwork and Whole body: smooth, with the travelling foot lifted and the stance settled.
- **Release player, Taegeuk Yuk Jang pose 9 (roundhouse kick):** under root review at the time of writing.

### Known limits
- **Two staged moves are not yet converted** and are named in the test: Won-Hyo 27 (land, then turn: the foot turns on the floor between stages, 7.8 cm) and Yul-Gok 36 (jump back, 2.7 cm).
- **The relocations above** need source-endpoint decisions (pivot on the ball would shift the stance).
- **Geometry, not technique:** an instructor should still review the footwork.

## Batch 40 — a short, sourced history of taekwondo (item 63)

### Change
- **New page `/history.html`** (`layout/pages.json`, footer link "History of taekwondo", sitemap), with `css/history.css` and no scripts.
- **How modern taekwondo took shape.** A short narrative before the timeline, summarised from Kukkiwon's History of Taekwondo. All prose drawn from that page is marked `data-source="kukkiwon-history"` and kept under its 200-word summary limit: 166 words in all, 113 of them in the three origins paragraphs, in TKDflow's own wording:
  - **Roots:** Subak and Taekkyeon; judo, kendo and Tangsoo during the occupation.
  - **The Five Kwans, 1946–1960:** in Kukkiwon's account, Taekkyeon-inspired kicking, and the name "Taekwondo" in use after the Korean War.
  - **One association, 1961–1970:** the early-1960s national association unified dan tests and set poomsae; sparring became official at the 44th National Sports Festival in 1963; taekwondo spread to Asia, Europe and the United States.
  - **Who does what:** Kukkiwon (1972, the World Taekwondo Headquarters) leads the martial art and its poomsae; World Taekwondo (1973) governs the international sport, including Olympic competition; the ITF (1966) teaches its own patterns.
- **Timeline of 11 dated events**, each linking the record it comes from:
  - **Kukkiwon:** its early-taekwondo period of the post-war kwans (1946–1960, a period rather than one founding year); the 1963 National Sports Festival; founded 30 November 1972.
  - **ITF:** names "taekwondo" on 11 April 1955 (one attributed line); founded 22 March 1966 with General Choi Hong Hi named as founder; first World Championships in Montreal in 1974.
  - **World Taekwondo:** founded 28 May 1973.
  - **IOC:** demonstration sport at Seoul 1988 and Barcelona 1992, the 1994 decision, first medals at Sydney 2000.
  - **IPC:** Para taekwondo's debut on 2 September 2021.
- **Links onward:** the forms library, the beginner's guide, and World Taekwondo's official YouTube retrospective (a link).
- **Photos** (`assets/history/`, 1200 px wide WebP):
  - Kukkiwon's south gate: LucaPagani7, CC0 1.0, captioned as a 2026 view and not a 1972 photograph (155 KB);
  - the Rio 2016 Olympic taekwondo arena from the stands: Henriquemarra01, CC BY-SA 4.0, with the change noted and the adapted image under the same licence, and no athletes identified (124 KB).
  - Each has descriptive alternative text, and its credit appears in the caption and in the sources list.
- **Statement:** TKDflow is independent and not affiliated with these organizations.
- **Not included:** the names Korea Taesoodo Association (1961) and Korea Taekwondo Association (1965). Kukkiwon's History of Taekwondo page describes the early-1960s association without naming it, so the page doesn't name it either. A source that does would let them be added.
- **Kept to the IOC's wording:** Kukkiwon's page also calls taekwondo an "official event" at Seoul 1988, while the IOC records it as a demonstration sport. The page uses the IOC's wording.

### Tests (`tests/history.test.mjs`, new, 6)
- The page is in the manifest, the sitemap and the footer.
- **Timeline:** all 11 events are dated in order, each links its own record, and the ITF's 1955 date and founder are attributed to the ITF.
- **Origins narrative:** it comes before the timeline and cites Kukkiwon's history. It covers the Five Kwans, 1946–1960, Taekkyeon, the national association, the unified dan tests, the 1963 festival and the spread overseas, and states the different roles of Kukkiwon and World Taekwondo. There's no caveat banner or lineage debate.
- **Summary limit:** the marked Kukkiwon-derived passages total under 200 words, and the origins summary is 100–125 words in exactly three paragraphs. The roles paragraph cites its own founding and introduction sources.
- **Photos:** licensed WebP files of the stated size, under 200 KB, with descriptive alternative text. Each credit has the author, source page, licence link, licence name and the change note. The 2026 photo is not passed off as archival, and the CC BY-SA adaptation keeps its licence.
- **Self-contained:** same-origin images, no scripts or embeds, and external links only to the cited sources.
- **Full suite:** 830/830 (`npm run check` on `feat/taekwondo-history-2026-11-19` from main `a1afe57`, with Batch 39's motion, tests and digests unchanged), and `git diff --check` is clean.

### Browser check (Claude)
- The overlay's own preview server (CSP enforced), at desktop width and 375 px: no console errors and no horizontal overflow.
- Kukkiwon's two pages were re-read on 19 November 2026 for the narrative.
- **Release preview (port 8899, this branch):** all 11 timeline events and the 1946–1960 period entry render; the footer link is present on the page; there's no inline script, no console error and no horizontal overflow.

### Root QA (19 November, independent review)
- **Focused tests:** 28/28 history and site tests.
- **Layout:** compared outside the footer against HEAD, all 66 existing HTML pages have only the footer change.
- **Browser, at desktop width and a real 390×844:** no horizontal overflow; both photos load; all 11 timeline entries show; the anchor headings clear the header; the source and licence credits are visible.
- **Source:** the primary Kukkiwon page was rechecked live for the modern-history narrative.
- **CI:** Batch 39's main CI has also passed.

## Batch 41 — referee guide and 3D referee practice (item 64)

### Change
- **New page `/referee-guide.html`**: a sourced, plain-language guide to officiating sparring. Every rule statement names its edition, article and printed page. It links to the matching practice scenario.
  - **Who decides what:** the PSS, the judges, the centre referee, the Review Jury and the technical assistant (WT Art. 12.2.3, 13, 20.3.2).
  - **How a bout runs:** WT Art. 7 and 10.1–10.4.7.
  - **What scores:** permitted techniques and areas (Art. 11) and the Art. 12.3 table of 1, 2, 3, 4 and 6 points, each with who decides it.
  - **Penalties (Gam-jeom):** the Art. 14 acts with their Explanations (printed pp. 37–40). An ordinary Gam-jeom gives the opponent 1 point. In the last ten seconds only the cases the rules list give 2; there is no blanket doubling.
  - **Commands:** Art. 10.4, and Art. 18 Explanation #2.
  - **Stoppages, knock-downs and reviews:** Art. 17–19 and Art. 21, the IVR and the technical card. The guide says plainly that it gives no medical or return-to-play advice.
  - **AAU youth and Grassroot divisions:** AAU Art. 9, 11, 22 and 23, compared in a table. A note under the table lists the two WT rules that don't carry over to youth safety divisions: there's no 8-count for any head kick (one strong enough to need it is excessive; strong trunk kicks keep the standard knock-down procedure, AAU Art. 22.3.7 and 22.3.9, p. 60), and there's no fall exception after a turning kick to the head (Gam-jeom for falling, Art. 22.4.3–22.4.4, p. 60). The WT fall-exception row and the WT count rule both link to this note.
  - **Becoming a referee:** WT Art. 20.3.1 and real clinic routes: USATKD University's kyorugi referee courses, AAU Taekwondo, and WT's rules directory.
- **New page `/referee.html`**: watch an exchange in a 3D arena, choose what the scoreboard should show, then see the answer, who decides it and the article that says so.
  - **Arena:** an octagonal mat (apothem 4.0 m) whose boundary line turns red when a foot crosses it. Two fighters built from the lesson avatar's detailed rig, each in a continuous trunk protector (hogu) worn over the jacket, plus a head protector on the head bone. The hogu is a moulded shell around the front, ribs and back, with armholes and dark binding along its top and bottom edges.
  - **Playback:** play, pause, replay, a scrubber, speeds of 0.25× (the default), 0.5× and 1×, side, referee and overhead views, and drag/pinch orbit. A gold flash marks contact. The round clock is overlaid.
  - **For each scenario:** the evidence the officials have (round clock, PSS, judges), a numbered text description that is enough to answer without the 3D view, and three or more answers. Feedback lists each award with who decided it and the citation, names the fighter (for example "Gam-jeom to Hong (red)"), and links the source rulebook.
  - **Statements:** "Practice only": it is not certification or an official interpretation, and TKDflow is not affiliated with World Taekwondo or AAU Taekwondo. Progress is kept only in this browser (`localStorage`).
- **Code:**
  - `js/referee/rules.js`: three dated profiles, the citation strings, and `decide(profile, facts)`.
  - `js/referee/fighter.js`: posing and contact geometry, including the trunk-protector shell. The arena draws that shell, the scoring maths tests against it, and the strikes aim at it.
  - `js/referee/scenarios.js`: the 16 exchanges.
  - `js/referee/framing.js`: camera framing. It fits each scenario's camera to both fighters across the whole exchange.
  - `js/referee/arena.js`: the three.js scene, using the vendored three.js r187 and the lesson avatar's `avatar-core.js`.
  - `js/pages/referee.js` and `css/referee.css`.
  - There are no new accounts, database tables, permissions, credentials or third-party scripts. The pages run under the existing CSP.
- **Profiles and sources:**
  - **WT 2026:** WT Competition Rules and Interpretation, in force as of 1 November 2026 (the PDF hosted by the Dutch federation, plus WT's rules directory).
  - **AAU youth:** light-contact safety rules for all belts aged 5–11 and colour belts aged 12–17.
  - **AAU Grassroot:** no head contact.
  - Both AAU profiles come from the AAU Taekwondo Competition Rules & Regulations Handbook, effective 11-01-2026, linked from AAU Taekwondo's Rules menu.
- **Where to find it:** `layout/pages.json` (both pages, key `events`, in the sitemap), footer links "Referee guide" and "Referee practice", two Competitions posts in `data/community.json`, and a paragraph in `first-tournament.html`. The other pages change in the footer only (`sync-layout`).

### Scenarios (16, deterministic; Chung is blue, Hong is red)
| Profile | Scenario (clock) | Scoreboard and who decides |
|---|---|---|
| WT 2026 | Roundhouse kick to the trunk (0:42) | Blue +2, PSS |
| WT 2026 | Roundhouse kick to the head (0:51) | Blue +3, PSS |
| WT 2026 | Straight punch to the trunk (1:15) | Blue +1, PSS and judges |
| WT 2026 | Back kick to the trunk (0:33) | Blue +4: 2 by the PSS, plus 2 turning points by the judges |
| WT 2026 | Spinning kick to the head (0:58) | Blue +6: 3 by the PSS, plus 3 turning points by the judges |
| WT 2026 | A light trunk kick the sensors don't register (0:47) | No points, and no turning bonus |
| WT 2026 | A punch to the head (0:36) | Gam-jeom to Hong: Blue +1, referee |
| WT 2026 | A punch to the head with 6 seconds left (0:06) | Still Blue +1: not one of the doubled cases |
| WT 2026 | A kick to the thigh (1:04) | Gam-jeom to Hong: Blue +1, referee |
| WT 2026 | Stepping over the boundary line (0:40) | Gam-jeom to Hong: Blue +1, referee |
| WT 2026 | Stepping over the line with 8 seconds left (0:08) | Blue +2, referee (WT 14.4.1.1 / 12.3.5.1) |
| WT 2026 | Pushed over the line (0:25) | Gam-jeom to Chung for the prolonged push: Red +1; Hong's crossing isn't penalised |
| WT 2026 | A scoring back kick, then a fall (0:19) | Blue +4; the fall after a scoring turning kick isn't penalised |
| AAU Grassroot | A kick that touches the head (0:30) | Gam-jeom to Chung: Red +1, referee |
| AAU Grassroot | A head kick that misses (0:44) | No points; the referee may give a verbal warning |
| AAU youth | A colour belt's light spinning kick to the head (0:50) | Blue +3, judges |

### Tests (`tests/referee.test.mjs`, new, 14)
- **Answers:** each scenario's answer matches a table written from the rule texts independently of `rules.js`. Exactly one option is correct, and every award cites an article and a printed page.
- **Rules, profile by profile:**
  - **WT points and who decides:** a punch needs the PSS and the judges, and there's no turning bonus without a PSS score. On a turning kick the PSS scores the kick and the judges add the turning points.
  - **WT penalties:** ordinary Gam-jeom gives the opponent 1. In the last ten seconds, crossing the boundary, falling and avoiding give 2 (10 s doubles, 11 s doesn't). Pushing, attacks below the waist, hand-to-head and misconduct stay at 1. The two exceptions (the pushed-out fighter, and a fall after a scoring turning kick) are explained with their page citations rather than skipped.
  - **AAU youth:** a light head kick scores 3, with no turning bonus to the head; a turning kick to the trunk still scores 4.
  - **AAU Grassroot:** any head touch is misconduct (opponent +1), and a miss draws a verbal warning only.
- **Geometry (measured at 60 fps):**
  - Every contact lands on the stated scoring area at the stated moment, and nothing touches earlier:
    - kicks and punches: 1.2 cm into it at the contact time;
    - the light trunk kick the sensors don't register: 0.4 cm;
    - the AAU light head contacts: 0.6 cm;
    - the kick below the waist: 2.7 cm.
  - Each strike is 70–108 cm away a quarter second earlier.
  - The Grassroot miss passes 10.0 cm from the head.
  - The boundary crossings come from the sole points: Hong (red), right foot, at 1.417 s (both boundary scenarios) and at 1.442 s when pushed, within 50 ms of the stated times. The other fighter stays inside.
  - Both hands stay on the trunk protector for the whole prolonged push (0.9–1.9 s).
  - The falling fighter is up at the kick and down by 2.15 s (pelvis 0.42 m).
- **Fighters:** bone lengths stay constant, feet stay on or above the floor, the bodies never overlap, and every replay is deterministic in any order.
- **Text alternative:** every scenario can be answered from its text alone. The clock, the PSS result and the judges' view are stated, and the last-ten-seconds scenarios say so in words.
- **Page:** labelled controls, a live feedback region, the practice-only statement, the source links and the clinic routes.
- **Guide:** covers the officiating basics with article and page references, avoids certification and medical advice, and links the practice scenarios. Both pages are linked from the footer, the tournament guide and Community.
- **AAU youth rules:** they don't inherit WT's count or its fall exception.
  - The same turning head kick and fall gives Blue +6 with no penalty under WT, but Blue +3 and Red +1 under AAU youth, cited to Art. 22.4.3–22.4.4, p. 60. In the last ten seconds that fall gives Red +2.
  - `countAfter()` gives no count for a youth head kick (excessive, Art. 22.3.7) and the standard procedure for the trunk (Art. 22.3.9).
  - Cases the sources here don't settle are refused rather than guessed.
  - The WT fall scenario is now decided by the profile instead of being pre-cleared.
  - The guide's note and both cross-links are checked.
- **Trunk protector:**
  - **Proportions:** 38–44 cm wide (widest at the chest), 31.5 cm tall at the front, lower at the armholes, with a flat front.
  - **Drawn shell matches the scoring surface:** every drawn vertex, placed as the arena places it, lies within 2 mm of the scoring surface in all scenario poses.
  - **The real jacket stays inside:** the shipped avatar is skinned on the CPU and the jacket's torso vertices checked at 0.1 s steps through every exchange (356,283 positions over 1,024 frames). The worst is 1.2 mm, and the front panel is 2.07 cm over the jacket.
  - **The test catches the old problem:** checked the same way, the old ellipsoid had 162,481 of those jacket positions outside it, so the test fails on the old gear.
- **Page:**
  - Zoom in, Zoom out and Reset view buttons.
  - The heading can take focus, with header clearance.
  - The first scenario names Hong's red trunk protector, and "blue-and-red" appears nowhere.
- **Camera framing:** both whole fighters stay in the picture at zoom 1, with a margin.
  - **Landmarks:** at every 1/30 s of all 16 scenarios, every landmark (soles, ankles, knees, hands, head and trunk protectors) stays within 0.9 of the picture edges. This holds for the default view, every preset, and an orbit sweep (every 30° of azimuth at elevations of 2°, 16°, 40° and 70°).
  - **Real meshes:** the shipped avatar is skinned on the CPU (skin, dobok, belt, hair, plus the drawn hogu) at 0.4 s steps, contact, the end and the fall. Seen from the default, side, referee and overhead views, no vertex passes 0.97 of the picture edge; the worst is 0.898.
  - **Catches the old bug:** the same check on the old camera (4.6 m from the midpoint of the pelvises) finds crops, so the test fails on it.
  - **Arena wiring:** the arena uses this framing, the presets and Reset view return to zoom 1, and zooming out stays inside the fog.
- **Full suite:** 844/844 (`npm run check` on `feat/referee-training-2026-11-19` from main `c97965e`), and `git diff --check` is clean (rerun after the review fixes below). History, the footer and Batch 39's motion files are unchanged apart from the two footer links.

### Browser check (Claude, release preview on port 8899)
- **Desktop:**
  - The 0:08 boundary scenario plays in real time: the crossing is at 1.60 s at 0.25× and the clip ends at 3.20 s.
  - Answering "Blue +2" gives Correct, with the referee as decider and the WT 14.4.1.1 / 12.3.5.1 citations. From overhead, the red line marks Hong's crossing.
  - No console errors.
- **Phone (375 × 812):**
  - Neither page scrolls sideways.
  - The arena is 343 × 193 and loads. From the side, the spinning kick meets the head protector at 1.50 s. From the referee's position, Hong's body hides the contact, as it would in a real ring, and orbiting shows it.
  - The guide's three tables fit at 343 px.
  - All 16 practice links in the guide open real scenarios.
- **Fixes from this check:**
  - Feedback now names the penalised fighter.
  - On narrow screens, the evidence list stacks its labels above the answers.
  - An unused helper was removed from the boundary test.

### Review fixes (root's first simulator review, 19 November)
- **Trunk protectors were buried in the jacket.** The ellipsoid gear (radii 19.5 × 21.5 × 17.5 cm, centred 3.5 cm forward) showed only red patches and a blue oval through the dobok, as root's screenshot showed.
  - **Measured:** ray-casting the skinned jacket on the posed rig showed why. The jacket is flat in front, about 16.5 cm ahead of the pelvis, about 17–19 cm to each side and wider at the lats. The ellipsoid tapered top and bottom, so only its middle band cleared the jacket.
  - **Fitted:** height by height, with about 2 cm of clearance, a superellipse with a squarer front (exponent 6) and a rounder back (3.5), around an axis 4 cm in front of the pelvis. It runs from just above the belt (4.5 cm) to 36 cm at the front, 22 cm at the sides and 32 cm at the back.
  - **Shared:** the shell is placed each frame with the scoring transform (pelvis, chest yaw, lean) instead of a rest-pose bone offset, and the strikes aim at it.
  - **Solver fix:** a back kick then bounced between two poses: a near-horizontal leg turns its knee as the foot moves, so the heel overshoots. `landOn` now halves its steps after four passes (up to 48 passes, still deterministic). Every contact lands where it is meant to.
- **Heading focus:** `rf-title` had no `tabindex`, so the focus call did nothing.
  - It is now `tabindex="-1"`, focused with `preventScroll`, and its container is scrolled into view with `scroll-margin-top: 84px`, instantly when reduced motion is set.
  - Checked at 375 × 812: Next scenario puts focus on the new heading, 15 px below the 69 px header.
- **First scenario text:** "the blue-and-red scoring area of Hong's trunk protector" is now "Hong's red trunk protector".
- **Zoom without pinching:** Zoom in (×1.25), Zoom out and Reset view (side view, 4.6 m) buttons, in a labelled group. The hint mentions them.
- **AAU youth distinctions:** the handbook's printed p. 60 (Art. 22.3.7, 22.3.9 and 22.4.3–22.4.4) is added to the guide, the rules engine and the tests, as above. The guide still gives no medical or return-to-play instructions of its own.
- **Browser (release preview, port 8899):**
  - **Desktop:** both fighters wear a continuous hogu over the jacket, wrapping round the back, with armholes and binding. The roundhouse kick visibly meets Hong's red protector at 1.50 s, with the gold flash. Zoom in, the referee view and Reset view all work.
  - **Phone (375 × 812):** the protectors read clearly, the zoom buttons wrap onto their own row, and Next scenario brings the new heading into view.
  - **Console:** no errors from the page.

### Review fix 2 (root, 19 November): the camera cropped a fighter's feet
- **The problem:** the camera stood 4.6 m from the midpoint of the two pelvises, whatever the exchange. From the referee's angle (azimuth 35°, elevation 22°) the near fighter's feet left the picture. Root's independent projection found 20 cropped landmarks, the worst being the `wt-boundary` end at NDC y −1.096.
  - **Reproduced:** on the shipped meshes, the old camera crops in 24 scenario/view/time combinations, the worst being `wt-boundary` at 3.20 s, referee view, y −1.125. Root's other example, `wt-trunk-kick` at rest, is among them.
- **The fix, in `js/referee/framing.js`:**
  - Each scenario gets one framing: both fighters' landmarks sampled every 1/30 s through the whole exchange, and the middle of their bounding box as the look-at point. The camera no longer follows the pelvises.
  - For any azimuth and elevation, the camera stands just far enough back for every landmark to stay within 86% of the picture's half-width and half-height. Typical distances are 3.8 m side-on, 5.4–5.9 m from the referee's position and 2.8–3.3 m from overhead.
  - The default view, the presets, Reset view and plain orbiting all use this zoom-1 distance. Pinch, the wheel and Zoom in/out change only a zoom factor (0.6–3), so only deliberate zooming in can crop.
  - Motion, timing and scoring are unchanged.
- **Small fix found during the check:** when the fighters finished loading, the page reloaded the scenario and reset a scrub made while loading back to 0 s. The arena now just redraws.
- **Browser (port 8899):**
  - At desktop width, from the referee's angle: Hong's (red's) right foot at the end of `wt-boundary` is in the picture with a margin, and the fall in `wt-turning-then-fall` is framed whole.
  - At 375 × 812, from the referee's angle at 1.60 s of `wt-trunk-kick`: both fighters are whole, feet included.
  - No console errors.
- **Root confirmed:** the protector appearance is approved, heading focus settles 107 px below the top at desktop width, and the zoom and reset buttons work.

### Root QA (19 November, final independent review: passed)
- **Focused tests:** 43/43 (referee, site and history).
- **Through the real interface:** all 16 correct answers give the right score, the official who decides it, and the source feedback. A deliberately wrong answer also explains the correct result.
- **Camera:** an independent three.js projection checked 239,360 landmarks at 60 fps across all 16 scenes and eight view angles. There are no crops, and the worst NDC magnitude is 0.8554.
- **Desktop:** at the end of the boundary scenario, from the referee's view, both fighters are whole.
- **Phone (390 × 844):** Next scenario focuses the new title below the header, both fighters fit, and nothing overflows.
- **Guide:** eight sections. All three tables fit at 358 px, and the AAU youth count and fall distinctions are present.
- **Layout:** of the 66 existing HTML pages, all except the tournament guide have only footer changes. The tournament guide's two new links were reviewed. The motion and avatar files are unchanged.

### Known limits
- **Fighters:** they're posed from a small set of keyed stances and techniques on the lesson rig. There's no foot roll or weight shift beyond the keyed poses, and no physics.
- **Contact:** shown geometrically. Sensor thresholds and impact force aren't modelled; the PSS result is part of each scenario's evidence.
- **Protector fit:** the shell is fitted to the lesson character's jacket. The elbows in guard can touch its sides, as they do in real sparring. During the fall, one transient frame comes within 1.2 mm of the shell.
- **AAU youth:** there is no paired youth turning-head-kick-and-fall scenario yet. The rule is in the engine, the guide and the tests, and the scenario could be added later.
- **Rule coverage:** the scenarios cover common decisions only. They don't include knock-downs, the IVR or the technical card.
- **Practice only:** this isn't certification or an official interpretation. Rulebooks change, and the on-screen edition dates say which ones were used.

## Batch 42 — a visual video gallery (item 65)

### Change
- **New page `/videos.html`, "Watch and learn"** (`layout/pages.json` key `forms`, in the sitemap), with `css/videos.css` and `js/pages/videos.js`.
- **Seven reviewed videos, shown as a visual gallery.** Each card has:
  - the publisher's own YouTube thumbnail (the page's `og:image`, `i.ytimg.com/vi/<id>/maxresdefault.jpg`), with a running-time badge;
  - type and tradition tags, and a plain-language heading;
  - the video's original title (the Kukkiwon titles in Korean with their English) and an accurate publisher label;
  - two or three concise "Watch for" notes;
  - a red "Watch on YouTube" button, and a link to the matching TKDflow page.
- **Thumbnails:** loaded remotely with `width="1280" height="720" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt=""`. The thumbnail is also a mouse shortcut to the video, but it is `aria-hidden` and `tabindex="-1"`, so keyboard and screen-reader users get the one real link: "Watch on YouTube", named after the video for screen readers.
- **If a thumbnail can't load:** it is hidden, and the 16:9 frame shows a navy play panel with the running time. This also happens when YouTube serves its small grey placeholder (width under 320 px). Without JavaScript the panel sits under the image. The watch link works either way.

| Card | Original title | Publisher label | Time | Context | Onward |
|---|---|---|---|---|---|
| Taegeuk 1 (`__4pltpaPJo`) | 유급자 품새 교육 \| 태극 1장 (Color Belt Poomsae Education \| Taegeuk 1 Jang) | Kukkiwon, official channel | 21:11 | — | Taegeuk Il Jang lesson |
| Taegeuk 8 (`djVVT-fnZkw`) | 유급자 품새 교육 \| 태극 8장 (Color Belt Poomsae Education \| Taegeuk 8 Jang) | Kukkiwon, official channel | 17:55 | — | Taegeuk Pal Jang lesson |
| Koryo (`mGa60JDtWmg`) | KORYO | Kukkiwon, official channel | 22:04 | — | Koryo lesson |
| Chon-Ji (`EZGF16nVOlU`) | Chon-Ji Tul (천지틀) - Performed by Master Pak Chung Song 박충성 | ITF HQ channel, linked from the Czech Taekwon-Do ITF federation | 0:48 | — | Chon-Ji lesson |
| Songahm 1 (`wJG2mmTkFOk`) | Songahm 1 - White Belt Form | ATA Martial Arts Master T, independent instructor | 7:56 | — | Songahm 1 lesson |
| Tokyo 2020 (`p4N1jaCAB3U`) | Taekwondo Mens +80kg Gold Medal bout \| Tokyo 2020 Replays | Olympics, official channel | 26:28 | Held in 2021 under the rules of the time, so the scoring differs from today's. | Referee guide |
| Dakar 2026 (`9h6tDY4GB54`) | Jordan Win a THRILLER! \| Taekwondo Mixed Team Final #Dakar2026 | Olympics, official channel | 10:38 | A mixed-team format with substitutions, shown as edited highlights. | Referee practice |

- **Titles:** the original titles come from each page's `og:title` (root's `research/gallery-thumbnail-sources.json`), with decorative emoji left out. Correction: the first draft gave the Tokyo title as "Men's"; the published title is "Mens".
- **Time stamps in the notes:** Taegeuk 1 at 9:25, 11:35 and 15:44; Taegeuk 8 at 3:54 and 13:14; Koryo at 3:06, 4:05 and 6:51; Songahm 1 from 2:20; Tokyo's round 1 at 2:54. The Dakar card has none.
- **Shorter copy:** the long hosting, affiliation and review note and the repeated caption warnings are removed. Only Tokyo and Dakar carry a brief context line. Master T's actual channel name is kept and labelled as an independent instructor, with nothing implying ATA endorsement.
- **Security policy:** `img-src` is now `'self' data: https://i.ytimg.com`. Every other directive is unchanged: script, style, font and connect sources, `frame-ancestors 'none'`, `object-src 'none'`, no `frame-src`, no iframes, and no new scripts. `tests/site.test.mjs` pins the full directive map.
- **About:** the public-lessons privacy paragraph keeps its self-hosted fonts, animations, audio and scripts sentence and adds one: "The preview images on the video gallery are supplied by YouTube, and watching a linked video opens YouTube, under YouTube's own privacy practices." There is no consent flow or banner.
- **Filters:**
  - **Show:** All, Forms or Sparring. **Tradition:** All, WT/Kukkiwon, ITF or ATA.
  - Each is a labelled group of `aria-pressed` buttons, with a polite live count.
  - A combination with no matches offers "Show all videos". Without JavaScript the filter bar stays hidden and every card shows.
- **Where to find it:** a "Video gallery" footer link after "History of taekwondo", one sentence in the history page's Watch section, the link from About, and a link back to the history page. Every other page changes in its footer only.

### Tests (`tests/videos.test.mjs`, new, 6; `tests/site.test.mjs` CSP map updated)
- **Seven cards, as published:** exactly seven, against a table written from the source notes and `og:` data (id, original title, publisher, running time, type, tradition). Each card's thumbnail markup and URL, its one "Watch on YouTube" action, and its onward page are checked. Notes are two or three, under 120 characters each, with no quotation marks, and every time stamp falls inside the video.
- **Labels and copy:** the ITF HQ and Czech federation label. Master T is labelled an independent instructor and never official. Only Tokyo and Dakar carry context, in their exact brief wording. The Dakar card has no time stamp other than its running time. The long note and caption warnings are absent.
- **Outside requests:** seven `i.ytimg.com` images, all lazy-loaded with no referrer. No iframe, embed or extra script. External hosts are limited to i.ytimg.com, youtube.com and taekwondo.cz. YouTube appears in the CSP once, in `img-src`, with the other directives intact. No other page loads an outside image.
- **Thumbnail failure:** `thumbFailed` treats a broken image or YouTube's 120 px placeholder as failed and an image still loading as not failed. The handler is wired, and the frame keeps its size, colour and play glyph.
- **Filters and links:** the counts for every combination, the empty state, the manifest, sitemap, footer and history links, and About's privacy sentence.
- **Full suite:** 850/850 (`npm run check` on `feat/video-gallery-2026-11-19` from main `8c7002e`), and `git diff --check` is clean. The published referee and guide pages change by their footer line only; the motion, avatar and referee scripts are unchanged.

### Browser check (Claude)
- **Release preview (port 8899, restarted by root, enforcing the new policy):**
  - The policy reads `img-src 'self' data: https://i.ytimg.com` with every other directive unchanged.
  - All seven thumbnails load at 1280 px with `no-referrer`, and i.ytimg.com is the only outside host contacted.
  - About shows the new sentence.
- **Same branch on a temporary server (port 8924, now stopped):**
  - **Desktop (1280 × 900):** a three-column visual grid with no overflow or console errors.
  - **Failure test:** pointing two cards at a missing thumbnail and a non-existent video got YouTube's 120 px placeholder. Both were hidden, the navy play panel with the running time showed instead, and "Watch on YouTube" still pointed at the right video.
  - **Phone (375 × 812):** filtering to Sparring shows two cards ("Showing 2 of 7 videos."), with no overflow, full-width thumbnails, the brief Tokyo context, and the watch button above the referee-guide link.
- **First version (link-only cards, before root's review):** the filters (Forms with ATA gives Songahm 1 only; Sparring with ITF gives the empty state and reset) and the 375 px layout were checked on 8899 and the scratch overlay.

### Release correction
- **About:** the privacy notice's "Last updated" date changes from 17 to 19 November 2026, because this release adds the YouTube preview-image sentence to that notice.

### Root QA (19 November, independent: passed)
- **Filters:** all 12 combinations of type and tradition passed.
- **Thumbnails:** all seven actual thumbnails loaded at 1280 px. With i.ytimg.com blocked, all seven showed usable fallback panels, and their original watch links still worked.
- **Phone (390 × 844):** the layout fits with no horizontal overflow.
- **Reviewed:** the privacy paragraph, the history-page link, and the CSP change (image host only).
- **Checks:** root's focused checks passed 42/42, and the server tests 12/12.

### Known limits
- The thumbnails come from YouTube and the videos open on YouTube; About says so.
- Time stamps rely on the source notes and transcripts. Root sampled parts of each video, not every minute.
- Publishers can rename videos or change thumbnails; the cards show the titles as of 19 November 2026.

## Batch 43 — consistent camera wording and links to the new learning pages (item 66)

### Audit (19 November, the public site after Batch 42)
- **Fixed-view wording:**
  - The 22 data-driven lessons said "Use the camera views and slow playback…".
  - All 23 lesson descriptions ended "…slow playback and camera views".
  - The home "Study a form" card and the Community "forms" post also said "camera views".
  - The 22 lessons said "Camera labels refer to the starting stance", but the direction labels exist only in the screen-reader camera status.
  - The player and Start here already describe the turnable camera correctly. A forum guide's "two camera views" means two viewpoints, which is still accurate, so it is unchanged.
- **Stick-figure imagery: none found on the public site.**
  - Every lesson thumbnail (`assets/forms/*.webp`) and the social images (`og-animation-v2.png`, and `og-image.png` with `social-card.svg` at the legacy address, pinned by `tests/site.test.mjs`) show the current full-body 3D character.
  - The inline SVGs are interface icons.
  - The procedural avatar appears only if the detailed model fails to load.
- **Links to the new pages, from page content outside the header and footer:**

| Page | Before |
|---|---|
| History | 1 (the gallery) |
| Video gallery | 2 (About, History) |
| Referee guide | 3 (the tournament guide, referee practice, the gallery) |
| Referee practice | 3 (the same three) |

  For comparison, Start here had 31 and Find a technique 28.

### Change
- **Lessons (22 pages):**
  - "Turn the camera to any side and slow the playback to study stance, target height and movement paths."
  - "Camera directions, such as front or left side, are measured from the starting stance." These are the words the camera announces.
- **Descriptions (23, `layout/pages.json`, synced into the meta tags):** "…slow playback and a camera you can turn to any side".
- **Home:**
  - The "Study a form" card says "a camera you can turn to any side" and adds "Watch the video gallery →".
  - The Events card adds "Referee practice →".
- **Start here:**
  - The styles section ends: "For how these organizations came about, read the short history of taekwondo. To see each style performed, open the video gallery."
  - The tournament section adds: "To understand sparring scores and penalties, read the referee guide and try the 3D referee practice."
- **Forms library:** the hero tools list adds "Video gallery" and "History of taekwondo".
- **Events:** the first-tournament notice adds "Learning how sparring is scored? Read the referee guide or try the 3D referee practice."
- **Community:** the "forms" post says "a camera you can turn to any side".
- **Not changed:** account permissions, the age policy, founder facts, About, the lesson player, the motion, referee and gallery code, and the CSP.

### Tests (`tests/consistency.test.mjs`, new, 2)
- **Camera wording:** no public page, page description or Community post says "camera views" or "Camera labels". All 23 descriptions say "a camera you can turn to any side". The 22 data-driven lessons carry both new sentences, and their direction words match those in `camera-rig.js`. Home uses the new wording.
- **Links:** History, the video gallery, the referee guide and referee practice each have at least three in-content links, from the named hub pages, at the stated places.
- Both tests fail on the Batch 42 tree (it still has "camera views", and History has one in-content link).
- **Full suite:** 852/852 in the overlay, and `git diff --check` is clean.
- **Integrated (19 November):** applied on `feat/site-consistency-2026-11-19` from main `9f3c1ed` (Batch 42 published) using the 31-file allowlist; the patch applied with no fuzz, and the changed files are exactly the allowlist. `npm run check` passes 852/852, `git diff --check` is clean and the layout is in sync. On the release preview (port 8899), the new sentences and links appear on Start here, Home, Events and the Koryo lesson (including its meta description), with no console errors.

### Browser check (overlay preview, port 8925)
- **Start here:** both new sentences appear in the styles and tournament sections.
- **Home:** the cards show "Watch the video gallery →" and "Referee practice →".
- **Events:** the notice shows the referee links.
- **Forms library:** the tools list shows "Video gallery" and "History of taekwondo".
- **Koryo lesson:** shows both new camera sentences.
- No horizontal overflow on desktop or at 375 px, where the forms tools wrap onto three lines.

### Root QA (19 November, independent review: passed)
- **Focused checks:** 38 (consistency, site and contrast tests).
- **Phone (390 × 844):** the forms library tools fit with no overflow, and the video gallery link opens the gallery. The home card links fit.
- **Desktop:** Start here has all four new in-content links, and Events has both referee links.
- **Koryo:** the camera guidance matches the player.
- **Overflow:** none on any of these pages.
- **Evidence:** `outputs/tkdflow-ten-hour-session-2026-11-18/batch-43-site-consistency`.

### Known limits
- The audit looked for wording, imagery and links. It didn't review page layouts beyond the edited spots.

## Batch 44 — a referee Practice view (item 67)

### Design
- **Watch and call in one place.** Desktop: from 960 px, the arena sits on the left and a compact call panel on the right. The panel holds the evidence (round clock, PSS, judges), the question with its answers in a 2 × 2 grid, the feedback, the step-by-step text description, and Next. The arena column stays in view while you scroll, so the feedback and the citations can be read beside the replay.
- **A scenario bar instead of a long list first.** The scenario's profile and title, Previous and Next, "Scenario n of 16" and Focus mode. All 16 scenarios follow below the practice area as a grid of tiles, numbered, with their profile, and marked ✓ or ✗ once answered.
- **Phone in about one screen.** One column: the bar (arrow-only Previous and Next on phones, still named "Previous scenario" and "Next scenario"), the whole arena, playback with a full-width scrubber, one row of camera and zoom buttons, the evidence and the answers. The drag hint is hidden on phones.
- **Optional focus mode, like the lesson Study view.** The practice area fills the window and the rest of the page is hidden, so keyboard focus stays in it. The arena is sized from the window height, keeping 16:9, so the whole arena and its controls fit together. The toggle reports `aria-pressed`. Escape or the toggle leaves, restoring the scroll position and returning focus to the toggle.
- **Never cropped.** The canvas is 16:9 in every mode, the shape the Batch 41 camera framing fits both whole fighters into. No layout rule changes its height or aspect.
- **Progress, kept in this browser and said so.**
  - The line under the panel shows, for example, "1 of 2 answered correctly, 2 of 16 tried", followed by a note that changes with what storage actually did:
    - "Saved in this browser only."
    - "Some saved answers couldn't be read and were removed; the rest are saved in this browser only."
    - "Earlier progress in this browser couldn't be read, so it was reset."
    - "This browser isn't saving progress, so it lasts only until you leave the page."
    - "Progress cleared from this browser."
  - **Reset progress** opens an inline confirmation ("Clear your answers for all 16 scenarios from this browser? This can't be undone."), with focus on the safe choice, "Keep progress". Escape keeps the progress. A status message announces the outcome, and focus returns to the reset button, or to the scenario heading once there is nothing left to reset. The button is disabled when there is nothing to reset.
- **The text description:** now "What happens, step by step", a disclosure in the panel. The canvas is described by its steps (`aria-describedby="rf-steps"`). The disclosure opens by itself if the 3D view can't load.

### Change
- `referee.html`: the practice section (bar, stage, panel, progress), and the scenario list moved below it. Every existing control id is kept.
- `css/referee.css`: the two-column practice layout, the compact panel, the phone rules and focus mode.
- `js/pages/referee.js`: Previous and Next, the count, focus mode, the reset confirmation, and progress through the new module. The rules, the feedback and the arena calls are unchanged.
- `js/referee/progress.js` (new): `sanitize` keeps only the 16 known scenario ids with true/false results. `createProgress` reads, repairs, probes and writes storage and reports its status; `progressText` and `savedNote` give the labels. It uses the same storage key (`tkdflow.refereePractice.v1`) and stores only `{scenarioId: true|false}`, with nothing sent anywhere.
- **Unchanged:** the rules engine, the scenarios, the fighters, the arena, the framing, the scoring and all 16 answers. There are no new requests, accounts or scripts.

### Tests (`tests/referee-practice.test.mjs`, new, 6; `tests/referee.test.mjs` unchanged and passing)
- **Validation:** known ids with booleans survive. Unknown ids, non-boolean values, arrays, numbers, strings, unreadable JSON and `__proto__`/`constructor` keys are dropped, with no prototype pollution.
- **Recovery and honest labels:**
  - **Healthy storage:** valid answers load, recording writes clean JSON, and invalid records never reach storage.
  - **Damaged data:** partly unreadable data is repaired and rewritten; wholly unreadable data is cleared.
  - **Blocked or missing storage:** the page works for the visit, and the label never claims saving.
  - **A write that starts failing later:** the label changes at once.
  - **Reset:** it clears storage, or only the current visit if storage refuses.
- **Labels and privacy:** the exact label texts. There are no fetch, beacon, cookie, sessionStorage or Supabase calls in the practice code, and all storage goes through `progress.js`. Every scenario still has exactly one correct answer from the rules.
- **Layout:** the practice parts appear in reading order, the scenario list comes after them, the desktop grid keeps the arena in view, the answers are a 2 × 2 grid, and the phone rules apply. The arrow-only buttons keep their full names.
- **Framing:** every canvas rule keeps 16:9, no viewer rule sets a height, and focus mode sizes the arena by width from the window height.
- **Focus mode and reset:** the toggle markup and `aria-pressed`, the hidden page parts, the fixed practice area, scroll restoration, and Escape (closing the confirmation first, then leaving focus mode and returning focus to the toggle). The labelled confirmation, focus on the safe choice, the status announcement, the disabled reset when there is nothing to reset, and no `window.confirm` or `alert`.
- **3D fallback:** if the arena reports an error, or the browser has no WebGL, the step-by-step text opens by itself.
- **Naming:** the progress method is `setResult`, not `record`, because `tests/age-nav.test.mjs` treats any `.record(` call in a page script as an age-eligibility writer, and that test is left unchanged.
- **Full suite:** 856/856 in the overlay, `git diff --check` is clean, and the layout is in sync.

### Browser check (Claude, overlay on port 8926)
- **Desktop (1280 × 800):**
  - The arena (814 × 458) sits beside the panel, with the evidence, the question and all four answers visible at once.
  - Answering "Blue +2" in the trunk kick showed "Correct." beside the arena, and storage held only `{"wt-trunk-kick":true}`.
- **Reset, by keyboard:**
  - Enter opened the confirmation with focus on "Keep progress". Escape kept the progress ("Progress kept.") and returned focus to Reset.
  - "Clear progress" removed the key, re-enabled the answers, cleared the ✓ marks, announced "Practice progress cleared from this browser.", disabled Reset and moved focus to the heading.
- **Malformed storage:**
  - Mixed data (`wt-punch: "yes"`, an unknown id) kept `wt-head-kick ✓` and `wt-boundary ✗` and rewrote storage cleanly.
  - `{not json` was cleared, and the label explained what happened.
- **Focus mode (desktop):** the header and footer are hidden and the arena is 878 × 494 (1.778). The playback controls end at 622 px and the answers at 347 px of 800. Escape returned focus to the toggle and the scroll position to 300 px.
- **Phone (390 × 844), normal view:** the first layout left the second row of answers 40 px off-screen. With the arrow-only scenario buttons and one camera row, the heading, the whole arena, playback, camera, evidence and every answer fit, the answers ending at 792 px. There is no overflow.
- **Phone, focus mode:** the arena is 366 px wide at 16:9, and everything through Next scenario fits in 844 px.

### Root QA (19 November, independent: passed)
- **Focused tests:** 33 (referee practice, referee and contrast).
- **Desktop (1512 × 828):** the whole canvas and the decision controls are visible together.
- **Phone (390 × 844), focus view, all 16 scenarios:** every camera control fits, there is no horizontal overflow, and every answer button's bottom edge falls between 702 and 771 px.
- **Feedback:** the first correct answer showed the source feedback.
- **Progress:** a reload keeps the result. Cancelling the reset, or pressing Escape, keeps it. Root confirmed clearing its own single test answer, and after a reload all 16 showed as untried.
- **Focus mode:** Escape returns focus to the Focus mode toggle.
- **Evidence:** screenshots and JSON in the `batch-44-referee-practice` artifact directory.

- **On the integrated branch:** root's checks pass 56/56 (referee practice, referee, site and contrast). Root independently confirmed the exact six-file allowlist, that the product and test files are byte-identical to the reviewed scratch, and that the rules, scenarios, arena, fighters and framing are unchanged.

### Integration (19 November)
- **Applied:** on `feat/referee-practice-view-2026-11-19` from main `f1211ce` (Batch 43 published), using the six-file allowlist. The patch applied with no fuzz, the changed files are exactly the allowlist and each matches the frozen overlay, and the docs only add lines. The checks below were run after these notes were added.

### Known limits
- The practice view changes layout and progress handling only. There are no new scenarios, rules or scoring.
- Progress is per browser and per device by design. No account sync.
- Focus mode hides the rest of the page rather than using a modal dialog, matching the lesson Study view.

## Batch 45 — CI actions on Node 24, pinned to commits (item 68)

### Change (`.github/workflows/check.yml` only)
- `actions/checkout@v4` becomes `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`.
- `actions/setup-node@v4` becomes `actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0`.
- **Unchanged:** `permissions: contents: read`, `persist-credentials: false`, `node-version: 24`, `cache: npm`, `timeout-minutes: 10`, the `push` and `pull_request` triggers, the concurrency group, `npm ci` and `npm run check`. There are no new permissions, inputs, secrets or dependency changes.

### Sources read (19 November 2026)
- **The tags resolve to these commits** (GitHub API, git refs; both are lightweight tags pointing at commits): `actions/checkout` `refs/tags/v7.0.1` → `3d3c42e5aac5ba805825da76410c181273ba90b1`, and `actions/setup-node` `refs/tags/v7.1.0` → `949feb2413d6458794dcd2491c4babbbce0c15c1`.
- **checkout, `action.yml` at the pinned commit:** runs on `node24`. `persist-credentials` remains (default true; we keep `false`). The new `allow-unsafe-pr-checkout` defaults to false and applies only to `pull_request_target` and `workflow_run`, which this workflow doesn't use.
- **checkout, README at the pinned commit:**
  - v7 refuses fork PR code under `pull_request_target`/`workflow_run` by default and moved to ES modules.
  - v6 stores persisted credentials under `$RUNNER_TEMP`; this workflow doesn't persist them.
  - v5 moved to node24 and needs Actions Runner v2.327.1 or later, which GitHub-hosted `ubuntu-latest` provides.
- **checkout v7.0.1 release notes:** fixes only (the unsafe-PR check is skipped when the input is default, branch whitespace trimming, escaping for `--unset`) and dependency updates. https://github.com/actions/checkout/releases/tag/v7.0.1
- **setup-node, `action.yml` at the pinned commit:** runs on `node24`. `cache` still supports `npm`. `package-manager-cache` (default true) only applies when `package.json` declares a package manager; the explicit `cache: npm` is unchanged.
- **setup-node, README breaking changes:**
  - v6 enables automatic npm caching when `packageManager`/`devEngines.packageManager` is npm, and removes `always-auth`, which isn't used here.
  - v5 moved to node24 (runner v2.327.1 or later) and turned caching on by default.
- **setup-node v7.0.0 release notes:** the move to ES modules, and the dummy `NODE_AUTH_TOKEN` export removed. This workflow uses neither `registry-url` nor `NODE_AUTH_TOKEN`.
- **setup-node v7.1.0 release notes:** `mise.toml` support, absolute `node-version-file` paths, version validation with manifest-fetch retry, and dependency updates. https://github.com/actions/setup-node/releases/tag/v7.1.0

### Tests (`tests/site.test.mjs`, the CI workflow test extended)
- **Pins:** exactly two actions, pinned to these full SHAs, each with its version comment.
- **Settings:** `cache: npm` and `timeout-minutes: 10`; `push` and `pull_request` are the only triggers.
- **Absent:** `pull_request_target`, `workflow_run`, `allow-unsafe-pr-checkout`, `package-manager-cache` and `registry-url`.
- **Kept from the existing test:** read-only permissions, no write permissions, Node 24, `npm ci`, `npm run check`, `persist-credentials: false` and no secrets.
- **Full suite:** 852/852 locally (`npm run check`; the workflow itself can't run locally), and `git diff --check` is clean. The YAML parses, with the steps and `contents: read` as expected.

### Known limits
- Only GitHub Actions can confirm the change: the next CI run on the branch must pass without the Node 20 deprecation notice.
- Pinned SHAs don't update themselves. Future upgrades need the same check of the release, `action.yml` and README.

### Security options reviewed (unchanged in this workflow)
- **`permissions: contents: read`:** the only token scope. There is no `write` permission and no secrets.
- **`persist-credentials: false`:** the token isn't kept in the git config. In checkout v6 and later, credentials that are persisted go under `$RUNNER_TEMP`; here none are.
- **`allow-unsafe-pr-checkout` (checkout v7) is not set.** Its default (false) refuses fork PR code under `pull_request_target`/`workflow_run`, triggers this workflow doesn't use.
- **No `package-manager-cache` and no `registry-url`.** The explicit `cache: npm` stays, and there's no `NODE_AUTH_TOKEN`. setup-node's README recommends `package-manager-cache: false` for workflows with elevated privileges; this read-only job has none.
- **Pinned commits:** movable tags are replaced, so a retagged release can't change what runs. The version comment names the release.

### Integration (19 November)
- **Applied:** on `chore/current-ci-actions-2026-11-19` from main `0a905e2` (Batch 44 published). `.github/workflows/check.yml` and `tests/site.test.mjs` were copied from the frozen overlay; both were unchanged on main since the overlay's base, `9f82e45`. The docs were reconciled rather than replaced: row 68 goes above row 67, and this section follows Batch 44, whose notes and root QA are kept.
- **Runner:** root reports the current GitHub-hosted runner is v2.338.2, above the v2.327.1 both actions need. The previous main CI log shows the baseline warning, Node 24 being forced for the Node 20 actions; it should be gone once these pins run.
- **Checks on this branch:** `npm run check` 858/858, `git diff --check` clean, the layout in sync, and nothing staged. The YAML parses to the two pinned actions, `npm ci`, `npm run check`, `permissions: {contents: read}` and `timeout-minutes: 10`.

## Batch 47 — staged moves land, then turn, and jumps travel in the air (item 69)

### Audit (current motion, heel-and-ball contact at 30 fps)
- **Won-Hyo 27 ("land, then turn left").**
  - **Plan:** three foot stages. The kicking right foot comes down beside where it started, then the left foot steps round as the body turns from the kick's 250° to the 90° finish (a 200° turn, as the source endpoints give it).
  - **Published:** each foot's yaw and the body's turn ran on the whole move's clock, so the planted left foot was turned about its ankle during the landing and slid 7.8 cm on its heel (96.47–97.8 s). The body was already sideways before the foot landed, and for 45 frames neither foot touched the floor.
- **Yul-Gok 36 ("jump back").** The support (right) foot slid 2.7 cm on its ball: about 2 cm in the 0.3 s before take-off and 2 cm after landing. It travelled while the jump arc (`sin²`) was still within millimetres of the floor.
- **The same stage code also changed three other staged plans:**
  - **Taegeuk Yuk Jang 26** (support pivot, then step back and turn): only the stepping foot's turn timing differs.
  - **Taegeuk Pal Jang 11** (cross in front, then step open): the crossing foot finished its last 12° on the floor (0.75 cm).
  - **Taegeuk Pal Jang 16** (land, then step back and draw the front foot): both feet were off the floor for 45 frames mid-move.
- **The 14 relocated support-foot moves:** reported separately below, for a source decision. They are not changed here.

### Change (`js/animation/form-motion.js`, shown frames only)
- **Staged footwork (`stagePlan`):**
  - **Each foot turns only in the stages where it lands or steps.** Its share comes from the stages' own end-point yaws, so the move's total turn is kept exactly.
  - **A foot that stays put in a stage** (sole points within 3 cm) pivots on its ball or heel instead of being lifted or dragged.
  - **After a landing stage, the body's turn waits for the landing to finish,** then runs over the remaining stages. It is the same 200° turn to the same finish.
  - **Arms are unchanged:** they still chamber and then strike on the move's clock, so in Won-Hyo 27 the forearm block arrives as the turn completes, not before it.
- **Jump back:** the foot that isn't stepping leaves the floor with the jump and travels and turns only between 20% and 80% of the jump, when it is about 5 cm or more up.
- **Unchanged:**
  - every held pose, chapter, duration, count, narration and pose label;
  - the knee and elbow plane table, which is built from the published (legacy) paths, so held-pose knees are untouched;
  - the deliberate slides;
  - Taegeuk Il Jang (its own motion file);
  - the lesson data and the reference endpoints.

### Measured (prototype against main `0a905e2`)

| Plan | Slip before | Slip after | Both feet off the floor (frames) |
|---|---|---|---|
| Won-Hyo 27 | left 7.83 cm, right 1.30 cm | left 0, right 0.28 cm | 45 → 0 |
| Yul-Gok 36 | right 2.74 cm | 0 | 40 → 40 (the intended jump) |
| Taegeuk Yuk Jang 26 | right 0.35 cm | 0 | 0 → 0 |
| Taegeuk Pal Jang 11 | left 0.75 cm | 0 | 0 → 0 |
| Taegeuk Pal Jang 16 | right 0.75 cm | 0.66 cm | 45 → 0 |

- **What changed:** exactly these five plans. Taegeuk Yuk Jang 22 differs only by floating-point rounding (at most 5×10⁻¹⁶ m).
- **Held endpoints:** all 1,456 chapter start and end poses, and all chapter timing, durations and pose labels in the 22 data-driven lessons, are identical. Seeking in random order gives the same frames as playing in order.
- **Continuity at 60 fps** (knees, ankles, elbows, wrists):
  - **Won-Hyo 27:** peak joint speed 1.97 → 1.94 m/s; peak acceleration 8.2 → 9.4 m/s² (the limit is 18). Its knee and elbow bend planes turn at most 3.3° and 3.4° per frame.
  - **The other four:** unchanged.
- **Coordination (Won-Hyo 27):**
  - **Before:** the body was 46% through its turn at u 0.40, before the kicking foot had landed, and 99% at u 0.75, while the block was still 18 cm from its finish.
  - **Prototype:** the body holds still until u 0.45, turns from u 0.45 to 0.84, and the block (chambered until about u 0.65) finishes at the same moment as the turn.

### Tests
- **`tests/foot-contact.test.mjs`:**
  - The `KNOWN` exemption for Won-Hyo 27 and Yul-Gok 36 is removed, so every lifted foot in all 22 lessons now meets the 1.5 cm limit.
  - **New test:**
    - Won-Hyo 27 doesn't turn before the kicking foot lands (within 1°), its standing foot slips less than 1 mm through the landing, it completes the source's 200° turn, and never has both feet off the floor.
    - Yul-Gok 36's right foot doesn't travel while its sole is within 4 cm of the floor.
    - Every staged non-kick, non-jump plan in all 22 lessons keeps a foot on the floor.
  - Both the tightened test and the new test fail on the published motion (Won-Hyo 27 slides 7.8 cm). The other foot-contact tests pass on both.
- **`tests/helpers/motion-digests.json`:** transit digests re-recorded for Taegeuk Yuk Jang, Taegeuk Pal Jang, Won-Hyo and Yul-Gok only. `held-pose-digests.json` is unchanged.
- **Full suite:** 853/853 in the overlay (based on `9f82e45`), and `git diff --check` is clean. All 46 motion, foot, lesson and thumbnail tests pass, including the speed and acceleration limits.

### Visual check (avatar lab on the overlay, port 9047, exact times)
- **Won-Hyo 27, whole body, azimuth 30°:**
  - 96.9 s: the leg comes down.
  - 97.74 s: landed, still facing the kick direction, arms chambered.
  - 98.4–98.9 s: the turn, with the left foot stepping round and the arms chambered and crossing.
  - 99.35 s: nearly turned, the block executing.
  - 100.5 s: the published back-stance guarding block.
- **The same times in the release (lab on port 9031):** the body is already sideways at 97.74 s and faces the camera with both feet off the floor at 98.4 s.
- **Yul-Gok 36, feet, side view:**
  - 134.75 s: planted.
  - 135.2 s: rising.
  - 135.75 s: both clear.
  - 136.45 s: coming down, turned.
  - 137.35 s: the cross stance and backfist.
- **Taegeuk Pal Jang 16 at 70.55 s:** one foot flat on the floor, the other lifting back.

### Root QA (19 November, final scratch QA: passed)
- **Focused tests:** 39 (motion, foot pitch, foot contact and thumbnails).
- **Frames:** 83,011 sampled at 30 fps across the 22 data-driven forms. All 728 held endpoints, chapter timing and durations are identical, and reverse-order random seeks match.
- **Changes:** 498 frames differ, in exactly the five plans.
- **Visual samples:** Won-Hyo 27 (landing, turn and block), Yul-Gok 36 (mid-air), Taegeuk Yuk Jang 26 (pivot), Taegeuk Pal Jang 11 (crossing) and Taegeuk Pal Jang 16 (the step after landing).
- **Out of scope:** the sleeve deformation seen while the left arm crosses the chest in Won-Hyo 27 is inherited from the published avatar and is tracked separately (Batch 48).

### Integration (19 November)
- **Applied:** on `fix/staged-footwork-2026-11-19` from main `ae33247` (Batch 45 published), using the four-file allowlist. The patch applied with no fuzz, and the changed files are exactly the allowlist and match the frozen overlay. The docs only add lines, after Batch 45. The checks below were run after these notes were added.

### Relocated support feet: need a movement-source decision (not changed)
The source endpoints keep the ankle in place while the foot turns, so the foot can only turn about its ankle, which drags the heel and ball. A faithful pivot keeps the ball (10 cm ahead of the ankle) or the heel (6 cm behind) still, and that moves the ankle by 2 × 10 cm × sin(θ/2) on the ball or 2 × 6 cm × sin(θ/2) on the heel. Planting these turns therefore means moving reference endpoints, which this batch doesn't do.

| Moves | What the source says | Ankle shift for a ball / heel pivot | Assessment |
|---|---|---|---|
| Taegeuk Pal Jang plans 10 and 12, both feet | "Pivot weight … while both feet stay planted"; a 180° turn in place | 20 / 12 cm | A ball pivot on both feet is the faithful turn. It mirrors each foot about its ball and changes where the stance sits, so it needs new endpoints for these and later moves. |
| Pyongwon 4, both feet | `travel: pivot`, a 180° turn into back stance | 20 / 12 cm | Same as above. |
| Keumgang 8, 15, 25 and Taebaek 19, 26, the support foot | A slow crane stance (Keumgang: 10 s) | 12–14 / 7–8.5 cm | Single support while the other leg lifts: a ball pivot is natural but moves the standing foot 12–14 cm. A small authored heel-then-ball weight shift would be an invention. Needs a source decision. |
| Yul-Gok 15, both feet | `travel: pivot`, a 45° turn in walking stance | 7.7 / 4.6 cm | A small ball pivot is faithful; the endpoint change is small (7.7 cm). A good first candidate if endpoint edits are approved. |
| Sipjin 1, right foot | `footAction: stay`, a parallel stance, a bull block straight from ready | (5 cm sideways, no turn) | The feet shouldn't move. The model's ready stance is 5 cm narrower than its parallel stance. This is a model width inconsistency, not footwork, and fixing it means changing a held ready pose. |

The three under 2 cm (Sipjin 33 and 36, and Jitae's return to ready) are within the existing tolerance.

### Known limits
- **Geometry, not technique review:** an instructor should still look at Won-Hyo 27's staging.
- **Jump-back timing:** the 20–80% window is a fixed fraction of the move.
- **Not in this batch:** the 14 relocations above are backlogged pending a decision on the movement source.

## Batch 46 — gallery deep links, shareable filters, and the practice-storage notice (item 70)

### Change
- **Deep links (`videos.html`):**
  - **Each verified moment is one link to its video at that second** (`…watch?v=<id>&t=<seconds>s`), `rel="noopener"`:
    - Taegeuk Il Jang: 9:25 (565 s), 11:35 (695 s), 15:44 (944 s).
    - Taegeuk Pal Jang: 3:54 (234 s), 13:14 (794 s).
    - Koryo: 3:06 (186 s), 4:05 (245 s), 6:51 (411 s).
    - Songahm 1: 2:20 (140 s).
    - The Tokyo 2020 final: 2:54 (174 s).
  - **One clear name per link:** the link is the time followed by the note, and a visually hidden suffix names the video, for example "9:25 Turning into a walking stance and low block: pivot on the supporting foot. (opens Taegeuk Il Jang on YouTube at 9:25)". The time reads as the underlined link, and the note stays readable.
  - **Notes without a verified time stay plain text:** Chon-Ji, Dakar, and the untimed notes.
  - **Unchanged:** the video sources, the notes' wording and the cards.
- **Shareable filters (`js/pages/videos.js`):**
  - The choice is kept as `?kind=form|sparring` and `?tradition=wt|itf|ata`.
  - Only these fixed values are read. Unknown, empty or differently cased values mean "all". A repeated parameter uses its first value, and the address is rewritten with just that value. Other parameters in the address are kept.
  - Each choice is a `pushState` history entry, so Back and Forward step through choices and `popstate` restores the view. Reloading or opening a shared link restores it too. A link with an unknown value is tidied to what is shown with `replaceState`, adding no history entry. "Show all videos" clears both.
  - Without JavaScript, the filter bar stays hidden and every card shows. Nothing is stored and there are no new scripts or requests.
- **About privacy notice:** "Services and browser storage" adds: "Referee practice keeps only your scenario answer results in this browser; you can reset them on the practice page, and they are not uploaded to an account." The date stays 19 November 2026. Account and age policy are unchanged.

### Tests (`tests/videos.test.mjs`, now 9)
- **Deep links:** every verified moment (10, matching a table from the source notes) is exactly one link opening its video at that second. Its name includes the time, the topic and the video. There are no unlinked or plain time stamps, and every second falls inside its video.
- **Filters:**
  - The filter buttons are exactly the allowed values.
  - Valid values are read; unknown, wrong-case, empty, prototype-key and repeated values are rejected.
  - An address with an unknown value is tidied, other parameters are kept, and "Show all" clears both.
  - All 12 combinations round-trip through the address.
  - Reload, `pushState`, `popstate` and the tidy step are wired. There's no storage or fetch, and the fallback without the script still applies.
- **About:** the exact sentence in "Services and browser storage", and the 19 November 2026 date.
- **Full suite:** 861/861 in the overlay (based on `a8c7fe6`), `git diff --check` is clean, and the layout is in sync.

### Browser check (overlay, port 8928)
- **Unknown value:** opening `?kind=xyz&tradition=ata&utm=test` showed Songahm 1 only, with ATA pressed. The address was tidied to `?utm=test&tradition=ata` without a new history entry.
- **Clicks and history:**
  - Clicking Tradition "All", then Sparring, gave `?utm=test`, then `?utm=test&kind=sparring`.
  - Back restored "all", then ATA, with the right buttons pressed. Forward twice restored Sparring.
  - A reload kept Sparring, and its Tokyo moment linked to `&t=174s` with its full name.
- **Phone (375 × 812):** `?kind=form&tradition=wt` showed 3 of 7. The linked notes wrap cleanly with the times underlined, and there's no overflow.

### Root QA (19 November, scratch: passed)
- **Focused tests:** 45.
- **Filters in the real page:**
  - A valid ITF + forms link shows one card, and Sparring + ITF shows the empty state.
  - Back and Forward restore both selections, and a reload keeps the empty selection.
  - "Show all videos" clears the filters and focuses "All".
  - Invalid values are tidied while unrelated parameters and the hash are kept.
- **Deep links:** all 10 open the correct source video at the correct second.
- **Phone (390 × 844):** the WT + forms view fits with no overflow.
- **Evidence:** the `batch-46-gallery-usability` artifact directory.
- **Comment correction (from root's review):** `filtersFromSearch` reads the first value of a repeated parameter, and the address is then rewritten without the repeats. The code comment and the docs now say exactly that; behaviour and tests are unchanged.

### Integration (19 November)
- **Applied:** on `feat/gallery-learning-links-2026-11-19` from main `dd274f8` (Batch 47 published), using the six-file allowlist. The five product and test files were copied from the frozen overlay; all were unchanged on main since its base, `a8c7fe6`. The docs were reconciled: row 70 goes above row 69, and this section follows Batch 47, keeping all its notes and root QA. The checks below were run after these notes were added.

### Known limits
- **Moment links open YouTube in the same tab,** like the watch buttons.
- **The filter state is in the address only.** Nothing is saved between visits unless the link is kept.

## Batch 51 — Referee training in the top navigation

### Change
- **Header:** a fifth section link, "Referee training", after Events in `layout/header.html`. It opens `/referee-guide.html`; the footer's guide and practice links are unchanged, so there is no second header entry.
- **Section:** `referee.html` and `referee-guide.html` move from the Events key to a new `referee` key in `layout/pages.json` (and their `<body data-page>`), so the link is marked current, with `aria-current="page"`, on both the guide and the 3D practice. Events keeps the events listing and the first-tournament guide. `node scripts/sync-layout.mjs` restamped the header on every page.
- **Onward action:** the guide now opens with "Practise in the 3D arena" (a primary button to `/referee.html`) under its title, as well as at the end and in the per-section practice links.
- **Fit:** five links and the account buttons need about 800px on one row.
  - The header menu now folds at 860px and below, instead of 768px. Only the nav rules moved; page grids keep their 768px breakpoint.
  - The compact desktop header (no Korean logotype, tighter link padding, no wrapping) now covers 861–1160px, instead of 769–900px.
  - `js/site.js` closes an open menu when the window widens past 861px, the same edge.

### Tests
- `tests/referee.test.mjs`, new test:
  - the header has exactly these five links, in order, the last going to the guide;
  - both referee pages carry the `referee` key;
  - every page has one Referee training link, marked current only on those two;
  - the guide's title is followed by the arena action.
- `tests/site-nav.test.mjs` and `tests/site.test.mjs` follow the moved breakpoints, and also check that the script's `matchMedia` edge matches the CSS.

### Browser check (release checkout, port 8899)
- **Signed in (My profile and Log out):** one row with no overflow at 861, 900, 1024, 1160, 1161 and 1280px. The narrowest gap between the logo and the links is 58px, at 861px.
  - Before the breakpoint change, it overflowed by 46px at 769px, and the labels wrapped onto three lines at 901–1024px.
- **Guest (Log in and Join free):** one row at 861, 900, 1024 and 1280px.
- **Phone (390 × 844):**
  - The menu opens from the toggle, and "Referee training" is marked current.
  - Links are 50px tall and the account buttons 44px, with no sideways overflow.
  - Escape closes the menu and returns focus to the toggle.

### Root QA (19 November, release checkout: passed)
- **Focused checks:** 60 passed (`site-nav`, `referee`, `site` and `contrast` tests).
- **Guest header:** fits at 900, 1024 and 1280px with no overflow.
- **Phone (390 × 844):**
  - The menu shows Referee training, and its link opens the guide.
  - Escape closes the menu and returns focus to the toggle.
- **Guide:** its hero button opens the arena, and Referee training stays current on both the guide and the practice page.
- **Independent diff:** the 68 existing pages only gain the header link. The guide and practice page section change and the hero action were reviewed separately.
- **Viewport:** reset after testing.
- **Evidence:** the `batch-51-referee-navigation` artifact directory.

## Batch 53 — plainer photo credits on the history page

### Change
- `history.html`: the two photo captions and the Rio entry in "Sources and photo credits" no longer describe file processing ("Resized and converted to WebP"). Author, source page, licence link and licence name are unchanged.
  - Kukkiwon south gate (CC0 1.0): the caption ends "Adapted for this page."
  - Rio 2016 arena (CC BY-SA 4.0): the caption ends "Adapted for this page and shared under the same licence." The sources list says "adapted and shared under the same licence."

### Tests (`tests/history.test.mjs`)
- Each caption has the plain adaptation notice, and no caption mentions resizing, conversion or WebP.
- The sources list keeps the CC BY-SA adaptation and share-alike wording, without file-processing details.

### Checks and status (19 November)
- **Full suite:** 863/863 (`npm run check` on `chore/photo-credit-wording-2026-11-19` from main `4ad86f5`). `git diff --check` is clean and the layout is in sync.
- **Root QA:** passed.
  - All three public occurrences of the file-processing wording are removed.
  - Original author, source and licence links are unchanged.
  - 29/29 focused history and site checks pass.
  - Desktop DOM captions are clean, with no overflow.
- **Frozen for root to commit and publish:** three files (`history.html`, `tests/history.test.mjs`, this document).

## Batch 54 — avatar appearance and sleeve weights (no motion changes)

### Change
- **Sleeve weights** (`tools/avatar/repair-sleeve-weights.mjs`, run on the published asset `814b1ca7`):
  - The underside of each sleeve now follows the arm like the outer sleeve, instead of being left behind with the chest and shoulder.
  - The result is smoothed across neighbouring vertices around every changed one, so no two neighbours differ sharply in weight. Without this, an edge at the back of the armpit stretched almost 20× in Taegeuk 1's first move.
  - Only skin weights change.
- **Shoulder helper** (`js/animation/avatar-core.js`): it takes half of the upper arm's swing but none of its roll, so the cloth shared with the chest isn't wrung when an arm rolls.
- **Face** (`tools/avatar/refine-face.mjs`, run on the sleeve-repaired asset `d63f5a42`):
  - The lower face is narrowed toward the midline for a slimmer, softer oval: up to 7% at the jaw and chin, at most 2.9 mm, on 882 skin vertices.
  - It fades out at the eyes, at the neck, toward the back of the head and at the outer contour by the ears, so the eyes, brows, hair and collar are unchanged.
  - A generic face; no photograph or texture.
- **Skin colour:** `#b68162` → `#c4957a`, the same warm hue, modestly lighter (`avatar-core.js`, and the fallback avatar in `avatar.js`).
- **Asset:** `assets/animation/avatar-v2.{bin,json}` `814b1ca7` → `6a3e56d2`.
- **Derived assets regenerated:** all 23 form thumbnails with their manifest `bytes`, `assetSha256` and `renderProof` (every source pose hash unchanged), the social card SVG's embedded Taegeuk 4 thumbnail, `og-animation-v2.png` and `og-image.png`, and `docs/social-card-render.json`.
- **Not in this batch:** lesson motion, chambers, body clearance and the upper-arm roll cap (Batch 48, still in review). The roll cap flipped the upper arm near straight-up positions, so it's left out.

### Measured (published → Batch 54; 3,572 frames, all 23 forms)
| Measure | Published | Batch 54 |
|---|---|---|
| Inside-out sleeve triangles | 277,654 | 163,035 (−41%) |
| Frames with a sleeve ≥ 18 inside-out triangles | 2,602 | 2,865 |
| Sleeve vertices inside the torso | 158,370 | 158,325 |

The extreme Keumgang 88.5 shoulder still tears without the Batch 48 motion work.

### Checks
- **Full suite:** 863/863 (`npm run check` on main `09ebdfb` plus this batch), including the bone-flip and cloth-edge review tests, with no limit changed. `git diff --check` is clean.
- **Visual:** Keumgang 88.5 az30 and Won-Hyo 97.74 az210 against the published avatar; face front and three-quarter.
- **Allowlist:** 36 files. The local `node_modules` link used for testing is not part of the batch.

### Root review (19 November)
- **Keumgang 88.5 az30:** on the Batch 54 lab (port 9053) it's improved compared with the large tears on the published avatar (port 9047), but shoulder folds remain.
- **Face:** subtle and generic, with warmer, fairer skin.
- **Approved** for integration into `fix/avatar-garment-and-face-2026-11-19` from main `09ebdfb` with the exact 36-file allowlist. Batch 48's motion and clearance files are not included.

### Integration (19 November)
- Copied the 36 allowlist files from the scratch checkout and verified each byte for byte. No Batch 48 motion, clearance or referee files. Release checks below.
- **Release checkout checks:** full suite 863/863 (`npm run check` on `fix/avatar-garment-and-face-2026-11-19` from main `09ebdfb`). `git diff --check` is clean and the layout is in sync.

### Root QA (19 November, release checkout: passed)
- **Focused checks:** 57 (detailed avatar, camera, thumbnails, referee).
- **Desktop (8899):** Study view renders the connected detailed rig, and the controls work.
- **Phone (390 × 844):**
  - All three focus modes work, with `scrollWidth` 390.
  - Whole body, head and feet are visible, and the controls fit.
- **Independent binary scope proof** (`/tmp/tkdflow-root54-asset-scope.json`):
  - Bones, topology, hand rules and metadata are unchanged except the checksum.
  - Only cloth weights and 882 face x-positions change (at most 2.86 mm).
  - No motion source changes.
- **Frozen** for root to commit and publish.

## 7 December — hands clear of the body in all 23 lessons, and corrected technique shapes

The owner reported that the Jitae lesson looked wrong and that "hands are going through the body". Measured on the drawn meshes (the shipped avatar posed exactly as each narrated lesson plays, 10 samples a second; a hand or forearm skin vertex more than 1 cm inside that frame's posed jacket counts, and a frame with 30 or more counts), the published motion put a hand or forearm inside the performer's own body in every lesson.

### What was wrong
- **The chambered (reaction) fist rested inside the hip:** 15 cm from the center line, where the hip is 20 cm wide. In Taegeuk 1 the reaction fist was about 11 cm deep in every pose.
- **No technique set its elbow:** every elbow came from one outward bend, so a fist at the hip pointed into it, and forearm blocks lay flat across the chest.
- **Hands crossing the body arced round the shoulder,** straight through the belly (Won-Hyo's "fist before the right shoulder" to the hip was 10 cm deep).
- **Technique shapes:** high blocks went straight up with the fist about 11 cm above the head; low blocks ended at the belt instead of over the front thigh; outside and forearm blocks were flat; the bull block went through the head.

### Changes
- **`js/animation/form-motion.js`** (22 lessons):
  - Corrected wrist targets for the high-block, low-block, outside, inside and forearm-block families. The knifehand side block is turned once by its heading.
  - Each technique sets an elbow aim, and every other hand place has a default. The elbow's swivel eases to it over each movement and stays still through holds. A punch's hip chamber is also a key, so the elbow is behind the body when the fist reaches the hip.
  - Every place a hand rests is moved clear of the jacket once, when the pose is built. A hand keeps its arc round the shoulder unless that arc would pass through the body; only then does it travel round the front of the torso.
- **`js/animation/torso.js`** (new, shared): the jacket measured on the avatar (half-width, front and back by height), and the clearance and routing that use it.
- **`js/animation/taegeuk-1-motion.js`:**
  - The reaction and chamber fists rest on the side of the hip, and every rest place is cleared.
  - A straight move goes round the front of the torso only if it would cut through it.
  - The elbow eases from the original side pole to behind the body for hip rest places, over each move. Taegeuk 1's own technique shapes are not changed in this batch.
- **Published records, updated deliberately:**
  - Motion and held-pose digests, with the tests' own hashing. Chapters and durations are unchanged in all 23 lessons.
  - The 23 library thumbnails, re-rendered by `docs/form-thumbnails.md`.
  - The social card, re-exported by `docs/social-preview.md`. Only the character region of the PNG changed.

### Results (frames with a hand or forearm through the body)
| Lesson | Frames | Published | Now |
|---|---|---|---|
| taegeuk-1 | 1,047 | 761 (112 held) | 0 |
| taegeuk-2 | 1,540 | 889 (98 held) | 0 |
| taegeuk-3 | 1,921 | 1,214 (154 held) | 0 |
| taegeuk-4 | 1,746 | 597 (87 held) | 0 |
| taegeuk-5 | 1,912 | 773 (120 held) | 0 |
| taegeuk-6 | 1,793 | 759 (112 held) | 0 |
| taegeuk-7 | 2,007 | 505 (77 held) | 0 |
| taegeuk-8 | 2,233 | 1,140 (131 held) | 0 |
| koryo | 2,851 | 1,134 (165 held) | 0 |
| keumgang | 2,072 | 257 (33 held) | 0 |
| taebaek | 2,553 | 1,388 (149 held) | 0 |
| pyongwon | 1,875 | 597 (66 held) | 0 |
| sipjin | 2,894 | 839 (106 held) | 0 |
| jitae | 2,381 | 1,094 (224 held) | 0 |
| chon-ji | 1,188 | 903 (103 held) | 0 |
| dan-gun | 1,393 | 873 (96 held) | 0 |
| do-san | 1,464 | 796 (100 held) | 0 |
| won-hyo | 1,637 | 633 (72 held) | 0 |
| yul-gok | 2,101 | 1,052 (142 held) | 0 |
| joong-gun | 1,979 | 840 (116 held) | 0 |
| songahm-1 | 1,107 | 603 (80 held) | 0 |
| songahm-2 | 1,353 | 451 (65 held) | 0 |
| songahm-3 | 1,530 | 700 (103 held) | 0 |
| **All 23** | | **18,798 (2,511 held)** | **0** |

The worst single frame now has 4 skin vertices more than 1 cm inside (Taebaek).

### Checks
- **New tests** (`tests/hands-clear-of-body.test.mjs`, 3):
  - Every narrated lesson at 5 samples a second, plus every held pose, on the drawn meshes: no frame has more than 10 hand or forearm vertices inside the jacket. This test fails on the published motion (Taegeuk 1 at 7.92 s: 3,011 vertices).
  - The torso table follows the jacket over all 748 held poses: never more than 1 cm narrower or 3 cm wider than the median cross-section.
  - Negative control: a fist at the old reaction place is caught (more than 500 vertices); the same arm chambered on the side of the hip is clear.
- **Existing gates unchanged and passing:** smoothness, flips, narration continuity, the Armwork close-up, foot contact and the Taegeuk 1 smoothness limits (2 m/s, 12 m/s² at 240 Hz).
- **Visual:**
  - Before and after renders of every remaining defect moment (10 lessons) and all 20 Taegeuk 1 poses.
  - Filmstrips of punches, the high block and Won-Hyo's cross-body move.
  - All 23 thumbnails against the published ones (full body visible, framing kept).

### Not verified
- **Owner and instructor review:** the owner has not reviewed this batch yet, and the technique shapes still need instructor review.
- **Coverage:** not every in-between frame of every lesson has been looked at.
- **Out of scope:** sleeve and cloth clipping is unchanged (see Batch 54).

## 8 December — in a kick, the free hands guard clear of the rising thigh

A screen of every narrated lesson (10 samples a second, capsules round the drawn dobok: 10 cm round the thigh, 6–9.5 cm round the sleeves) found the kicking thigh rising through the performer's own forearms or fists in 20 of the 23 lessons: 15–125 frames a lesson more than 4 cm in, up to 17 cm. In a kick the free hands were held in front of the chest (16 cm out from the center line, 35 cm up, 23 cm forward), where the chambered knee rises.

### Changes
- **`js/animation/form-motion.js`:** in a kick or knee strike the free hands guard higher and wider (21 cm out, 42 cm up, 15 cm forward). The bending-ready stance keeps its own guard.
- **`js/animation/taegeuk-1-motion.js`:** the same for its two front kicks (20 cm out, 40 cm up, 21 cm forward, the closest that keeps the forearms clear of the jacket).
- A lower knee chamber was tried and dropped: the knee's carried turn moved the knees of later standing poses by up to 7 cm.

### Result
- Fourteen lessons have no frame with the thigh more than 4 cm into a forearm or fist; most others have 1–9. The rest are deliberate or remain: Taegeuk 7's crescent kick strikes its own palm, Keumgang's spin keeps the fist by the raised knee, Taegeuk 1 has 15 frames as the second kick lands into the low block, Won-Hyo 28 and Taegeuk 6 14.
- Standing held poses are unchanged (0.000 mm in every lesson); only the hands held at a kick move.
- Records updated deliberately: the motion and held-pose digests (19 lessons), the six thumbnails that show a kick (Taegeuk 4 and 6, Koryo, Pyongwon, Songahm 1 and 2, re-rendered per `docs/form-thumbnails.md`) and the social card, which embeds Taegeuk 4's.

### Not verified
- No owner or instructor review of the kick guard yet.

## 8 December — the CI check job may run for up to 20 minutes

The release checks (`.github/workflows/check.yml`) stopped the job after 10 minutes. On the GitHub runner the full suite took about 4–5 minutes in early December and 5–7 minutes once the form-lesson changes above shipped, because every lesson is checked frame by frame; the first version of those changes ran past 10 minutes and its checks were cancelled. With about 3 minutes to spare, a slower runner could fail an unrelated change, such as a weekly events update.

### Changes
- **`.github/workflows/check.yml`:** `timeout-minutes: 20`, with a comment saying why. Everything else is unchanged: the triggers, read-only permissions, pinned actions, `node-version: 24`, `cache: npm` and the two steps.
- **`tests/site.test.mjs`:** the workflow test now pins 20 minutes.

### Result
- A run that takes up to 20 minutes passes; a stuck job is still stopped. The owner approved the new limit on 8 December.

## 9 December — Taegeuk Il Jang: the blocks take the shared shapes, and the front kicks stay clear of the guarding fists

Taegeuk Il Jang has its own motion module, so the December technique-shape fix for the other 22 lessons had not reached its blocks: the high block lifted the arm almost straight up with the fist above the head, and the low block stopped the fist at the belt. Its front kicks also brought the thigh into the fists. A straight foot path from the chamber out to the kick folded the leg tighter half way, lifting the knee 18 cm above its chamber, and after each kick the knee re-chambered about 30 cm above the hip while the punching fist pulled back to it: up to 9.2 cm into the fist, 29 frames (at 20 a second) more than 4 cm in.

### Changes
- **`js/animation/taegeuk-1-motion.js`:**
  - High block: the fist ends a little in front of and above the forehead near the center line, with the elbow aimed out and forward. Low block: the fist ends over the front thigh, the arm long, the elbow out and a little back. These are the same targets and elbow aims as `form-motion.js` uses for `high-block` and `low-block`.
  - Front kicks: the leg moves by its joints (the thigh and the shin each turn steadily) from a natural chamber, knee up and shin hanging under it, out to the kick. After the kick it folds back with the thigh about level and the shin under the knee, then steps down.
- Records updated deliberately: the motion and held-pose digests (Taegeuk Il Jang only) and its library thumbnail (pose 2, the left low block), re-rendered per `docs/form-thumbnails.md`.

### Result
- Legs against arms (the screen in the entry above): Taegeuk Il Jang 29 frames, worst 9.2 cm in → none; the closest is 2.2 cm clear.
- In each kick the knee peaks at its chamber height instead of 18 cm above it.
- The lesson's stricter smoothness limits (2 m/s and 12 m/s² for every joint, at 240 samples a second) still hold.
- Only Taegeuk Il Jang's held high- and low-block poses change. Its chapters and durations, and every other lesson, are unchanged.

### Not verified
- No owner or instructor review yet.

## 9 December — front kicks point the knee along the kick, and a leg coming down from a kick keeps its knee out of the arms

Two defects in the shared lesson motion (`js/animation/form-motion.js`), measured on every narrated lesson:
- **Front kicks with the knee across the body.** The knee's bend direction is carried through a whole lesson, and after many turns it had drifted round the leg. In 22 front kicks across 12 lessons (among them Koryo, Taegeuk Sa, O, Yuk and Pal Jang, Taebaek, Songahm 2 and 3, Won-Hyo and Do-San) the chambered knee pointed 10–41 cm across the body instead of forward, and the leg was still twisted 4–16 cm at the strike. In Won-Hyo's low front kick the thigh crossed in front of the standing leg into the other fist.
- **Landings that lift the knee into the arms.** A foot coming down from a kick went through a fold point 24 cm under the hips, so the knee rose up to 30 cm above the hips while the arms moved into the next technique: the thigh went through a forearm or fist in 10 lessons, up to 14 cm in, 175 frames more than 4 cm in (at 20 a second). Keumgang's foot coming down from the crane stance climbed 28 cm before it came down.

### Changes
- **Front kicks:** a front kick (and a jumping front kick) turns its knee toward forward-and-up along the kick early in the lift, while the leg is still almost straight, and lets it go as the foot lands. The carried knee planes are not changed, so every pose outside a front kick is exactly as before.
- **Landings:** a foot coming down from a kick folds back with the thigh about level (the foot 40 cm under the hips and 25 cm in front of them) before stepping down; a foot already that low, as from Keumgang's crane stance, comes straight down.
- **Records updated deliberately:** the motion digests (20 lessons) and the held-pose digests (19 lessons: the knee of every held front kick). No library thumbnail shows a front kick.

### Result
- Every front kick's knee is in line with the kick at the chamber and at the strike: 0.0 cm to the side, from up to 41 cm and 16 cm.
- Legs against arms: those 175 frames → none. The one lesson with frames more than 4 cm in is Taegeuk Chil Jang, whose crescent kick meets the opposite palm by design: as the leg comes down the knee passes just under that forearm (65 → 37 frames).
- All motion smoothness, flip and retargeting tests pass unchanged.

### Not verified
- No owner or instructor review yet.

## 9 December — content corrections from a site audit

A read-only audit compared the site's content with its cited sources. Each finding below was checked again before anything changed.

### Changes
- **Songahm belts:** Songahm 2 and 3 were listed as yellow- and green-belt forms. The ATA sheets their lessons cite are the 8th-grade orange-belt and 7th-grade yellow-belt forms, so the library now says Orange Belt and Yellow Belt, and the belt filter has an Orange choice.
- **Meanings:**
  - Sipjin's "Ten Perfections" is now "Ten Symbols of Longevity". Kukkiwon describes Sipjin as the ten symbols of long life, and the card's own description already spoke of longevity.
  - The three Songahm forms show "Pine Tree & Rock" in the library, as their thumbnails already did.
  - Four thumbnails were re-rendered for the new text (per `docs/form-thumbnails.md`).
- **Labels:** Jitae's level reads "Expert", like every other level-5 form. The ITF series heading spells "International Taekwon-Do Federation", as the ITF does.
- **Referee guide (WT Competition Rules in force from 1 November 2026):**
  - A coach's appeal is kept when it succeeds, and the Technical Delegate may set a different number (Art. 21.6).
  - Coaches can't challenge sensor scores, but when a kick to the head scores nothing, the center referee alone may ask for a replay (Art. 12.2.3 and 21.3.2).
- **Lesson descriptions:**
  - Eight pose descriptions were internal source notes, for example "Federation English PDF erroneously repeats left at 17" and "use Sun Bae diagram for pose". They now describe the move, and the source remark is kept in a `sourceNote` field that isn't shown.
  - Missing spaces ("faces90", "the180turn") are fixed.
- **Forms library:**
  - Cards under a series heading are level-5 headings. They were level 3, above their own level-4 series heading.
  - The "Has a step-by-step lesson" filter is hidden while every form has a lesson, since it changed nothing.
- **About page:** a sentence fragment is fixed.

### Checked and left as they are
- **Glossary:** it shows Hangul only where its cited Kukkiwon source gives it, so Poomsae and Gyeorugi stay without.
- **Narration-dependent items:** Taegeuk Pal Jang's kihap placement and the ITF bending-ready stance names would need the narration audio re-recorded.

## 9 December — stances: every planted knee bends over its own toes

The shared lesson motion carries each knee's bend direction along the whole lesson (so a knee never flips between frames). After many turns, that carried direction had drifted round the leg. Held stances showed it: measured over every held pose of the 22 shared lessons, 431 of the 1,372 bent stance legs had the knee pointing more than 30° away from the foot. Back stances were the worst: their rear knee was a median 37° off the rear foot, and many front-stance knees were 50–80° off. Legs looked knock-kneed or crossed, for example in Koryo's back stances, Keumgang's horse stance, Yul-Gok, Joong-Gun and Taegeuk Pal Jang.

### Changes
- **`js/animation/form-motion.js`:** each leg's knee plane now swivels about the hip-to-ankle line, as the elbows already do.
  - At the held moment of every movement, a planted leg's knee bends over the toes of its own foot.
  - The swivel eases (minimum jerk) over the whole movement, stays put through every hold and goes the short way.
  - A leg in the air at its held moment (a kick, a raised foot) eases back to the carried plane, so kicks look as approved.
  - A first try that settled the knee frame by frame was dropped: it swung the knee too fast just after a foot landed.
- **Knee strikes:** they point the knee forward and up, like front kicks.
- **Records updated deliberately:**
  - The motion and held-pose digests (22 lessons; Taegeuk Il Jang has its own motion, unchanged).
  - The 22 thumbnails whose stance legs changed, re-rendered per `docs/form-thumbnails.md`.
  - The social card, which embeds Taegeuk Sa Jang's thumbnail, re-exported per `docs/social-preview.md`.

### Result
- Bent stance legs with the knee more than 30° off the foot: 431 → 0. None is more than 15° off.
- Front kicks keep their knee in line with the kick (0.0 cm).
- Legs against arms: unchanged. The only frames more than 4 cm in are still Taegeuk Chil Jang's crescent kick meeting its palm by design.
- All motion smoothness, flip and retargeting tests pass unchanged.
- Feet, hips and hands are where they were; only the knees move.

### Not verified
- No owner or instructor review yet.

## 9 December — pose names and descriptions in sentence case

The shared lesson motion builds a pose's name and description from the technique and stance ids. In the 22 shared lessons, 91 of the 728 pose names started in lowercase ("twin low block", "x rising block", "rock pushing"), and 604 of the 605 generated descriptions read like "walking stance. Left low block." or "rear-foot stance. …". Those words appear under the player, in the read-and-print companions, in the technique finder ("Pose 14 · x rising block") and in the thumbnail records.

### Changes
- **`js/animation/form-motion.js`:** names and generated descriptions start with a capital, and stance ids lose their hyphen: "Twin low block", "X rising block", "Right U shape block", "Walking stance. Left low block.", "Rear foot stance. …".
- **Regenerated:** the companions and the technique finder (`npm run sync`), and the thumbnail records' pose names. The images and their alt text are unchanged (the alt text was already lowercase).

### Result
- No motion changes; digests are unchanged.

## 9 December — in every kick the eyes are on the target

A movement's gaze in the lesson data is set for where the movement ends, for example after a turn. It was also applied to a kick on the way, and a kick in a movement with no gaze kept the head facing the chest.

### What was wrong
- **Koryo and Pyongwon:** four side and turning side kicks looked 58–72° away from the kick.
- **Jitae:** one side kick looked away from the kicking foot (162°).
- **Songahm 1:** both side kicks faced forward while the foot went out to the side (97°).

### Changes
- **`js/animation/form-motion.js`:** at a kick's held moment the head turns toward the kick, as far as the neck turns (the usual 65° from the chest). The movement's own gaze still applies once the kick has landed.
- **Records updated deliberately:**
  - The motion and held-pose digests (Koryo, Pyongwon, Jitae, Songahm 1).
  - Those lessons' two thumbnails that show such a kick (Pyongwon, Songahm 1), re-rendered per `docs/form-thumbnails.md`.

### Result
- All 104 held kicks look along the kick, or as close as the neck allows. Jitae's and Songahm 1's side kicks, thrown 90° from the chest, stop 25° short.

## 9 December — ITF bending-ready stances named by the supporting leg

ITF names a bending ready stance after the leg that stands, the bent supporting leg. In Won-Hyo, for example, the left foot is drawn up to the right knee "forming a right bending ready stance". The lessons named it after the raised leg instead: Won-Hyo poses 8 and 26 and Yul-Gok poses 23 and 26 read "Left/Right bending ready" for the opposite side.

### Changes
- **`data/lessons/won-hyo.json`, `data/lessons/yul-gok.json`:** the four bending-ready moves carry a label, "Right bending ready stance" with the left foot raised, and "Left bending ready stance" with the right foot raised.
- **Regenerated:** the companions, the technique finder, and Won-Hyo's thumbnail record and alt text. The spoken cues already say "Chamber your left leg beside the supporting knee", so the audio is unchanged.

### Sources
- ITF pattern texts for Won-Hyo (movement 7) and Yul-Gok, as cited by the lessons' own references.

## 9 December — library technique searches point to the technique finder; Taegeuk Il Jang reads like the other lessons

### Changes
- **Forms library (`js/pages/forms.js`, `forms.html`, `css/forms.css`):**
  - When a search matches no form's name, it is most likely a technique ("side kick"), and the library can only find forms whose own text mentions it (4 of the 10 lessons with a side kick).
  - The results now say "Looking for a technique? See every lesson pose for “side kick”", linking to the technique finder, which lists every such pose.
  - A form-name search shows no hint, and a search with no results keeps its existing link.
- **Taegeuk Il Jang:**
  - The page title follows the other lessons ("Taegeuk Il Jang — 3D study lesson | TKDflow"; it was "Taegeuk Il Jang (태극 1장) lesson — TKDflow").
  - Its hand-written pose names are in sentence case like every other lesson's ("Left low block", "Low block + middle punch", "Left middle punch — KIHAP!").
  - Its companion, the technique finder and its thumbnail record were regenerated; the technique-finder test's expected name was updated to match.
## 9 December — in a turn the eyes lead

In poomsae you look before you turn. The lessons turned the head with the body, so at every turn the character faced its new direction only when its body got there.

### Changes
- **`js/animation/form-motion.js`:** in a turn of 45° or more, the head turns toward the new direction early in the movement and the body catches up.
  - The head is there by 55% of the way to the strike, the body by the strike, as far as the neck turns (65°).
  - The lead is zero at both ends, so every held pose is unchanged: only the frames in between move.
  - A land-then-turn movement, whose turn starts late after the landing, keeps the head with the body.
- **`js/animation/taegeuk-1-motion.js`:** Taegeuk Il Jang does the same. It had only a slight 8° glance in each turn; smaller turns keep that glance.
- **Records updated deliberately:** the motion digests (all 23 lessons). The held-pose digests are unchanged.

### Result
- Turns read as "look, then turn". Example: Taegeuk Sam Jang's 180° turn into the right low block (pose 6), rendered before and after.
- All smoothness and continuity tests pass.

## 9 December — a dead source link, and the technique finder's count

### Changes
- **Dead source link:** a link check of the site's 96 external links found one dead source. Sipjin's third source, Elite Martial Arts Centers' own Sipjin curriculum, now answers 404. It points to the Internet Archive's copy from 9 August 2026, labelled as such (`data/lessons/sipjin.json`, `sipjin.html`, its companion). The other links answer, or block automated checks only (bot protection).
- **Technique finder count:** the finder counted "702 study poses", while the companions count all 748. The finder now says "702 technique poses … (each lesson’s opening and closing ready poses aren’t counted)" (`scripts/build-technique-index.mjs`, its test).

## 9 December — tests that keep tonight's motion fixes in place

### Changes
- **`tests/legs-and-gaze.test.mjs`:** four checks on the posed skeleton of every lesson, together about 40 ms. Each fails on the motion from before these fixes (ed34804) and passes now:
  - **Stance knees:** every planted, bent stance leg holds its knee within 30° of the way its foot points.
  - **Front-kick knees:** a front kick keeps its knee within 2 cm of the kick's own plane, at the chamber and at the strike.
  - **Kick gaze:** at a kick's held moment the head looks along the kick, as far as the neck turns.
  - **Head lead:** in a turn of 90–180° (without an authored gaze swinging across it), part way through, the head is nearer the new direction than the body.

## 9 December — strikes into the open hand meet the hand

### Problem
- **Turning elbow strikes** (15, in Taegeuk Oh, Chil and Pal Jang, Koryo, Taebaek, Pyongwon and Yul-Gok): the elbow stopped low, at the belly, and the open "target" hand reached past it toward the far side, 23 cm from the elbow. The forearms crossed through each other for 282 frames.
- **Koryo's target punches (poses 29 and 37):** they ended 62 cm from the open hand. The punch to the side turned the fist round its own shoulder, so it ended beside the far shoulder in the chest's plane, while the target hand stayed in front of the chest.

### Changes (`js/animation/form-motion.js`)
- **Turning elbow strikes:**
  - The striking fist folds back toward the far shoulder and the elbow is aimed forward (a new `front` elbow aim), so the elbow comes up to shoulder height in front of the chest.
  - The open hand waits just in front of it, so the elbow lands in the palm.
  - Rising elbow strikes are unchanged.
- **A target punch to the side:** the fist and the open hand meet in front of the far shoulder, where the punching arm reaches across in front of the chest. The open hand, already out from the block before it, goes straight there instead of dipping to the belly.
- **Records:** the published-motion and held-pose records are updated for the 7 lessons. The Taegeuk Oh Jang and Yul-Gok library thumbnails, which show a right elbow strike, are re-rendered in the thumbnail studio; only those two manifest records changed.

### Checks
- **`tests/strike-into-hand.test.mjs`:** every turning elbow strike's elbow is within 12 cm of the open hand, at least 40 cm up and 20 cm forward; every target punch's fist is within 8 cm of the open hand. It fails on the previous motion (23 cm, 62 cm).
- **Screens:**
  - Forearm-through-forearm frames during elbow strikes: 282 → 0.
  - No new arm contact with the head.
  - No hand or forearm in the jacket.
- **Not changed:** Koryo's elbow strikes keep the lesson data's facing (the body turned to the strike). One teaching source describes them as side-on, assisted elbow strikes; an instructor should settle that.

## 9 December — an assisted block's supporting hand sits at the blocking elbow

### Problem
- **Supporting hand too far away:** in the 12 assisted blocks (Taegeuk Pal Jang, Yul-Gok, Joong-Gun, Songahm 2, and Sipjin's palm-assisted blocks), the supporting hand waited in front of the belly, 17 to 26 cm from the blocking arm's elbow. The narration says the block is "supported by the other hand".

### Changes (`js/animation/form-motion.js`)
- **Supporting hand position:** it now sits at the inside of the blocking arm's elbow, with the forearm across the body. Its height follows the block: middle, high (the ITF double forearm blocks) or low.
- **Distance to the elbow:** 6 to 13 cm, measured from the hand's centre to the elbow joint.
- **Unchanged:** the hand shape. The supporting hand stays open, as before.
- **Records:** the published-motion and held-pose records are updated for the 5 lessons. No library thumbnail shows an assisted block.

### Checks
- **`tests/assisted-block-support.test.mjs`:** every assisted block's supporting hand is within 14 cm of the blocking elbow. On the previous motion it fails (19 cm at Taegeuk Pal Jang's first move).
- **Screens:**
  - No hand or forearm enters the jacket.
  - No new arm contact with the head.
  - In transit, the arms cross in the same X wind-up as before: frames with forearms more than 6 cm into each other during assisted blocks went from 313 to 332.
- **Not changed:** Pyongwon's assisted high side block (its supporting hand stays in front of the body). Its exact form needs a source.

## 9 December — Pyongwon's rising elbow strikes are named as such

### Change
- **Pyongwon poses 6 and 19:** the rising elbow strikes ("Drive your right elbow upward") were named like the turning elbow strike into the palm ("Right elbow strike"). Their names now say "Right rising elbow strike" and "Left rising elbow strike", matching their narration and the lesson data (`mode: rising`).
- **Where it shows:** in the lesson and its companion page. In the technique finder they stay in the elbow strike group.
- **Code:** `js/animation/form-motion.js` builds the name. `npm run sync` regenerated `companions/pyongwon.html` and `techniques.html`. Motion and held poses are unchanged.

## 9 December — the high assisted blocks' supporting hand sits in front of the elbow, not inside it

### Problem
- **Hand inside the elbow:** after the assisted-block change above, the seven high assisted blocks (the ITF double forearm blocks of Yul-Gok and Joong-Gun, and Songahm 2's) put the supporting hand 6 cm from the blocking arm's elbow joint, inside the sleeve. A screen of hands against the other arm found it: capsules 11.6 cm deep, where the middle blocks touch at 4 to 5.5 cm.

### Change
- **High blocks:** the supporting hand now sits in front of the blocking elbow, the forearm across the chest, 11 cm from the joint (capsules 1.8 to 3.3 cm: touching).
- **Middle blocks** (Taegeuk Pal Jang's first move, Sipjin's palm-assisted blocks): the hand moves 1.5 cm inward, from slightly into the sleeve (5.5 cm) to touching it (4.5 cm). The low block is unchanged.
- **Test:** `tests/assisted-block-support.test.mjs` also requires the supporting hand to stay more than 8 cm from the elbow joint (out of the arm). It fails on the previous motion (6 cm at Yul-Gok pose 38).
- **Records:** the published-motion and held-pose records are updated for the 5 lessons.

## 9 December — Won-Hyo's inward knifehand strikes: the other fist in front of the shoulder, not in the striking arm

### Problem
- **Fist in the striking arm:** in Won-Hyo's four inward knifehand strikes (poses 3, 6, 15 and 18), the other fist is held "in front of the opposite shoulder". It sat on the striking arm's upper arm, which leaves that same shoulder forward and down. The fist was inside the sleeve (capsules 8.4 cm deep).

### Change
- **Fist position:** the fist now sits at the front of the opposite shoulder, at collarbone height, above the striking arm's upper arm. Capsules overlap 3.5 cm: touching, not inside.
- **Code:** `js/animation/form-motion.js` (`otherHand: 'opposite-shoulder'`, used only by Won-Hyo).
- **Records:** the published-motion and held-pose records are updated for Won-Hyo.
- **Checks:** no new arm contact with the head; held-pose fist contacts over 3 cm fall by 4 more.

## 9 December — a stance kept in place through an about-face no longer crosses the legs

### Problem
- **Crossed legs after an about-face:** a stance kept in place through a turn kept both feet where they were. After an about-face, the front foot of a stepped stance ended up on the body's wrong side, so the legs crossed:
  - Pyongwon pose 5, a back stance after a 180° pivot: the thighs ran through each other.
  - Taegeuk Pal Jang poses 11 and 13, the pulling uppercuts in a front stance after turning on planted feet: 20 cm crossed.
  - Yul-Gok poses 16 to 18: 10 cm crossed.

### Change
- **Feet set again:** `stanceFeet` in `js/animation/form-motion.js` now sets the feet again round the same centre, each on its own side, when keeping them would leave the left foot on the body's right. This is what the performer's pivot on the balls of the feet does.
- **Unchanged:** turns that keep the feet uncrossed, and cross, closed and crane stances.
- **Footprints:** the later footprints of those three lessons move a little, by up to the stance width.
- **Thumbnails:** the Pyongwon and Yul-Gok library thumbnails come from poses after the change. They are re-rendered and look the same.
- **Records:** the published-motion and held-pose records are updated for the 3 lessons.

### Checks
- **`tests/stance-feet-uncrossed.test.mjs`:** no held stance has the left foot more than 2 cm to the right of the right foot. It fails on the previous motion (Taegeuk Pal Jang pose 11: 20 cm).
- **Foot-contact tests:** they all pass. Planted feet don't slide.
- **Looked at:** the pivots into Pyongwon pose 5 and Taegeuk Pal Jang pose 11, frame by frame. The legs cross only mid-turn, and both stances end uncrossed.
- **Not changed:** Koryo poses 36 and 37, where the horse stance's feet are front to back relative to the chest. That follows from the elbow strike's facing in the lesson data, which is listed for an instructor.

## 9 December — the eyes follow a hand technique to the side

### Problem
- **Head left facing ahead:** a hand technique aimed well to the side of the chest left the head looking straight ahead, unless the lesson data gave it a gaze of its own. In 15 held poses the head was 90° away from the technique:
  - Do-San's knifehand strikes in a horse stance.
  - Yul-Gok's side backfist.
  - Songahm 1's outward blocks and knifehand strikes.
  - Songahm 2's low blocks and backfists.
  - Songahm 3's knifehand strikes and backfists.
- **Missing rule:** kicks already look at their target. Hand techniques had no such rule.

### Change
- **Head turn:** in `js/animation/form-motion.js`, a hand technique 60° or more to the side of the chest, with no gaze in the lesson data, turns the head toward it, as far as the neck turns (65°).
- **Unchanged:** techniques that already have a gaze in the data.
- **Records:** the published-motion and held-pose records are updated for the 5 lessons.

### Checks
- **`tests/legs-and-gaze.test.mjs`:** a fifth check. Every hand technique aimed well to the side has the head toward it, as far as the neck turns. It fails on the previous motion (Do-San pose 24: 90° away).
- **Looked at:** Do-San 24, Songahm 1 pose 9, Songahm 2 pose 19 and Yul-Gok 37, before and after.

## 9 December — a test that no held fist sits inside the other arm or the head

### Change
- **`tests/held-fist-clear.test.mjs`:** at every held pose of every lesson, no fist is more than 8 cm into the other arm's upper arm or the head. It is measured with the capsules round the drawn dobok that the referee practice uses (`js/referee/fighter.js`), where touching sleeves overlap by up to about 7 cm.
- **Why:** two fists were found inside the other arm tonight, the high assisted blocks' supporting hand (11.6 cm) and Won-Hyo's fist in front of the opposite shoulder (8.4 cm). The test fails on the motion from before those fixes and passes now; the deepest remaining contact is 7.6 cm (Jitae's assisted inside block, a deliberate touch).

## 9 December — Pyongwon's tongmilgi pushes with both hands open

### Change
- **Pyongwon pose 3, tongmilgi:** the narration says "Bring both open hands together in front of your chest", but the movement opened only the left hand, so the right pushed as a fist. It shared code with the covered-fist ready stance, where only the left hand opens. Now both hands open, as the code's own comment on hand shapes says.
- **Koryo:** its tongmilgi ready stance was already right.
- **`tests/hand-shapes.test.mjs`:** a held technique shows the hand its name says. Knife-hand, spear-hand, ridge-hand, palm and pushing techniques use an open hand; punches and fist strikes use a fist. Only the technique's own hand or hands are checked. It fails on the previous motion (Pyongwon pose 3, right hand).
- **Records:** the published-motion and held-pose records are updated for Pyongwon.

## 9 December — back stances turn the rear foot out

### Problem
- **The rear foot turned in:** a back stance, L-stance or fixed stance turned its rear foot 75° toward the front foot instead of away from it (`js/animation/form-motion.js`, `stanceFeet`: the turn took the lead leg's sign, where the front stance takes the rear leg's). The rear knee, which bends over its own toes, then fell about 21 cm inward across the front leg, so the legs looked knock-kneed and crossed from the front.
- **How many:** 110 held legs in 20 lessons, among them every L-stance in Joong-Gun (poses 2, 5, 8, 10, 15, 18, 22, 25, 27, 29, 32 and 33), Won-Hyo, Jitae, Taebaek, Sipjin and Dan-Gun.
- **Two more, found by the same scan:**
  - Taegeuk Yuk Jang pose 27: the left foot pivots while the right steps back into the turn (`support-pivot` in the lesson data), but the pivot was dropped, so that foot pointed 90° across the stance.
  - Yul-Gok pose 26: the bending-ready stance entered with a 180° turn kept its standing foot pointing the old way, behind the body.

### Change
- **Rear foot:** turned 75° outward, by the rear leg's sign, as the front stance's 12° already was.
- **Pivoting foot:** turns on its ball to the stance's direction during the step.
- **Bending-ready stance:** a standing foot that would point more than 90° away from the body turns with it.
- **Records:** the motion and held-pose records are updated for 20 lessons.
- **Thumbnails:** 11 library thumbnails show one of these stances and are re-rendered (Taegeuk Sa Jang and O Jang, Koryo, Pyongwon, Sipjin, Jitae, Dan-Gun, Do-San, Won-Hyo, Joong-Gun, Songahm 3). The other 12 are unchanged, byte for byte. The social card, which embeds Taegeuk Sa Jang's thumbnail, is re-exported.

### Checks
- **New `tests/back-stance-rear-foot.test.mjs`:** at every held back stance, L-stance and fixed stance (kicks excepted), no foot turns more than 20° toward the other leg and no knee falls more than 5 cm inward. It fails on main.
- **Scan of all 1,496 held legs:** 126 turned in or had the knee fall inward on main; 14 remain, all deliberate: 10 are kicks, whose supporting foot pivots (up to 180° in a side kick), and Koryo's horse stances at poses 36 and 37, whose legs are sound.
- **Looked at:** every Joong-Gun pose from the front, the side and above, before and after; Taegeuk Yuk Jang 27 and Yul-Gok 26 before and after; the 11 thumbnails and the social card.

### Not yet
- **Koryo poses 36 and 37:** the upper body turns 90° on the hips toward the side block, which looks twisted. *(Settled on 22 December: square over the hips in the first, 60° at most in the second.)*
- **The bending-ready stance's turn** has no test of its own. *(Settled on 22 December: `tests/sourced-details.test.mjs`.)*

## 9 December — a turned hand shares the turn with its forearm

### Problem
- **How the avatar turned a hand:** it turned the hand bone alone. The drawn wrist is weighted about half to the forearm and half to the hand, and skin weighted evenly to both narrows to cos(roll / 2) of its distance from the arm.
- **How much it narrowed:** a quarter of its width was left at Sipjin's 160° wrist turns, 31% at the 150° ridge-hands and reverse knife-hands, and 72% at the 90° uppercuts. Widths here are measured from the drawn arm's axis.

### Change
- **`js/animation/avatar-core.js` (`FOREARM_TWIST = .5`):** the forearm turns half of the roll about its own length and the hand the other half, as a real forearm turns along its length.
  - The hand and fingers end exactly where they did, within a thousandth of a degree: the hand's rest frame differs from the forearm's only by a turn about that axis.
  - The elbow helper takes half of the forearm's share, so the sleeve turns by degrees from the upper arm to the cuff.
- **Result:** turned wrists now keep at least 80% of their width (they kept 24–72%). The sleeve round the elbow keeps at least 90% on average.
- **Choosing the share:**
  - Cloth that blends the unturned upper arm with the forearm draws in near the elbow, more as the share grows. At .5, at most 36 of a sleeve's 415–430 vertices lose more than 30% of their distance from the arm, by up to 3.2 cm; at .6, 50.
  - Close-ups of the most deeply dented arm (Joong-Gun 5, turned 150°, the 3.2 cm dent) at shares of .4, .5 and .6: the wrist thinned visibly at .4, and the point of the elbow narrowed at .6. At .5 both keep close to their shape; seen from behind, the point of the elbow flattens slightly.
- **Who it affects:** the form lessons and referee practice share this poser. On the detailed avatar, hands with no roll draw exactly as before, so no thumbnail or social card changes.
- **`js/animation/avatar.js`:** the fallback avatar, shown when the detailed one can't load, rested every hand 68° further palm down than the detailed avatar, turned or not. Its roll is now offset by that much, so all 1,496 held hands in the lessons, 22 of them turned, face the same way in both, within a degree.

## 9 December — turned hands turn the way their sources describe

### Problem
On this rig a roll of +sign(side) · r turns the palm down, so every turned hand but one was turned the wrong way:
- **Double uppercuts** (Taegeuk Chil Jang poses 21 and 25, Joong-Gun 13): thumb down, palms out, forward and down.
- **Pulling uppercuts** (Taegeuk Pal Jang 11 and 13, Taebaek 18 and 25): the palm faced the opponent.
- **Koryo's low upturned spear-hands** (poses 32 and 40): palm out and down. The narration says "with the palm turned upward".
- **Ridge-hands and reverse knife-hands:**
  - Sipjin's ridge-hands (poses 28 and 44) and Joong-Gun's reverse knife-hands (poses 2 and 5, held through the kicks at 3 and 6) faced out to the side.
  - The reverse knife-hand, and one hand of the ridge-hand opening block, used the knife shape, so the thumb stuck out along the leading edge.
- **Sipjin's wrist turns** (poses 4, 13 and 22): turned 160°, as a fist.
- **Referee practice's push:** thumbs-down fists, against its own comment, "thumbs up".

### Change (`js/animation/form-motion.js`, `js/referee/scenarios.js`)
- **Double uppercut:** left −145°, right +145°, palm up. Sources: Kukkiwon's technical terminology (English edition, 2011), where *jeocheo-jireugi* is the turn-over punch; Sun Bae's handbook names it the twin upset punch.
- **Pulling uppercut:** −sign · 130°, palm up and toward the face. Kukkiwon: the fist turned over, driven to the chin.
- **Low upturned spear-hand:** −sign · 150°, palm up. The DTaF book (Koryo 18 and 23); Kukkiwon's *jeocheo-jjireugi*.
- **Ridge-hands:**
  - **Opening block:** left −130°, right +130°. The thumb edges lead outward and the palms turn up toward the performer, as far as the upright forearms allow.
  - **Guard:** −sign · 150°. The front hand's thumb edge is level and leads out, palm turned up.
  - **Sources:** Kukkiwon's *sonnaldeung*, the thumb-side edge with the thumb tucked; Frontline's Sipjin notes ("hands facing toward you"); the DTaF book's side photos, edge-on.
- **Reverse knife-hand block:** −sign · 150°. The thumb edge leads out and the palm turns up as far as the raised hand allows. Southbury: "the palm ends facing upward".
- **Ridge shape:** the reverse knife-hand and both hands of the ridge-hand opening block now use it, with the thumb tucked (Southbury; Kukkiwon).
- **Wrist turn:** sign · 25° with an open hand. The DTaF book's note on Sipjin 3, 8 and 13: the hand opens and turns inward, palm down.
- **Referee push:** left −45°, right +45°, giving thumbs-up fists. Their set-back changed so the knuckles rest 2.5 and 1.8 mm off the protector.
- **Text:** Koryo's narration ("palm turned upward") and Taegeuk Chil Jang's notes ("upturned punches") now match the motion.

### Checks
- **New `tests/turned-hands.test.mjs`:** runs on the drawn meshes. It checks:
  - every held hand that carries a roll (22, including the two kicks that keep the reverse knife-hand), each tied to a technique;
  - that each faces as described, measured from the palm and from the thumb edge across the knuckles;
  - a negative control: the same hands turned the other way all fail;
  - that every turned hand keeps at least 75% of its wrist's width and the sleeve round the elbow at least 80%, measured from the drawn arm's axis, with no more than 40 sleeve vertices drawn in by over 30% (so a share of .4 or .6 fails);
  - that the referee push's fists stand thumbs up;
  - that the fallback avatar faces every held hand, turned or not (1,496), as the detailed one does, within 10°.
  - It fails on each of 17 deliberate regressions: main's code, a sign or an amount changed back, the wrist turn as a fist, the turn shared at 0, .4, .6, .8 or 1, the kicks losing the block's turn, main's push restored, and the fallback's offset removed or applied to turned hands only.
- **Records:** the published-motion and held-pose records are updated for the six lessons.
- **Referee tests:** 36/36, including the push resting on the protector.
- **Looked at:** all 18 turned-hand poses before and after, close up and whole body, and the elbows and wrists at shares of 0, .4, .5 and .6.

### Not yet
*(All settled on 22 December, below, but the baked fist.)*
- **PR #103's supporting fists:** they are turned 110°, which leaves the palm 33–50° short of straight up. Once both changes are on main they can turn fully palm up (about 150°). Whichever of the two merges second must also give `tests/turned-hands.test.mjs` an expected facing for those fists (and its count of turned hands), or its coverage check fails; it must re-record the Taegeuk Pal Jang, Sipjin and Joong-Gun records too.
- **The free hand:** in Taegeuk Pal Jang 11 and 13 and Koryo 32 and 40 it goes to the hip, where the sources pull it to the opposite shoulder. In Sipjin 4, 13 and 22 it waits at the hip, where the DTaF book slides it over the turned hand.
- **Spear-hands:** the motion ignores the lesson data's `orientation` marks, and every spear-hand is drawn about 50° from vertical.
  - Taebaek pose 32 (movement 20 in its lesson data) is marked vertical, as in Kukkiwon's *sewo-jjireugi*, which thrusts with the fingertips turned vertically up.
  - Sipjin poses 5, 14 and 23 (movements 3, 8 and 13) are marked palm down (*eopeo*) and are drawn about 40° short of it.
  - The test above checks only hands that carry a roll, so it cannot see these.
- **Joong-Gun's reverse knife-hand:** it is held with the wrist above the shoulder and the forearm 59° up, so its palm can face at most about 30° above level. Southbury calls it a middle side block whose palm ends facing upward; held at shoulder height with a flatter forearm, it could.
- **Joong-Gun pose 12:** its twin vertical punch is drawn about 40° short of vertical.
- **Crossing hands:** the double uppercuts' fists still pass through each other as the arms cross in the wind-up, a little deeper now that they are turned over. Two other wind-ups do the same, as on main:
  - leaving the ready position for Joong-Gun pose 2, the left hand slides along the inside of the right sleeve for about half a second;
  - in Sipjin pose 28 the crossed wrists pass into each other, more visibly now that the wrists keep their width.
- **The baked fist:** seen palm up from close by, it looks hollow between the curled fingers and the palm. The fists are the asset's.

## 9 December — an assisted technique is supported by a fist, placed and turned after its sources

### Change
- **The owner's decision:** an assisted technique's supporting hand is a fist, not an open palm. Only the palm-supported block keeps its open palm, as its name says (Kukkiwon *sonbadak geodeureo makgi*, in Sipjin).
  - Other moves marked assisted in the lesson data keep their open hand on purpose: Taegeuk Sa Jang's spear-hands press the other palm under the elbow, and Taegeuk O Jang's elbow strikes drive into it.
- **Lessons:**
  - Taegeuk Pal Jang poses 2 and 26.
  - Joong-Gun poses 21 and 24, and Yul-Gok poses 38 and 39.
  - Songahm 2 poses 2, 13 and 24.
  - Jitae pose 19 and Pyongwon poses 11 and 24.
  - Sipjin's assisted backfist (pose 41).
- **Placement** (`SUPPORT_FIST` in `js/animation/form-motion.js`):
  - **Kukkiwon's assisted blocks (Taegeuk Pal Jang):**
    - The elbow goes out to the side and the forearm lies level across the body, 13–14° off the shoulder line.
    - The wrist is at the blocking elbow's height, a fist's width from the solar plexus; the fist stops 3.5 cm short of the blocking elbow. In the low block the wrist is on the center line.
    - Sources: [Sun Bae's student handbook](https://www.sunbae.net/static/uploads/files/handbook-student-2025-02-wfkrbpnpljwb-wfecxcgavcrr.pdf), printed pp. 32–33, puts the arm parallel with the shoulders and the wrist a fist from the solar plexus at the blocking elbow's height. [Taekwondo Preschool](https://www.taekwondopreschool.com/tutorialblock17.html) says fist and elbow don't touch. [Michigan State's curriculum](https://www.msutaekwondo.org/uploads/6/1/3/7/61371437/poomse.pdf) calls both blocks double-fisted.
  - **The ITF double forearm block (Joong-Gun, Yul-Gok):**
    - The forearm lies across the chest, 10° from level, with the little finger's knuckle at the blocking elbow, at its height.
    - Sources: the Encyclopedia of Taekwon-Do, vol. 3 p. 224, and [Southbury's Joong-Gun notes](https://southburytkd.com/Media/Patterns/Joong-Gun.pdf).
  - **The ATA double block (Songahm 2):**
    - The elbow stays down at the side, with the forearm angled up and across (16°). The fist is upright at the center of the chest, clear of the arm. The lesson data marks these three blocks (`otherHand: "chest-center"`).
    - Sources: ATA's own Songahm 2 form video (a school's [re-upload](https://www.youtube.com/watch?v=NmkRXAISXfs), at moves 1 and 23) and the drawing in [ATA's MAK manual](https://media.atamartialarts.com/media/9713/ata_mak_manual_2-09-23.pdf), pp. 14–15. The official form sheet names the technique only.
  - **Jitae's assisted inside block:** on the center line at the solar plexus ([NBTKDA](https://www.nbtkda.com/jitae)). The lesson's DTaF photo shows the hand lower, in front of the stomach, at a blocking elbow that there ends near the center line.
  - **Pyongwon's assisted high side block:** the forearm lies level across the body, with the fist halfway to the raised arm's shoulder (the lesson's DTaF photos).
  - **Sipjin's assisted backfist:**
    - In front of the solar plexus ([EMA's curriculum](https://web.archive.org/web/20260809222434/https://www.emacenter.com/Member/sip-jin) and a [fan wiki](https://taekwondo.fandom.com/wiki/Augmented_High_Backfist_Strike)).
    - The DTaF book calls this hand "the assisting fist". Its photo has the fist under the striking elbow, which there ends in front of the chest; this avatar's backfist ends its elbow out to the side.
- **Facing:**
  - **Pyongwon:** palm down ([EMA](https://web.archive.org/web/20260814005152/http://emacenter.com/Member/pyongwon-elite) and the [fan wiki](https://taekwondo.fandom.com/wiki/Augmented_High_Side_Block)).
  - **The ATA block:** upright, thumb side on top (ATA's video).
  - **The others:** palm up in Southbury's notes (ITF), EMA (the backfist) and the fan wiki (the rest); no federation text gives the facing. These fists are turned toward palm up, but only about halfway.
  - **Why only halfway:**
    - They turn 110°, which leaves the palm 40–60° above level. Fully palm up needs about 150° on this arm.
    - The avatar turns only the hand bone, with no forearm twist, so a hand turned that far pinches the drawn wrist. At 135–140° the wrist kept about 40–45% of its width; at 110° it keeps about 60%.
- **In motion:** the supporting fist crosses the wind-up unturned and turns over on its way out to the support.
  - At the held moment it no longer touches the sleeve. Before, the open hand stayed in the sleeve through the hold.
  - On the way out of the wind-up it passes through the other sleeve for 2 to 8 frames. That is deeper than the open hand went (up to 86% of the fist), though for less time.
  - It also crosses briefly on the way out of Jitae pose 19 and Yul-Gok pose 38.
- **Unchanged:** Sipjin's palm-supported block, and everything else in the motion. Seven lessons differ, only in the supporting arm and only during these techniques.

### How it got here
- **Hand-only version:** closing the hand alone left the fist where the palm had rested, turned palm down. At Taegeuk Pal Jang poses 2 and 26 and Jitae pose 19, 60 to 78% of the fist was then in the blocking sleeve.
- **First rework:**
  - It turned the fists 135–140° toward palm up, which pinched the drawn wrists.
  - Its ATA fist was half palm up: the facing check measured the thumb's bones, which fold over the palm in a fist, instead of the knuckles.
  - Its forearms sloped 15° and sat 21–26° off the shoulder line.
- **Second rework:** its comments called the fists palm up and gave the forearm's range as the limit. The ATA forearm was levelled against the ATA video, and the backfist fist followed the avatar's elbow 18 cm off center.
- Three rounds of independent review found all of these before release.

### Checks
- **New `tests/assisted-support.test.mjs`:** runs on the drawn meshes, the shipped avatar posed by the real poser. It checks that the supporting fist:
  - is not buried in the blocking sleeve: at most 1% of its skin inside, no deeper than 1.5 cm;
  - faces as described, measured across the knuckles: upright in the ATA block, palm down in Pyongwon (within 14°), turned at least 37° toward palm up in the rest;
  - keeps at least 55% of its wrist's width;
  - sits where its sources put it, with its forearm 12° from level at most (the ATA forearm angled up 8–25°), a fist's width in front of the body;
  - crosses the wind-up unturned.
  - It also checks that the ATA blocks are the Songahm forms' and are marked as such, and has a negative control: the old placement is seen as buried.
  - It fails on the previous motion and on the hand-only and first-rework versions.
  - Ten deliberate regressions each fail it, among them dropping the data mark, the wind-up rule or the elbow aim, turning further, and sliding a fist.
- **`tests/hand-shapes.test.mjs`:** the supporting hand of every assisted block and of the assisted backfist is a fist; the palm-supported block's is the open palm.
- **`tests/assisted-block-support.test.mjs`:** now covers only the palm-supported block.
- **Records:** the published-motion and held-pose records are updated for the seven lessons.
- **Looked at:** all 16 assisted poses, before and after: close up from two sides, and the whole body from the front and side.

### Not yet
*(All settled on 22 December, below.)*
- **Sipjin's palm-supported block:** the DTaF book puts the palm against the outer side of the blocking wrist; EMA's curriculum puts it at the elbow. It still lies across the inside of the elbow, a third of it in the sleeve.
- **Taegeuk Chil Jang poses 8 to 13:** the lesson data marks these as assisted, but they are drawn without a supporting hand.
  - Its palm blocks and backfists (poses 10 to 13) are supported by a fist under the elbow in its sources.
  - Its knife-hand low blocks (poses 8 and 9) are knife-hand guarding blocks.
- **Turned hands:** the avatar turns only the hand bone, so every turned hand narrows its wrist (uppercuts, ridge-hands, wrist turns).
  - Sharing the turn with the forearm would let these fists turn fully palm up.
  - The uppercuts and low upturned spear-hands also turn the palm the wrong way: down instead of up.
- **Wind-up:** the supporting fist's brief pass through the other sleeve could go under the blocking forearm instead.


## 22 December 2026 — all 23 forms and referee training: movement rebuilt from its sources

### Why
- An audit on 15 December watched every move of the 23 lessons and the referee exchanges from several angles and measured the drawn body, not only its joints. It confirmed 346 faults; two independent reviews on 22 December found the rest of what is listed here. The common ones:
  - hands and sleeves passing through the chest, the head, the other arm or a raised thigh, and shoulders torn or hunched;
  - stances of the wrong length and width, with knees falling inward and feet crossed after turns;
  - a stepping foot that slid, floated, or swung round behind the standing leg in half turns, and a second kick that started before the first foot was down;
  - side kicks drawn with the toes up, like a push kick, and front kicks from a chamber across the body;
  - hands that halted and snapped, and strikes that landed after their sentence or out of step with their sound;
  - words that named another side, turn or technique than the one drawn.
- Many had one cause: each lesson bent a few shared poses by hand. The stances, hand places and footwork now come from tables written after the sources below, and one engine moves between them.
- This entry includes the two open pull requests on the same files, #103 (supporting fists) and #104 (turned hands), and the back-stance fix. Where their "Not yet" lists above are settled here, it says so.

### Stances (`js/animation/stances.js`)
Sources speak in steps, foot lengths, fists and shoulder widths. The meters and degrees are this avatar's (foot 26 cm, shoulders 50 cm).
- **WT and Kukkiwon forms:** [Kukkiwon's stance text](https://web.archive.org/web/20101125103015/http://www.kukkiwon.or.kr:80/viewfront/eng/data/technique_basic2.jsp), the [WT scoring guidelines](https://d17nlwiklbtu7t.cloudfront.net/983/document/Poomsae_scoring_guidelines.pdf), the [German federation's poomsae cards](https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf) and the [Korean association's 2026 judging book](https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf).
  - Walking stance: three foot lengths, both legs straight, the inner edges of both feet on one line, the rear foot turned out. It is drawn at 22° where the guidelines give up to 30°, so that Taegeuk Il Jang ends exactly where it began. Front stance: about four and a half foot lengths, the front knee over the toes, the rear leg straight. Back stance: three foot lengths, the feet at a right angle, about two thirds of the weight on the rear leg. Horse stance: two foot lengths between the feet.
  - Cat stance: the front foot on its ball with the heel as high as it goes, the knees close. Cross stances: the shin against the other calf, the second foot on its ball.
  - The lower stances share one hip height, so the body no longer bobs from stance to stance.
  - Feet that close stand side by side and touch.
  - Taegeuk Oh Jang's hammer fists stand in a left and a right stance (one foot to the strike, the other and the body to the front), and Pal Jang's single mountain blocks in an angled front stance. The body and the eyes face different ways there, as the sources say.
- **ITF patterns:** ITF Germany's pattern booklets ([Chon-Ji](https://itf-d.de/files/itf-d/downloads/taekwondo/english/Tul/01%20Chon-Ji%20Tul%20booklet.pdf), [Do-San](https://itf-d.de/files/itf-d/downloads/taekwondo/english/Tul/03%20Do-San%20Tul%20booklet.pdf)), a [New Zealand technique handbook](https://tigertkd.co.nz/wp-content/uploads/2020/06/Technqiues-Handbook-2017.pdf) and an [essay on the stances](https://members.itkd.co.nz/reference/essays/13-stances.pdf), all after the Encyclopedia: walking stance one and a half shoulder widths long and one wide; L-stance, fixed and rear-foot stance half facing, with their feet turned in 15 to 25°; the rear-foot stance's front heel only a little off the floor.
- **ATA forms:** the ATA's own sheets ([Songahm 1](https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf), [2](https://media.atamartialarts.com/media/11050/8th-grade-orange-belt-form-songahm-2final.pdf), [3](https://media.atamartialarts.com/media/11049/7th-grade-yellow-belt-form-songahm-3final.pdf)) give no measurements, so the lengths are measured from the ATA's form videos.

### Hands (`js/animation/techniques.js`, `arm-motion.js`, `torso.js`)
- **Every technique has a sourced place**, by tradition: where the wrist is held, which way the palm faces, where the elbow is, the hand's shape, and where it draws back to first. The main sources are the federation books above, the [Danish poomsae book](https://oddertaekwondo.dk/userfiles/downloads/dtaf_officielle_poomse_bog.pdf) and [Taegeuk notes](https://www.taekwondo.dk/om-taekwondo/pensum/), [Sun Bae's handbook](https://www.sunbae.net/static/uploads/files/handbook-student-2025-02-wfkrbpnpljwb-wfecxcgavcrr.pdf), [NBTKDA](https://www.nbtkda.com/poomsae) and, for the ITF, [Southbury's pattern notes](https://southburytkd.com/Media/Patterns/Joong-Gun.pdf) and [M. Breen's thesis](https://members.itkd.co.nz/reference/essays/2018/Masters/M%20Breen%20Thesis.pdf).
- **Common techniques** end where the guidelines have them: the low block about two fists above the front thigh, the high block one fist from the forehead, punches with the arm nearly straight, the middle ones at the solar plexus. Their hands start where the guidelines say, too: a low block at the opposite shoulder, a punch from the hip while the other hand reaches out at its height.
- **Supporting hands:** the supporting fists are now fully palm up (#103 left them half turned), and Taegeuk Chil Jang's assisted palm blocks, back fists and knife-hand low blocks have theirs. Sipjin's opening block has the palm against the outer side of the blocking wrist ([Danish book](https://oddertaekwondo.dk/userfiles/downloads/dtaf_officielle_poomse_bog.pdf), p. 85).
- **Free hands:** in Koryo's upturned spear-hands and Pal Jang's pulling uppercuts the other hand is pulled to the opposite shoulder; in Sipjin's wrist turns it slides over the turned hand (all three were "Not yet" above). Spear-hands stand upright, or lie palm down in Sipjin, with the other hand under the elbow.
- **Low side arms** (diamond and mountain blocks, the low side block) rest with the palm to the thigh and the thumb edge forward. **Palm-heel** blocks and strikes bend the wrist back.
- **On the way:** each hand's path goes round the chest, the head, the other arm and the legs as drawn, and slows into its place. No arm goes through the other at any moment. A movement whose hands have far to go takes a little longer rather than being flung.
- **The trunk** winds up before a hand technique and comes round with it.
- **`tests/helpers/hand-facing.mjs`** writes down, apart from the engine, which way each of the 1,496 held hands should face; all are within 32°.

### Feet, kicks and turns (`js/animation/form-motion.js`)
- **Steps:** a foot lifts, travels and lands without sliding, on its own side of the standing one. In 22 half and quarter turns the hips used to turn evenly from the start, which swept the stepping leg up to 55 cm across the body and round behind the other. They now wait until the foot has been drawn in, and come round with it. The standing foot turns on its ball, and a lifted foot hangs from the ankle (it was held flat, folded up to 31° from the shin).
- **After a kick** the foot is set down before the next movement starts, and nobody waits on one leg. The other foot takes a second step only where a source has one. Jumps leave from one foot and land one foot after the other.
- **Balance:** in every pose on one leg the body's weight is over the standing foot; the hips stood 4 cm toward the raised leg. Kicks go out and come back past the standing thigh, not through it.
- **Side kick:** the hips turned over, the standing foot turned with them, the blade of the foot level. **Front kick:** the ball of the foot leads and the toes are pulled back ([Taekwondo Preschool](https://taekwondopreschool.com/frontkick_ball.html)). **Knee strike:** the foot hangs. No source describes that foot, so this is a choice.
- **Footwork the sources spell out:** in Do-San 3 and 11 and Joong-Gun 13 one foot is moved across first and the turn finishes on the balls of both ([Do-San](https://dotaekwondo.net/itf/patterns/5/do-san.html), [Joong-Gun](https://dotaekwondo.net/itf/patterns/8/joong-gun.html)); Taegeuk Pal Jang 5 to 9, Taegeuk Yuk Jang 14, Taegeuk Chil Jang 24 and 25, Keumgang 22, Yul-Gok 15, Koryo 26 (feet together first, then one large circle down to the target), Taebaek 21, Pyongwon 6 and 14, and Sipjin 3, 8, 13 and 21 to 23 have their directions, moving feet or stages corrected in the lesson data.
- **Where forms end:** 13 of the 23 now finish within 25 cm of the start, six of them exactly on it; each step takes up at most 3.5 cm of the difference. Sipjin ends 2.0 m and Jitae 1.3 m away, the other eight 45 to 80 cm: their written steps do not close.

### The drawn character (`js/animation/avatar-core.js`)
- **Toes:** each foot now bends at the ball, so on tiptoe the toes stay flat on the floor instead of the whole foot tipping. The asset file is unchanged: the joint is added when it loads.
- **Shoulders and chest:** the jacket's cloth is attached to the chest and arms in better proportion, so raised arms no longer tear it open or show its inside.
- **Belt:** the ends swing with the hips, lie on the drawn trouser leg, and slip off a leg that is lifted, to hang beside it.
- **Neck, knees and ankles** stay within a person's range: the head turns at most 65° on the chest, a foot at most 60° about its shin.
- **The backup figure**, shown when the detailed one can't load, now turns its feet and leans its hips and chest as the detailed one does.
- **Light and shadow:** the shadow follows the performer, so it is no longer cut off at the edge of a long form.

### Timing and voice
- **Order:** the performer stands still while the sentence is spoken, then moves at no less than 1/1.4 of natural pace; the strike lands with the end of the sentence. A kicking foot comes down at once, and the hands follow half a second later. Taegeuk Il Jang's movements take 4.1 seconds, two-technique ones 5.7.
- **Slow speeds:** Chrome's player can stand still for seconds at a slow speed while it reports that it is playing, and the figure waited with it: 24 of 72 starts at 0.25× on the published version, for 2.3 seconds at worst, with the effects up to 0.6 seconds off. Whenever a slow sound is started, moved or stands still, it now goes 0.04 seconds at its own speed first. In 216 starts nothing stood still for more than 0.12 seconds (`js/lib/lesson-audio.js`).
- **Voice off:** the page passes over the time a sentence would have taken, so nobody stands waiting for words that are not heard.
- **Slow, fast, continuous and connecting** movements are paced as their sources say (about five seconds for the WT forms' slow movements), and the pose's note says so.
- **125 re-worded lines (172 places)**, among them the opening of Songahm 1 to 3 ("Stand ready, with your hands held to the sides.", after the [ATA's sheet](https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf)) and ten in Jitae. Every turn that is drawn is now said, and the voice, the label over the view and the drawing name the same one. The lines were joined offline from the narration already on the site; no new speech was generated (`docs/narration/PROVENANCE.md`, `scripts/rejoin-narration.py`). Each cut was placed by the sound level, so that no word loses its first or last sound.
- **Sound effects** sit where the drawn hand or foot arrives. A headset key or a phone call that stops the sound stops the lesson with it. Their tracks have a constant bit rate, so a seek lands on the right moment.

### Lesson pages
- **Notes:** 53 pose notes that spoke of the drawing's construction are rewritten for learners, and every kick's note names the standing leg. A note names the stance that is drawn. Slow movements say so, and for about how long, also in the line over the view.
- **Direction arrows** point diagonally where the performer faces a diagonal.
- **Study view:** the picture uses the whole height of a desktop window; a phone held sideways shows the performer beside the controls.
- **Time slider:** Space, K and R work from it, the arrows move a second and Page Up and Page Down five.
- **Speeds** go up to 2×. **Footwork** and **Armwork** follow the feet and the hands more closely, in all 23 lessons.
- **Pictures:** all 23 library cards and the link preview are rendered from the new poses; four have a new camera angle, so that the kick is seen from the side.

### Referee training (`js/referee/`)
- **Kicks:** the standing foot turns on its ball, the knee is chambered before the foot goes out, and a spinning kick leads with the head and goes straight on to its target, without the hips swinging past it and back. A back kick's heel drives straight in. A kick that misses goes past its target instead of stopping short of it.
- **Contact:** the foot or fist lands on the drawn protector at the scored moment without sinking in. The arms clear the protector and the jacket.
- **The fall and the push** are one continuous movement each. Nobody falls faster than gravity pulls, and the pushed fighter leans back only once she is touched. The push's fists stand thumbs up.
- **Gear:** the head protector's crown is closed and the shadows reach the boundary line. The marker at a contact rides on the spot that was struck.
- **Focus mode on a phone held sideways:** the arena and all four answers fit on the screen together, in all 16 exchanges.

### Checks
- **New tests**, each with a control that must fail (the old shape, a stiff toe, hips that don't wait):
  - against the sources: `sourced-measures` (stances, heights, starting places), `sourced-footwork`, `sourced-details`, `stances`, `assisted-support`, `turned-hands`, `back-stance-rear-foot`;
  - on the drawn figure: `drawn-details` (belt, head, jacket), `feet-and-toes`, `hands-and-legs`, `balance`;
  - between the poses: `limbs-in-motion` (arms, legs, neck, knees, ankles, the trunk's wind-up);
  - sound: `lesson-audio-clock` (a player that stands still at slow speeds, as Chrome's does);
  - time: `lesson-pace` (waiting, landings, every sound against its movement), and page tests for sound, slow movements and missing voice data in `lesson-play-start`;
  - `referee`: the push, the fall, the hips in a kick, recoil, head gear, slow motion and the contact marker.
- **Deliberate breaks:** more than 50 of these fixes were undone one at a time in a copy; each is noticed by at least one test.
- **Limits and cases that changed in older tests:**
  - `lesson-camera`: Armwork must come within .8 of the whole-body distance (it was .75). A straight punch now reaches 70 to 84 cm, so nothing closer holds the hands. The check now covers all 23 lessons instead of 4, asks that the furthest hand is near the frame's edge, and has a control.
  - `legs-and-gaze`: at the strike a front kick's knee is measured from its own leg's plane (within 1 cm) instead of the hip's line (2 cm), because the foot comes in to the middle of the target. Straight legs are now checked too. In a turn the head must have done more of its turn than the body, which can be asked of 100 turns instead of 40.
  - `technique-accuracy`: the opening block's wrists may be .30 to .45 m above the hips (it was "over .35"), and Songahm 3's middle spear-hand .25 to .40 (it was exactly .30).
  - `strike-into-hand`: measured on the drawn elbow, knuckles and palm instead of the wrists, by the kind of elbow strike. The WT forms' target palm may be .22 to .36 m above the hips (it was "over .40" for all), as the guidelines put it at the solar plexus.
  - `assisted-block-support` is rewritten: it measures where the drawn hand touches the drawn sleeve, instead of a distance of 8 to 14 cm between joints.
  - `replay-move`: lessons no longer contain a silent hold long enough to be cut, so the cut is checked on a made-up form.
  - `foot-contact`: Won-Hyo's turn after its side kick is 270°, not 200°: that is what the pattern says.
  - `detailed-avatar`, `foot-pitch`: a foot's skin may follow its toes as well as the foot; a side kick's sole faces the target with the toes level, where the old value (-85°) had them pointing up.
  - `form-lessons`: a jump is checked as the kicking leg straightens, with the other foot 10 cm off the floor, instead of halfway through the time.
  - `lesson-nav`, `lesson-play-start`, `start-here`: the slider's new keys and the two faster speeds.
  - `narration`: a slow sound takes the lesson's speed after its first 0.04 seconds, not at once.
- **Records:** the motion and held-pose records, the 23 cards, the link preview, the printed pages and the cue file are regenerated.
- **Whole suite:** 1,005 tests, all passing.

### Not verified, and known limits
- **Nobody has listened to the audio.** It was checked with the Mac's on-device speech recognition, by level and by waveform.
- **Not reviewed by an instructor.** Open questions: Taebaek 11, 13 and 15 (which way the palm grabs, and how fast), Taebaek 23 (its turn), Yul-Gok 36 (the direction of the cross stance), the palm of the ATA's inner forearm block and side back fist (its sheets don't say), and where the raised foot belongs in a knee strike.
- **Against the guidelines:** the standing knee is bent 19 to 28° in kicks, where the WT guidelines ask for a straight supporting leg in roundhouse and side kicks. A straight arm stops about 25° short of a locked elbow, and up to 48° in a few knife-hand and arc-hand strikes.
- **Drawing:** the trousers' waist lies over the belt at the hips; a small white gap shows at the hip under a raised knee; while moving, more than a quarter of a belt end is hidden in a trouser leg for 11 seconds in all; in 15 of some 720 moves the legs' cloth meets for a moment, by 5 cm at most; the trunk protector stands off the body, and gloves and shin guards are not drawn; seen palm up, a fist looks hollow.
- **Movements a source joins** are still held apart for teaching; the note says that they are one.

## 23 December 2026 — eight points from the site review

A review of the live site on 22 December, made as a visitor would use it, ended in 51 points. The owner chose the first eight. Each was seen in Chrome on the published version and tried again after the change with the same steps. Reviewers who had not written the change then tested it in copies of their own; what they found is part of the rows below.

| What a visitor met | Now |
|---|---|
| A search for “Texas” or “California” found no events: places are stored as “Allen, TX”. | The 50 states, DC, Puerto Rico and the Canadian provinces are found by name, whole or begun (“calif”). A full name is looked up as one name, so “North Carolina” brings no South Carolina event, “Virginia” no West Virginia one, “Kansas” no Arkansas one and “India” no Indiana one, also when the longer name stands in an event’s title. “South America” and “British Taekwondo” do not bring South Dakota or British Columbia, and Western Australia’s “WA” is not Washington. |
| On a phone, a tap on a pose under “All poses” changed the figure about 900 px above the screen. | If less than half of the view can be seen, the page goes back to it, a third of a second after the tap: the second tap of a double tap would otherwise hit whatever had come under the finger. While half of the view or more can be seen, as is usual on a wide screen, nothing moves. |
| The White filter, and a search for “white belt”, left out every WT form: Taegeuk Il Jang is filed under yellow. | The results say that WT / Kukkiwon schools usually start with it and where it is filed, with a link, also for “tkd white belt”, “white belt poomsae”, “10th gup” and the like. “White belt forms” finds the ITF and ATA ones: until now, no search with the word “forms” found a form that does not use it in its text. A search for a technique keeps its link to the technique finder beside it. The note under the belt list says so too, because White is grayed out once WT is chosen. The belt data is unchanged. |
| Nothing on an ATA Class C listing said who can enter. | The card of an upcoming listing and its calendar file say that students can compete only if their school’s owner is hosting or co-hosting it. The sentence comes from the class of the event, so the listings of the weekly update get it by themselves. |
| The page shown to children under 13 named one lesson as free. | It names every lesson, the forms library, referee practice and saving in this browser, and links to Start here and My learning. The text for a held account no longer says that accounts are to reopen. |
| When one script file did not arrive, a lesson said “Loading the 3D character…” for good, with a Play button that did nothing; the referee page likewise. | It says at once that the lesson could not load, offers a reload and switches its buttons off (`js/load-check.js`, which imports nothing). If a file is only slow, the page says after 20 seconds that this can take a minute, and offers the reload for later: reloading at once starts the download again. The reload keeps the chosen pose, and a lesson comes back with the performer in view. Play is off until the performer, or both fighters, are there. |
| Start here called 1× “full speed”. | It calls 1× a teaching pace and says that a real performance is much faster. A line beside Speed on every lesson page adds that turning the voice off shortens the pauses: the wait for a sentence goes, the hold after each pose stays (Taegeuk Il Jang takes 102 s instead of 108, Koryo 234 instead of 290). |
| Two referee questions named the rule in the officials’ evidence, before the answer. Two more had it in the name of the rule set above the question: “(no head contact)”. | The sensor line says “No PSS score.”, and the name leaves the rule out. The explanations after the answer are unchanged. |

### Sources
- **Class C:** ATA’s [tournament rules](https://atamartialarts.com/events/tournament-rules/) for 2026–2027 call it an inner-school tournament: students of one owner’s schools in one area, or of schools that hold it together. The [season document](https://atamartialarts.com/media/bjqpsiy3/class-aplus-tournament-opportunities-2026-2027-season.pdf) calls Class C “In-School Tournaments”. All ten upcoming Class C event pages said on 23 December that only “school owner students” can compete; the three Class A and three Class B pages opened for comparison did not. Two of the ten name two hosts.

### Checks
- **New tests:** `load-check`; and in `events`, `event-calendar`, `events-focus`, `catalog`, `learning-focus`, `lesson-pace` (every lesson really is shorter with the voice off), `lesson-play-start`, `start-here`, `referee`, `age-gate` and `site` (every page address inside a script exists).
- **Changed tests:** `lesson-play-start` expects Play to be off in the page’s markup, knows the line beside Speed and leaves the reload link out of the tab order it checks, as it shows only while loading; `replay-move` expects Replay move to be off in the markup; `age-gate` expects the new links instead of one lesson; `referee` allows another attribute on the heading. The test helper `mini-dom` can now place an element on the screen.

### Open
- The belt that Taegeuk Il Jang should be filed under is for an instructor to decide.
- No lesson has the rhythm of a real performance yet. At 2× with the voice off, Chon-Ji takes about as long as one (49 s against the 48 s of the ITF performance in the video gallery), but it still stops after each move.
- With JavaScript turned off, a lesson still shows “Loading the 3D character…” and does not point to its text version, as before.

## 23 December 2026 — search on phones, spelling, and the events page

The owner chose six more points: 9, 10, 12, 13 and 25 of the same review, and 55, which was found while fixing the first eight. Point 61 went with them. Each was seen on the published version and tried again after the change with the same steps: in Chrome, in Safari’s engine, and in Safari on an iPhone 17 simulator with its own on-screen keyboard.

| What a visitor met | Now |
|---|---|
| On a phone, the forms library showed its title, eight links and a paragraph before the search box. Results appeared below the screen, so typing seemed to do nothing. | The style tabs and the search box follow the title. The links are in a fold-out, “Saved forms and more tools”, and a button beside the box opens sorting and filters. The first form starts 563 px from the top instead of 1,203 (390 px wide). If the count is out of sight while someone types, the box moves up under the header and the count with it. The Search key closes the keyboard and brings the box, the count and the first result onto the screen; opened filters fold away first. Choosing an order by touch or with the mouse folds them away too, and the count names it: “sorted by name (A–Z)”. Clearing what was chosen leaves the page where it is. On a computer the page looks as before, except that the chosen filters stand below the count. |
| “Korio” or “Taeguk Il Chang” found nothing, and neither did “taegeuk one”, “Tangun”, “Songham 1” or “hyung”. The empty result offered the technique finder for any word. | When nothing matches, the page asks “Did you mean Koryo?”, with a link. Numbers may be words, digits or Korean, more spellings are known, and whole questions work. A form that TKDflow does not have is said to be not in the library yet. The technique finder is offered only for words that match a technique or a stance. The rules are below. |
| The shortcuts to the major championships, and This month, opened on finished events. | They stay on Upcoming; past events are one tap away. When a month’s last event is over, This month says that nothing is left and offers all dates. All dates shows current and coming events first, then finished ones, the newest first. |
| The Discipline filter silently left out every event whose pages do not state its disciplines. For sparring in the United States it showed 15 of 101 upcoming events. | A line says how many more events do not state them and includes them on request. Disciplines were filled in or corrected from official pages, flyers and rules for 113 listings, so the same filter now shows 69 and offers 31 more. |
| On a phone the first event was almost two screens down, below a blue note squeezed into three columns. | The title, the shortcuts, the date tabs and the search box come first; on a phone the other filters open with a button. The note now stands below the list, on a computer too, in one column and with underlined links. The first event starts 454 px from the top instead of 1,439 (390 px wide). |

### How the forms library reads a search
- **Names** (`js/lib/did-you-mean.js`): when nothing matches, the words are compared with the names and spellings of the forms, by their letters and by their sound. A form that TKDflow does not have, such as Hansu or Palgwe, is said to be not in the library yet, also when it is misspelled. “ITF black belt patterns” is answered with what the library has of that style.
- **Numbers:** “Taegeuk 1–8”, “tul 1 to 5”, “the first three forms” and “Taegeuk 1 and Songahm 2” show those forms, and “9th poomsae” is answered with how many there are. How many there are is not the number of a form: “the 8 forms of taekwondo” and “the 8 color belt forms” are Taegeuk 1 to 8, and “the 4 green belt forms” all green belt forms. “24 ITF patterns” shows the six there are and says that the library has only these. Neither is a grade or an age (“taegeuk 8th gup”, “for 4–6 year olds”).
- **Questions** are understood completely or not at all. The small words are left out only if every other word is a style, a belt, a grade, a level or a number, or a whole word of the form’s names, its meaning or the technique in its picture (“son” is not the start of Songahm, and “high” counts in “high block”, not in “high belt forms”: there it is an ordinary word, and the two forms with a high block are found, as before). “Which form does my son need for yellow belt” finds what “yellow belt” finds, and “which form is after yellow belt” finds nothing, as before, and not a part of the answer.
- **Styles** (point 61): “ATA” finds the ATA forms only; before, Taebaek came first, whose text has “Korea. Taebaek”. The full names of the organizations find their forms. “ITF poomsae” are the ITF patterns: the style that is named counts, not the other style’s word for a form. “Taekwondo” in a search no longer hides everything (“taekwondo yellow belt form”).
- **Spellings:** more common ones are listed in `data/forms.json`, and a small table in `js/lib/catalog.js` reads “second dan” as “2nd dan”, kup and geup as gup, and WTF, the federation’s name until 2017, as WT. “8 gup” is the 8th gup; before, it found every text with an 8 in it, and “9th dan” found Dan-Gun, a pattern for the 9th gup.
- **Techniques:** the finder is offered inside a question too (“how to do a front kick”). It opens for the style or the form that is named, if a lesson there has the technique (“which Taegeuk has a side kick”, “koryo side kick”), and else for all forms. For a stance it includes the spoken instructions, because the poses hardly ever name one.

Found while trying these on the simulator, and changed with them:
- An iPhone “corrected” names in the search box when Search was pressed: Koryo became Lotto. Automatic correction is off in the search boxes for forms, words and techniques. The events box keeps it, for place names.
- After Back, an iPhone showed an empty search box beside the results of the search, and the next filter that was chosen dropped the words. Safari resets a box with `autocomplete="off"` when it shows a page again. On both pages the words are now also what the box holds by default (`fillBox` in `js/lib/search-view.js`), so they stay.
- The first letters typed on the events page now find something (“t”, “te”). One or two letters used to count only as a whole word, so 118 of the 208 one- and two-letter beginnings of the words in upcoming events found nothing; 7 are left, all codes of states, provinces or territories without an upcoming event. “PA” is still Pennsylvania only, and “Class C” does not bring Class B.
- Initials are found with and without their periods. “U.K.” found nothing, “UK” did.
- In Safari before 17 the events page dropped the chosen filters from its address, so a reload or a shared link lost them. It no longer needs the property those versions lack (`URLSearchParams.size`). Links to discussions, the lesson questions and the tournament guide needed it too; they were repaired with the release after this one.
- While an on-screen keyboard is open, an iPhone counts positions from the visible part of the page and Android from the whole window. `js/lib/search-view.js` allows for both, and does not move the page where the box and the count do not fit above the keyboard together (a phone held sideways).
- The events page draws itself anew every minute. If a label had the keyboard’s focus, for example after the one before it was removed, that pulled the page back to the labels. They now stay as they are while they say the same. After one of them is removed the count stays in sight, and after “Clear all” in the forms library the search box does.
- The shortcuts keep to one row on phones (“Majors: USATKD, AAU, ATU”; the full names are still read out). They took two. The layout shift on a slow phone connection is 0.01 on both pages when they open without a search or a filter; on a computer the forms library went from 0.19 to 0.02, because the style tabs now have their row from the start.

### Sources of the disciplines
- **USA Taekwondo** (7 listings): the pages of the 2027 American Open qualifiers ([East](https://www.usatkd.org/2027-u-s-taekwondo-american-open-qualifier---east), [West](https://www.usatkd.org/2027-u-s-taekwondo-american-open-qualifier---west)) and of the [Florida](https://www.usatkd.org/2027-florida-state-championship-feb-14-2027) and [Minnesota](https://www.usatkd.org/2027-minnesota-state-championship-march-6) championships, the information packets of the qualifiers and of Florida (Minnesota’s link opens Florida’s), and the 2027–2028 pathways document. The [Team Trials](https://www.usatkd.org/2027-u-s-national-taekwondo-team-trials) have para divisions in their packet of December 4 and in their schedule. National Championships, Season Final and Minnesota are marked `eventTypesPartial`. The first two have no page that names disciplines yet: theirs come from the qualifiers’ packets and the pathways document. Minnesota’s page names only a sparring weigh-in.
- **ATA** (90): the [tournament rules for 2026–2027](https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/) have traditional forms and sparring at every sanctioned tournament. ATA Euro, April 23 to 25, counts for the season it starts in. The rule of the calendar is in [events-maintenance.md](events-maintenance.md).
- **AAU** (11): each event’s flyer. Ten name “Forms” or “Traditional Forms” and breaking; nine name sparring (not the New Jersey Hanmadang), and six name sport poomsae. Georgia’s closes the entry on February 5. Colorado’s gives the date and the city only, so its listing says nothing now. New York, New England, New Jersey State and Oklahoma state none either.
- **ITF sport** (2): the [invitation](https://itftkd.sport/event/itf-world-championships-2027/) to the World Championships lists power breaking and special technique too, and closes the entry on September 17. One of the two [seminars in Kyrgyzstan](https://itftkd.sport/event/kyrgyzstan-technical-and-sparring-seminar/) is about sparring; the other states no discipline. The World Championships, the European Championships and the World Cup of ITF sport were labeled “National”; they are international.
- Three finished events say their disciplines in their names: the Gangwon-Chuncheon 2026 demonstration and breaking championships and the two parts of the Bulgarian championships of 2026.

### Checks
- **Spelling:** `did-you-mean` tries the names with one vowel changed or one letter left out, doubled or swapped, 2,037 in all. 1,991 (98%) lead to the right form, and no answer names a wrong one. 16 find nothing, and 30 list another form first, as before; all but one of these are names of Taegeuk forms with a short Korean number (“Taegeuk Sam” without its m is form 4). It also asks 28 kinds of question about 27 things, from “green belt forms” to “thunder”: each finds what the thing alone finds. Of 235,976 English dictionary words, 61 get an answer.
- **Questions:** a reviewer’s 1,526 questions about belts, grades and styles. 772 get the whole answer and 19 a part of it: a first or second form, which is what was asked for, a meaning (“light”), or a match in the plain text, as before. On the published version it is 7 and 25. The others find nothing, as before.
- **New tests:** `did-you-mean` and `search-view`; more in `catalog`, `events`, `events-focus`, `learning-focus`. The iPhone’s measured positions are in `search-view`.
- **Technique links:** each name of a technique or a stance was tried with the styles and with every form that has it. The finder shows something each time, and only poses of that style or form if a lesson there has the technique; if none has, it opens for all forms.
- **Changed tests:** `consistency` looks for the referee links in the note below the list, `first-tournament` for the checklist link in the title block and below the list, `technique-finder` for the shared rule that recognizes a technique.
- **Every page** was compared with the published version at 390 and 1,280 px, element by element: 88 of 98 views are the same, and so are all 46 of the 23 text versions. The others are these two pages, and the search box or list box on phones on Community, the glossary and the first-tournament guide, which now has 16 px letters so that an iPhone does not zoom in.

### Open
- 103 listings of ITF Vienna and two of ITF sport (AIITA Nationals, Central American and Caribbean) show patterns and sparring although their pages state no discipline. They were so before.
- Browsers older than Chrome and Edge 131, Safari 18.4 or Firefox 143 [do not know `::details-content`](https://caniuse.com/mdn-css_selectors_details-content), which shows the links of “Saved forms and more tools” on a wide screen. A line in `js/pages/forms.js` opens the fold-out for them there.
- The first-letter rule, the suggestions and the positions were tried with an English keyboard. No real phone was used.
- Letters twice as large fit on every phone size. On a computer the header’s menu is then 90 px too wide on every page, as before.

## 24 December 2026 — test yourself, My learning with dates, faster loading, a daily check of the live site

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### Test yourself on the text versions of the lessons (point 40)

Until now every step of a lesson showed its answer. The 23 text versions now have a "Test yourself" button beside the heading "Poses".

- **What it does.** The test hides the name, the instruction, the turn and the kihap of every pose. The pose number and the count stay. Four counts in Taegeuk Il Jang name the move, such as "Movement 14 (kick)". In the test and on the sheet they read "Movement 14 (1)", as in the other forms; the normal text is unchanged. The student says or does the next move and taps the row to see it. A second tap on the number line hides it again. The other choice hides only the names. The task named name, instruction and turn; the kihap is hidden too, because it is part of what has to be remembered.
- **One thumb.** A bar at the bottom of the screen has "Show pose 7", which always names the next hidden pose. The page scrolls only as far as needed, so that the shown pose and the row after it stand above the bar. When the next hidden pose does not follow the last one, as in a second round with only the marked poses, the button first says "Go to pose 18". It brings pose 18 into view with pose 17 above it, and only the next tap shows the answer. In a very low window or with very large letters set in the browser, the bar stays at the end of the list instead of covering the poses.
- **"Not sure".** Each shown pose has this button. The bar shows how many are marked and leads to the list, which is also where the test ends. Each entry links to the lesson paused on that pose. "Go through only these" hides just the marked poses. The others stay readable, because the pose before tells the student where they are. The list does not show the name of a pose that is hidden at that moment. There is no score, praise or clock.
- **What is kept.** The marks and the state of the test stay in this browser tab (sessionStorage) and are gone when it is closed. Nothing is sent. Coming back from the lesson goes on with the test at the same place, with the Back button and also with the lesson's own link "Read or print this lesson as text". Reloading does too. Opening the page from anywhere else shows all the text and keeps the marks. A browser that does not tell a page where the visitor came from treats the lesson's link like any other. With storage refused, the test works until the page is left.
- **Screen reader and keyboard.** Showing a pose gives one message with what was hidden. Going to a pose further on says its number and count and the name of the pose before it. Focus stays on the control that was used. Hidden text has the hidden attribute, so a screen reader and the browser's page search do not find it either.
- **Printing.** While the test is on, the page prints as a sheet: the name of the form, each pose number and count, and an empty line, also for poses already shown. With "Only the names", the instructions are printed under the lines. The text beside the print button says so. Koryo with 52 poses takes 3 pages, or 5 with the instructions. Without a test, the printed page is the same as before.
- **Note above the poses.** The sentence "Each pose links to the lesson, paused on that pose" is hidden while the test is on, because only the list of marked poses has links then.
- **Without JavaScript** none of the new controls appear.
- **Also repaired.** On wide screens the page moved down about 48 px while loading, because the Print button started a second row. The row is now wide enough.
- **Overview page.** One sentence was added: "You can also use the pages to test yourself."

Checked: tests for all 23 pages (tests/test-yourself.test.mjs, tests/companions.test.mjs). In headless Chrome: 320, 360, 390, 768, 1024 and 1280 px wide and 844 x 390, letters at 200 %, 40 steps with the keyboard, a round through marked poses that are far apart (320, 390 and 1280 px wide and 844 x 390), reload, back and the lesson's link, refused storage, no JavaScript, printing to PDF (compared with the page before the change for Koryo).

Still open: not tried in Safari or Firefox, on a real phone, or with a real screen reader (only the browser's accessibility tree was read). The same test inside the lesson player is not built.

No new facts were added, so there are no sources.

### My learning: when a form was last studied (point 42)

- **Dates in plain words.** Each card on My learning and on the home page, and the box above the player, now say when the form was last studied: "Last studied 3 days ago: pose 5 of 20". It is today, yesterday, a number of days up to 13, 2 or 3 weeks, and after that the date (with the year when it is another year). Days are calendar days on the visitor's own clock, also across a clock change. The exact date is in a time element and shows as a tooltip with a mouse. The dates were already stored; nothing new is saved and the database is unchanged.
- **Wrong clocks.** A missing date, a date before November 2026 (saved learning did not exist) and a date more than a day ahead are left out; the card then says "Last studied: pose 5 of 20" as before. A few minutes ahead around midnight counts as today.
- **A tab that stays open.** When the visitor comes back to an open page on another day, the words are brought up to date. This covers every page that shows saved learning.
- **An order to choose.** "Sort by" offers "Last studied first" and "Longest ago first". The choice is in the address (`sort=longest`) next to the view, Back works, and the focus stays on the control. With letters at 200 % on the smallest phones the text in this control grows a little less, so that the chosen order is not cut off. It appears from two forms on. A form that was only saved is placed by its last change; forms without a usable date are last in both orders.
- **One suggestion.** With two or more dated forms, a box at the top names the saved or practiced form that was left longest and opens it at its last pose. It stays away when that form was studied today. It has no streaks, points or goals. A form that is only in progress, neither saved nor practiced, is not suggested.
- **Marking as practiced.** The box above the player says "Marked as practiced. Today's date is noted." once, after the change is saved, in a status line of its own. A second press says "Practiced mark removed." Removing a mark is not studying: for saves in the browser the date now stays as it was. An account sets the date to the day the mark was removed, and the line then adds "The “last studied” date is now today." The line is cleared when the page is looked at again on another day, so that it never contradicts the date above it.
- **Practicing again.** Using the player already moved the date to today, and opening a lesson did not; this stays. A student who practiced without the player had to remove the mark and set it again. A form with a mark from an earlier day now has the button "I practiced it again today": the date moves, the mark stays. The button does not disappear when Play is pressed, so the player does not move under the finger. It also stays after it was pressed: Enter pressed twice, or held, notes the date once and never removes the mark.
- **Found on the way.** A form that was practiced but not saved was called "Saved for later"; it no longer is. My learning no longer shows zeros before the list has loaded. The storage message is no longer written again, and so possibly read out again, when it has not changed. On wide screens the footer no longer jumps when the forms arrive (layout shift 0.22 to 0.31 before, 0.04 or less at 1280 px and wider; 0.05 at 1024 px). The study buttons are 44 px high; they were 40 px, and "Clear progress" was 16 px.
- **Going Back in Safari no longer loses progress.** Safari keeps a page for Back and does not tell it what the page in between saved. My learning, the library and the home page then showed the old list and suggested the form just studied. The next press on a save button there wrote the whole old list back, and the pose and the practiced mark from the lesson were gone. Only saves in the browser were affected, not those in an account, and it was so before this release too. Now a save always changes the list as it is stored at that moment. A page shown again by Back reads the list once more, also in an account, keeps its cards and its place meanwhile, and notices when somebody signed in or out in between. The same visits were repeated in Safari's engine (WebKit on a Mac), not on an iPhone.
- **Texts.** The "Practiced" explanation stays and now also says what changes the date. The notice about copying browser saves into an account says that progress is dated the day it is added, because the server writes the time.

Sources: none needed; no facts about taekwondo were added.

Checked: unit tests and page tests for each behavior above; 24 single changes were undone one at a time and each made a test fail. In Chrome with sample saves: My learning at 320, 390, 768, 1024, 1280 and 844 x 390 without sideways scrolling, 320 px with letters at 200 %, the lesson box at 320, 390 and 1280, the home page cards, an empty list, and storage refused. Account saving was tested with a stand-in for the server, not with a real account. Safari, Firefox and a real screen reader were not tried.

Still open:
- Removing a practiced mark in an account sets the study date to today. The lesson box says so; keeping the old date, as the browser does, needs a change to the account's database function.
- On the home page the keyboard focus is lost when the saved-form cards are drawn again, for example on returning on another day. The page needs the same small focus step that My learning has.
- The privacy text on the About page names the form, the last pose and the practiced mark kept in the browser, but not the dates that are kept with them. The owner should decide on a sentence.

### Faster loading

Measured with a simulated slow phone: 1.6 Mbit/s, 150 ms to the server, a processor four times slower than this computer. No real phone was used.

- **The 3D library is 215 KB to download instead of 368 KB.** Two fifths of three.js are comments. `scripts/strip-comments.mjs` takes them and the indentation out and compares every token and the whole syntax tree with the official file before it writes anything. Three pages (Koryo pose 20, Taegeuk Il Jang pose 9, Referee practice) were drawn with both versions: every pixel is the same. The steps for the next version and all hashes are in `vendor/three/VENDOR.md`.
- **Pages stay where they are when the text font arrives.** Until Inter has arrived, Arial (on Android Roboto) stands in for it at Inter's width. The glossary moved by 0.27 (layout shift score) while loading; now 0.03. The first text is as early as before. The width for Roboto is an estimate, because there is no Roboto on this computer.
- **Browsers keep the fonts for a year.** Before, every page view asked the server again for every font, so the text changed its font on every page. A changed font needs a new name; a test checks this.

### The live site is checked once a day (point 37)

- **Until now** nobody was told when the site broke or a release did not go live; `npm run check:live` existed, but nothing ran it.
- **Now** GitHub runs `.github/workflows/live.yml` once a day (10:17 UTC) from main, and once more five minutes later if something failed. It compares every page, script, stylesheet, library and data file with main, and checks the headers, the redirects and the private paths: about 300 checks, read only, no account, no secret. Pictures, sounds and fonts are not compared. A copy of the repository on GitHub does not run it. It can be started by hand.
- **Who hears of it:** GitHub writes to the person who last changed the schedule in that file, if that person has emails for failed workflows switched on. Who that should be is for the owners to say. An outage between two runs is still noticed by nobody; that needs an uptime tool.
- **Links in older Safari:** links to discussions, lesson answers and the tournament guide lost their topic, lesson or organization in Safari before 17, which does not know `URLSearchParams.size`. The events page had the same fault until the release before this one. A test now looks for it in all scripts.
- **Search:** “gre” and “gree”, on the way to “green”, found every black belt form as well, through the word “degree”.

## 24 December 2026 — faster lessons, events, accounts and a scoreboard

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### Every page, home, forms library and Start here (23 December 2026)

- **Styles on the home page (point 11).** WT, ITF and ATA under the title are now links. Each opens the forms library with that style chosen. They look like buttons, with a border and an arrow, and are 44 px high; a test checks this. The featured row starts with the first form of each style: Taegeuk Il Jang, Chon-Ji, Songahm 1.
- **Skip link (point 26).** The hidden “Skip to main content” link used to sit a fixed 60 px above the page, so large letters pushed a strip of it into view. It now hides by its own height. With the keyboard it still appears first. Checked at 100 % and 200 % letters on 12 page types in 7 window sizes.
- **What is here and what is not (point 35).** The forms library says it under the heading of each style, above a list in another order, and when a filter finds nothing. WT: Taegeuk 1 to 8 and Koryo to Jitae are here; Chonkwon, Hansu and Ilyeo are not. ITF: Chon-Ji to Joong-Gun are here; Toi-Gye, Hwa-Rang, Choong-Moo and the black belt patterns are not. ATA: Songahm 1 to 3 are here; Songahm 4 and 5, the In Wha and Choong Jung forms and the black belt forms are not. Start here says the same and lists the sources. A test fails if one of these forms is added and the sentence stays.
  - WT order and spelling: Kukkiwon, poomsae pages: https://www.kukkiwon.or.kr/eng/board/list?boardManagementNo=55&page=1&menuLevel=3&menuNo=72
  - ITF order: ITF Deutschland, Yul-Gok booklet (PDF, in German), first table: https://www.itf-d.de/files/itf-d/downloads/taekwondo/deutsch/Tul%20Hefte/05%20Yul-Gok%20Tul%20Heft.pdf
  - ATA sheets: Songahm #4 https://media.atamartialarts.com/media/11792/6th-grade-camo-belt-form-songahm-4final.pdf, Songahm #5 https://media.atamartialarts.com/media/11779/5th-grade-green-belt-form-songahm-5final.pdf, Choong Jung #1 https://media.atamartialarts.com/media/11791/2nd-grade-brown-belt-form-choong-jung-1-final.pdf, Choong Jung #2 https://media.atamartialarts.com/media/11074/1st-grade-red-belt-form-choong-jung-2-005-final-1.pdf
  - ATA order and In Wha 2: ATA Tournament Rules 2026–2027 https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/. The names are in the rules document that this page links to, not on the page itself; Start here says so. No official ATA page for In Wha 1 was found, so the text says “the In Wha forms”.
- **Lesson answers on Start here (point 47, this line only).** The step that sent returning students to lesson answers is gone, because that page can be empty. The list about accounts now says that an answer is on that page when a moderator has answered a question for everyone.
- **iPhone held sideways (point 53).** Safari enlarged single paragraphs by itself: “Showing 23 of 23 forms” and the pose list were much larger than the text around them. One rule for all pages stops that. Compared before and after in Safari on a simulated iPhone 17 (iOS 26.5), held sideways: forms library and Koryo, then six more page types with the change. The letter-size buttons in Safari’s page menu still work. The size of the page’s letters now also follows the size chosen in the browser’s settings; before, it was fixed at 16 px.
- **Filter group without content (point 63).** “Content” had nothing under it, because every form has a lesson. The whole group is now hidden, and it comes back if a form without a lesson is added.
- **Larger letters (point 65).** The header menu now folds into the menu button as soon as its words do not fit: at 860 px and below with normal letters, at about 1,280 px with 150 % and 1,720 px with 200 %. Checked from 844 to 2,200 px with 100, 125, 150 and 200 %, as a visitor and with a member’s longer menu put in by hand: nothing wraps or runs out of the window. On the events page the date tabs stand two in a row, or one with very large letters, so “Upcoming” stays in one piece at 320 px and 200 %. No sideways scrolling on 12 page types in 7 window sizes at 200 %.
- **Labels on form cards (point 66).** There are 6 px between the style and the rank.
- **High-contrast colors (point 67).** In Windows contrast themes backgrounds disappear, and with them the sign for what is chosen. The chosen button, menu item, pose and view are now filled with the theme’s own highlight color, the three bars of the menu button can be seen, and a search box shows its focus. Looked at 20 page types in a dark theme and 14 in a light one, simulated in Chrome.
- **Filter column (point 70).** On a computer the column is never taller than the window. It scrolls by itself, and a shadow at the lower edge shows that more follows. The shadow goes at the end.
- **A filter chosen far down the list.** The column stays in view beside the forms. A choice there could make the list so short that only the footer was left in the window. On a wide window the page now goes back to the count (“Showing 4 of 23 forms”), and the chosen filter keeps its place and the focus. On a phone nothing moves. Tried at 1280 x 720 and 1280 x 1000 with the mouse and the arrow keys, and at 390 px by script.
- **Moving back with Shift+Tab (point 72).** One rule keeps a focused link, button or field below the header. Walked back through up to 130 stops on 12 pages at 390, 768 and 1,280 px: none is behind the header. Without the rule there were 2 to 33 on each page. The rule gives way to any rule for a single control, so lesson pages keep their own distances.

**Tests changed because the behavior changed on purpose:** the header’s widths are now in letters, not pixels (two tests in site-nav and one in site). The test page of the library has the “Content” group around its checkbox, like the real page. The test that expected no “Not here” line for WT now expects one. New: shared-styles, and tests in site-nav, search-view, learning-focus and start-here. For each point, the change was undone for a moment and its test failed.

**Still open**
- Not checked: a real iPhone, a real Windows contrast theme, Shift+Tab in Safari, and any page while signed in.

### Tournament guide and referee guide


#### What changed

**15. The current AAU handbook.** The guide linked the 2025–26 handbook. It now links the one in effect since November 1, 2026, the same one the referee guide uses. The AAU card was rewritten from it: which events there are (Art. I, p. 7), that nationals and Junior Olympics need a qualifier first (p. 7), which age and rank count (Art. II.I, p. 9), and that every coach needs a current certification (p. 14).

AAU's own website could not be opened on December 23: it refused the page or did not answer. The three AAU web pages were last read on November 17, 2026, and the guide says so.

**32. How forms are judged.** A new section with one part per organization:

- USA Taekwondo: accuracy 4 points and presentation 6 points, a table of what costs points, 90 seconds, 0.6 for a new start, the average of the judges, and ties. Traditional poomsae is a separate event with its own table of forms (divisions A and B, up to 1st dan). At events ranked 30.0 or higher, black belts may not enter both.
- AAU: combined forms (points and flags, which forms each rank may do, and that a form above the rank can be disqualified) and sport poomsae (one new start, which costs 0.6).
- ATU: no page was found that explains the scoring, and the guide says so. The forms for each belt come from the 2026 Nationals packet.
- ATA: three judges, 1 to 9 points, one try, no time limit.
- ITF: one sentence that the rules were not read.

There is a table of forms for each belt, with a link to every Taegeuk lesson, and one for black belts by age. The text above it says that it is only for USA Taekwondo poomsae and AAU sport poomsae, and that in both the forms are drawn, not chosen. Five practice tips are marked as our own.

**33. How a round and a match are won.** A new section in the referee guide: best of three, points added together, the 15 and 20 point gaps and where they do not apply, 5 and 10 Gam-jeom, tied rounds, the golden round, and what AAU does differently (shorter rounds, shorter rests, and the order for a tied round). Every statement has its article and page.

The tables, lists and contents of the referee guide had no styles at all. They now have borders and spacing, and the contents are easy to tap. Without set column widths the three-column table is cut off on a 320 px phone, so it has them.

**34. ATA.** ATA has a card, a choice in the menu and three checklist points: ask for the class of the event, make the ATAezsignup account, and have the sparring gear. ATA and ATU each say they are not the other. For a regional tournament the rules set a closing date: 8:00 a.m. Central Time on the Wednesday before; later costs more. It is in the card and in the checklist. The rules do not give the schedule or fee, so the guide says the school or host decides. The card also says who may do one-steps, that a creative or Xtreme event needs the matching traditional event, and that a person who coaches from the side and does not leave can get the competitor disqualified.

**76. Shared links in older Safari.** Safari before version 17 lost the chosen organization and discipline in the link. Fixed.

#### Sources read

- USA Taekwondo poomsae rules and traditional poomsae rules, both in effect from January 1, 2027
- AAU Taekwondo handbook, in effect since November 1, 2026
- World Taekwondo competition rules, in force since November 1, 2026
- ATA tournament rules 2026–2027, the page for first-time competitors, the questions page and ATAezsignup
- ATU pages and the 2026 Nationals packet

The numbers in the new referee section were compared with the rule texts a second time. That found one mistake, which was corrected: AAU also has 60-second rounds for the youngest and oldest World Class black belts.

#### What was checked

- Both pages at 320, 360, 390, 768, 1024 and 1280 px wide and at 844 x 390: no sideways scroll and nothing cut off.
- Letters at 200 %: the content fits at every size. On a computer screen the shared menu at the top gets too wide. The About page does the same, so this is not new.
- The menu choices, a shared link, jump links (they stop below the header), keyboard focus on the referee guide's contents, the print view, and the tournament guide without scripts.
- Tests: first-tournament (29) and referee (46) pass. So do consistency, contrast, us-english, site, site-nav, videos and live-check. The full test run was not done here.
- For each point, the old version was put back for a moment and the new tests failed.

#### Corrected after a review

A second reading against the rule texts found gaps in the first version. All were confirmed in the rules and repaired, each with a test that failed before:

- The ATA card said there was no closing date. There is one for regional tournaments (ATA rules, last chapter, “Major Changes”).
- The belt table could be taken for the traditional list, where another form means disqualification (USA Taekwondo Traditional Poomsae rules, Art. 8, p. 12; Art. 16.2, p. 21).
- The page did not say that AAU sport poomsae forms are drawn too (AAU handbook, Ch. 6, Art. 4, p. 96) or that a new start costs 0.6 there (Art. 7.5, p. 99). A test had claimed the opposite about the 0.6; it now requires it.
- The forms allowed for each rank in AAU combined forms were missing (Ch. 7, Art. IV, pp. 117–118; Art. V.B.5, p. 119), and so was the limit for black belts at bigger USA Taekwondo events (Art. 4.1.3, p. 5).
- The ATA card left out who may do one-steps, the matching traditional event, and what follows when a coach stays.
- The referee guide did not name the shorter rests at AAU (Art. 6, p. 40).
- The link from the sparring card to the win rules now names World Taekwondo and AAU, because ATA families see it too.

#### Tests changed on purpose

Four organizations instead of three, the new dates and handbook, more official addresses, and "Organizer rule" marks that must link to that organization's own rules.

#### During the work


#### Open

- An ATA instructor or school owner should read the ATA card and the ATA judging part. Nobody from ATA has.
- Read the three AAU web pages again when the site opens.
- USA Taekwondo's traditional list for 2027 prints Taegeuk 1 and 2 for green belts; the 2026 list had 3 and 4. It may be a printing mistake. The guide tells green belts to ask the organizer.

### Lesson pages

**One player for 23 pages.** The player, the top of "All poses", the help section and the links to other forms were the same text in 23 files. They now live once in `layout/lesson-player.html`, `lesson-poses.html`, `lesson-help.html` and `lesson-more.html`, and `scripts/sync-layout.mjs` writes them into the pages between markers, like the header. `--check` names a page that is out of date. Before anything else was changed, the pages were compared line by line: 22 were identical. Taegeuk Il Jang lost its own starting texts, which its script replaces as it starts; its layout shifts while loading measure the same as before. Its different line under "All poses" is kept as `posesNote` in `layout/pages.json`.

- **14, focus behind the header.** Links, buttons and fields in the page and footer now stop 84 px from the top. Every stop with Tab and with Shift+Tab was measured on Taegeuk Il Jang (390 x 664, 844 x 390, 1280 x 800) and Koryo (390, 320, 1280 px). Before, 6 to 32 stops per pass on Taegeuk Il Jang were partly or fully behind the header; now none are, in any of these passes. Checked in Chrome only.
- **29, the next form.** Each lesson links to the previous and next form of its own style, in the order of `data/forms.json`, in the references box and again at the end of the page. The links are in the HTML, so they work without JavaScript. "Choose another form" opens the library with that style. The links in the references box are underlined and red. When a lesson has played to its end, a link to the next form appears in the top right corner of the view; after the last form of a style it leads to all forms of that style. Jumping to the last pose does not show it, and playing, seeking or choosing a pose removes it. A screen reader hears "End of the form. Next form: Keumgang." Nothing on the page moves. All 23 last poses were looked at 320 px wide and on a phone held sideways: the performer is free in each. In the Footwork camera at 320 px the link covers the edge of one thigh; the feet are free. With letters at 200 % the link's letters stop growing at a limit, so that every form's name stays in whole words and nothing is cut off, in Study view too: measured for all 23 lessons at eight screen sizes, with letters at 100, 150 and 200 %. The links at the end of the page grow in full. When the performer did not download or the browser has no 3D, the link is not shown, because it would cover the message that says so, and a screen reader hears only "End of the form."
- **30, the screen stays on.** The lesson asks the browser to keep the screen on when it starts to play and gives this back on pause, at the end and when the page is hidden. A refusal or a browser without it changes nothing and logs nothing. The site's permissions policy does not mention `screen-wake-lock`, so it is allowed for our own pages and did not have to change.
- **52, tablet held upright.** One full-width column up to 960 px. Looked at 820 and 960 px; measured at 761 and 768 px as well. From 961 px there are two columns, as before.
- **54, blue pictures on an iPhone.** Previous, Play, Pause, Next, First and Last are now drawn icons. Pause, Play and Previous could have turned into emoji as well. The direction arrows in "All poses" are marked as text for the same reason. A test finds any character on a lesson page that could become an emoji.
- **58, without JavaScript.** In place of the empty player there is a short note and a button to the lesson's text version. Nothing says that it is loading, and controls that would do nothing are hidden. This uses a small stylesheet inside `<noscript>`, because the newer CSS way does not work in browsers of 2022.
- **59, lost files.** When the performer's files do not arrive, the lesson says "The performer did not download. You can still read every pose below." with "Reload the page". When the lesson's own data is lost it says "Part of this lesson did not download." Referee practice does the same for its fighters. The message depends on what failed: a picture that did not arrive is marked as lost, and everything else, such as a browser without 3D, keeps the old words. Tried by blocking the files, then allowing them and pressing the link: the lesson came back at the same pose. Also tried with 3D switched off.
- **60, the voice is late.** After one second of waiting, "Loading the voice…" appears at the foot of the view with "Go on without it", which switches the voice off; it can be switched on again. With the sound file held back it appeared after 1.02 to 1.03 seconds and was announced once. On a normal start and after a jump it did not appear. The button grows with the visitor's letter size, like the words beside it.
- **64, links above the poses.** Same indent as the rows below, room above, and about 30 px tall. Each of the three links has a line of its own; the dot between two of them is gone, because it was left hanging at the end of a line.
- Also: the heading "Movement references" was larger than the heading of its own box and touched the lines above it. It is smaller now and has room.

**Still open**
- Nothing here was tried on a real iPhone or Android phone. Play Koryo once on each with a short auto-lock time (30), look at the buttons on the iPhone (54), and press Tab through a lesson in Safari and Firefox (14).
- "Copy pose link" does not grow with enlarged letters. It was the same before.
- In about 1 of 40 loads a lesson opened at the player stops about 200 px too far up the page. It was as rare before this change. The page already scrolls to the player again when the box above it grows, so the cause is still unknown.
- If the voice has not arrived after 10 seconds, the lesson still goes on without it and the voice cannot be switched on again until the page is reloaded, as before.

### Technique finder, glossary, searches, lesson answers, school planner

#### 75 The technique finder on a phone
- The search box comes first. Style, form, "Clear" and the choice about spoken instructions stand behind one button, "Filters". The button says how many of them are in use, for example "Filters (1 on)".
- While something is searched for, the sentence under the title, the introduction and "About this index" step aside on narrow screens (up to 860 px). The count and the first result follow the box directly. They come back when the search is cleared.
- Measured at 390 x 664 with "low block" in the address: the box moved from 594 px to 176 px, the count from 1,098 to 240, the first result from 1,280 to 480. At 320 x 568 the first result is at 499, at 844 x 390 at 356 (there is less empty space while something is searched for on a phone held sideways). These numbers include the line with the glossary link.
- Typing brings the count onto the screen if it is out of sight; the box keeps the focus. The Search key moves to the count on a phone, and changes nothing beside a mouse.
- The message that spoken instructions could not load, with "Try again", stands outside of the folded fields, so it is seen.
- Nothing jumps while the page loads: a very small script runs before the page is drawn, keeps the place of the search box free and starts a page that has a search in its address in its search view. Measured on a slow connection, the layout shift is at most 0.04 (0.47 at 320 px and 0.32 at 390 px without it). The glossary uses the same script. If a word is searched for in its address, its list waits for the search script, but at most four seconds. What remains there: up to 0.23 at 820 px, because the end of the page moves up when only one or two words are left.
- On wide screens the fields are all shown as before. The introduction now stands below the search instead of above it.

#### 74 Search boxes after Back in Safari
- The words of a search are now also what the box holds by default, in the technique finder, the glossary, both searches of the community page and the lesson answers. Safari resets a box to that value.
- Tested on the property. Not seen in a real Safari.

#### 76 Older Safari
- Links to discussions and to lesson answers, and the address of the answers page, no longer use a property that Safari has only since version 17. Without it they lost their parts.
- The school planner had a pattern that Safari before 16.4 cannot read; the page would not have started there. It is rewritten, with the same result. A test looks for such patterns in all scripts of the site.

#### 47 The lesson answers page
- While nothing is published, there is no search box and no filter. The page says "No lesson answers have been published yet." and links to the lessons in words (from a lesson: to that lesson), the glossary, the discussion guides and how to ask a question with an account.
- The search appears with the first published answer. If answers exist, but none for a lesson or some words, the page says only that.
- When the service cannot be reached, the message and "Try again" are as before. The search box is not shown then, because it could not find anything.
- Seen in the browser with made-up replies of the service.

#### 77 Competition forms that are not in the library
- Bigak, Himchari, Saebyeol and Nareusya are now answered with "... is not in the library yet.", in Korean and in the usual spellings too.
- Sources read: the record of a paper in Kukkiwon's own journal, 10(2), 2019, which names Bigak 1, 2 and 3 as "Beegak" (https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002481799); the record of a study of 2019 on the Asian Taekwondo Union's new poomsae, which names all four in Korean (https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002453627); a news report that names the same four (https://www.newsis.com/view/NISX20200906_0001156110).
- Only Bigak has a Kukkiwon source. For the other three no official page could be read. A press release of World Taekwondo Europe (October 2019) turned up in a search with these names, but its site did not answer.
- Left out: Yamang, Eoullim, Saeara, Hansol, Narae and Onnuri. They were found on fan pages only (Narae also in a news report of 2016). A search for Hansol still gets the question "Did you mean Hansu?".

#### 23 Words in the lesson titles
- 33 new entries in the glossary (45 in all): the four basic blocks (low, high, inside and outside block) with the other names the source gives (Arae-makgi, Eolgul-makgi, Momtong-makgi), knife hand, small and big hinge, covered fist, rock pushing, log pushing, bull block, mountain block, single and scattered (opening) mountain block, the three diamond (Geumgang) techniques, scissors block, scattered (opening) block, cross block, supporting (assisted) block, lifting block, target punch, pulling punch (pulling uppercut), turn-over punch (double uppercut), fork punch, swallow strike, yoke strike (double side elbow), arc hand strike, knee press (knee break), wrist release, ridgehand, spear hand.
- Each has the Korean name, Kukkiwon's English name, one to three plain sentences, the page of the source and a link to a pose. Where the lesson uses another name, the entry says "In the lessons: ...". A search for the lesson's name finds the entry.
- The search in the glossary compares names first and looks into the explanations only if no name fits. English words are compared from their start. Before, "low block" found six other techniques (even "swallow"), but not the low block.
- The description of the page for search engines no longer names a number of words. It still said 12.
- Main source: Kukkiwon, Taekwondo Technical Terminology, English edition, 2011 (https://research.kukkiwon.or.kr/homepage/boardMedia/11621). Many of the Korean names, not all, were also found in the Korea Taekwondo Association’s competition rules for 2026 (https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf), in Korean. The body positions for the two hinges come from the lessons themselves; the source describes only the direction of the upper fist.
- "Grasp chamber" (Koryo) has no name of its own in the source. The association's rules, p. 55, say that the pulling hands take the shape of the small hinge there. The entry for the small hinge says this and names that source.
- The technique finder has a line with a link to the entry, for 41 technique groups. It says "What it means" only where all lessons in the group are Kukkiwon forms. Where ITF or ATA lessons are in the group too, it says "Kukkiwon's name", because those styles may use another one. Where the entry is about a part of the hand, it says "Kukkiwon's word for the hand". A block and the part of the hand it is done with are joined by "with", two possible blocks by "or".
- The scattered mountain block has only a name in Kukkiwon's terminology (p. 52). Its sentence follows the lesson; the Korea Taekwondo Association's poomsae rules use the same Korean name for this form's block.
- The paragraph about the source moved below the list, so that the count and the first word follow the search box.
- The rule in the tests that the whole page has at most 200 words had to go. Now each entry has at most 35 words, in short sentences.

#### Open
- No source found for: "Diamond ready" (Jitae), "Wrist turn" and "Target grab" (Sipjin).
- ITF words are not explained yet: angle punch, bending ready, circular block, hooking block, U-shape block, wedging block and others. No official ITF text with the Korean names was read.
- Kukkiwon's address for the terminology refused an automatic request today (403), so the text was read in a stored copy of the same document. Someone should open one page link by hand.

### Lessons start in a third of the time on a slow phone

- **What was wrong.** On a slow phone (1.6 Mbit/s, a processor four times slower than this computer's) Koryo could be played 14 seconds after the page was asked for. The browser asked for one file after the other, downloaded the voice before the figure, and worked out the camera for a second and a half while nothing else could happen.
- **What happens now.** About 5 seconds on the same simulated phone, measured on the finished pages (5.1 against 14.2, the middle of three tries, one after the other on the same evening). The first words of the page are there after about 1 second, as before.
- **The large files are asked for at once.** `js/load-check.js`, the first script of a lesson, asks for the files named on its tag (`data-early`): the lesson's data, the figure and the 3D library. A test compares the names with what the lesson really loads.
- **The figure is 324 KB instead of 519.** `scripts/pack-avatar.mjs` writes the same numbers in an order that compresses better (`assets/animation/avatar-v3.*`). The page puts them back in 9 ms. All numbers are the same except the positions of points on the skin, which can differ by up to 0.014 mm. `avatar-v2.*` stays the source.
- **The camera is prepared in small pieces** while the 3D library is on its way, so the page answers to a tap in between. The result is the same, to the last digit.
- **The voice and the effects load when the figure is there** (or has failed), not before.
- **If the 3D library does not arrive,** the page still says so and offers to reload; the text, the poses and the voice work without it.
- **Visitors who are not signed in** no longer download the account library on the home page, the library, My learning and the lessons (about 60 KB), and their browser asks the account service for nothing but published answers. It loads as soon as somebody signs in, also in another tab.
- **Letters at 200 %.** "Study view", "Voice" and the camera buttons ran out of the player's card or broke in the middle of a word on phones. They keep whole words now and take another row when they need one. At normal size the row is as before.

**What was checked.** The tests of the lessons, with new ones for the packed figure, the early files, the order of loading and a library that does not arrive; the pictures of five poses are the same with both figures. Not checked: a real slow phone. The times are from a simulation.

### Events: links, search words, states, corrected data (December 23, 2026)

- **16, dead links.** ATA takes the page of a tournament down soon after it: 31 of the finished ones answered "not found". The card of a finished ATA event now has its name as text and no "Official event page" button; "Calendar source" stays and is now 44 px high (it was 22). The calendar file of such an event links to the calendar too. The new script `scripts/check-event-links.mjs` asks every address of the coming events once, a few sites at a time and with a pause, and prints what fails. It is a step of the weekly update and not part of the release checks. The first run found one address gone: the Virtus games in Bangkok, whose World Taekwondo page fails and which its calendar no longer lists. The listing now has Virtus as its organization, and the name and the page of Virtus (https://virtus.sport/eventsvs/2027-virtus-asia-oceania-games/), which gives the dates, the city and taekwondo. A second run after all corrections: 278 addresses, 277 answered, none failed, and AAU’s page of future dates does not answer scripts (it has to be opened by hand). ITF Vienna’s site answers every address alike, so there the check proves nothing; the guide says to compare with its calendar.
- **56, plain words around a place.** "Texas tournaments", "events in Texas", "tournaments near Dallas" and "taekwondo competition in Florida" now find what the place alone finds. "events" alone finds everything, "tournaments" alone the tournaments. There is no event in Dallas itself today, so "near Dallas" finds nothing: "near" does not measure a distance. "Tae Kwon Do", written as three words or with hyphens, counts as "taekwondo", so "tae kwon do tournaments in Texas" works too.
- **56, "near me".** "Tournaments near me" found one tournament in Montenegro, whose country code is ME. Now the page says that it doesn't know where the visitor is and asks for a state, city or country. Beside other words ("ATA tournaments near me") "near me" is left out, and a line under the count says that the events are not sorted by distance.
- **56, months and years.** "March", "tournaments in March 2027" and "Florida in March" find the events that have a day in that month. The first three letters are enough. A single day ("March 18") finds nothing yet.
- **57, states.** Two listings in the United States had no state (one in Las Vegas, one "Florida, city to be announced"). Both have it now, and a test names every such listing with a known city.
- **62, one event twice.** The Canada Open 2027 stood in the list twice, from Taekwondo Canada and from World Taekwondo. One listing is left, with the facts and links of both (https://taekwondo-canada.com/events/canada-open/ and its poomsae and sparring packages of December 11 and 12): poomsae March 5, sparring March 6–7, registration until February 14. A test reports two events that are not over with the same city, days in common and alike names; the para events beside opens are left apart.
- **68, disciplines.** "Patterns, sparring" had been entered for 103 ITF Vienna tournaments without a source. The calendar (https://itf-tkd.org/events/) names none. It was removed from 100; it stays for the three whose name or invitation says it. AIITA Nationals 2026 and the Central American & Caribbean championship were emptied too, and power breaking and special techniques were added to the ITF Union's Worlds in Lanzarote, whose page names them. The card says "Not stated yet", or "Not stated" when the event is over, instead of "See organizer". The Discipline filter still works: under it a line says how many more events do not state theirs, with the button "Include them".
- **68, levels.** The 12th King of Taekwon-Do (a World Cup) and the Barletta Challenge (an International Cup) are international, not national. ITF's calendar has both as "A Class", and two more that were wrong here: the 19th Serbia Open and the 60th Anniversary Summit.
- **69, Jamaica.** The championship of July 17–18, 2027 and the instructor course before it are in Kingston, Jamaica. The city is on the posters of the two official pages (itftkd.sport).
- **71, organizations and "womens".** The full names of ATA, WT, USATKD, AAU, ATU, PATU, ETU, ITF, NCTA and USCDKA find all events of the organization, as "WTF" does for World Taekwondo. The words of a name are not treated as words of the event: "american" does not bring every ATA event. "womens" finds "Women's". "Tournaments" or "events" behind a full name changes nothing: "USA Taekwondo tournaments" finds what "USATKD tournaments" finds. "AAU Nationals", "USATKD Nationals", "ATA Worlds" and "AAU Junior Olympics" find those championships by their names.
- **73, words typed too early.** The words of a shared address stand in the box at once. What is typed or deleted there before the list arrives is kept, used, and put in the address. Tried with a list that took 2.5 seconds. Someone who taps the box before the words of the address appear finds them selected, so typing replaces them; before, both ran together ("texasFlorida"). One case is left as it was: words typed before the page's script has arrived are replaced by those of the address if the box is left again before that, because they cannot be told from words that a browser put back.
- **New, State menu.** With United States chosen, a State menu stands beside Country, with Canada a Province menu. It has only the states with events in the current selection, with counts. The choice is in the address (`?country=United+States&state=Texas`), has a label that can be removed, and goes when the country changes. Tried with mouse, keyboard, Back and Forward. On phones it is inside the folded Filters, so it does not move the first event; the label of the chosen state can take a second row there (25 px at a width of 390). From 1200 pixels on it stands beside Country; between 861 and 1199 it stands under Country, and no other field moves (the first event comes 81 px lower there). Pictures: state-…

**Looked at** in widths 320, 360, 390, 768, 844×390, 861, 900, 1024, 1199, 1200 and 1280, and with letters at 200 %: nothing runs over the side on phones, and nothing overlaps. With letters at 200 % the closed Country menu cuts off its count at 320. At 1280 with letters at 200 % the header of the whole site is wider than the page; that was so before and is not part of this area.

**Tests.** 27 new ones; each part was taken out for a moment to see its test fail. One existing test (calendar files) now expects the calendar address for finished ATA events.

**Open.**
- The site of the European Taekwondo Union did not answer that evening. All its listings are over. If it still does not answer next week, their pages need the same treatment as ATA's.
- Two ITF pages did not load (Benalmadena Cup, European Championships 2027). Both have no disciplines here; an invitation may name some.
- The European championship of ITF sport (AETF) 2027 keeps patterns and sparring: its invitation details sparring and otherwise refers to the rules of ITF.
- New in ITF Vienna's calendar and left for the weekly update: a tournament in Lohja and four camps in Johor.

### Accounts: back to where you were, a question before a teen account, the email once more

Points 17, 18, 19, 20 and the address part of 46. Nothing changed in the database, in the account service or in its settings.

#### 17. Signing in leads back

- **What was wrong:** after signing in, every visitor landed on the profile. Someone who pressed "Sign in" in the help box of a lesson lost the lesson, the pose and the question in mind.
- **What happens now:** signing in, or finishing the profile, leads back to the page the visitor came from: a lesson with the pose that was showing, an open discussion, the forms library with its search and filters. Someone who came from the help box of a lesson comes back to that box, and it stays in view while the lesson above it is still loading. The question belongs to the pose that was showing, also at pose 1. A lesson that was only opened, not used, comes back without a pose, so a member's saved position still counts. The Back button does not lead to the sign-in page again.
- **How the address is kept:** a press on a link to the sign-in page (or to the profile) writes the address of the page into the storage of this tab. It is used once, only within 30 minutes, and then deleted. It is also deleted when the visitor goes back to that page without signing in, and when any page finds that it is too old. A look at another page, such as the age rules, keeps it. It never travels in a link, so nobody can send a visitor a sign-in link that ends somewhere else, and it is not sent to the account service.
- **Which addresses count:** only pages of this site: one slash, lower-case folders and one page name. Refused are other hosts, a double slash, a backslash, a script, escapes, spaces and the sign-in page itself. Of the part after "#" only a plain anchor is kept, because the account service puts sign-in tokens there.
- **While a lesson is still loading,** the pose comes from the address of the page, so the pose of a shared link is not lost.
- **Google:** the visitor returns to the same tab, so the address is still there.
- **The link in the confirmation email** usually opens a new tab. That tab asks the tab that still says "Check your email", which answers inside the browser. If that tab is closed, or the email is opened on another device, sign-in ends on the profile, as before.
- **Without storage** (refused by the browser) sign-in ends on the profile, as before.
- **What an account is for:** above both forms: "With an account, the forms you save while signed in are on all your devices, and you can ask the moderators a private question about a pose. Lessons need no account." Forms saved in a browser before are not copied by themselves, so the line does not promise that.
- **Where "13 and over" stands:** only on the form for a new account, which comes after the age question. The site's own age policy wants that question neutral, and the sign-in form leads straight to it. The sign-in form therefore has a link "Ages and accounts" to the rules instead of the number.
- **Privacy text:** About now says what the tab keeps.

#### 18. A question before an adult account becomes a teen account

- **What was wrong:** saving an age of 13 to 17 in the profile of an adult account turned it into a teen account at once and for good, and took down everything the member had posted. The page said nothing about it.
- **What happens now:** the page asks first: "Save 15 as your age?" It says what the database does: the account becomes a teen account, all discussions and replies are taken down, also those still waiting for review, no new ones are possible, and a higher age later does not undo it. Saved forms, progress and lesson questions stay. Source: the rule `downgrade_teen_eligibility` in the database file for the community.
- **Cancel, Escape or a change in the form** closes the question and saves nothing; the age field then says so. The focus starts on Cancel. A "yes" counts only for the age that was asked about.
- **A quick double tap** on either button does nothing more: the page below moves up when the question closes, and for half a second the profile takes no taps. Before, the second tap could land on "Log out".
- **Who is asked:** the page asks the service whether the account is an adult one, with a request the site already uses. A teen account is not asked. If the service does not answer, the member is asked.
- **Under the age field:** "Turned 18, or saved a wrong age? A new age here does not turn a teen account into an adult one. Write to support@tkdflow.com."
- **Also repaired:** the message after saving stood at the top of the long form, out of sight on a phone. It now stands above the button, and the page moves until a message can be seen. When a field has to be corrected, the page goes to that field instead, clear of the header.

#### 19. The confirmation email once more

- **What happens now:** "Check your email" has a button "Send the link again", a hint to look in the spam folder and the support address. The same block stands under the message that an address is not confirmed yet, and the message for an expired link says where to find it.
- **A pause of one minute** is shown in seconds. It starts with the first email. A screen reader is not told every second; with the button it hears "The link can be sent once a minute."
- **The words never say whether an address has an account:** "We asked for a new link. If this address still has to be confirmed, the email should arrive within a few minutes." The service answers "ok" for an unknown address and reports trouble only for one that is waiting, so every such trouble gets the same words. Only two problems are named, a missing connection and too many requests, because they come before any address is looked at.
- **The protection of the sign-up is untouched:** the request cannot create an account, so it needs neither the age question nor the one-time ticket. Sources: the published code of the account service (its handler for sending an email again) and the site's own sign-up rules.

- **Also repaired:** "The passwords do not match" and a wrong email address on the form for a new account now stand under the field itself. The field has the focus and stays in view.

#### 20. A name, not a full name

- "Full name" is now "Name (a first name or nickname is fine)" on both forms of the sign-in page and in the profile, and "name" in the privacy text. The browser offers the first name instead of the full name. The name has the full width of the form, and the username stands beside the belt.

#### 46. Whom to write to

- **Under the list of lesson questions:** how to have a question removed, and "If a reply worries you, tell an adult you trust and write there too."
- **Under "Your submissions":** how to have a discussion or reply removed, published or not, and where to write when someone's reply is a worry.
- Both lines stand in the pages themselves, so they are there when a list cannot load.

#### What was checked

- **Tests:** two new files, one for the return address and one that runs the real sign-in and profile pages with a stand-in for the account service (also a whole sign-up, the new tab from the email and the header of every page), and eight new tests for the requests. Before the review 22 of the changes were taken out one at a time, and 27 more after it; each time a test failed.
- **Tests that changed on purpose:** the two tests that allowed the support address only on About now allow this one address on four more pages; the test for saving the age 13 answers the new question; one test has the new date of the privacy text.
- **In the browser**, with a small stand-in for the service and no real account: from pose 10 of Koryo and back into the help box; an open discussion; the library with search and belt; the way back from Google and from the email link, both imitated (the email link in the same tab, in a new tab and in a browser without the waiting tab); six harmful addresses; refused storage; the age question with Cancel, Escape and yes.
- **After the review, in the browser:** the help box and the header at pose 1, with and without using the player; back without signing in; an old address; a slow connection; the errors of the form for a new account at five sizes; double taps on both buttons of the age question at five sizes.
- **Sizes:** 320, 360, 390, 768, 1024 and 1280 wide, a phone held sideways, and letters twice as large. Nothing of the new parts runs out of the page.

#### Still open

- **The owner:** press "Send the link again" once on the test site with a real address. The stand-in cannot show that the email arrives.
- **The owner:** decide how a request to turn a teen account into an adult one is checked, before the first one is answered.
- **The owner:** decide who reads a complaint about a moderator; the address leads to the support inbox.
- **Two more belt choices** (point 20) need a change in the database.
- **Seen, not changed:** the link in the email opens a new tab, which asks the age question again, although the waiting tab finishes the profile by itself.
- **Seen, not changed:** someone who saved forms in this browser and then signs in from a lesson is not told there that those saves can be added to the account. Only My learning offers it.
- **Seen, not changed:** the ticket of a sign-up works once. After a failed attempt the next one from the same page gets only a general error.
- **Not checked:** Safari and Firefox. The browser parts used should be in the oldest versions the site supports, but this was not tried there.

### Round timer and scoreboard (new page, /scoreboard.html)

#### What a visitor gets

- **A page for sparring in class.** It says first that it is for practice and that the official system counts at a tournament, and it links to the referee guide and the referee practice. Below is a short form, then the points, the keys, the rules with article and page, and a few notes.
- **The board.** "Open the board" fills the window with the time, the two scores and the buttons. The menu, the form and the footer are out of the way. The Back button closes the board and does not leave the page.
- **The clock.** Four official choices or your own rounds: 1 to 9 rounds, 0:15 to 9:00, rest 0:00 to 5:00. Start, stop, one second more or less, start the round over, end the round, go back into a closed round, also after its rest, as long as nothing has happened in the next one. The rest starts by itself, and the next round waits for a press.
- **Injury.** A separate minute. The round's time stands and is there again afterward. The page says that this clock can't tell whether someone is fit to go on.
- **The points.** Six buttons for each side. Undo takes back one entry after the other, and the line under the clock says which. If the entry belongs to a round that is already over, the board asks first and then gives that round's new score. The list shows each entry in words with round and time left. Points can still be entered after a round has ended, and they are marked as such.
- **Who wins.** Best of three rounds, or all rounds added up. When a rule applies, a line under the clock says so, and "Decide" shows the rule, its article and page, and the choices. Nothing ends by itself, and every note can be passed with "Go on". A round's winner can be changed later in the list. If a round was won by a rule (point gap, five Gam-jeom, or a choice after a tie) and the entries behind it are taken back, the points decide again.
- **Clock only.** The same clock without points, with larger numbers.
- **Seen and heard.** The last ten seconds turn the clock field gold and the end turns it white; the words change too. Two short tones come ten seconds before the end, one long tone at the end. There is a switch for the sound.
- **Keys.** Space presses the big button, Backspace takes back the last entry, and twelve letters enter points. The letters are printed on the buttons (with a mouse) and in a table, and can be turned off in two places.

#### What the rules say, and where I read it

Sources: World Taekwondo, Competition Rules and Interpretation, in force as of November 1, 2026 ("WT"); USA Taekwondo, Kyorugi Competition Rules and Interpretation, effective January 1, 2027 ("USA"). Page numbers are the printed ones.

- **Rounds.** WT Art. 7, p. 25: 3 x 2:00, rest 1:00. USA Art. 7, p. 20: World Class seniors and juniors 3 x 2:00 with 1:00; World Class cadets 3 x 1:30 with 0:30; all Aspiring divisions 3 x 1:00 with 0:30. Both allow other times.
- **Points.** Art. 12.3 in both (WT p. 33, USA p. 27): 1, 2, 3, 4, 6, and 1 for the other side for a Gam-jeom.
- **Last ten seconds.** Art. 12.3.5.1 (WT p. 33, USA p. 28): a Gam-jeom for crossing the line, falling, or avoiding the fight gives 2 points and is still one Gam-jeom. The board asks each time, because it can't know the reason. The question stays until it is answered, also when more points come in and during the rest, and the list can change the entry later. Without it the score would be wrong.
- **Gam-jeom.** Art. 14.7 and 14.7.1 (WT p. 37, USA p. 32): ten lose the match, five in one round lose that round in best of three.
- **Ties.** Art. 15 (WT p. 43, USA p. 36). Added up: a golden round of one minute, first to 2 points. Best of three: first the points from turning kicks, then four more steps.
- **Point gap.** Art. 16 (WT p. 47, USA p. 40): 15 in a round in best of three; 20 from the end of round 2 when added up. Not used in semifinals and finals of seniors.
- **Where USA Taekwondo differs.** The round times, and a match of two rounds: only its rules name a point gap there, from the end of round 1. For other numbers of rounds neither book has a number, so the board says nothing.
- **Other numbers of rounds, each with its own winner.** Both books describe this only for best of three. For your own 5 rounds, for example, the board follows the same idea, says so, and does not give a page for "3 of 5".
- **Injury.** Art. 19.1.2 (WT p. 55, USA p. 46): one minute for first aid. The doctor may ask for more (WT 19.1.2.1); the board does not count that.

#### How it was made to be reliable

- **Time.** Always worked out from the browser's clock, never counted. A 15-second round took 15.007 seconds with the processor slowed down six times. If a phone was asleep, the missing time is added when the page comes back.
- **A late press.** If the time runs out just as someone presses "Stop", the press is ignored for one second. Otherwise it would skip the rest.
- **The open list keeps up.** When a round or a rest runs out while the list is open, its buttons change with it. A press in the first second after that counts for nothing. An open question stays and means the same round.
- **Screen readers.** While a window with the list or a question is open, the end of a round is said inside it, because everything behind it is out of reach.
- **Reload.** The match is kept in this tab only and comes back with the right time. The page also works where the browser refuses to store anything.
- **Leaving.** The page never asks "Leave this page?". Such a question breaks going back, and it isn't needed, because the match is still there when you return in the same tab.
- **New match.** The page asks before it clears a match that has begun.

#### What was checked

- **Tests.** 35 for the rules and the clock, 32 for the page. After a review, ten points were repaired; 24 parts of these repairs were undone one at a time, and each time a test failed. The page-wide tests that fit this page pass (239 together with the new ones), and so do the four checks of the generated files. The whole suite was not run, as asked.
- **Repaired after the review.** The late Gam-jeom question got lost; the open list went stale; Undo changed an earlier round without a word; the line after a round did not match the total; a point gap stayed decided without its points; tables ran off the side with large letters; buttons were too narrow on small phones held sideways; the end of a round was not said while the list was open; a page was cited for five rounds. Also found on the way: a match ended while the next round was only waiting said "1 round to 0" instead of "2 rounds to 0", and a late answer could end the next round.
- **In the browser.** Whole matches with point gap, tie, injury, result, reload, Back and a new match, at 390 x 664, 844 x 390 and 1280 x 800, without an error message. The board fits without scrolling at 320 x 568, 375 x 553, 360 x 640, 390 x 664, 844 x 390, 844 x 340, 768 x 1024, 1024 x 768, 1280 x 800 and 1920 x 1080, and on small phones held sideways at 568 x 320, 667 x 331 and 724 x 331. There each side has two buttons in a row, at least 62 px wide. No sideways scrolling, also on the page itself.
- **Letters at 200 %.** Nothing runs off the side; the two tables scroll in boxes of their own, which the keyboard can reach. On phones the board then scrolls up and down, and long names end with three dots.
- **Contrast** of all text on the page and the board is at least 4.5 to 1. The keyboard frame on the board is white, because the usual blue one could not be seen on the blue side.
- **Without JavaScript** the page says so and shows the points and the round times.

#### Still open

- **Very low windows.** At 568 x 270 and 600 x 300 the board scrolls up and down a little (36 and 6 px).
- **Not tried on a real phone or tablet, nor in Safari or Firefox.** The full-screen button, the silent switch and the screen staying on should be tried once on an iPhone and an Android phone.
- **Nobody has listened to the tones.** Their times and pitch were checked, not their loudness in a gym.
- **Not tried with a real screen reader.** Only what it is given was checked.
- **One odd result.** In an early run at 320 x 568 the clock was stopped although the script had pressed only "Start". It did not happen again in 35 repeats with a record of every press, nor in the later runs. The cause was not found.
- **The menu.** The page is linked from the referee practice, the referee guide and the first-tournament guide. It is not in the menu yet.

### Small repairs from the reviews of release 2

- **A grade typed letter by letter.** In the forms library "2nd de", "second deg", "8th ku" and "eighth" showed "No forms match these filters" on the way to a search that finds a form. Now the list does not become empty on the way to a grade, nor to searches such as "first kukkiwon form": tried letter by letter for 360 of them, from "first form" to "10th grade". Of 455 whole searches from the tests, 450 give the same answers as before; "second", "third", "sixth", "seventh" and "tenth" find the forms for that grade as well as the form with that number.
- **The player stays where it is when Play is pressed.** The line above it ("Your study position is saved …", "Last studied on November 24 …") takes two rows on a phone and one after Play. Browsers that do not hold the page in place by themselves (Safari before version 27) moved the player up by 25 px under the finger. The line now keeps its room. Measured with that browser feature switched off, at six sizes from 320 to 1,280 px, on a first visit and for a form last studied today, 3 days ago and 30 days ago: 0 px.
- **Referee practice with large letters.** With letters at 200 % on a phone "Focus mode" and the camera buttons left the page on the right. The rows now go on to a second line. At normal letter size every button is where it was (six window sizes compared).
- **Ways to the scoreboard.** The referee practice, the referee guide and the first-tournament guide link to the round timer and scoreboard.
- **First-tournament checklists.** Events and Community now say that there is one for ATA too.
- **A lesson left open until the next day.** Using the player on the same pose now counts as studying today. Before, the date changed only at the next pose.
- **Test yourself.** Starting it brings the heading to the top, so that the explanation and "What to hide" are on the screen of a phone. Links and buttons of the result list are no longer hidden behind the header when someone goes back with Shift+Tab. Where the browser lets the site store nothing, the list says that the marks are gone when the page is left.
- **Signing in and Back.** A page shown again by Back in Safari notices that somebody signed in on the page in between (saved forms and lesson questions).
- **The header stays calm while a page loads.** Since the menu folds by the width of the header, Chrome let its links slide and change color for a quarter of a second on every page (seen in a review, before this release went out). Links and buttons in the header now fade only when they are pointed at or pressed.
- **Home page.** It no longer promises "public answers to lesson questions" while none are published. The cards of started forms keep the keyboard focus when the list is drawn again.
- **Privacy text on About.** It now also names the day a form was last studied, what "Test yourself" keeps in the tab, and what the scoreboard keeps in the tab.

### Small repairs from the reviews of release 3

Four reviewers looked at this release before it went out. Two faults would have stopped it: the header that slid on every page (above) and the scoreboard's main button. Both are repaired.

- **Scoreboard, "Start round 2".** For a second after the rest the button did nothing. It is now asleep only right after a round has ended by itself, so that a press meant for the clock does not start the rest.
- **Scoreboard, two people pressing.** Browsers send no "click" while two fingers touch the screen, so two points given at the same moment were lost, and so was every press while a finger rested on the board. The buttons now answer each finger by itself. Quick presses count one by one, a finger that slides off counts nothing, and a scroll that starts on a button counts nothing. Tried in Chrome with two touches 0, 30 and 60 milliseconds apart.
- **Scoreboard, opening it.** A double tap on "Open the board" gave a warning or started the clock, because the second tap landed on the button that appeared under it. For half a second the new board takes no presses.
- **Scoreboard, large letters.** Words on the buttons broke in the middle from 125 % on. They stay whole now, up to 200 %, on six screen sizes.
- **Glossary.** The first visit on a phone loads 1 font file instead of 18 (124 KB instead of 435): the Korean words use the device's own Korean letters.
- **School planner.** The footer no longer jumps down when the plan appears.
- **Lesson answers.** A question opened by its address is no longer behind the header.
- **Lesson files in Safari.** Safari downloaded the figure and the data of a lesson twice, because it does not use a "preload" link for a later request. The first script of the page now asks for them itself and keeps the answers for the player.
- **Back to a lesson that was left while its sound was loading.** The sound was never taken up again, and after ten seconds the lesson said "No voice". It is asked for again now.
- **A speed chosen before the lesson had loaded** was shown in the menu but not used. Now it is.
- **A phone that takes the 3D picture away** (short of memory) and gives it back got an empty stage until Play was pressed. It is drawn again at once.
- **An old sign-in that the service no longer renews.** My learning said "Loading your learning…" for good, and the header still offered "Log out". Both now show a visitor's page.
- **A link from an account email that opens another page than the sign-in page** signs in again there, as before this release.
- **"Log in" on "Page not found"** no longer leads back to "Page not found" after signing in.
- **After the last form of a style** the player says that it was the last one and points to the library.
- **Start here** writes its two dates in the same order as the other pages for visitors in the United States. **First tournament** says that ATA allows medical bracelets and required religious medals (ATA tournament rules 2026–2027).

**Still open**
- Community: after reporting a reply the answer appears far below, out of sight.
- Referee practice: in Focus mode on a phone held sideways, letters at 200 % cut off the name of the rule set.
- The forms library shows nothing without JavaScript. The time slider of a lesson is very short at 320 pixels with letters at 200 %.
- The scoreboard's tones were not listened to, and nothing here was tried on a real phone.
- The privacy text describes what the site does today. The owner should read it once as a whole.
- Older notes in this folder name accounts, tools and local folders. They hold no password or key, and they were public before. The owner decides whether to reword them.

## 24 December 2026 — glossary and word practice, ITF grades, share pictures, saved events and one search

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### One glossary out of two

Two changes to the glossary were made at the same time: 33 names of techniques that stand in the lesson titles (with links from and to the technique finder), and 82 words for belt tests in ten groups with a page to practice them. They are now one list.

#### The words (glossary.html)
- **109 words, each once.** 18 words were in both lists. Their facts were brought together: the Hangul for Poomsae and Gyeorugi, all page numbers, the other Korean names (Arae-makgi, Momtong-makgi, Eolgul-makgi) with their meaning, the spellings the search knows, and the link to a pose. Where both had an explanation, the more exact one stayed. For eight words the link now leads to one exact pose instead of a list of poses. Two of them are the knife hand inward strike and the knife hand outward block: the list for “knifehand strike” also has outward and sideways strikes.
- **No doubles under different ids.** Compared by Hangul, by spelling and by the technique of the lessons they explain. Only one name of the lessons, "Mountain block", stands for more than one Korean technique, and that is true: Santeul-makgi in Keumgang, Oesanteul-makgi in Taegeuk 8 and Hecheo-santeul-makgi in Pyongwon.
- **13 groups instead of ten.** New: "More blocks in the forms" (10 words), "More punches and strikes in the forms" (8), "Other moves in the forms" (7). Reverse knife hand and spear hand joined "Punches, strikes and the hand" (now 9). The longest group has 12 words.
- **The lessons' name has its own line everywhere:** "In the lessons: High block". Before, two words said it in a sentence and the others in a line. Added by comparing with the lessons: front stance (Apgubi), horse stance (Juchum-seogi), ready stance (Junbi-jase), knifehand block (Sonnal-bakkat-makgi), knifehand strike (Sonnal-an-chigi) and spearhand (Jjireugi).
- **Shorter explanations.** Eight explanations were cut to 18 words, the stricter limit of the two. No fact was added.
- **Sources.** The Korea Taekwondo Association's competition rules for 2026 (page 55, the pulling hands in Koryo) are now in the list of sources at the end, like the others.
- **The introduction** says that the page also has the names of techniques in the lessons, and that both names are shown where the lessons use another one.

#### The search
- A name comes before an explanation. "low block" finds three words: the low block and the two entries that the lessons call "low opening block" and "cross low block". "temples" finds the one explanation that has the word.
- English and romanized words match from their beginning, Korean ones anywhere. Hidden spellings are found (joonbi, poomse, kup). A match never runs from the end of one spelling into the start of the next.
- The general words are found by their plain English word too: “strike” finds Chigi (Striking), and “spear hand thrust” finds Jjireugi (Thrusting).
- Groups without a match go, with their links. The address keeps the search.
- The search box now comes before the introduction. While something is searched for, the introduction and the line under each group's heading step aside; on narrow screens (up to 860 px) the sentence under the title does too. At 390 x 664 the first word found moved from 619 px to 417 px.
- If the count is out of sight while someone types, it is brought into view, as in the technique finder.
- The count is written only when its words change. Before, a press on a link to a group wrote the same words again, and a screen reader could have read them again.
- A link to a word goes there at once. Before, the page raced down a very long list for about a second and a half.

#### The technique finder (techniques.html)
- Five more groups link to the word that explains them: crescent kick (An-chagi), front kick (Ap-chagi), side kick (Yeop-chagi), roundhouse kick (Dollyeo-chagi) and side punch (Yeop-jireugi). Two taekwondo sites that name the kick in Taegeuk Chil Jang both call it an inward kick to a target: [NBTKDA](https://www.nbtkda.com/taegeuk-7) and [Taekwondo Preschool](https://taekwondopreschool.com/target_kick.html). The second was read only as a search result.
- “Knifehand strike” and “Knifehand block” do not name one technique, on purpose. The first group has inward, outward and sideways strikes; the second also has the guarding blocks of ITF patterns. The block still links to the word for the hand (Sonnal).

#### The practice (words.html)
- It works with all 13 groups. The source's name and the lessons' name both count as right, so two words that share either of them are never offered together. Also kept apart: the two uppercuts, and the ready posture and the covered fist posture.
- Questions, answers and explanations show both names: "Upward block (in the lessons: High block)". Someone who knows only one of them can answer.

#### For whoever edits data/glossary.json
- Each field has one meaning, and all are described at the top of scripts/build-glossary.mjs. Renamed: `also` is now `lesson` (the lessons' name) or `spellings` (other spellings that are shown); `groups` of a word is now `techniques` (the groups of the technique finder). `groups` at the top level are the groups of the page. A note names its source by its id and page.

#### What was checked
- Tests: glossary, words, technique finder (two files), search, site, American spelling, contrast. 27 single changes were undone or broken for a moment; each made a test fail.
- In Chrome at 320, 360, 390, 768, 844 x 390, 1024 and 1280 px, and with letters at 200 % at 390 and 1280: nothing is cut off, nothing scrolls sideways, buttons are at least 44 px high. The practice at 320, 390, 844 x 390 and 1280, and at 390 with 200 %.
- Layout shift while loading: at most 0.04. With a link to a word at 390 px: 0.09, when the text font arrives.
- After the last repairs, at the same seven sizes: the three words with a new lessons’ name, linked directly, land 15 px or more below the header, and nothing scrolls sideways. A press on a link to a group changes nothing in the count.
- A press on the link in the technique finder leads to the word, 15 px below the header. The list without JavaScript is complete.

#### Tests changed on purpose
- Both limits for the length of an entry now hold together.
- "knifehand block" and "knife hand" list the knife hand outward block first, because the blocks stand before the hand on the page. "spear hand" finds the thrust and the hand.
- The rule about "The lessons call it ..." now checks the line "In the lessons: ..." of every word that has one.
- The styles that hold back the list during a search wait for a mark of their own (`gl-ready`), because the page now stays in its search view.

#### Open
- The finder’s groups Backfist, Palm block, Palm strike and Elbow strike have no link to the glossary yet (Deungjumeok, Batangson, Palgup). These words name a part of the body, and the line “Kukkiwon’s word for the hand” does not fit an elbow.
- The facts and page numbers were taken over from the two changes and not read again in the sources.
- The Kukkiwon's server refused automatic requests for its book. Someone should open one page link by hand.
- A round of practice was played in Safari's engine on a Mac. Not checked: Firefox, a real iPhone and a real screen reader.
- On a phone held sideways (844 x 390) the first word found starts at 388 px, just below the screen; the count is visible.
- No source found for "Diamond ready", "Wrist turn" and "Target grab". ITF words are not explained yet.

### Which belt a form is for, and what the ITF numbers mean (points 31 and 44)

Checked on December 24, 2026.

#### What changed

- **ITF grades corrected.** The library gave each of the six ITF patterns a gup number that was one too high. Now: Chon-Ji 9th gup, Dan-Gun 8th, Do-San 7th, Won-Hyo 6th, Yul-Gok 5th, Joong-Gun 4th. The belt colors behind the filter were right and stay, so old links with a belt filter show the same patterns as before.
  - Sources, all read: the table in the ITF chapter on patterns (https://itf-tkd.org/wp-content/uploads/2024/06/120023-patterns.pdf, p. 7), the By-Laws of another ITF body (https://itftkd.sport/wp-content/uploads/2025/09/By-Laws-Version-1-2025-clean-ENG.pdf, § 8.2, colors and grades), the syllabus sheets of its New Zealand member (https://tkddigitallibrary.co.nz/wp-content/uploads/2020/08/Syllabus-Check-Sheets.pdf, pp. 3–8) and the German examination rules of 2014 (https://www.itf-d.de/files/itf-d/downloads/regelwerke/po.pdf, § 7). They agree. They are kept in `data/form-notes.json`; the first three are also linked on Start here.
- **Words beside the number.** ITF cards say “White Belt, Yellow Stripe (9th Gup)” instead of only “10th Gup”. The comparison page shows the same words; its second “(typical)” is gone, because the row is already called “Typical belt / level”. The note under the belt filter says that belts with a stripe are under their main color.
- **Search.** “9th gup” to “4th gup” find the right pattern. “Yellow stripe” finds Chon-Ji only, “yellow belt” does not bring it, and “yellow belt stripe” finds Do-San, a yellow belt with a stripe. A grade is understood in more spellings: “gup 8”, “8. kup” and “8gup” find what “8th gup” finds. Before, “gup 8” also brought forms that only had an 8 somewhere in their text.
- **10th gup.** This search finds no form any more, because ITF white belts learn single exercises first. The page says so and links to Chon-Ji, also for “gup 10”, “10. kup”, “10th” and “10th and 9th gup”. It does not say so when the search names another style or one of its forms (“taegeuk 10th gup”).
- **Said together with the count.** When a search or filter finds nothing, the sentence about the first ITF pattern, and the older one about the first WT form, now belong to the line with the count. A screen reader hears them there, once. Next to results, the WT sentence stays a note below the count.
- **Typical belt on all 23 lessons and their text versions.** One line under the title, for example “Typical belt: white with a yellow stripe (9th gup). Schools differ.” It is made from `data/forms.json` when the shared page parts are written, so it needs no JavaScript and nothing moves. WT and ATA belts were not changed.
- **Name and number.** The six ITF lessons and their text versions explain the name and the number of movements together. ITF gives a meaning for 24 (Do-San), 38 (Yul-Gok) and 32 (Joong-Gun). For 19, 21 and 28 the pages say that the ITF texts used give none. Where history differs from ITF’s teaching, the page says who says what:
  - Dan-Gun: 2333 BC in most ITF texts, 3000 BC in one; a date from legend.
  - Won-Hyo: ITF says he brought Buddhism to Silla in 686. Silla accepted it in 527, and 686 is the year he died.
  - Yul-Gok: ITF places his birthplace at 38 degrees. Gangneung lies between 37°27′ and 37°54′ north.
  - Joong-Gun: 32 is Ahn’s age in the traditional Korean count; by birthdays he was 30. ITF calls Ito the first governor-general; he was the first resident-general.
- **Two errors corrected.** Yul-Gok was a pen name, not a nickname. The name is Ito Hirobumi; a search for “Hiro-Bumi Ito” still works.
- **Sources on the page.** Each of the six lessons and text versions lists them under “Name, number and belt”. This takes the place of “Name history” in Dan-Gun and Won-Hyo, whose links are still there.
- The sentences are in a file of their own, not in `data/forms.json`, because the library searches that one: “30” or “map” would find a pattern by accident.
- On all 23 lessons “Jump to the player” now stands right after the belt line, before the longer text. The whole button is on the first screen at 320 x 568, 390 x 664 and 844 x 390 (letters at normal size). With the belt line above the text, it had moved off the small screens on many WT and ATA lessons.
- The description for search engines names the belt where the whole stays within 155 characters. For belts with a stripe and for black belt forms it does not fit. The meaning fits nowhere.

#### Checked

- New tests in `tests/form-belts.test.mjs`, one more case in `tests/learning-focus.test.mjs`. They fail with the old data, the old page, without the stripe rule, without the hint for the 10th gup, and with the meanings in the searched text. The spellings of a grade, the place of the button, the note under the belt filter and the ITF sources on Start here have tests too, which fail without the change.
- Tests adapted on purpose: `did-you-mean` (new gup numbers), `compare` (no second “typical”), `start-here` (three more official hosts allowed), and the library's test for the WT sentence (in the line with the count when nothing is found, else below it).
- Looked at in the browser at 320, 360, 390, 768, 1024 and 1280 px and 844 x 390: no sideways scrolling. Letters at 200 % on a 390 px phone and the page without JavaScript were looked at too.

#### Still open

- Member profiles use other names for the grades (“Yellow Belt (9th Gup)”, “Blue Belt (5th Gup)”). An ITF student with a yellow belt (8th gup) finds no fitting choice there, and the list now differs from the corrected ITF grades on the forms. The names are fixed in the account database, which was not touched. For the owner to decide: show the choices without the gup number, or add a line that grades differ by style; the stored values could stay.
- No official list of an ITF body in the United States was found. The page says that schools differ.
- Whether any ITF text explains 19, 21 or 28: the printed encyclopedia was not available.
- A US association was said to use the old numbers. Its page now lists the same numbers as ITF, so nothing about it is on the site.
- The wording of the six texts has not been approved by the owner yet.

### Shared links show a picture of their own (point 45)

- **Lessons.** A link to one of the 23 lessons now shows a picture with the form's name, its Hangul, its style (WT, ITF or ATA), the count exactly as the lesson states it ("18 movements" for Taegeuk Il Jang, "30 reference counts" for Koryo) and the figure in the pose of the forms library. The eight Taegeuk forms also say "Form 1" to "Form 8", for readers who know neither Hangul nor the Korean numbers. In the site's font the capital I and the small l are the same bar, so "Il Jang" looked like "II Jang"; on the picture that I now has a bar above and below. The text version of a lesson shows the same picture.
- **Pages.** Referee practice, the referee guide, the events calendar, the first tournament guide, the forms library, the glossary, the round timer and scoreboard, and Start here have one each. "Practice the words" has one too. All other pages keep the general picture, and both old addresses still work.
- **Look.** One layout for all: words on the left in the site's navy, red and fonts, the figure on the right. Referee practice, the guide and the scoreboard show two fighters from the site's own 3D arena. On the scoreboard picture the fighter in blue stands below the blue score and the one in red below the red score. The four points, two points and 1:24 on the scoreboard picture are an example. There is no event count, date or emblem of an organization on any picture.
- **Size.** 1200 x 630 JPEG, 50 to 90 KB each. Every picture was looked at large (960 px wide) when first made; after the last changes all were looked at again at 440 px or more, and at 300 px, about the size of a chat bubble: name, Hangul, style, count and TKDflow can be read there. The line under a page title is about 10 px high there; only the words Blue and Red on the scoreboard are smaller (8 px).
- **Distance from the border.** Some apps crop a picture, so words and figures, down to the toes and raised hands, stay 60 px or more away from the border. The check measures the figures. The one exception is the forms library picture: its four small pictures fill the right side to the edge.
- **In the page.** Each page names its picture, the file type, width, height and a description of what the picture shows, for Open Graph and for Twitter cards.
- **Made by a script.** `node scripts/build-social-cards.mjs` takes names and Hangul from the forms list, counts from the lesson pages and words from the glossary. It makes only what is out of date. `--check` compares hashes without a browser, and a test runs the same check, so a changed count or pose cannot leave an old picture behind unnoticed. A changed font file, light or drawing code is not noticed; `--all` makes everything again. If the script is stopped halfway, it also closes the browser it uses and removes its temporary folder.
- **Tests.** Ten new tests plus one for the old addresses. With the old page heads put back, or a count changed in a lesson, they fail. The older test that asked for the general picture on every page now accepts a page's own picture as well.

Still open:

- Chat apps keep a preview they have already fetched, so links sent earlier can show the old picture for some time. How each app crops was not tried with real apps.
- The heading of the first lesson and the forms library use the same font, so "Il Jang" can still be read as "II Jang" there. That was so before.
- The pictures of Taegeuk Sa Jang and Pyongwon show nearly the same side kick, because the forms library does. Name and color tell them apart.

### Events: saved events and calendars

- **Save an event.** Every event card has a "Save" button beside "Add to calendar" (a bookmark and the word; saved: the word "Saved" and a filled bookmark, 44 px high, as wide in both states so that nothing moves). It stands in the row of buttons that was there, so the cards did not get an extra row on phones of 320 to 390 px. The first event stands exactly where it stood at 320, 390, 430, 768, 844 and 1280 px. The browser keeps the event's id, name, dates, year, place, the address of its page and, if so, that it was canceled or postponed; nothing about the person. The name and the address are kept for the day the event leaves the list. The first save says once, under the card: "Saved in this browser only." Where the browser refuses storage, saving works until the page is closed, and the card says so. A press takes about 5 ms with 652 events: only the button, the tab and the cards on show are redrawn.
- **Your saved events.** The tab "Saved (3)" stands beside "Upcoming" and is in the address (`?status=saved`), so Back works. It shows all saved events whatever was searched for before; search and filters then work inside it. Coming events are first, by date; past ones are below and can be removed with one button. If the dates or the place are different from when the event was saved, the card says it wherever it is shown ("The date changed since you saved it: ... instead of ..."), reminds that a calendar entry made earlier does not change by itself, and has a button to accept the new one. The tab has a dot (and words for screen readers) while there is such a change. A saved event that was canceled or postponed is told in the same way ("This event was canceled."), with the reminder that an entry made earlier stays in the calendar; "OK, keep it saved" takes the sign away. A canceled event counts as past once its days have gone by; a postponed one stays among the coming ones until its new date is there. An event that left the list stays with its name and old dates, a sentence to check the organizer's page, a link to it and "Remove". Among the saved events, one that is let go of stays in its place until another view is chosen, so that a slip can be undone; the line above says "1 removed: press “Save” to keep it." "This month" and all other filters stay among the saved events, and the button that leads to the whole list says so ("Look among all events").
- **What the page says about Safari.** Safari deletes what a site stored after seven days of use without a visit to that site ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). A list for a whole season would be lost without a word, so the Saved view says it, and recommends the calendar if there is a date to put there.
- **All of them into the calendar.** One button makes one file with every saved event that is still to come and has firm dates; the page counts those that are not in it and says why (without a firm date, postponed, canceled, no longer listed), also when none can go in. The last day to register is an all-day entry of its own ("Registration closes: ...") and in the description, while it is still ahead. This is also so in the file of a single event. The cards show "Registration closes" beside the dates, for every event that has it and is not canceled, postponed or past. The list has 16 such days (14 still ahead on 24 December 2026); nothing was added or guessed.
- **Calendars to subscribe to.** `calendars/` has 16 files: all events in the United States, and one per organization. `scripts/build-calendars.mjs` makes them from the list, `npm run check` compares them, and the result does not depend on the day, the time zone or the language of the machine. An organization keeps its file while it has any event in the list, also when none is coming, because a file that goes away is an error in every calendar that uses it; the page offers only those with coming events (13). Past events stay in the files, so that they do not vanish from a family's calendar. Events without firm dates, canceled and postponed ones are not in them. "Add a whole calendar" is folded, below the events, with a link for Apple's calendar and the address to copy for Google Calendar. Google's app cannot add an address; it needs a computer ([Google's help page](https://support.google.com/calendar/answer/37100)).
- **Privacy.** The notice says that saved events stay in the browser and what is kept, dated 24 December 2026.
- **Order of the tabs.** On phones, "Past events" is "Past", so that five tabs fit in the two rows that four had. With letters at 200 % a tab goes to the next row as a whole.

Checked: tests for the storage, the page and the files (the files are read by a strict reader written for the tests: line ends, folding, escaping, one UID per entry, all-day dates, end after the last day); in Safari's engine on a Mac (save, leave the page, Back, the Saved tab); in a browser at 320, 360, 390, 430, 667 x 375, 768, 844 x 390, 1024 and 1280 px, with letters at 200 %, with the keyboard, and with storage refused. No event in the list is canceled or postponed now, so those cards were looked at in a copy of the list with such events, at 320, 390 and 1024 px.

Open:
- After the release, check that `https://tkdflow.com/calendars/united-states.ics` answers with the type `text/calendar`. The host should give it by the ending of the file, and no header rule stands against it, but that could not be seen before the release. If not, the host's settings need a header rule for `/calendars/`.
- Subscribing was not tried on a real iPhone, Mac or Google Calendar: the files have to be public first. How soon a change arrives is up to the calendar app; the files ask for once a day.
- The 2027 USA Taekwondo Team Trials have two last days (coaches December 24, athletes January 2). The list has room for one and leaves it empty, so there is no deadline entry; the note on the card and in the calendar file names both days. Whether the athletes' day should count is a decision for the owner.
- An event that is canceled disappears from a subscribed calendar without a word; only those who saved it on the page are told. None is canceled in the list now.

### One search for the whole site

#### What changed and why

- **A search page.** TKDflow had separate searches for forms, techniques, words, events and the community. A visitor had to know which one to use. The new page `/search.html` looks through all of them. The answers stand in groups: form lessons (with a second link to the text version), techniques, taekwondo words, pages and guides, discussion guides, and coming events. A group shows its four best answers. Below them is a link to the page that has the rest, with the words already in its search. Pages and guides have no search of their own, so a button shows the rest there.
- **Links lead to the section.** An answer from a guide names the section, shows the sentence that was found, and leads to that section. Section headings now stop below the header. Before, 21 of them landed behind it. One rule in the shared styles fixes this for every link to a heading. Nineteen headings got an address of their own (seven in the video gallery, six on the About page, four in the tournament guide, two in the referee guide), so an answer opens at the heading that it names.
- **What comes first.** The exact name, then names that begin with the words, then the rest. The search uses the rules that the site already has: spellings without accents, spaces and hyphens, "Did you mean", and the names of forms that are not in the library.
- **A form with the word its style uses.** "Sipjin poomsae", "Won-Hyo tul" and "Chon-Ji form" find the lesson first, also while they are typed. So does a form's name with its belt ("koryo black belt").
- **Short names of organizations.** "ATU" and "ATA" are compared with whole words. They no longer match "At USA Taekwondo", "At AAU" or "at a time".
- **Nothing found.** The page says so. It offers another spelling, or the single words that do find something, or the list of separate searches. It says plainly when TKDflow has no page for a question ("how to tie a belt", "classes near me"). A question about a tie in a match is not one of these: it leads to the two rules for a tie in the referee guide. "Korean numbers" leads to the numbers in the glossary.
- **Another spelling** is offered only from names: techniques, stances, glossary words, pages and longer words of headings. A word from the running text is no suggestion any more ("hook kick" was answered with "took kick"). A missing letter in a short word is found ("side kik"), and "yelling" offers "yell".
- **What the library has** ("The library has the first 6 ITF patterns") is said only for a search about forms, not for "ITF tournament" or "poomsae scoring".
- **The index.** `data/search-index.json` is made from the finished pages, the forms, the glossary and the discussion guides (137 KB, 42 KB compressed). `npm run sync` makes it and `npm run check` fails when it is out of date. A short list in the script holds words that people type and that a page does not use itself, such as "uniform" or "how old".
- **Events come last.** The events file is large. It is fetched only after something is searched for. The events stand below the other answers, so nothing moves when they arrive.
- **The address.** It keeps the words, so a link can be shared and Back works. Typing does not fill the history.
- **The header.** "Search" with a sign is the last entry before the account buttons. With it the row needs up to 900 px, so the menu now folds at 940 px (58.75em) and below. Before, it folded at 860 px.
- **"Page not found"** has a search box. "Forms library" there is now a plain button, so that the page has one main button.
- **Delete my account.** The paragraph about deleting an account has an address of its own, so the search can lead to it.

#### What was checked

- Page: 320, 360, 390, 768, 1024 and 1280 px wide and 844 by 390, with an empty box, "kick", "texas" and words that find nothing. No sideways scrolling, no error, layout shift 0.004 or less. With letters at 200 %: nothing cut off at 320, 390 and 1280 px.
- Header: 861 to 1,500 px at 100 %, and 861 to 1,960 px at 125, 150 and 200 %, as a visitor and with the links of a member, with the web fonts and without them. No overlap and no second line. The same check with the old fold point finds faults, so it does notice them. The member's links were put into the page by hand; no account was used.
- All 107 parts of pages that the index names were opened at 390 by 664 and at 844 by 390. The heading that the answer names is on the first screen, below the header. Only "Community guidelines" leads to the top of its page (see below).
- All 23 forms with every word of their style, before and after the name: the lesson is the first and only form.
- After the repairs, in the browser: ten of the searches below at 320, 390, 768 and 1280 px wide and 844 by 390, without sideways scrolling; a tap on a video answer; "do san tul" typed letter by letter.
- With the larger glossary "count to 10 in korean" leads to "Counting to ten", and "uniform" to the word Dobok as well as to the packing list.
- Requests while typing "roundhouse kick": two scripts, the events file, one font and the site icon. None asks for the words. The address of the page has them, though, and the browser tells the host that address with each request (seen in the log of a test server).
- Keyboard, Back, a shared link, the index or the events not loading with "Try again", the page without JavaScript.
- All 271 coming events are found by the link that the search gives them.
- Tests: `tests/site-search.test.mjs` and `tests/search-page.test.mjs`. Twenty-two behaviors were undone one at a time, and each time a test failed. The same was done with the 25 repairs and additions that came after the first review. One test that sent "count to 10 in korean" to the referee commands was changed on purpose: that section does not have the numbers. One test of the video page now allows an address in a heading of the About page.

#### Still open

- Checked in Chrome, and in Safari's engine on a Mac at phone size: typing, following an answer, Back, and the box on "Page not found". Firefox, a real iPhone and a real screen reader were not tried.
- The answer "Community guidelines" leads to the top of the Community page. The heading stands below a list that loads later and pushes it down, so a link to it would land in the wrong place.
- The words that are typed become part of the page's address. The site's host can receive that address with the next file or page, a reload, a shared link or the box on "Page not found". The privacy text on About says so.
- Some searches find nothing, because the site has nothing about them: "karate", "stretching", "hook kick", "dojang rules". They show what visitors may miss.
- A tie "in black belt sparring" finds nothing as one search and offers the single words.
- Words for things that a page offers but does not say ("practice sheet", "for teachers", "how long is a round", "breaking boards") were added after 50 searches in visitors' words. Four independent reviewers tried 200 more. After that: a grade is found in every spelling ("8th kup", "gup 8"), "10th gup" also names Chon-Ji, "taegeuk 1 pdf" leads to the version to print, "next tournament in Texas" finds the events, and a place with events is offered when a longer search finds nothing. An event whose name brings others before it opens the calendar in its month.
- The status of all events is worked out about six times faster, so typing stays quick on a slow phone.
- Known and left: the belt names in a member's profile ("Green Belt (7th Gup)") and "10" or "tenth" alone find no form, because the numbers of the grades differ between schools.
- The index has to be made again (`npm run sync`) after every change to the text of a page or to the glossary.

## 24 December 2026 — practice in the player, floor patterns, a quiz of the moves, a belt test plan and events by place

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### Practicing with the lesson player

#### What changed and why

- **Practice choice.** Beside Speed there is a new list, Practice, with three values. *Play on* is the player as before. *Stop after each move* shows a movement and says its words to the end, then waits in the finished pose; Play (which then reads "Next move"), Space or K goes on with the next movement. *Repeat this move* plays the movement again and again, with a rest of 2 seconds (1 second at 2×): half of it on the finished pose, half back in the starting position. The line below the list says what happens. The poses of a combination carry the same movement number in the lesson data and stay together; the ready position and the return to it have no number and stand for themselves.
  - While a movement repeats, Previous, Next, First, Last, a tap on a pose and the time slider choose the movement that is repeated from then on. Previous and Next then go by whole movements.
  - Replay move plays the current pose in *Play on*, as before. In *Stop after each move* it plays the whole movement.
  - With the voice on, the ready position is a stop of its own, because its instruction is spoken there. With the voice off, Play begins with movement 1.
  - The last movement plays to the end of the form, so the link to the next form still appears. On a last pose that somebody chose, Play first plays that pose, and its name for a screen reader says so; only after the end it reads "Replay from the start".
  - A screen reader hears "Stopped after movement 2: …" once at each stop, and "Repeating movement 2." once, not at each round.
  - The choice belongs to the visit. Each lesson opens with *Play on*: a player that repeats without being asked would look broken.
- **The player remembers.** Speed, voice on or off, effects on or off, and the side of the camera are kept in the browser and used in the next lesson. Nothing else is kept. Wrong values are ignored one by one, a browser that refuses storage works as before, and a second open lesson does not undo the first one's settings. If the voice is off from the last visit, a line over the view says so and offers to turn it on; it is not shown over a pose that somebody chose or opened by a link. Where the view is too low for the line and the "Play lesson" button, the button moves up, so neither covers the other. The line goes away when the voice cannot be loaded, because there is then nothing to turn on. "Go on without it", which appears when the voice loads slowly, is not remembered.
- **From behind.** A new button beside Reset (key B) shows the performer from behind, facing the way the student does. Reset goes back to the front.
- **Study view for a class.** From 1,200 px of width (and more than 560 px of height) the performer has the full height on the left, and the controls, the name of the move and the instruction stand on the right. The whole width is used.

  | Screen at 100 % | Name of the move | Instruction |
  | --- | --- | --- |
  | 1366 × 768 | 33 px | 22.5 px |
  | 1920 × 1080 | 46 px | 32 px |
  | 3840 × 2160 | 93 px | 63 px |

  Buttons and lists grow in the same way. With enlarged letters the right side can scroll while the performer stays in sight.
  In a low window (561 to 679 px high) the words get more of the width, and the camera buttons and the playback buttons stand in one row each. The longest name and instruction of all 23 lessons fit there, so Play stays in its place from pose to pose.
- **Less to read on a phone.** The long line about the keys stands on the page only where a mouse or trackpad is the main pointer, which is where a keyboard is likely. On phones and tablets it stays available to a screen reader, and somebody who reaches the player with a connected keyboard sees it as a card over the top of the player. Nothing moves when it appears.
- **Test yourself.** Above "Read or print this lesson as text", each lesson now links to "Test yourself: which move comes next?". The link opens the text version with the test already on. A test that is not finished goes on at the next hidden pose, a finished one starts again, and the "Not sure" marks stay. Without JavaScript the link leads to the list of poses. The page takes "#test" out of its address once it has read it: the browser would otherwise jump back to the heading.
- **Room for the new controls.** On a phone page the eight camera buttons stand in two rows of four, 63 to 90 px wide (32 to 46 px before). The label "3D study lesson" is left out there, and the note about dragging the view moved below the description of the move, so the figure starts higher at 320 to 430 px than before. In Study view on phones up to 400 px wide, the words Speed and Practice stand inside their boxes, and at 320 px "Replay move" has two lines, so the figure and the name of the move keep the size and place they had before the Practice list was added.
- **Texts.** About says what the player keeps in the browser and has the date 24 December 2026. Start here explains the practice choice, From behind, the remembered settings, the large Study view and the test link.

#### What was checked

- The movements of all 23 lessons: every pose belongs to exactly one movement, no spoken instruction or sound is cut off, and each stop comes before the next movement starts.
- New tests: `practice`, `player-settings`, `study-view`, two more in `test-yourself` and one more in `lesson-play-start`. 33 parts of the change were undone one at a time, and a test failed each time. One of them checks that nothing is heard when the voice and the effects were kept off.
- In desktop Chrome, partly with phone sizes emulated: 320, 360, 390, 430, 768, 1024, 1280, 1366, 1920 and 3840 px of width, and phones held sideways (844 × 390, 844 × 331, 740 × 360, 667 × 331, 568 × 320), on the page and in Study view, with normal letters and at 200 %. No sideways scrolling, and no control outside the card, with one exception named below.
- Study view in low windows (1200 × 561, 1280 × 585, 1280 × 600, 1366 × 625, 1366 × 650, 1200 × 679, 1920 × 650) with the words of every pose of all 23 lessons: Play did not move and nothing had to be scrolled.
- The name of the move in Study view at 320 × 568, 360 × 560 and 375 × 553: on the first screen, at the same height as before the change.
- With the recorded voice: a combination of three poses repeated (Koryo, movement 2) and one of five poses played as one move (Taegeuk 8, movement 3). In the repeated one the voice and the figure stayed within 0.02 seconds.
- Drawing in Study view stayed at 60 frames a second up to 3840 × 2160 on a fast computer.

#### Tests changed on purpose

- `lesson-play-start`: the bar has one more control; Speed, Practice and their line stand in a box of their own; sizes that grow with the screen are read as their smallest value. The check that Speed and its line share a row on phones was replaced by one that Speed and Practice share a row at 320 px, and the check that Study view keeps its own sizes from 360 to 389 px was dropped, because Replay move now uses the tighter spacing there too.
- `lesson-play-start` also reads the layer that lets drags through to the figure from the new box around "Play lesson" and the line about the voice. `test-yourself` now goes to the fragment after the page script, as a browser does.
- `lesson-camera`, `replay-move`, `lesson-page`, `start-here`: one more camera button, one more key, one more playback control, one more link above the poses, and the new sentences.
- `videos`: the date of the About page.

#### Still open

- Not tried on a real phone, TV or projector, or in Safari and Firefox.
- In Study view on phones held upright the camera arrows are narrower than before, because there is one more button in the row: about 26 px at 320, 31 px at 360 and 34 px at 390 (34, 40 and 44 before). Dragging and pinching work as before.
- In Study view at 568 × 320 the Practice row is below the first screen; it can be scrolled to.
- At 568 × 320 with letters at 200 %, "Exit study view" reaches past the edge of the card, as it did before.
- ITF forms number each part of a continuous or connecting motion, so *Stop after each move* stops at each number.

### Floor patterns (point 41)

- **What is new.** All 23 text versions have a "Floor pattern" section: a map of the floor from above with the lines walked, the start, the end, and every movement's number beside the spot where it ends. The point on a label shows the way the performer's body faces there; the page adds that the eyes may look another way (in Taegeuk Pal Jang 5 and 7 they look to the opposite side). The map is part of the page, needs no JavaScript and prints in black on white on the first sheet. While "Test yourself" is on, the map is hidden on the screen and on the test sheet, because it shows the turns. On a phone, where the map and its words fill more than a screen, a link "Go to the poses" stands before it.
- **Finding the spot of a number.** Each label is joined to its spot by a thin line. The drawing now looks for places where no thin line is hidden on a walked line, no thin lines cross, and no label stands on a walked line unless its own spot is right beside it. In the first version number 9 of Keumgang stood on the wrong side of the start; numbers in Koryo, Taebaek, Sipjin, Chon-Ji, Do-San and Taegeuk Sam Jang had thin lines that lay on a walked line. All 23 maps are free of this now. Three lines of Taegeuk Sam Jang that were drawn slightly crooked are straight.
- **In the lesson.** "Floor pattern" is a closed line below the player's buttons. When it is opened, the same map marks the present movement (the number is filled, and the piece of line walked is thicker) and follows while the lesson plays. A press on a number goes to that pose; a press a little beside a number takes the nearest one. With the keyboard the map is one stop: arrow keys, Home and End go from number to number, and Enter goes to the pose. In Study view it is a small sign in the corner of the picture from a window width of 1200 px and a height of 561 px, and opens as a strip on the left; in smaller windows Study view leaves it out. The map's files are loaded only when it is opened. If they do not arrive, or the lesson itself does not load, the box says so and leads to the text version.
- **Where the map comes from.** It is worked out from the motion data that moves the 3D figure, not drawn by hand. Movements in the same direction that follow one another belong to one line. Lines of the same direction are one line when they lie within 0.65 m of each other; the closest two that the diagrams show as separate are about 0.75 m apart on our map (Taegeuk Sam Jang). Each movement moves onto its line. The largest shift from the figure's own spot is 1.2 m (the end of Sipjin), and it changes by less than 0.9 m from one movement to the next. In cat and back stances the hips stay over the back foot, so there the front foot counts, unless the next movement goes on the same way and ends behind it: in Taegeuk 7 the steps to the left stand left of the middle, those to the right on the right, as in the books.
- **Which way up.** The top of the map is the way faced at the start, for all three styles. The Danish federation's poomsae books, the ITF Germany booklets and the ATA sheets show it like this. The German federation's poomsae cards show it the other way up, and the WT pages say that some books do. The ITF pages explain the letters A, B, C and D, and the ATA pages the compass points.
- **The words.** One to four short sentences for each form say how it goes over the floor. A test compares the order of the lines, the shape and the place of the end with the motion data. Where the figure walks a side line on one side of the middle only and the diagrams draw it to both, the words say so (Taegeuk 2, 3, 4, 6, 8 and Jitae).

#### Compared with published diagrams

The kind and number of lines agree for all 23 forms with the diagrams seen:

- Taegeuk 1 to 8: [Danish Taekwondo Federation, Taegeuk book](https://oddertaekwondo.dk/userfiles/downloads/dtaf_officielle_taegeuk_bog.pdf). Three lines from side to side and one through the middle. The [German Taekwondo Union cards](https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf) were also seen for Taegeuk 4 to 8.
- Koryo to Jitae: [Danish Taekwondo Federation, poomsae book](https://oddertaekwondo.dk/userfiles/downloads/dtaf_officielle_poomse_bog.pdf).
- ITF: ITF Germany booklets, for example [Chon-Ji](https://itf-d.de/files/itf-d/downloads/taekwondo/english/Tul/01%20Chon-Ji%20Tul%20booklet.pdf) and [Yul-Gok](https://www.itf-d.de/files/itf-d/downloads/taekwondo/deutsch/Tul%20Hefte/05%20Yul-Gok%20Tul%20Heft.pdf).
- ATA: sheets for [Songahm 1](https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf), [Songahm 2](https://media.atamartialarts.com/media/11050/8th-grade-orange-belt-form-songahm-2final.pdf) and [Songahm 3](https://media.atamartialarts.com/media/11049/7th-grade-yellow-belt-form-songahm-3final.pdf).

The comparison was of the lines, by eye. The position of each single movement was not compared with a diagram.

#### Where the figure walks something else than the diagram

The maps were not bent to hide these.

- **A line on one side only.** The diagrams draw these lines to both sides of the middle; the figure stays on one side of it: Taegeuk Yi Jang 13–14 (right), Taegeuk Sam Jang 7–10 (left), Taegeuk Sa Jang 9–12 and 15–18 (right), Taegeuk Yuk Jang 12–15 (left) and Taegeuk Pal Jang 20–27 (left). (Jitae 25–28 goes to both sides on the map, as in the German card, since its numbers stand at the front foot; the Danish diagram does not have this line.) The Danish tables place Taegeuk Yi Jang 14, Taegeuk Sa Jang 11–12 and 17–18 on the left, and Taegeuk Sam Jang 9–10, Taegeuk Yuk Jang 14–15 and Taegeuk Pal Jang 24–27 on the right. In Taegeuk Il Jang the far line (13–16) goes only 6 cm past the middle on the right. The words beside the maps name these five forms; the motion was not changed. In Do-San the published diagram has the first line only on the left and the far line only on the right, as on our map.
- **Jitae 25–28 and the end.** The figure walks a second line 1.0 m behind the start and ends 1.3 m behind it. The German card shows this too; the Danish diagram has only one line there.
- **Sipjin, the end.** The figure ends 1.8 m behind the start and 0.9 m to its left. The map shows the end on the middle line, 1.0 m behind the start. The German cards say that the end does not have to be the start.
- **Ends drawn at the start although the figure stops beside it:** Do-San 0.79 m, Yul-Gok 0.76 m, Taegeuk Oh Jang 0.70 m, Joong-Gun 0.61 m, Songahm 3 0.60 m, Taegeuk Pal Jang 0.56 m, Won-Hyo 0.54 m, Chon-Ji 0.45 m. The ATA diagram of Songahm 3 closes at the start.

#### Checked

- Tests: every movement once and in order, start and end against the motion data, number of lines for each form, limit of the shift, no label on another or on another's thin line, no thin line hidden on a walked line, no label on a walked line away from its spot, straight lines, lines on one side against the words, the message when a lesson does not load, words against the plan, text versions against the generator, the right number at every pose of all 23 forms, presses, keyboard, loading only when opened, Study view. Rules were switched off one after another for a moment, and the tests failed each time.
- In Chrome: Koryo and Yul-Gok lessons and text versions at 320, 390, 768 and 1280 px and with letters at 200 %; Study view at 1200, 1280, 1440 and 1920 px, and at 844 x 390 (no map there); high-contrast colors; keyboard; 40 looks at Yul-Gok while it played at double speed, the marked number always the same as in the player's own line. Paper: Koryo, Yul-Gok and Jitae, Letter or A4.
- After the changes to the labels: Keumgang with 9 marked at 390 px, in high-contrast colors and on paper; Koryo and Yul-Gok again at all widths and with letters at 200 %; the opened box with the lesson data, the player and the map's own file blocked; the link to the poses.
- All 23 maps were looked at on contact sheets, again after the changes to the labels.
- Time to draw a map when it is opened, on a processor slowed down six times: under 0.1 s for most forms, about 0.4 s for Keumgang and 0.5 s for Pyongwon, the two most crowded ones.

#### Open

- Whether the figure should walk the seven lines named above to both sides, as in the diagrams. That would be a change to the motion of these lessons.
- An instructor of each style should compare the maps with the form as taught.
- Not tried on a real phone, in Safari or Firefox, or with a screen reader.
- On a phone the numbers do not grow with the visitor's letter size, because the map already has the full width; their letter size is about 10 px at 320 px in the lesson. They are also smaller than a fingertip: the list of all poses has the large buttons.
- On a phone the 3D figure and the opened map do not fit on the screen together.

### "Which move is this?" — a page to practice the names of the moves

New page `/move-quiz.html`. The lessons show how each move looks. This page asks the other way round: here is a move, what is it called?

#### What a visitor gets

- **A question.** The figure from the lessons does one move again and again: the way there at about its own pace, the technique itself at half speed, then a stop of about a second and a half in the finished pose. Below are four large buttons with names. The figure can be turned by dragging, and with the buttons Front, Side and Behind. Pause stops it.
- **After the answer.** "Right, it's a low block" or "No, it's a low block", a mark in words on the buttons, the lesson's own sentence about the move, and a link that opens the lesson paused on that pose. A wrong answer also gets a link to a pose that shows the name that was chosen (for a ready stance, the first pose of the same lesson). The next question is made ready while the visitor reads.
- **A round** has ten questions. At the end: how many were right, the missed ones with links, "Practice the missed ones", "New round" and "Change what to practice". Nothing is saved except the running round, in this tab only, so that Back from a lesson finds it again. If the browser refuses even that, the round still works.
- **What to practice** is chosen before the start or by the address: `?style=wt`, `itf` or `ata`, `?form=koryo`, `?ask=blocks`, `strikes`, `kicks` or `stances`. Without a choice, Start asks a bit of everything from Taegeuk 1 to 3. If a form has too few different kicks (or blocks, or stances) to fill ten questions, the page says so and mixes in other moves. If a form has none at all (Chon-Ji, Dan-Gun and Keumgang have no kick), it says that.
- **Without the figure.** "Read it instead" shows the lesson's instruction in words in place of the figure. The same words are the question for a screen reader, and for a browser without 3D or a file that did not arrive; the page then says why. While the figure is still loading, the words are already there. A question whose words would name the answer is swapped for another move, and the page says why. Only the question on the screen is swapped, when its turn comes. "Show the figure" brings the first one back, and the rest of the round stays what the visitor chose. One lesson file that does not arrive also changes only its own question. With reduced motion the finished pose stands still, and Play shows the move once. Without JavaScript the page says what it is and leads to "Find a technique".

Links to it: from "Find a technique", and one line above the poses of every lesson that opens the quiz for that form.

#### Which questions are asked

The names, sentences and movements come from the lessons. A script collects them into `data/move-quiz.json`; `npm run sync` and `npm run check` now include it. There are 1,234 questions: 641 about techniques and 593 about stances, with 88 different names. 509 can also be asked in words.

- **Only names somebody has looked at.** The list of names that may be asked is written down in `js/lib/move-quiz.js`. A technique that a new lesson brings in is not asked before it is on that list, and a test says so.
- **Not asked at all, each with its reason in the same file:** hinges and grasp chamber (they get ready for the next move), ready positions, the slow pushes tongmilgi and rock pushing, wrist turn and wrist release (hardly visible), target grab, measuring punch (looks like a middle punch), lifting block, ridgehand guard, and the left, right and wide parallel stances. A movement with two separate techniques is asked only for its stance.
- **Twelve single moves are left out** although their name is on the list (reasons in `scripts/build-move-quiz.mjs`): Taegeuk 8 poses 10, 12 and 26, Koryo 34, 42 and 44, Taebaek 11, 13 and 15, Sipjin 5, 14 and 23.
- **Wrong answers** come from the same style and the same kind, first from the same form and its neighbors, so they are names a student meets at the same time.

#### Names that never stand side by side

A name never stands beside a longer one that has all its words: "Low block" and "Knifehand low block", "Side kick" and "Turning side kick". Besides that, these groups are kept apart, because a careful student could defend both answers (the full list with a reason for each line is `CLASHES` in `js/lib/move-quiz.js`):

- blocks where the forearm moves outward and only the other arm, the height or the side of the arm differs;
- high block and an outward forearm block whose fist ends at the height of the face: the outside block, in ITF and ATA also the assisted block, and in ATA the inner forearm outward block (the lessons mark these as high);
- an outside block and any outward block with the open hand. In WT that includes the knifehand high block, which goes outward beside the face in Taegeuk 6. ATA raises it above the head, so there the two may stand together;
- pulling backfist and pulling uppercut: one hand pulls and the other fist stands in front of the face;
- pairs where the arms are the same and only the hands are open or closed (assisted and double knifehand block, twin forearm and twin knifehand block, outside high and knifehand high block);
- inside block, palm block and inside knifehand block;
- a diamond block and the high, low or low side block that is one half of it;
- strikes that differ only in the part of the hand (backfist, hammerfist, knifehand, palm and arc hand strikes);
- back, fixed and rear-foot stance; fixed and horse stance; walking and low stance.

#### From which side

Seen from exactly in front, a punch or kick that comes toward you hides itself. So most questions start 45 degrees to the side, and moves that go out to the side or open both arms start from the front. Stances start from the side that shows how far apart the feet are; a back stance starts nearer to the front, because from the side it looks like a horse stance. The Front button always goes to the front. All rules and exceptions are in `scripts/build-move-quiz.mjs`. Every question was looked at in its finished pose from its starting side (`contact-sheets/`).

#### In words

Many of the lesson's sentences say the name. Where a plain rewording is possible, the quiz uses it ("Sweep your left arm down to block" instead of "for a low block"; "the edge of your open left hand" instead of "your left knifehand"). Where nothing would be left to go by, the move is not asked in words: most kicks, all stances and nine other techniques (the hooking block among them: "redirect an attack with your open hand" fits other blocks too).

#### Names added from outside the lessons

Three names appear only as wrong answers, because the ITF and ATA lessons here have fewer than four kicks:

- ITF "Turning kick" and "Crescent kick": https://kidokwan.org/?p=557 and https://homepages.physik.uni-muenchen.de/~k2/budo_english/armless/hyong.html
- ATA "Inner crescent kick": ATA's own sheet for In Wha 1, https://media.atamartialarts.com/media/11046/4th-grade-purple-belt-form-in-wha-1-final.pdf (read only as a search extract, because the file could not be opened as text), and https://sites.google.com/site/lemarstaekwondo/purple-belt-form

If one of them is chosen, the page says that the lessons here don't have it. The ATA stance questions use "Ready stance" as a fourth name; it is the first pose of every ATA lesson, and the page links to it there.

The sources don't agree which side of the arm is the "inner" and the "outer" forearm, so "Inner forearm outward block" is asked with the figure only.

#### Speed

Measured at phone size, with a processor slowed four times and 1.6 Mbit/s with 150 ms delay, files compressed as on a real host: the choice can be used after 1.3 seconds, the first question can be answered in words at once, and the figure is there after 5.3 seconds. Somebody who takes longer over the choice sees the first figure 0.06 seconds after pressing Start. The page reads one lesson at a time and works out one movement, not the whole form; that needed a small addition to the shared motion code (`movementSampler`), and a test proves that the movement is exactly the lesson's. In 60 questions in a row the memory in use stayed between 7.5 and 8.4 MB.

#### Checked

- Sizes 320 x 568, 360 x 640, 390 x 664, 430 x 752, 844 x 390, 768 x 1024, 1024 x 640, 1024 x 768, 1280 x 800 and 1600 x 900: figure, question and all four answers are on the screen together, and nothing moves when the answer appears (40 to 90 questions in a row at each phone size). No sideways scrolling.
- Letters at 200 %: everything can be reached by scrolling, nothing is cut off, and no word of the choices breaks in two (they go to one column).
- Keyboard: 1 to 4 answer, Enter goes on, Tab reaches everything.
- No 3D, blocked files (3D library, figure, one lesson, the list of questions, the page's script), reduced motion, no JavaScript, storage refused.
- Tests: `tests/move-quiz.test.mjs` goes through every question of every style; `tests/move-quiz-page.test.mjs` plays the page. 18 deliberate faults were put in one after another, and each one made a test fail; the repairs after the review were checked the same way.

#### Open

- No instructor has checked the questions. The pairs that are kept apart, and the 45 degree view, are the places where one would help most.
- Not tried on a real phone, in Safari or in Firefox, or with a real screen reader.
- The quiz uses the lessons' English names only. A school that says "Down block" for "Low block" has to know the other name. The page says that names can differ.
- The ATA outside block (two questions) always has the same three wrong answers, because the ATA lessons here have no other block that could not be right as well.
- With 200 % letters on a 320 pixel phone the figure is small, because the buttons beside it grow.

#### Pictures

`choice-*`, `question-*`, `right-*`, `wrong-*` and `end-*` at 390, 1280 and 844 x 390; `large-letters-*`; `in-words-390` (a stance question swapped for a move in words); `wrong-ready-stance-320`; `contact-sheets/technique-01` to `12` and `stance-01` to `11` with every question in its finished pose from its starting side. (These pictures are kept with the working notes, not in the repository.)

### A page for belt tests

- **New page, "Get ready for a belt test".** It says what a test usually has (form, basic techniques, sparring or set sparring, breaking, words and questions, conduct), each with a link to the place on the site that trains it. It does not say how many tests have which part, because no source counts that. A yellow box at the top says that the school decides.
- **A plan for one form.** Visitors choose one of the 23 lessons, or open it from an address such as `/belt-test.html?form=yul-gok`. The plan has five stages: ask your instructor, learn the form, check yourself, the day before, the test day. The links lead to the lesson, the text version and "Test yourself" of that form. The step about the meaning of the pattern appears only for ITF forms, and the steps about words differ by style: for WT there is a link for counting, for the commands and for the words of the dojang. Checkmarks stay in the browser, one list for each form, with the storage code of the tournament checklists.
- **Without JavaScript** the plan is complete in general words. **On paper** only the plan is printed, on one page (Letter and A4), with its web address, so that someone who has only the paper finds the lesson.
- **Test day.** Points that come from a test rule or a club's own rules have a link. The rest is called our advice.
- **WT, ITF and ATA.** Short examples from published rules. For a first Kukkiwon black belt: basic movements, forms and sparring, with two Taegeuk forms that are normally drawn on the test day, and no breaking or written test. For ITF: the lists of New Zealand and Germany, the theory part and the meaning of the belt colors. For ATA: what a rank test has for people who already have a black belt. Where no public list was found (Kukkiwon color belts, ATA color belts and first black belt), the page says so.
- **For parents.** What they will see, marked as different in every school, with one published rule about visitors and pictures as an example; how to help without knowing the moves, questions for the school (with all costs, but no prices), and what it means if it does not work out the first time.
- **Ways to the page.** Start here (student and parent paths), the first tournament guide, "Test yourself" in all 23 text versions, the footer, a card in the Community resources, the sitemap and the site search ("belt test", "grading", "promotion test", "black belt test" and others). It has its own picture for shared links.
- **Quieter for screen readers.** A tick in this plan or in the tournament checklists now changes only the line with the count. The unchanged line about storage was written again each time, and a screen reader could read it again.
- **Privacy notes.** The list on About now names the checkmarks of this plan and of the tournament checklists, which was missing.

Sources, read on December 24, 2026:

- Kukkiwon: Promotion Test Regulations (May 8, 2026) and Promotion Test Rules (June 1, 2026), both in Korean.
- British Taekwondo: Gradings; National Dan Grading Entry Pack, November 2026.
- International Taekwon-Do New Zealand: syllabus check sheets (10th to 2nd gup); sample pages of the Techniques Handbook.
- ITF: What it means to be a Black Belt (2006). ITF Deutschland: examination rules (2014), in German.
- ATA: Midterm & Testing Requirements (December 3, 2025).
- Rules of the university clubs in Oxford and Chicago, for bowing when entering.

Checked: 320, 360, 390, 768, 1024 and 1280 px and 844 × 390, each also with letters at 200%: nothing wider than the screen. Without JavaScript, with storage refused, with an unknown form, with the keyboard (72 stops, none behind the header), jump links from other pages, printing with and without a chosen form. The page was also tried together with the study tools: "Test yourself" opened with the test on, and the button after a stop reads "Next move". The belt test page has 18 tests. One more test covers the tournament checklists.

Open:

- USA Taekwondo: no public list of the parts of a first black belt test was found. Its Kukkiwon page only explains how to apply for certificates and high dan tests. The page does not mention USA Taekwondo.
- The step about the turns says that the text version shows the floor pattern and names every turn.
- The Kukkiwon rules were read in Korean. Someone who reads Korean well should compare the part about the first black belt with Table 3 and Articles 16, 17 and 23.
- With letters at 200% on a 320 px phone, the closed list cuts long names such as "Taegeuk Sam Jang". The line below the list shows the full name.

### A school's list of forms as a link and a QR code

- **Share this list.** The box under the list on "My school's forms" has a new first button. It opens a link that holds the whole list, with "Copy link", "Send link" (the device's own share sheet, only where the browser has one) and "See the list as others will see it". The text says that everyone who has the link can read the list and pass it on, asks to check that no one's name is in it, and says that a later change needs a new link. While the box is open, link and code follow every change of the list.
- **How the link is written.** The list stands after the "#", which browsers do not send to a server. A list of nine levels makes a link of about 270 characters. The link starts with a version number, so later versions of the page can still read old links; each lesson has a fixed number that must never change. A check at the end finds links that were cut or changed. Described in docs/school-links.md.
- **Longest link: 1,900 characters.** One message on Discord holds up to 2,000 characters (https://docs.discord.com/developers/resources/message.md). An older Microsoft article names 2,083 as the limit in many parts of Windows and Internet Explorer (https://learn.microsoft.com/en-us/archive/blogs/ieinternals/url-length-limits); it also says that one Windows text field makes only about the first 512 characters of an address a link. A longer list gets a sentence that suggests shorter names, fewer levels or sending the exported file. The sentence names no app and no number, because neither source says which chat or mail programs cut links.
- **QR code.** Drawn by the page itself, without a library or a service, from ISO/IEC 18004:2006 (https://law.resource.org/pub/us/cfr/ibr/inc/iec/iec.18004.2006.pdf): byte mode, error correction M, versions 1 to 20. It is up to 544 pixels wide and always fits in the window. "Print this code below the list" puts it on paper, 6 cm wide, also after the box is closed again. If a list needs more than 666 characters, a sentence says that there is no code and that the link works.
- **Opening a link.** The page is called "A list of forms for you", says in one line that the names are the sender's own words, which TKDflow did not write or check, and shows the levels in the sender's order. (First a box with a warning stood above the list; somebody who tried it as a parent took it for the page itself. The advice to close the page stands below the list now.) Pressing a level opens its forms, each with its lesson and text version. Lists of up to three levels are open from the start; "Open all levels" and printing open the others. Nothing can be edited and nothing is remembered. "Keep this list in my browser" asks first if there is an own list and goes through the same saving as an import, including the choice when another tab saved meanwhile. Afterward the page moves to what must be read: the choice between two versions, the notice that the browser did not save the list, or the line that says it is kept. If the list could not be saved, pressing the button again tries again. "Make my own list" (or "Go to my own list") and "Print this list" stand beside it.
- **Links from strangers.** Only known lessons, at most 30 levels with 12 forms, names cut at 60 characters, no control or direction characters, no names made only of signs that show nothing, everything shown as plain text and never as a link. Marks piled on a letter end at the edge of their row. The title and the link preview never contain words from a list. Above the list the page says that the names are the sender's own words, that TKDflow did not write or check them, and to close the page if the sender is unknown. A form name without a lesson says "The sender's words". The words themselves cannot be filtered, because the site never receives them.
- **Damaged and newer links** get their own page with what to do and a button to the visitor's own page.
- **Privacy text.** One new entry on the About page: where the list is kept and what a shared link contains. The entry for this list was missing before.
- **Repaired on the way.** At letters of 200 % the organizer was wider than a phone; the questions "Clear the list" and "Import" squeezed their text beside the buttons on a phone. After an import the page stayed at the bottom, thousands of pixels below the message; it now moves up as it does after keeping a list. A level or form name that shows nothing (only zero-width signs or fillers) is refused when typed or imported; a list that is saved already stays readable.

#### Checked

- Codes: the error correction and format bits match the worked example in the standard. Whole codes of all 20 versions are the same as those of two other encoders (one of them is kept in the tests). A separate reader in the tests reads every version back. The barcode reader of the operating system read the page's code in 16 of 16 screenshots (four lists, four window sizes) and on the printed page. In a blurred and tilted picture, version 20 was read down to 2 picture points for each square, the same as version 5.
- Links: over 200 lists there and back (Korean, emoji, right-to-left names), cut at every place, every sign changed, 3,000 random ones.
- In the browser: 320, 390, 768, 1024, 1280 and 844 x 390 pixels, letters at 200 %, keyboard, Back and Forward, a link opened in an open page, printing. No sideways scrolling, all new controls at least 44 pixels high. Loading on a slow connection: no movement at 390 and 1280 pixels, 0.03 at 320.
- After "Keep this list", at 320, 390, 1280 and 844 x 390 pixels: the message, the notice or the choice stands just below the header in all four cases (kept, not saved, changed in another tab, kept before). The same after an import at 390 and 1280.
- The code on paper was read by the operating system's barcode reader with the box closed.
- 16 single changes to the code were each caught by a test, and 13 more after the review.

#### Open

- Not tried on a real phone: reading the code from a screen across a classroom, the share sheet, and links inside WhatsApp, Messages, KakaoTalk and mail programs.
- Logging in from a sent list leads back to the visitor's own page, not to the list; the Back button still finds it. The sign-in keeps only simple addresses on purpose, so this was left as it is.
- No test covers which of the eight QR patterns is chosen (every one is readable) or the early stop for addresses longer than 3,800 characters (they are refused later anyway).
- Limits of other chat apps were not confirmed from an official source; 1,900 characters is based on the two sources above.
- Safari and Firefox were not tried; only functions that Safari 15.4 and Firefox 100 have are used.
- For the owner: is the sentence above a sent list enough, as anybody can put any words into a link to this page?

### Movements put right after the official texts

Every movement of the WT forms and the ITF patterns was compared with federation texts. Six movements in two lessons showed something else than the texts, and a student would have learned them wrong. They are changed. No other pose of the lessons changed.

- **Koryo, movements 28 and 29 (poses 47 and 49): the neck strikes go inward.** The first of the three single knife-hand strikes goes outward with the palm down (pose 45, as before). The next two now come from beside the head in to the middle line at neck height and end palm up. They were drawn as outward strikes. The low block after each one still starts by crossing over to the other shoulder. The name and the voice are the same for all three strikes, so the written note of each now says which way the hand goes, where it starts and how the palm ends. The voice ("Strike across with the edge of your right hand") stays and is still true.
  - Sources: the [Danish federation's official poomsae book](https://oddertaekwondo.dk/userfiles/downloads/dtaf_officielle_poomse_bog.pdf) (PDF page 15: only movement 27 is called outward, and the text gives no direction for 28 and 29; photographs on pages 29 and 31: 27 palm down, 28 and 29 palm up) and the [Korea Taekwondo Association's poomsae rules for 2026](https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf) (page 56: the strike goes inward, the hand on the middle line at neck height, and both hands cross before the low block).
- **Koryo, movements 13 and 15 (poses 24 and 27): the opening block uses the inside of the wrist.** Both palms now face the body, as in Keumgang. The fists stay where they were. All other opening blocks were looked at: Keumgang already had the inside, and the ones in Taegeuk Chil Jang (poses 19 and 23) keep the outside, because their sources use the plain name of the block.
  - Sources: the Danish book (pages 22 and 23, name and photographs), the Korean rules (page 55; page 43 explains the two kinds of opening block), and World Taekwondo's scoring guidelines, whose word list (page 37) has the two kinds apart.
- **Joong-Gun, movements 2 and 5 (poses 3 and 6): a low side front snap kick.** The hands stay as the block before left them, so the open hand now stays over the kicking leg. Before, the chest turned square to the kick and carried the hand 45 degrees out to the side. The body stays half turned, the standing foot hardly moves, and the knee comes up and folds back on the line of the kick. The hips stand a little further out, over the turned standing foot, so the body is in balance (the weight is within 1 cm of the sole, as in the other front kicks). Foot, height, direction and timing are as before. The written note uses the ITF's name for the kick. The title "Left front kick" and the voice stay; both are still true.
  - Sources: the [Joong-Gun booklet of ITF Deutschland](https://www.itf-d.de/files/itf-d/downloads/taekwondo/deutsch/Tul%20Hefte/06%20Joong-Gun%20Tul%20Heft.pdf) (movement 2: name, "hands as in 1", and a photograph with the body half turned and the hand over the leg) and the 2016 pattern guide of [ITF New Zealand](https://members.itkd.co.nz/) (page 6: the same name, "hands as 1"). A school's [Joong-Gun notes](https://southburytkd.com/Media/Patterns/Joong-Gun.pdf), which the lesson already names, call the body half facing in this kick.

**Looked at and right as they are**

- **The arm that goes out with the side kick.** Taegeuk Oh Jang (poses 25 and 28), Taebaek (21 and 28) and Pyongwon (31) already show the same arm, out over the leg with the palm down, as the Korean rules (pages 48, 59 and 61) and the Danish photographs have it. The side kick in Pyongwon pose 18 keeps the hands at the body, and so does the photograph (PDF page 79). A test now holds this.
- **Yul-Gok, movement 36 (pose 37).** The chest faces halfway and the back fist goes to the side, as in the photograph of ITF Deutschland's booklet. The texts do not agree about the feet: that booklet turns 45 degrees and points the stance halfway, the New Zealand text points the stance fully to the side, as the lesson does. Nothing was changed.

**How it was checked.** Series of ten or twelve pictures from the front, the side and above, before and after, for each changed pose and for the way into it and out of it; the lesson pages at computer and phone size. The held poses and the movement of 22 lessons were compared with the version before: only these six poses and the movements into and out of them differ. (Taegeuk Il Jang has its own movement file; its recorded values still match.) Four new tests in `tests/technique-accuracy.test.mjs` hold the directions of the hands, the palms, the half-turned body, the line of the knee and the notes of the three neck strikes. Three of them fail with the old movements; the fourth, about the arm in the side kicks, holds something that was already right. `tests/balance.test.mjs`, which was there before, holds the balance of the Joong-Gun kicks; it failed with the first version of this change. The records of the published movement are updated for Koryo and Joong-Gun only. The library pictures show other poses and did not change.

**Open, for an instructor**

- Yul-Gok 36: 45 or 90 degrees, and where the feet point in the cross stance.
- Joong-Gun 2 and 5: whether the title of the pose should say "side front kick" too. The voice says "low front kick".
- How far the body stays turned in that kick. The lesson keeps the 45 degrees of the block before; the texts give no number.
- The high punch with some ITF side kicks: only the text of ITF Deutschland's booklets has it.
- The stance of Taebaek pose 33: the Danish book has a rear cross stance, as the lesson does; the German federation's cards have a front stance.
- The text versions of the lessons show the spoken line of each pose, not the written note. In Koryo's text version the three neck strikes therefore still read alike. Showing the notes there would change all 23 text versions.

### Events by state, country and organization

**What changed for visitors**

- There are 38 new pages, each with the events of one place or organization: 15 US states, British Columbia, 15 other countries and 7 organizations (AAU, ATA, ITF Vienna, ITF at itftkd.sport, Taekwondo Canada, USA Taekwondo, World Taekwondo). Someone who looks for "taekwondo tournaments in Texas" now finds a page with that name instead of a list with filters.
- A page starts with the facts: how many events the list has there, from which organizations, how many were still to come, and when the list was last checked. Below are the events by month, with date and year, city, organization, what one can compete in, the last day to register where it is known, and a link to the official page. The note about ATA Class C tournaments is there too. Canceled and postponed events say so. Organizations that few people know are named in full, such as the European Taekwondo Union, the Pan American Taekwondo Union and the National Collegiate Taekwondo Association.
- "Open in the event list" opens the same choice in the event list, where events can be filtered and saved.
- What is over on the visitor's own day moves to a closed part "Past events". "Past events" is a heading of its own, so somebody who goes from heading to heading with a screen reader does not take them for events of the last month. When nothing is left, the page says so and leads to the places nearby, if there are any, and to the whole list. When the list has no event of the place at all any more, the button opens the whole list and says so. ATA takes the page of a tournament down soon after it, so a past ATA event has no link to that page, only to ATA's calendar.
- Every state page leads to the neighboring states and provinces that have events, every country page to its part of the world, every organization page to the other organizations. All lead to the first tournament guide. US pages offer the calendar file of the United States, organizations their own.
- The events page has a new section at its end, "Events by state and country", with a link to every page and its number of coming events. The site search answers "events in Texas" or "ATA tournaments" with the page; "tournaments" alone still leads to the events page. "What is ITF" or "WT" without a word for events first gives the parts that explain the style or the organization, then its tournaments.

**Why it is made this way**

- The pages are made from the event list. A place gets a page when three dated events are still to come on the day the list was last checked. The page then stays for good, because other sites have links to it.
- The files do not depend on the day they are made. Without scripts, every event still shows its date and year, sorted by the day of the last check.
- The words say "TKDflow lists", never "all tournaments", and each page says that the list does not have every local event.

**What was checked**

- Twelve pages were compared with the event list in a browser (Texas, Florida, California, Indiana, Nevada, British Columbia, United Kingdom, Italy, ATA, World Taekwondo, USA Taekwondo, Mali): the numbers of coming events are the same. A test compares the events of all 38 pages with the list, and checks that an event is on one place page only.
- Florida, California, British Columbia, United Kingdom, ATA and Mali were measured at widths of 320, 360, 390, 768, 1024 and 1280 pixels and on a phone held sideways; all but the United Kingdom also with letters at 200 %. Texas was looked at on a phone, on a computer and with large letters. Nothing is wider than the screen and no link is too small to tap.
- With the clock at June 2027 and February 2028 the past events move, empty months go away, and Texas and ATA say that nothing is left in 2028. Mali was looked at without scripts. Nothing on the Florida and ATA pages jumps while they load, also on a slow connection. The keyboard focus was followed through the start of the Florida page and is visible.
- The whole update was tried on a copy as if the list had last been checked in June 2027 and in February 2028: all 38 pages stay.

- The tests of the pages also run on a list with postponed and canceled events and on a list where Mali, Texas and Taekwondo Canada have no event left, because a weekly update may bring both. An update with a postponed AAU or ATA event was tried on a copy, and the tests of the events, the calendars, the search page and the site pass.
- The past events were looked at open on a phone, on a computer and with letters at 200 % on a small phone. The heading levels of five pages were read in the browser at five sizes: none is left out.

**Changed on purpose**

- The search test that used "texas" as a word without a page now uses "allen", because Texas has a page. The test of the share pictures knows that these pages use the picture of the events calendar.

**Open**

- Germany and ATU (American Taekwondo United) have no page: the list has only one dated coming event for each. They get one by themselves with three. Canada has no page as a whole, only by province.
- The list has 2027 events with no state or city yet. They are on the page of their organization only.
- A page goes by the date where the visitor is, the event list by the time zone of the event. For a few hours after the last day of an event far away, the page can have it under "Past events" while the list still has it as running.

**Sources**: the event list of the site, with the official sources recorded there. The full names of three organizations are on their own sites: [European Taekwondo Union](https://europetaekwondo.org/), [National Collegiate Taekwondo Association](https://ncta-usa.com/) and [Pan American Taekwondo Union](https://patutkd.org/en). The sentences about the organizations say what the first tournament guide and the history page already say.

### Titles and descriptions in the words people type

- **Titles and descriptions.** Every page that is to be found has a title of 30 to 60 characters and a description of 120 to 155 (event pages: 110 to 155), all different. A lesson is now called, for example, “Taegeuk 1 (Il Jang) poomsae steps for yellow belts”, “Won-Hyo ITF pattern (tul) moves for green belts” or “Songahm 1 ATA form moves for white belts”: number, Korean name, the style's own word and the belt from the library. The description says what the lesson has, and “Typical belt: …” (only Taegeuk 8 has no room for it; its title names the red belt). It gives no number of poses: the picture of the link already shows the count of the form, for example “30 reference counts” for Koryo, whose lesson has 52 poses, and two different numbers side by side would only confuse. Text versions say “text to read and print”. Shared links show the same words; they fit the pictures. The site's own search still shows the short names it had, except for the video page, which it now calls “Taekwondo videos” like the page itself.
- **The site's own search.** It also reads the descriptions, and some words had stood only there. With the new descriptions “search for a form”, “events by year” and “finding my form” no longer led to the forms library, the events calendar and Start here. These words are now in the list of what people type for a page, so they no longer depend on the description. All words that the descriptions of the 23 pages in the search lost were compared before and after; what is still not found are combinations hardly anybody types, such as “worldwide discipline”. A search for “sources” now shows About first, then the glossary.
- **On the page.** The eight Taegeuk lessons have a badge “Taegeuk 1” to “Taegeuk 8” above the title. The title itself, the lists, the technique finder and the voice are unchanged. On a 390 px phone the badges now take two rows, and “Jump to the player” stands 33 px lower; it stays on the first screen. At 320 px, sideways, on a tablet and on a laptop nothing moves.
- **Data for search engines.** The start page says the site's name and publisher (WebSite, Organization). 97 pages say the way to them (BreadcrumbList), the event pages included, for example Forms Library, Read and print companions, Koryo. Every name and link of the trail is on the page. Nothing about ratings, authors, events, courses or videos. The policy against inline scripts does not concern such a block: by the HTML standard a browser stops at the unknown type before it asks the policy. Checked in Chrome with the real headers, before the event pages came: 66 pages, 59 blocks, no violation, while a real inline script added as a counter-test was stopped.
- **What is not listed.** Sign-in and profile carried “noindex” but were also blocked in robots.txt, so a search engine could never read it. The block is gone. Search, sign-in, profile, my learning, my questions, the old forum address and “Page not found” say “noindex”, are not in the sitemap and are not blocked. Addresses with filters already had the page itself as canonical address; a test now holds that.
- **Sitemap.** Exactly the pages that are to be found (106 with the event pages); a test compares it with the files, including the text versions. No dates: the shared header and footer change every file, so a truthful date would need extra work in every release, and Google uses the date only if it is always right.
- **Headings.** One h1 on every page and no jump in the levels, in the files and in the opened pages. The video page's h1 “Watch and learn” did not say what the page is; it is now “Taekwondo videos”.

**Sources** (read on December 24, 2026): Google Search Central on [supported data types](https://developers.google.com/search/docs/appearance/structured-data/search-gallery), [breadcrumbs](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb), [site names](https://developers.google.com/search/docs/appearance/site-names), [organization](https://developers.google.com/search/docs/appearance/structured-data/organization), [events](https://developers.google.com/search/docs/appearance/structured-data/event), [profile pages](https://developers.google.com/search/docs/appearance/structured-data/profile-page), [general rules](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [titles](https://developers.google.com/search/docs/appearance/title-link), [descriptions](https://developers.google.com/search/docs/appearance/snippet), [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [canonical addresses](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap); the [HTML standard on script elements](https://html.spec.whatwg.org/multipage/scripting.html). Bing's own help pages could not be read, so nothing here rests on them.

**Still open**
- The start page's h1 is “Learn the forms. Step by step.” It does not say “taekwondo”. It is also the line on the general share picture, so it was left for the owner. Suggestion: “Learn taekwondo forms. Step by step.”
- Google also reads a profile block for a page about one person. It was left out for the founder's page: whether a person's data is offered to search engines in that form is the owner's decision.
- Google's own test pages for the data blocks need a public address or a pasted text; they were not used. Whether and when results show the new titles is up to the search engines.
- The text versions show “Taegeuk 1” in the title only, not on the page.

#### Old and new title of every page

| Page | Old | New |
| --- | --- | --- |
| / | TKDflow — Taekwondo forms library and lessons | Taekwondo forms step by step, free 3D lessons — TKDflow |
| /start-here.html | Start here: a beginner’s guide to taekwondo forms — TKDflow | Taekwondo forms for beginners: start here — TKDflow |
| /forms.html | Forms Library — TKDflow | Taekwondo forms library by belt and style — TKDflow |
| /techniques.html | Find a technique in the form lessons — TKDflow | Taekwondo kicks, blocks and strikes in each form — TKDflow |
| /companions.html | Read and print companions for every lesson — TKDflow | Printable taekwondo forms: every lesson as text — TKDflow |
| /school-forms.html | My school’s forms — TKDflow | My school’s taekwondo forms by belt: make a list — TKDflow |
| /compare.html | Compare two forms — TKDflow | Compare two taekwondo forms side by side — TKDflow |
| /glossary.html | Taekwondo words explained — TKDflow | Korean taekwondo words and terms explained — TKDflow |
| /words.html | Practice the words — TKDflow | Practice Korean taekwondo words: quiz and cards — TKDflow |
| /history.html | A short history of taekwondo — TKDflow | (unchanged) |
| /videos.html | Watch and learn: a taekwondo video gallery — TKDflow | Taekwondo videos: forms and Olympic sparring — TKDflow |
| /companions/taegeuk-1.html | Taegeuk Il Jang — read and print companion — TKDflow | Taegeuk 1 (Il Jang): text to read and print — TKDflow |
| /companions/taegeuk-2.html | Taegeuk Yi Jang — read and print companion — TKDflow | Taegeuk 2 (Yi Jang): text to read and print — TKDflow |
| /companions/taegeuk-3.html | Taegeuk Sam Jang — read and print companion — TKDflow | Taegeuk 3 (Sam Jang): text to read and print — TKDflow |
| /companions/taegeuk-4.html | Taegeuk Sa Jang — read and print companion — TKDflow | Taegeuk 4 (Sa Jang): text to read and print — TKDflow |
| /companions/taegeuk-5.html | Taegeuk Oh Jang — read and print companion — TKDflow | Taegeuk 5 (Oh Jang): text to read and print — TKDflow |
| /companions/taegeuk-6.html | Taegeuk Yuk Jang — read and print companion — TKDflow | Taegeuk 6 (Yuk Jang): text to read and print — TKDflow |
| /companions/taegeuk-7.html | Taegeuk Chil Jang — read and print companion — TKDflow | Taegeuk 7 (Chil Jang): text to read and print — TKDflow |
| /companions/taegeuk-8.html | Taegeuk Pal Jang — read and print companion — TKDflow | Taegeuk 8 (Pal Jang): text to read and print — TKDflow |
| /companions/koryo.html | Koryo — read and print companion — TKDflow | Koryo poomsae: text to read and print — TKDflow |
| /companions/keumgang.html | Keumgang — read and print companion — TKDflow | Keumgang poomsae: text to read and print — TKDflow |
| /companions/taebaek.html | Taebaek — read and print companion — TKDflow | Taebaek poomsae: text to read and print — TKDflow |
| /companions/pyongwon.html | Pyongwon — read and print companion — TKDflow | Pyongwon poomsae: text to read and print — TKDflow |
| /companions/sipjin.html | Sipjin — read and print companion — TKDflow | Sipjin poomsae: text to read and print — TKDflow |
| /companions/jitae.html | Jitae — read and print companion — TKDflow | Jitae poomsae: text to read and print — TKDflow |
| /companions/chon-ji.html | Chon-Ji — read and print companion — TKDflow | Chon-Ji ITF pattern: text to read and print — TKDflow |
| /companions/dan-gun.html | Dan-Gun — read and print companion — TKDflow | Dan-Gun ITF pattern: text to read and print — TKDflow |
| /companions/do-san.html | Do-San — read and print companion — TKDflow | Do-San ITF pattern: text to read and print — TKDflow |
| /companions/won-hyo.html | Won-Hyo — read and print companion — TKDflow | Won-Hyo ITF pattern: text to read and print — TKDflow |
| /companions/yul-gok.html | Yul-Gok — read and print companion — TKDflow | Yul-Gok ITF pattern: text to read and print — TKDflow |
| /companions/joong-gun.html | Joong-Gun — read and print companion — TKDflow | Joong-Gun ITF pattern: text to read and print — TKDflow |
| /companions/songahm-1.html | Songahm 1 — read and print companion — TKDflow | Songahm 1 ATA form: text to read and print — TKDflow |
| /companions/songahm-2.html | Songahm 2 — read and print companion — TKDflow | Songahm 2 ATA form: text to read and print — TKDflow |
| /companions/songahm-3.html | Songahm 3 — read and print companion — TKDflow | Songahm 3 ATA form: text to read and print — TKDflow |
| /taegeuk-1.html | Taegeuk Il Jang — 3D study lesson \| TKDflow | Taegeuk 1 (Il Jang) poomsae steps for yellow belts — TKDflow |
| /community.html | Community — TKDflow | Taekwondo community: questions and discussions — TKDflow |
| /forum.html | Community — TKDflow | (unchanged) |
| /competitions.html | Taekwondo events 2026–2027 — TKDflow | Taekwondo tournaments and events 2026–2027 — TKDflow |
| /first-tournament.html | Your first taekwondo tournament — TKDflow | Your first taekwondo tournament: a checklist — TKDflow |
| /referee.html | Referee practice: score sparring exchanges in 3D — TKDflow | Taekwondo referee practice: score sparring in 3D — TKDflow |
| /referee-guide.html | A practical guide to refereeing taekwondo sparring — TKDflow | Taekwondo sparring rules: points and penalties — TKDflow |
| /scoreboard.html | Round timer and scoreboard for taekwondo sparring — TKDflow | Taekwondo scoreboard and round timer for sparring — TKDflow |
| /about.html | About & project status — TKDflow | About TKDflow: founder, sources, privacy and contact |
| /founder.html | Meghna Sankar — Founder of TKDflow | (unchanged) |
| /auth.html | Sign in — TKDflow | (unchanged) |
| /profile.html | My profile — TKDflow | (unchanged) |
| /search.html | Search — TKDflow | (unchanged) |
| /404.html | Page not found — TKDflow | (unchanged) |
| /taegeuk-2.html | Taegeuk Yi Jang — 3D study lesson \| TKDflow | Taegeuk 2 (Yi Jang) poomsae steps for yellow belts — TKDflow |
| /taegeuk-3.html | Taegeuk Sam Jang — 3D study lesson \| TKDflow | Taegeuk 3 (Sam Jang) poomsae steps for green belts — TKDflow |
| /taegeuk-4.html | Taegeuk Sa Jang — 3D study lesson \| TKDflow | Taegeuk 4 (Sa Jang) poomsae steps for green belts — TKDflow |
| /taegeuk-5.html | Taegeuk Oh Jang — 3D study lesson \| TKDflow | Taegeuk 5 (Oh Jang) poomsae steps for blue belts — TKDflow |
| /taegeuk-6.html | Taegeuk Yuk Jang — 3D study lesson \| TKDflow | Taegeuk 6 (Yuk Jang) poomsae steps for blue belts — TKDflow |
| /taegeuk-7.html | Taegeuk Chil Jang — 3D study lesson \| TKDflow | Taegeuk 7 (Chil Jang) poomsae steps for red belts — TKDflow |
| /taegeuk-8.html | Taegeuk Pal Jang — 3D study lesson \| TKDflow | Taegeuk 8 (Pal Jang) poomsae steps for red belts — TKDflow |
| /chon-ji.html | Chon-Ji — 3D study lesson \| TKDflow | Chon-Ji ITF pattern (tul) moves for white belts — TKDflow |
| /dan-gun.html | Dan-Gun — 3D study lesson \| TKDflow | Dan-Gun ITF pattern (tul) moves for yellow belts — TKDflow |
| /do-san.html | Do-San — 3D study lesson \| TKDflow | Do-San ITF pattern (tul) moves for yellow belts — TKDflow |
| /won-hyo.html | Won-Hyo — 3D study lesson \| TKDflow | Won-Hyo ITF pattern (tul) moves for green belts — TKDflow |
| /yul-gok.html | Yul-Gok — 3D study lesson \| TKDflow | Yul-Gok ITF pattern (tul) moves for green belts — TKDflow |
| /joong-gun.html | Joong-Gun — 3D study lesson \| TKDflow | Joong-Gun ITF pattern (tul) moves for blue belts — TKDflow |
| /songahm-1.html | Songahm 1 — 3D study lesson \| TKDflow | Songahm 1 ATA form moves for white belts — TKDflow |
| /songahm-2.html | Songahm 2 — 3D study lesson \| TKDflow | Songahm 2 ATA form moves for orange belts — TKDflow |
| /songahm-3.html | Songahm 3 — 3D study lesson \| TKDflow | Songahm 3 ATA form moves for yellow belts — TKDflow |
| /keumgang.html | Keumgang — 3D study lesson \| TKDflow | Keumgang poomsae steps for 2nd dan black belts — TKDflow |
| /koryo.html | Koryo — 3D study lesson \| TKDflow | Koryo poomsae steps for 1st dan black belts — TKDflow |
| /taebaek.html | Taebaek — 3D study lesson \| TKDflow | Taebaek poomsae steps for 3rd dan black belts — TKDflow |
| /pyongwon.html | Pyongwon — 3D study lesson \| TKDflow | Pyongwon poomsae steps for 4th dan black belts — TKDflow |
| /sipjin.html | Sipjin — 3D study lesson \| TKDflow | Sipjin poomsae steps for 5th dan black belts — TKDflow |
| /jitae.html | Jitae — 3D study lesson \| TKDflow | Jitae poomsae steps for 6th dan black belts — TKDflow |
| /learning.html | My learning — TKDflow | (unchanged) |
| /lesson-faq.html | Lesson questions & answers — TKDflow | Taekwondo form questions and answers — TKDflow |
| /lesson-help.html | My lesson questions — TKDflow | (unchanged) |

### Eleven small faults across the site

- **1. Answers to a report, a reply or a decision.** Before, the answer to "Send report" stood 3,468 px above the button on a phone and 2,676 px on a computer, and the focus was lost. Now the report form opens right under the button that was pressed, and every answer stands in its own form: a mistake under the button, a success in the place of the form. If that place is above the screen by then, or behind the header, the page moves to it, so the answer is always in sight. Moderators see the answer where the decided card stood, in sight as well, also when the list above it changes afterwards. Measured at 390×664, 320×568, 1280×800 and 844×390. Tried with a stand-in account, never with a real one. A half-written report now survives "Load more replies".
- **2. Links to a part of a page.** The community guidelines have an address of their own, and a link lands on the heading also while the page above it is still filling. The cause was the gliding scroll during loading; it now begins only when the page is loaded. All 108 links to headings in the search index were opened on a phone: 21 landed in the wrong place before, none now. A visitor who scrolls in the meantime is normally not pulled back. On a very slow connection (tried with half a second of delay and 50 KB per second) someone who scrolls before the page has finished loading is still taken to the heading once, because the browser itself jumps there at the end of loading. It is the heading they asked for.
- **3. Referee practice, full view on a phone held sideways.** The name of the rules was cut off by 454 to 1,383 px. It now wraps, and the buttons go below it where there is no room. Seen at 844×390, 667×375, 568×320 and 932×430, with letters at 100, 150 and 200 %.
- **4. Without scripts.** The forms library now shows a list of all 23 lessons with a link to the text version of each. Home and the lesson answers say in one sentence that the page needs scripts and lead to that list. No "Loading" stays behind. The list links are 44 px high. Open: the menu button in the header does nothing without scripts; the links in the footer work.
- **5. Glossary, links to sources.** Each link is 24 px high now (17 before), and no two touch areas overlap. The page is 1.2 % longer on a phone (23,895 px instead of 23,605).
- **6. Dates.** All dates a visitor reads have the order "December 24, 2026": history, referee practice and guide, start here, "Updated" under the lesson answers, the times on the lesson help page, the month on the profile, and the dates of events, which followed the visitor's own country before. One date stays: "archived copy, 9 August 2026" in the sources of Sipjin (its page, its text version and its data), because those files belong to another area. The test names this exception; it can go when the text is changed.
- **7. Events, State menu.** Between 861 and 1199 px "More filters" stands beside the State menu, so there is no hole and the list begins about 51 px higher. No field moves when a country is chosen. With "More filters" open, the fields stand in two columns under it, and the room below State is empty. Seen at 861, 900, 901, 1024, 1199 and 1200 px.
- **8. Events, a day in the search.** "March 18", "18 March", "3/18/2027", "March 18, 2027" and "2027-03-18" find the events that have that day in their dates, also while they are typed. So do spans ("March 17-20", "February 27 to March 1", "3/18-3/20"), several days ("March 18, 19", "March 18 and 19") and a date with its weekday ("Saturday, March 20"). "This week" and "next week" are the whole week, Monday to Sunday; "this weekend", "next weekend", "this month" and "next month" fit the same rule. The line under the count says which days are meant, for example "Taking place next week: December 28 to January 3." It names only days that exist: "April 31" gives "There is no April 31." If nothing is found and other words were typed as well, the line stays away, because it would read as if nothing took place on that day. Names with a number in them are found as before: more than 900 names, parts of names and places gave the same results with and without the search by days, and after spans and weeks were added, some 7,000 beginnings of names and places were read as before. The search is not slower. The search of the whole site understands the same words and finds the same events for a day; before, it left out events with the day's number inside another number ("Open 2027" on February 27). Not read: "weekend of March 20", "today" and "tomorrow". A number alone ("18") still finds only names, so the list can be empty for a letter or two on the way to "18 March".
- **9. Password, "Show".** The button is 44 px high (34 before). With letters at 200 % the password ran under the button; it now ends before it.
- **10. Documents.** The weekly process for events no longer names a folder or a person. The release document names neither. Other places are listed in the report. The search by days is described in the events document.
- **11. Letters at 200 % on a 320 px phone.** Every page of the footer was read by a script that looks for broken words, cut-off text, text over text and pages that are too wide, except the lesson pages, the glossary, the word practice and the text versions. Repaired: page titles ("taekwon-do", "tournam-ent"), the small labels above titles, two pages that could be moved sideways (start here, history), the tables of the referee guide and two tables of the first-tournament guide, and "What the officials have" in the referee practice, where the words stood in a column of three letters. The tables are now wider than the page with such letters and move sideways in a frame of their own; their titles stay readable without moving. With letters of the usual size nothing changes.
  Left as it is: "Championships" and "announcements" break in the narrow boxes of the first-tournament guide, one photographer's name breaks on the history page, the hints in some search boxes are cut (the label above says the same), and closed menus cut long choices (opened, they show them whole).

**Checks.** Each repair has a test, and each test was seen to fail with the repair taken out. The whole set of tests was not run.

### What two first-time visitors and a reviewer of the tools found

Two people used the site for the first time, one as a ten-year-old white belt and as a parent with a tournament flyer, one as an ITF student before a grading and as an instructor. A third person checked the event pages, the belt test page, the school list, the titles and the header. The small faults are repaired here; the larger wishes (the first form of a style, answers for parents, ITF words, repeating a part of a form) are work of their own.

- **Technique finder.** "Back stance" found nothing, because stances are named in the spoken instructions only. The empty result says so and offers "Search the spoken instructions too" with one press.
- **Learning resources.** The list that the search page calls "all the guides and tools" had no word practice, no "Which move is this?" and no round timer. All three are in it now, and a test looks for every tool.
- **Event pages of places.** A last day to register that has passed is told as past ("The last day to register was February 5, 2027."), by the visitor's own date.
- **Kept in the browser.** The belt test plan, the tournament checklists and the school list say, as the saved events did, that Safari may delete what is kept if nobody visits for a week.
- **School list on an iPhone.** Opening a sent list, keeping it, and sending one with the phone's own share sheet were tried in the simulator (iOS 26) and work. The browser's button for choosing a file to import was 18 pixels high there and is 44 now.
- **Printed school list.** It no longer speaks to the instructor ("Your list", "Your entry") but to everybody who gets the sheet.
- **Header.** On a touch tablet held sideways the links and buttons are 44 pixels high (39 before). The menu button on phones stands at the edge of the content (12 pixels off before). Without scripts, where the menu button could do nothing, the links stand there as a list.
- **Privacy text.** It says now that lessons, lesson answers and the community pages ask the account service for what is published there, also for somebody without an account.
- **Lesson questions and answers.** The description for search engines is true with and without published answers.
- **Titles of Taegeuk 3 and 6.** On computers the last Korean syllable stood alone on a second line. A Korean name is never broken inside a word now, and every lesson's title fits on one line from 961 pixels. (Measured by the reviewer: 23 lessons, 16 widths from 320 to 1920 pixels.)
- **Event pages stand still.** Events that are over by the visitor's own date were put away after the first picture of the page, and the list jumped. It happens before the first picture now.
- **Korean words in the glossary and the word practice** use the site's own letters where a device has none, as all other pages do.
- **Referee guide.** Two links led to a line that the header covered.

### Lighter first visits, and pages that stand still while they load

- **Korean letters from the device.** Every iPhone, iPad, Mac and Windows computer has Korean letters. The site now uses those first, as the glossary did already, and loads its own font files only where they are missing. Files of a first visit on a phone (text compressed as on the web): home page 265 KB instead of 382, forms library 209 instead of 342, video page 108 instead of 225, a text version 110 instead of 140. On a computer every page saved about 85 KB, because the Korean words beside the logo needed five files. Looked at before and after on a Mac: the letters are a little finer, nothing moves.
- **The header's links stay where they are.** The words "Log in" and "Join free" come from the script, because members and children under 13 must not see them. Until then "Account" stood there alone, and the whole menu jumped 80 px to the left on every page. Now the room for both is kept from the start.
- **Video page.** The choices above the videos work only with the script and appeared late; the videos then jumped down by 140 px. Their room is kept now where scripts run.
- **Lessons: the player comes first.** The box with "Save form" and "Mark as practiced" appeared about a second after the page, above the player, and pushed it down. It now stands below the player. On computers the words about the form stand beside its name, so the player begins at 385 px instead of 748 (Koryo, 1280 px wide), and the figure is seen without scrolling. On phones it begins at 579 px instead of 871 (390 px wide).
- **The list of poses keeps its room** while the script that fills it is still on its way; the two links below it jumped down before.
- Layout shift while loading (Chrome, 1280 px wide): Koryo 0.054 before, 0.000 now; pages without a search 0.009 before, 0.000 now; forms library 0.018 before, 0.008 now. On a phone 0.000 before and now.
- **The effects come when they are heard.** The file with the sounds of the movements (870 KB for Koryo) was fetched at the start of every lesson, also by visitors who never press Play. It is fetched now when the form begins to play, and only if the effects are on. The voice waits for nothing and starts as before; both were in step when played (0.95 and 0.96 seconds after Play). First visit of Koryo on a phone: 1,078 KB instead of 1,948.
- **The time line** keeps its length while a lesson plays (it got shorter at 10 and at 100 seconds). With letters at 200 % on a small phone only 54 px were left of it; the time now goes below the line there.
- **The menu on a phone** closes when the keyboard's focus leaves it, instead of staying open over the page. The words of the header's links no longer break into two lines on a tablet.
- **Tournament guide and referee guide:** a link to a part of the page goes there at once. The pages used to glide over up to ten screens, and in Safari the end of the way could be wrong. The picture in the referee guide shows the moment that its text describes.
- **Study view on an iPhone (tried in the simulator, iOS 26).** Upright, the lists for speed and practice stood on two rows on phones from 401 pixels wide and made the picture small (147 pixels high, now 195). Sideways, the bars of Safari leave about 290 pixels, and the two lists were below the edge of the screen; with lower rows and their names inside the boxes every control is in sight.
- **Choice lists in Safari.** Safari drew a small list of its own and ignored our height and padding: the speed and practice lists of the lessons were 22 pixels high there, the lists on the other pages 25. Every list now has an arrow of our own and is 40 to 48 pixels high in every browser. A choice that is too long ends in "…" instead of half a letter.
- **Checklists: the way back to one's own marks.** The belt test plan and the first tournament checklists keep the checkmarks separately for each form and each organization. Whoever came back without the exact link saw an empty list. The page now says "You have checkmarks for Koryo" and opens that plan with one press.
- **Study view on a big screen:** the floor pattern is a small sign in the corner of the picture. Opened it stands in a strip on the left, and the performer and the buttons share the rest at a size that fits.
- Tests: `tests/site-menu.test.mjs` (menu), `tests/lesson-early.test.mjs` (effects), `tests/lesson-page.test.mjs` and `tests/study-view.test.mjs` (floor pattern in Study view), and the tests of the pages named above.

## 24 December 2026 — Release 6: the first form, the first class, the first tournament

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### Draw a form (`form-draw.html`)

At poomsae events of USA Taekwondo, AAU and World Taekwondo, and in the Kukkiwon's black belt test, people do not choose their form: it is drawn. The new page lets a student, a parent or an instructor practice that.

- **The draw.** Choose the event or test and the belt, age or rank, and press one large button. One or two forms come up with name, Hangul, "Taegeuk 4" beside "Taegeuk Sa Jang", and the picture of the library. Two links lead to the lesson at its first pose and to the text version with "Test yourself". The button then says "Draw again" and stays where it is. Each draw has a number, because the same form can come up twice in a row. On a wide screen the panel grows to 1,680 px and the names are 70 to 102 px high, for a projector. The forms fade in within 0.2 seconds, and not at all with reduced motion. A screen reader hears one sentence for each draw.
- **The lists** stand once in `data/form-draws.json`, with document, edition, article and page, read on December 24, 2026:
  - USA Taekwondo, Poomsae Competition Rules & Interpretation, in effect from January 1, 2027 (https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt6408541822f2137a/6b05a22f32e090392a98e689/USATKD_Poomsae_Rules.pdf): Art. 6–8, pp. 10–17. Color belts by belt, black belts by age including adults.
  - AAU Taekwondo handbook, in effect since November 1, 2026 (https://drive.google.com/file/d/1POLryUPZUwdIX03Texak8eYgY9vKfxx2/view?usp=sharing): Ch. 6, Art. 2.2, 3 and 4, pp. 91–97. Same lists as USA Taekwondo. In a cut-off event the first round has one or two forms, the semifinal and the final always two, and no form comes twice (p. 96).
  - World Taekwondo, Poomsae Competition Rules & Interpretation, in force as of September 30, 2024 (https://www.worldtaekwondo.org/att_file/documents/Poomsae%20Competition%20Rules%20and%20Interpretation%20(In%20force%20as%20of%20September%2030%202024).pdf): Art. 6, 7.3, 8 and 11.6, pp. 10–18. The outline of the 2026 World Taekwondo Poomsae Championships has the same lists (https://worldtkd.simplycompete.com/files/eventDocuments/058a9ecc-583d-456d-8b65-0970632ecf04.pdf, p. 5).
  - Kukkiwon, Promotion Test Rules in Korean, as changed on June 1, 2026 (https://www.kukkiwon.or.kr/base/board/read?boardManagementNo=27&boardNo=973): Art. 17, pp. 5–6, and Table 3, p. 23. 1st poom to 9th dan. One form is drawn and one is always the same; only for the 1st poom are both drawn.
- **How many forms, and can one come twice?** The page says for each list what its rules say. Where the rules are silent (single elimination at USA Taekwondo, other formats than cut-off at AAU, later rounds at World Taekwondo), the page says that they do not say.
- **Forms without a lesson.** Chonkwon, Hansu and Ilyeo are on official lists, so they are drawn too. The card says that there is no lesson yet and links to the Kukkiwon's poomsae pages.
- **ITF and ATA** have no ready list. ITF patterns are drawn too (ITF Tournament Rules 2026, Art. 8.1 and 8.3, pp. 34–35, https://itf-tkd.org/wp-content/uploads/2026/03/itf-tournament-rules-ver.22.03.2026.pdf), but the event says which ones, and only six have a lesson here. At ATA nothing is drawn (https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/). For both the page offers "My own list".
- **My own list.** Choose any of the 23 forms, or take those up to a level from "My school's forms" if that list is in the browser. The page only reads it. Names typed there by hand have no lesson and are left out, and the page says how many.
- **Fair.** The numbers come from the browser's own source of random numbers, without the small error that a simple remainder makes. "Not the ones I just had" is on at first: the page goes through the whole list before a form comes again, and the forms on the screen wait when the list starts again. Without it, every draw is new and a form can come twice in a row. The page says that this is for practice and that real events have their own rules: cut-off events of USA Taekwondo and AAU leave out forms of earlier rounds.
- **Address.** List, own forms, number and kind of draw are in the address, so it can be bookmarked or sent ("Copy the link to this list"). Another list is a step for the Back button. Back from a lesson shows the same draw again. A link inside the page ("The rule and its source", the skip link) leaves the forms, their number and the pass through the list as they are. After Back or Forward to another list, the box with the link to copy is closed, so nobody sends the link of the wrong list. The ticks of "My own list" are kept while an official list is shown. Unknown words in the address are left out. Nothing is stored.
- **Without JavaScript** all lists, rules and sources can be read as tables on the page.
- **Ways to the page.** The tournament guide where it says that forms are drawn, and in the row for adults, which until now only pointed to page 17 of the rules; the belt test page (step 3 and the part about the Kukkiwon's test); the tools of the forms library; the footer; the site search ("random poomsae", "poomsae draw", "which form will be drawn").

#### Checked

- The lists are typed a second time in the test and compared with the data, the tables on the page and the tables in the tournament guide.
- 20,000 draws of every list, one and two forms, real and practice: every form equally often within five standard deviations, never two the same. The test uses a fixed row of random numbers, so it cannot fail by chance.
- Ten faults put in on purpose (a changed list, an uneven draw, a lost step for Back and others) each made a test fail. After a review, seven points were repaired, each with a test that fails without the repair: what the page says about real events, the forms after a link inside the page, the link box after Back, the Hangul on a phone held sideways, the AAU rule, the focus ring on the navy panel (now white), and the ticks after Back and Forward.
- In the browser: 320, 390, 402, 768, 1280 and 1920 px, and sideways 667 × 375, 750 × 292, 844 × 390 and 932 × 430, where both names are in view under the button; letters at 200 % at 320 px, the longest name, keyboard alone, reduced motion, no JavaScript, Back and Forward, a made-up address. Nothing is cut off and nothing scrolls sideways.

#### Open

- On the smallest phones held sideways (568 × 320) the names end just below the screen, so one has to scroll a little.
- The AAU table has no line for black belts of ages 8–9. The page uses the list of the ages before and after them, which is the same, and says so. AAU could confirm it.
- Pairs and teams of ages 31–50 have another list than single athletes of 31–40. The page says so in one sentence; there is no choice of its own for them.
- When a new edition of the rules comes out, change `data/form-draws.json`, the tables in `form-draw.html` and `first-tournament.html`, and the lists in the test.

### Every form as a picture chart

**What is new.** Each text version of a lesson now has a picture beside each of its poses, and prints as a picture chart. Students and teachers often ask for exactly that: all moves of a form on one or two sheets.

- **The pictures.** All 748 poses of the 23 lessons have one: 320 × 400 pixels, 4.2 KB at most, 2.9 MB together. They show the lesson's own figure in the lesson's own pose, whole, on a plain light background and at one scale. A record keeps what each picture was made from. The site check names every picture that is out of date and needs no browser for that; only those are drawn again. `docs/pose-pictures.md` says how, and what to do without a browser that draws 3D.
- **The side.** We tried two ways with Taegeuk Sam Jang and Yul-Gok. Seen from a fixed place like a judge's, Taegeuk Sam Jang 26–35 and Yul-Gok 26–28 and 33–37 show only a back, and the punches of Yul-Gok 2–7 and 16–22 come straight at the viewer and hide themselves. So the camera turns with the performer, and an arrow tells the way the stance faces. The arrow is the same as in the lesson's list of poses and on the floor pattern; a test compares all three. The sides come from "Which move is this?", where they were chosen so that a move can be recognized. Koryo 42 and Sipjin 39 got a side of their own, because an arm or a shoulder hid the move.
- **What the arrow means in a side kick.** In 23 of the 26 side kicks the hips are turned 85° away from the arrow, and the arrow is the way the kick goes. The note above the poses names these poses of the form; the words of the floor pattern say it too. In Songahm 1 (8 and 17) and Jitae 30 the body does face the way of the arrow.
- **On the page.** The picture is 96 px wide on a phone and 144 px on a wider screen. The arrow stands below it, so it covers no foot. Only pictures near the screen load (none to five at the start, depending on the screen), and nothing moves when they come. The words beside a picture say what it shows, so a screen reader passes over it. With letters twice as large the words go below the picture.
- **"Test yourself."** "Everything" hides the picture and the arrow too: they would tell the move and the turn. A new button, "Picture", shows the next pose without its words, as a hint. That is the better exercise, because first you remember, then you get help, then you check. "Only the names" leaves the pictures in place, so they ask the question. The bar with the buttons has one row on every phone from 320 px on and keeps its height for all poses, so quick taps always hit the same button.
- **On paper.** Beside the Print button you choose "With pictures" or "Words only". The chart has six poses in a row, each with its number, name, count, arrow, turn and kihap. Without the turn, a full turn of Keumgang would look like no turn, and a turn of 270° like a quarter turn the other way. The first pose of each row names the form, so that loose second sheets can be told apart. On top stand the form, the belt and the address of the lesson. Every form fits on one or two sheets, A4 or Letter. The 25 poses of Taegeuk Yi Jang and Songahm 2 fit on one sheet. The Print button waits until all pictures are there, 8 seconds at most, and asks again for one that failed. The browser’s own print command cannot wait: if pictures are missing then, it prints the words, and a line says how to get the chart. "Words only" prints the text with the floor pattern as before. The test sheet has no pictures.
- **Ways to it.** The lesson says "Picture chart and text, to read or print". The page of all text versions, Start here, the page titles and the descriptions name the pictures. The site search finds "taegeuk 1 chart", "poomsae chart" and "poster".

**Checked.** Every one of the 748 pictures was looked at. The charts of Taegeuk Il Jang, Koryo, Yul-Gok, Songahm 3 and Jitae were looked at page by page on both paper sizes, and Jitae also in gray. For all 23 forms on both sizes every picture on paper was counted: none is missing. The edges of all figures were compared with the part that is printed: none is cut. The chart and the words were also printed with Safari’s engine on a Mac, with all pictures, with slow ones and with a blocked one. Thirteen quick taps on one spot at 320 and 360 px showed poses 1 to 13. The pages were measured at 320, 360, 390, 768, 1024, 1280 and 844 × 390, and with letters twice as large: nothing goes past the side and nothing jumps. Printing was also tried without a script, on a slow line, and with pictures that do not come.

**Older tests changed on purpose.** The tests of the text versions allow for the form’s name in the count line. The tests of the text versions, of "Test yourself" and of the page titles now expect the new titles, the new line in the lesson and the picture in each row. One of them asked for an order of the links in the lesson that the lesson no longer had, and could not pass before this work either; it now asks for the order that is there. The whole test suite has not been run, only the tests these changes touch.

#### Poses that look wrong or alike

Nothing was changed in the movements. Someone who knows the forms should look at these.

- **Taegeuk Il Jang 6 and 11** ("Low block + middle punch") are two moves in one pose. The picture shows only the punch at the end.
- **Keumgang 17 and 18** (both "Large hinge") look the same. 10 and 11, 20 and 21, 27 and 28 differ only in the head.
- **Koryo 24 and 27** ("Opening block") look the same; they are the same move, done twice.
- **Jitae 34 and 35** (both "Right middle punch") differ only in the leg in front.
- **Jitae 30** ("Right side kick"): the foot stands upright, as in a front kick, and the kick is higher than in Jitae 33 ("Left side kick").
- **Koryo 44** ("Left target hammerfist"): the hands are low in front of the belt and hard to make out at 96 px.
- **Pyongwon 6 and 19** (rising elbow): the arm covers the face.
- **Small hinges on one leg** (Taebaek 27, Pyongwon 17, Jitae 29): the raised knee covers part of the belt; the pose on the other leg is clearer.
- **Sipjin 33 and 39** have the same name ("Small hinge"), but in 39 the hips are turned much farther.

#### Open

- The charts were printed to files with Chrome and with Safari’s engine. The Safari app, an iPhone, Firefox and a paper printer have not been tried.
- With the browser’s own print command many people will get the words, not the chart, if they have not scrolled through the page. That is on purpose: loading all pictures on every visit would cost each reader about 130 KB for a chart that few print.
- If the figure or its light changes, all 748 pictures have to be drawn again (about half a minute) and looked at.

### The first screen of a lesson

**The lesson is on the first screen.** On a phone each of the 23 lessons now opens with the way back, the name with its Hangul, one line (“WT · usually 1st dan black belt · 30 movements”) and the whole performer with “Play lesson” on her, without scrolling. Before, the picture began 742 to 994 px down the page at 390 × 664; now it begins at 191 px. Measured on all 23 lessons, the lower edge of the small Play button is at most at 529 px of 664 (390 px wide), 535 of 640 (360), 561 of 752 (430) and 540 of 568 (320). At 320 × 568 the instruction needs a short scroll. The badges, the button “Jump to the player” and the long text on top are gone. What the form means, the typical belt, the level, the organization and the number of movements stand once, under “About this form” below the list of poses. Both blocks come from `layout/lesson-top.html` and `layout/lesson-about.html` through `scripts/sync-layout.mjs`.

**Tips for beginners.** The sentence “Study the source-based sequence…” is gone. Below the camera buttons every lesson says the same: choose “Stop after each move” or “Repeat this move”, slow it down, look from behind; Study view is larger, and the text version has every move in words. It is written once, in `layout/lesson-player.html`.

**One number, one word.** “30 reference counts” is now “30 movements” in the lessons, the text versions, the comparison page and the share pictures (22 pictures drawn again). One sentence above the list of poses says why a lesson has more poses than movements; the script works it out from the numbers and leaves out the part about movements with several parts where there are none. Taegeuk 1 keeps both ways to count: 18 movements, or 20 if every technique is counted.
- WT: the 14 numbers equal the numbers of movements in the WT material already in the research notes (18, 18, 20, 20, 20, 19, 25, 27; 30, 27, 26, 21, 28, 28).
- ITF: the six numbers equal those of the ITF texts already in the research notes (19, 21, 24, 28, 38, 32).
- ATA: 18, 23 and 28, read on December 24, 2026 on ATA’s own form sheets: https://media.atamartialarts.com/media/11789/9th-grade-white-belt-form-songahm-1final.pdf, https://media.atamartialarts.com/media/11050/8th-grade-orange-belt-form-songahm-2final.pdf, https://media.atamartialarts.com/media/11049/7th-grade-yellow-belt-form-songahm-3final.pdf. The ready position has no number there.

**The order in the player.** Picture, time, Previous / Play / Next, name and instruction, then the step buttons, speed and practice, then effects, Study view and camera. The voice has its button on the picture, so it can be switched off before the first press on Play. The page has the same order in its source, so Tab follows what is seen (WCAG 2.2, 1.3.2 and 2.4.3); no style rule changes the order. After “Play lesson” at 390 × 664 the picture, the instruction and Pause are on the screen together, without moving the page. The box with the instruction keeps room for the longest of all 748 poses at every width, so no button moves while a lesson plays. The longer description moved to the end of the box (“More about this pose”).

**The picture stays in sight while the buttons under it are used.** The camera buttons are now below the picture, too far down for a phone to show both. So the picture stops below the header while the page moves past the player: with “Armwork”, “From behind”, the speed or the practice mode under the thumb, the performer is visible (69 to 315 px at 390 × 664; the same at 320 × 568 up to 1440 × 900). Tab and Shift+Tab stop below the picture, not behind it. Windows lower than 540 px, such as a phone held sideways, have no room for this: there the page goes back to the picture after a press on a camera button, as it does after choosing a pose in the list. In Safari before version 16 the upper corners of the box are square; nothing else differs.

**Study view.** The same order, with the picture first. Upright phone: the picture is as large as before (192 px at 390 × 664), and it no longer changes its height with the length of the text. Phone held sideways: nothing has to be scrolled at 844 × 390 any more (before: 12 px with the longest texts). The voice button stands beside “Effects on” there, at every size: on a small picture it lay over “Play lesson”. A window of 800 × 540 now has the picture beside the controls, 526 px high instead of 224. The picture keeps to the height of the window when the window is made smaller, when a tablet is turned, and while a lesson plays, also with letters at 200 %. Laptop and large screens keep the picture on the left with its full height; the floor pattern still opens beside it. In the lowest wide windows (1200 × 561) with the floor pattern open, the longest text still makes the right side scroll by 46 px (before: 126).

**Links to a pose.** `?pose=12#player` stops with the picture 16 px below the header, not at a row of buttons. “What Yul-Gok means” in the belt test plan leads to “About this form” (`#about-form`), and the heading stays below the header while the list of poses arrives above it. Whoever has scrolled or touched the page in the meantime is left where they are. This uses `js/lib/linked-place.js`, which is older than this release.

**Share this pose.** Where the browser has a share sheet, a button beside “Copy pose link” hands over the lesson, the move and the link. Elsewhere it is hidden. Closing the sheet says nothing; if sharing fails, the link is copied instead.

**Without JavaScript, without 3D, on a slow connection, with large letters.** Without JavaScript the link to the text version stands where the picture would be, on the first screen. If 3D fails, the message stands in the picture’s place and the controls work; the box grows with the message, so that all of it can be read with letters at 200 %, below the voice button. On a slow connection “Loading the 3D character…” holds the place. Layout shift: 0 to 0.0002 on a phone, 0.014 at 1280 × 720. With letters at 200 % nothing runs off the side; the picture then starts lower, and the voice button touches the top of the performer’s head. In Study view on an upright phone the controls then have to be scrolled.

**Height of the page** (px, before and now):

| Lesson | 320 × 568 | 360 × 640 | 390 × 664 | 430 × 752 |
|---|---|---|---|---|
| Koryo | 6304, 5981 | 5829, 5507 | 5688, 5377 | 5534, 5335 |
| Yul-Gok | 7024, 6643 | 6511, 6163 | 6311, 5910 | 6098, 5817 |
| Taegeuk 1 | 5867, 5839 | 5495, 5405 | 5383, 5234 | 5215, 5171 |
| Songahm 2 | 6135, 5783 | 5718, 5399 | 5577, 5223 | 5442, 5207 |
| Chon-Ji | 6613, 6233 | 6092, 5798 | 5926, 5526 | 5681, 5450 |

**Checked.** Five lessons at eight widths and in Study view at five sizes, before and after, every picture looked at; all 23 lessons measured on four phone sizes. After the review: Study view at ten window sizes for 13 seconds each, idle and playing (844 × 390 also with letters at 115 % and 200 %), and at four sizes changed while it was open; every pose of the longest lesson text (Taebaek) in Study view at ten sizes, where no button moves while the floor pattern is closed; the camera buttons at twelve sizes; the link to “About this form” at five; the message without 3D at four, at three of them also with letters at 200 %; 36 steps with Tab and 36 with Shift+Tab at four sizes and with letters at 200 %. New tests in `tests/lesson-first-screen.test.mjs`.

**Still open.** With the floor pattern open in the lowest wide windows (1200 × 561), the buttons below the text move by up to 46 px from pose to pose. At 320 × 568 the last row of camera buttons in Study view needs a short scroll (44 px). The measurements come from one browser engine that imitates phones. The share sheet, the first screen and Study view should be tried once on a real iPhone and a real Android phone. The footer is 1225 px of every page on a phone, and the list of poses 770; making those shorter would shorten the page the most.

### From every lesson to a person who performs the form

#### What changed

- **One line in 20 lessons.** Right below the player it says, for example: "See a person perform it: Koryo by the Kukkiwon, 1:06 (opens YouTube)". The link starts where the form starts. The line says what else is in the video, because YouTube shows a longer time. Where it was seen in that video, one sentence says what to watch for. It is a plain link: no player, no picture, and the lesson still asks no other host for anything. The box with "Save form" comes after the line, also for the keyboard and for a screen reader.
- **Three lessons without a line.** Songahm 1 to 3: no video from ATA itself was found. The lesson says nothing, and the gallery says that none was found.
- **A list in the video gallery, "Whole forms, performed by a person".** By style, with name, who performs, how long it takes, and the lesson. A link above the cards leads to it, and its heading stops below the page header. The seven cards stay as they were.
- **One source.** `data/form-videos.json` holds the addresses, times, titles, the date of the check and the differences. The lines and the list are written from it.
- **Search.** "koryo video", "taegeuk 3 video", "real speed" and "form videos" lead to the list. "watch taegeuk 3" shows the lesson first and then the list. "taegeuk 1 video" and "taegeuk 8 video" show the card about that form too. "ITF", "ATA" and "WT" still show first what these are: the headings in the list are no answers of their own.
- **For the owner.** `docs/form-videos.md` says how to replace a video that is gone, and what to look at.

#### How the videos were chosen

- WT: the Kukkiwon published a series in 2020 and 2021 with one video for each form. Each begins with the whole form at real speed and goes on with explanations. A newer series of 2025 teaches the Taegeuk forms. The one for Taegeuk 1 was looked through and has no whole performance. The description of the one for Taegeuk 8 says that the series is not a plain demonstration. The videos for Taegeuk 2 to 8 of that series were not looked through.
- ITF: the channel ITF HQ published all six patterns between December 2025 and January 2026. Each shows single parts first and then the whole pattern. There are several organizations named ITF. The lessons follow the booklets of ITF Deutschland.
- ATA: the channel that atamartialarts.com links to has weapon forms, but a search of it found no Songahm 1 to 3. Videos of single schools and instructors were left out.

#### What was checked, and how far

All 20 addresses answered on December 24, 2026 with the title and channel below. They play without signing in. Every performance was looked at from the first ready position to the last, in still pictures one or two seconds apart. The ITF kicks and last steps, and some places in Taebaek, Taegeuk 7 and Taegeuk 8, were looked at more closely. Order, directions, kicking leg and last move agree with the lessons as far as such pictures show. In Sipjin only one front kick was caught at its height (2:29, about head height), so its three kicks are the least certain. Small details of the hands cannot be judged that way. "None seen" is not a promise that there is no difference.

#### Where performer and lesson differ

- **Won-Hyo, Yul-Gok and Joong-Gun:** the front kicks that the lessons call low reach about belt height in the videos (Won-Hyo 1:13 and 1:17, Yul-Gok 1:25 and 1:29, Joong-Gun 2:03 and 2:07). A question for an instructor: how low is "low" here? The lessons were not changed.
- **Koryo:** the second of the two side kicks goes to about head height (1:00 and 1:05). The data of the lesson calls it "middle". The spoken words name no height. Also a question for an instructor.
- **Taebaek and Taegeuk 8:** some kicks go to about head height (Taebaek 1:21 and 1:41, Taegeuk 8 1:20). The lessons name no height for them.
- **The other WT forms:** the heights of the kicks were not compared one by one, and the table does not list them. Many go to head height or above it, for example in Taegeuk 1 at 1:49, Taegeuk 4 at 2:00 and Taegeuk 6 at 1:39. Those lessons name no height either.

#### All 23 forms

| Form | Video, channel, published | Whole form | Video length | Seen at | Differs from our lesson |
|---|---|---|---|---|---|
| Taegeuk Il Jang | [TAEGEUK 1JANG](https://www.youtube.com/watch?v=WhkjRruCBTo&t=87s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2021-03-15 | 1:27 to 2:04 (0:37) | 16:09 | ready 1:27, ready again 2:01, title card of the next part 2:06 | none seen |
| Taegeuk Yi Jang | [TAEGEUK 2JANG](https://www.youtube.com/watch?v=tGlrUplKHh8&t=72s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 1:12 to 1:54 (0:42) | 9:16 | ready 1:12, ready again from about 1:48, next card 1:56 | none seen |
| Taegeuk Sam Jang | [TAEGEUK 3JANG](https://www.youtube.com/watch?v=ksSqKt0UkWo&t=76s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 1:16 to 2:01 (0:45) | 13:55 | ready 1:16, ready again 1:57, next card 2:04 | none seen |
| Taegeuk Sa Jang | [TAEGEUK 4JANG](https://www.youtube.com/watch?v=Lt917gacJho&t=94s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 1:34 to 2:22 (0:48) | 13:30 | ready 1:34, small picture from the other side 2:01 to 2:04 and 2:10 to 2:15, ready again 2:17, next card 2:23 | none seen |
| Taegeuk Oh Jang | [TAEGEUK 5JANG](https://www.youtube.com/watch?v=VdqNEAHWCBM&t=78s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 1:18 to 2:07 (0:49) | 13:31 | ready 1:18, ready again 2:02, next card 2:08 | none seen |
| Taegeuk Yuk Jang | [TAEGEUK 6JANG](https://www.youtube.com/watch?v=jcBwWo4wN7c&t=59s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 0:59 to 1:56 (0:57) | 13:54 | ready 0:59, high turning kicks 1:15 and 1:34, ready again 1:50, next card 1:57 | none seen |
| Taegeuk Chil Jang | [TAEGEUK 7JANG](https://www.youtube.com/watch?v=6FUM1p6qqhQ&t=65s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2021-03-15 | 1:05 to 2:07 (1:02) | 22:42 | ready 1:05, hands rise slowly with the feet together 1:29 to 1:35, past the chin at 1:33, in front of the mouth at the end, ready again 2:03, next card 2:09 | none seen |
| Taegeuk Pal Jang | [TAEGEUK 8JANG](https://www.youtube.com/watch?v=Gr_Je2ZkgkI&t=71s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2021-03-15 | 1:11 to 2:17 (1:06) | 17:04 | ready 1:11, jump and front kick 1:20, slow pulling uppercuts 1:28 to 1:32 and 1:38 to 1:43, ready again 2:11, next card 2:18 | 1:20: The front kick goes to about head height. Our lesson names no height for it. |
| Koryo | [KORYO](https://www.youtube.com/watch?v=mGa60JDtWmg&t=52s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-11-02 | 0:52 to 1:58 (1:06) | 22:05 | ready with the title 0:52, first side kicks 1:00, slow circle of the hands 1:36 to 1:42, ready again 1:52, next part 1:59 | 1:00 and 1:05: The second side kick (movements 2 and 6) goes to about head height. The data of our lesson says middle. |
| Keumgang | [KEUMGANG](https://www.youtube.com/watch?v=CRGVSOmaQaY&t=76s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 1:16 to 2:57 (1:41) | 19:38 | title 1:16, ready 1:21, on one leg 1:35 to 1:42, 2:00 to 2:07, 2:12 to 2:19 and 2:38 to 2:45, ready again 2:51 to 2:57 | none seen |
| Taebaek | [TAEBAEK](https://www.youtube.com/watch?v=Q4dYdFRbE4U&t=57s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 0:57 to 1:53 (0:56) | 14:59 | ready 1:01, front kicks 1:05 and 1:09, side kicks 1:21 and 1:29, small picture from the other side 1:30 to 1:38, front kicks 1:41 and 1:45, ready again 1:49 | 1:21: The side kick goes to about head height. Our lesson names no height for it. 1:41: The front kick goes to about head height. Our lesson names no height for it. |
| Pyongwon | [PYEONGWON](https://www.youtube.com/watch?v=RB-7mBtvtZw&t=56s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-14 | 0:56 to 1:58 (1:02) | 25:04 | ready 1:01, hands rise 1:06, front and turning side kick 1:16, side kick 1:29, kicks 1:32 and 1:33, last side kick 1:45, ready again 1:52 | none seen |
| Sipjin | [SIPJIN](https://www.youtube.com/watch?v=hOZB0IESJ38&t=60s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-22 | 1:00 to 2:55 (1:55) | 29:45 | ready 1:06, overhead block 1:09, small picture from the other side 1:38 to 1:58 and 2:32 to 2:47, last part from 2:26, ready again 2:49 | none seen |
| Jitae | [JITAE](https://www.youtube.com/watch?v=nur2WsN7dQw&t=54s), KUKKIWON WORLD TAEKWONDO HEADQUARTERS, 2020-10-15 | 0:54 to 2:16 (1:22) | 18:25 | ready 0:58, front kicks 1:21 and 1:29, front kick 1:41, side kicks 1:53 and 1:56, last moves 2:03 to 2:11, ready again 2:12 | none seen |
| Chon-Ji | [Chon-Ji Tul (천지틀) - Performed by Master Pak Chung Song 박충성](https://www.youtube.com/watch?v=EZGF16nVOlU&t=16s), ITF HQ, 2025-12-04 | 0:16 to 0:48 (0:32) | 0:48 | single parts 0:09 to 0:14, whole pattern from 0:16, last punches 0:40 to 0:45, ready 0:46 | none seen |
| Dan-Gun | [Dan-Gun Tul (단군틀) - Performed by Ms. Pak Ryon Song 박련성](https://www.youtube.com/watch?v=HHgs7cAogCI&t=50s), ITF HQ, 2025-12-12 | 0:50 to 1:26 (0:36) | 1:26 | single parts 0:08 to 0:48, whole pattern from 0:50, four rising blocks 1:10 to 1:16, last punch 1:22, ready 1:25 | none seen |
| Do-San | [Do-San Tul (도산틀) - Performed by Ms. Kim Yu Sim 김유심](https://www.youtube.com/watch?v=azUlXylxVaY&t=51s), ITF HQ, 2025-12-19 | 0:51 to 1:33 (0:42) | 1:34 | single parts 0:07 to 0:50, whole pattern from 0:51, release turn 1:03, front kicks 1:15 and 1:20, knife-hand strikes 1:27 and 1:30, ready 1:33 | none seen |
| Won-Hyo | [Won-Hyo Tul (원효틀) - Performed by Ms. Kim Yu Sim 김유심](https://www.youtube.com/watch?v=oI53ksM_oIM&t=40s), ITF HQ, 2026-01-09 | 0:40 to 1:30 (0:50) | 1:30 | single parts 0:06 to 0:39, whole pattern from 0:40, side kicks 0:54 and 1:22, front kicks 1:13 and 1:17, guarding blocks 1:24 and 1:27, ready 1:29 | 1:13: The front kick (movement 20) reaches about belt height. Our lesson calls it low. 1:17: The front kick (movement 23) reaches about belt height. Our lesson calls it low. |
| Yul-Gok | [Yul-Gok Tul (률곡틀) - Performed by Ms. Pak Ji Hyang 박지향](https://www.youtube.com/watch?v=LFAtC4p75sk&t=73s), ITF HQ, 2026-01-16 | 1:13 to 2:09 (0:56) | 2:09 | single parts 0:07 to 1:12, whole pattern from 1:13, front kicks 1:25 and 1:29, side kicks 1:41 and 1:45, last blocks 2:02 and 2:04, ready 2:07 | 1:25: The front kick (movement 8) reaches about belt height. Our lesson calls it low. 1:29: The front kick (movement 12) reaches about belt height. Our lesson calls it low. |
| Joong-Gun | [Joon-Gun Tul (중근틀) - Performed by Ms. Pak Ryon Song 박련성](https://www.youtube.com/watch?v=htwX8pQDHvo&t=120s), ITF HQ, 2026-01-30 | 2:00 to 2:57 (0:57) | 2:57 | single parts 0:06 to 1:59, whole pattern from 2:00, front kicks 2:03 and 2:07, X-block 2:21, side kicks 2:33 and 2:37, U-shape blocks 2:51 and 2:53, ready 2:56 | 2:03: The front kick (movement 2) reaches about belt height. Our lesson calls it low. 2:07: The front kick (movement 5) reaches about belt height. Our lesson calls it low. |
| Songahm 1 | none | – | – | The channel “ATA Martial Arts”, which atamartialarts.com links to, has weapon forms but no Songahm 1 to 3. What else is on YouTube comes from single schools and instructors. | – |
| Songahm 2 | none | – | – | The channel “ATA Martial Arts”, which atamartialarts.com links to, has weapon forms but no Songahm 1 to 3. What else is on YouTube comes from single schools and instructors. | – |
| Songahm 3 | none | – | – | The channel “ATA Martial Arts”, which atamartialarts.com links to, has weapon forms but no Songahm 1 to 3. What else is on YouTube comes from single schools and instructors. | – |

#### Open

- The three Songahm forms need a video from ATA itself. The owner could ask ATA.
- A video can disappear without a test noticing it. The links should be opened now and then.
- The heights of the kicks in most WT videos are not compared one by one.
- An instructor should watch each video next to its lesson once. Nobody has done that yet.
- The planned title was "Every form, performed by a person". Three forms have no video, so the list says "Whole forms".

### First class page

**A new page, "Your first taekwondo class".** It is for two groups that had no page: a parent or adult who looks for a school, and someone whose first class is this week. The first box on the page has one card for each group with links to its parts. The headings are questions. The page works without JavaScript.

- **Choosing a school.** Ten questions: a trial class, the style, the teacher, the black belt certificate, child protection, all costs, the contract, class size and ages, sparring for beginners, the room. A yellow box says that TKDflow does not check or recommend schools. Schools and clubs appear only as sources, and the page says that a link is no recommendation.
- **Before the class and in the class.** What to wear, bring and leave at home, what the instructor should know, how a class usually goes, where to stand, how to call the instructor, what to do when something is not clear. Ten words, spelled as in the glossary, lead to the glossary and to the word practice.
- **Uniform and belt.** Four steps for the uniform and six drawn steps for the belt, with a seventh picture of the finished knot. The drawings are our own. One end is dark and one is light, so they stay clear in black and white. Left in a picture is always the reader's left, also in the picture of the back. Step 5 says to which side the dark end is folded: back to the side it came from in step 3. Folded to the other side, the same words would give a granny knot. A test works out from the crossings in the drawings that it is a square knot. Nobody has tied a real belt after the pictures yet.
- **Paper.** A button prints the page on two sheets, Letter and A4. The first sheet is nearly full on Letter. Letters are small there (8.3 points).
- **Ways to the page.** One link in Start here ("I'm a new student"), one in the belt test page (test day), the sitemap, a picture of its own for shared links, and the search. "How to tie a taekwondo belt", "what to wear", "how to choose a taekwondo school", "taekwondo cost" and "is my school legit" each show the right part first.
- **The search no longer says something untrue.** It had a fixed sentence, "TKDflow has no page about tying a belt". It hid every answer, so it was taken out. Two checks in the search tests expected the sentence; they now expect the new part of the page.

#### Checked

- Pictures at 320, 360, 390, 402 x 680, 768, 1024 and 1280 px, and sideways at 844 x 390 and 750 x 292; letters at 200 % at 320, 402 and 1280 px: no sideways scrolling, nothing cut off.
- Keyboard: every stop in the page visible, none behind the header. All seven jump links land below the header. The print button works by touch and by mouse. Page looked at without JavaScript.
- Both paper sizes looked at: two pages each. All this in Chrome only, not in Safari or Firefox.
- Thirteen tests of its own. More than twenty deliberate mistakes were made one after the other, among them a drawing of a granny knot; each made the matching test fail, and each was put back.

#### Open

- **Belt instructions from a federation were not found.** We searched for the Kukkiwon, World Taekwondo, USA Taekwondo, ITF and ATA. The steps come from the handbook of a group of schools and three more guides that make the same knot. The page says so. The task asked for two official or federation sources; these are not. Still open when the page went live: an instructor should tie a belt after the drawings.
- **No official video either.** The page links a SportsEdTV guide that has a video. The video itself was not watched.
- **Looking up a black belt.** The ITF that the page links has a public lookup by name or number and a list of its International Instructors. The page links both and says that they cover only this one ITF. We found no such page of the Kukkiwon or ATA. One school's blog says that the Kukkiwon has one. The page says only that we found none for these two.
- **One cost has a number:** USA Taekwondo membership, $60. It can change. School prices are left out.
- **Not used because the page did not open:** the attorneys general of Maryland, New Hampshire and Ohio. The Federal Trade Commission's guide on joining a gym exists only as an old archive copy; a consumer alert of 2025 is linked instead.

#### Facts, sources and what they say

All read on December 24, 2026. The last column is a short summary in our words.

| On the page | Source | What it says |
|---|---|---|
| Compare with at least two others, ask for a free pass, no hurry | [New York Attorney General](https://ag.ny.gov/resources/individuals/consumer-issues/health-clubs-gyms) | Visit or call at least two other clubs; ask for free passes; do not give in to pressure |
| New York's law covers martial arts lessons; three days to cancel | same page | The act names martial arts; cancel within three days of signing |
| Ask about length, canceling, money back | [Washington Attorney General](https://www.atg.wa.gov/health-clubs) | Read the contract; understand cancellation, refunds and duration |
| A contract may go on until you cancel | [Federal Trade Commission, August 22, 2025](https://www.consumer.ftc.gov/consumer-alerts/2025/08/la-fitness-made-it-difficult-people-cancel-gym-memberships-ftc-says) | Check the terms; automatic renewal goes on until canceled |
| Find your state's attorney general | [USA.gov](https://www.usa.gov/state-attorney-general) | List for each state |
| Kukkiwon app with QR code since May 2026; use outside Korea is planned | [Kukkiwon news, in Korean](https://kukkiwon.or.kr/base/board/read?boardManagementNo=6&boardNo=3958) | App opens May 14; certificates can be shown by QR code; use abroad is to follow |
| Who may test in ITF, ask to see proof | [ITF](https://www.itf-administration.com/constitution/) | 4th degree or above and a passed instructor course; ask to see the qualifications |
| Look up a member or certificate by name or number; no login | [ITF certificate lookup](https://www.itf-administration.com/members/search.asp) | Fields for first and last name, status card, certificate and member number; a note with the result says that members of an expired organization do not show |
| List of International Instructors | [ITF](https://www.itf-administration.com/members/iic/) | 181 names on that day, with a search |
| ATA licenses schools and certifies instructors | [ATA](https://atamartialarts.com/about/about-ata) | Independently owned, licensed schools; instructors finish a certification |
| ATA program for ages 7 to 12 | [ATA Martial Arts Kids](https://atamartialarts.com/programs/ata-martial-arts-kids/) | Made for children from 7 through 12 |
| Background check every two years, SafeSport training every year | [USA Taekwondo](https://www.usatkd.org/usatkd-safest-place-to-play) | For adult members, among them coaches, instructors and club owners |
| One adult with one child: others can see and step in; private lessons: parents may watch and agree in writing | [USA Taekwondo rules of 2025](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/bltc98bdd1b8b552e18/677bf96ce7ac4f4df70e4411/2025_USA_Taekwondo_MAAPP_1_1_25.pdf), pages 14 and 18 | Observable and interruptible; written consent each year; parents must be allowed to observe |
| AAU checks adults; one-to-one open to view; parents encouraged to come; tell police and AAU | [AAU policy](https://image.aausports.org/pdf/AthleteProtectionandAbusePreventionPolicy.pdf), pages 7 and 20 | Background check for adult membership; observable and interruptible; same-day report to police and AAU office |
| 911, local authorities first, phone number, without a name, no authority over AAU | [U.S. Center for SafeSport](https://uscenterforsafesport.org/report-a-concern/) | Says each of these |
| $60 for one year, for people who compete | [USA Taekwondo membership](https://www.usatkd.org/usatkd-athlete-membership) | Individual membership; for local to national competition |
| Beginners first without contact; clean mats; no gear shown to prevent concussions | [American Academy of Pediatrics](https://www.healthychildren.org/English/healthy-living/sports/Pages/Martial-Arts.aspx), May 16, 2025 | Says each of these |
| Loose workout clothes, no shoes or jewelry, short nails, come early, lines by rank, bowing, Sir or Ma'am, one layer at the back | [Blue Wave handbook](https://bluewavetkd.com/wp-content/uploads/2024/06/bwhandbook0807.pdf), 2007, pages 3, 4, 12 to 18 | Says each of these for its own schools |
| T-shirt and sweatpants | [University of Vermont club](https://blog.uvm.edu/tkd/) | Comfortable athletic clothes |
| Tell about an injury before class; hair tied back | [Stanford club rules](https://web.stanford.edu/group/Taekwondo/documents/TKDRules.html) | Tell the instructor before class; short nails, no jewelry |
| Bow at the door and to partners; wait to ask; ask when late | [Chicago](https://taekwondo.uchicago.edu/etiquette.html), [Oxford](https://users.ox.ac.uk/~outkd/Rules_and_Etiquette.html) | Says these for their own clubs |
| A warm-up of 25 minutes | [University of Illinois club](https://publish.illinois.edu/tkd-illinois/new-student-information/) | A typical class starts with 25 minutes of warm-ups |
| Jacket outside the pants | [AAU handbook](https://drive.google.com/file/d/1POLryUPZUwdIX03Texak8eYgY9vKfxx2/view?usp=sharing), Article IV, page 5 | The top may not be tucked in |
| Belt, six steps | Blue Wave handbook, page 15; [a WT school](https://www.jhc-tkd.com/education-center/how-to-properly-tie-a-belt); [an ITF school](https://icenitaekwondo.co.uk/how-to-tie-your-belt/); [SportsEdTV](https://sportsedtv.com/blog/taekwondo-how-to-tie-your-belt) | Middle in front, cross, under all layers and up, fold down over the other end, through the loop. The ITF school crosses the belt at the back; the page says that this exists |

**General advice, marked as such on the page:** water and medicine, asking how a teacher learned to teach, first aid, patches, what to say when you do not want to spar, trying again when the knot is crooked, bowing and religion, the order of pants, jacket and belt.

### A white belt finds the first form

- **The first form of a style is a fact in the data.** `data/forms.json` has a field `first` on Taegeuk 1, Chon-Ji and Songahm 1: the title ("First WT form"), the belts it is shown under, the words for the reader and the sources. The belt of each form is unchanged: Taegeuk 1 stays yellow. The library card, the belt line of the lesson, the text version, the list without JavaScript and the site search all read this one field ("First WT form · usually learned as a white or yellow belt").
  Sources: Kukkiwon's page on Taegeuk 1 (the first poomsae to practice); the grading rules of the Danish federation, 2012, page 5 (Taegeuk 1 is asked for on the test for yellow belt, so white belts learn it); USA Taekwondo's rules for 2027, Article 8 (yellow belts show Taegeuk 1 or 2); the ITF chapter on patterns and the New Zealand syllabus sheets (Chon-Ji at the 9th gup); ATA's form sheet (Songahm 1, white belt).
- **Searches and the filter.** "white belt", "first form" and "10th gup" show the first form of all three styles; "beginner" shows them first and then the other beginner forms. With a style chosen, its own first form comes. The filter White shows Taegeuk 1 too, so no style has a 0 there. One line says why Taegeuk 1 is under two colors. For the 10th gup the note stays that ITF white belts learn single exercises first. "white belt kick" and "koryo white belt" do not bring the first forms of other styles. The count says what leads the results that are shown: the first form of each style, or only "the first WT form" when one style is chosen or the other first forms do not match. "White belt taegeuk 1" shows the form without also asking "Did you mean Taegeuk Il Jang?". The comparison of two forms gives "White or Yellow Belt" for Taegeuk 1, like the library.
- **Home page.** The first button says "Start with the first WT form: Taegeuk 1", because it is not the first form in ITF or ATA schools. Right under it are three links, one for each style, and then the button to the library. The text above is shorter, so that the button is on the first screen of a phone of 320 by 568.
- **Coming back.** With a place saved in this browser the same button says "Continue Won-Hyo, movement 7". The browser keeps the number of a pose, so a small script (`js/home-early.js`) knows for each lesson which pose belongs to which movement; `scripts/sync-layout.mjs` writes that table into the page. It runs before the page is drawn. After the last pose it says "Practice Chon-Ji again". When somebody is signed in, the button stays the one for a stranger, because those places are in the account and what is in the browser can be another person's. "Continue learning" further down leaves that form out, and its cards have their room before they arrive.
- **Start here**, step 1, names the three first forms as links and says how to tell the style: the official ITF uniform has the ITF emblem on the chest, the official ATA uniform an ATA patch (a white belt's may not have it yet, so the page says to look at a higher belt's uniform; the rules ask for the patch on every white uniform in competition except a white belt's), and a black belt certificate from the Kukkiwon belongs to the WT style. Sources: ITF approved clothing (2015), page 3; ATA tournament rules 2026–2027; Kukkiwon's page on the promotion test.
- **"Plan your study"** is now "Save your place, make a plan". It says what My learning keeps and leads to the belt test plan, which has steps to check off for any form. The plan has one more sentence: without a test, steps 2 and 3 work for any form.
- **Words.** A new group, "The eight Taegeuk forms": Taegeuk, Jang and the eight names, each with its number, how to say it and what its sign stands for. The number words Il to Pal now say how they sound too. The practice page offers the group by itself. Kukkiwon writes the names with a figure (태극 4장); the practice shows that spelling only with the answer, because the figure would tell which answer is right. The sign of Taegeuk 1 has both spellings, Keon (Kukkiwon) and Geon (our lesson). Sources: Kukkiwon's page on each form; the two dictionaries of the National Institute of Korean Language for Taegeuk and Jang.
- **The line about saving in the library** appears with the first saved form and goes with the last. Warnings are always shown. The card under the finger does not move when the line comes or goes.

#### Checked

- Home at 320, 360, 390, 402, 768, 1024, 1280 and 1440 px and at 844×390 and 750×292: for a stranger, with one place, with three places, and with storage refused. No sideways scroll. Layout shift 0 on phones and at most 0.0008 on wide windows; with three places it was 0.06 before on a tablet and at 1440 px. In every frame the button had only its final words.
- Letters at 200 % on the home page at 390 px: nothing cut, no sideways scroll.
- Saving in the library with a real press at 390 and 1280 px: the card stays in place.
- The path of the child with real presses at 390 px: the button on the home page, then "Play lesson". Two presses, then the figure moves. Back on the home page the button says "Continue Taegeuk 1, movement 1".

- After the review: the first screen again at 320, 360, 390, 402, 768, 1280, 844×390 and 750×292. At 360×640 and 390×664 the button and all three style links are on the first screen. No sideways scroll; layout shift 0 at 320, 390, 768 and 1280 px, for a stranger and with three places.

#### Open

- On a phone of 320 by 568 the three style links begin just below the first screen, and on a phone held sideways the button does too. The button names its style, so nobody is told a wrong first form.
- Somebody who is signed in and comes back still gets the button for a stranger; "Continue learning" further down has the forms. The places are in the account and arrive after the page is drawn. A line with the last form would need reserved room and a check with a real account.
- The belt of Taegeuk 1 in the data (yellow), and the title of its page, which still says it is for yellow belts, are for the owner.
- No solid source was found that Kibon forms are a first form in WT schools, so they are not named. Palgwe 1 is named as another beginning; it is not in the library.
- No official source was read for a mark on the uniform of WT schools. Only the certificate is named.
- How to say the Korean words is our own spelling for English readers. A Korean speaker should read it.

### ITF words and ITF theory

#### What changed and why

- **The word list has ITF words now.** An ITF student could learn WT words without noticing: “walking stance” gave only Ap-seogi, the short WT step. The list now has 193 words, with the names of the eight Taegeuk forms: 62 only for WT / Kukkiwon, 74 only for ITF, and 57 that both have. A word of both stands in the data once. Each entry says “WT”, “ITF” or “WT and ITF”.
- **The reader chooses the style.** In the word list the choice is Both, WT / Kukkiwon or ITF. With ITF chosen, a word of both shows its ITF spelling, and the WT name stands in a line below. The choice is in the address (`?org=itf`) and is remembered in the browser. A link never changes what is remembered. About tells what is kept.
- **Words that ITF lists have too are not marked as WT's alone.** These have an ITF side now: the second set of numbers (Il, I, Sam), the match words Chong, Hong and Kamjom, Naeryo Makgi, Ollyo Makgi, An Makgi, Bakat Makgi and Yop Jirugi. Four of these blocks have the same name in both styles but are used for another block. Their entries say so and lead to the ITF word for the block that a WT student means.
- **With a style chosen, its own names count first in the search.** With ITF, “low block” gives Najunde Makgi alone, not the wedging block, which only WT lessons call a kind of low block. If no word has that name in the chosen style, the other style's name still helps: “axe kick” leads to Naeryo Chagi.
- **Back brings the style back** that was shown before a link opened both styles, also when the style was only remembered and not in the address.
- **The word list and the practice pass the style on to each other**, also when it came from a link and the browser remembers the other one.
- **The introduction of the word list is shorter.** Where the spellings come from stands with the sources. On a phone 390 px wide the first word starts at 1448 px. It was 1576 px with the long introduction, and 1157 px before there was a choice of style.
- **Nothing seems to be missing.** A search in one style says when the other style has more words, with a button that shows both. A link to a word of the other style opens it and shows both styles.
- **The practice asks for the style first.** Until it is chosen there are no words. The line under the title says whose words they are. Wrong answers come only from the same style. Old links with only a group still work: a group that one style has opens that style; for other groups it is the style chosen last, or WT.
- **The list of words not known** shows only the words of the chosen style. Clearing it leaves the words of the other style.
- **Same English name, different word.** Both entries say so and lead to each other: walking stance, low block, high block, outside block, L-stance and back stance, knifehand block, crescent kick and others. A test finds every pair with the same name. No WT entry uses “fixed stance”, so that entry only explains the ITF stance.
- **“L-stance” finds the back stance** (Dwitgubi, then Niunja Sogi). A single letter before another word now counts as a word.
- **ATA:** one sentence on both pages says that we found no list open to everyone, and that students get theirs from their school.
- **Theory** is on the belt test page under “Tests in ITF schools”, because a student who prepares for a test looks there. It names the five tenets and says in our own words what the student oath promises, with a link to the official text. The oath is not copied. The belt colors were there already and have a heading of their own now. The tenets, with their Korean names and what each asks for, are a group of the word list, so that they can be practiced.
- **The belt test plan** has a step for ITF (counting, commands, tenets, stances, blocks, and a link to all groups) that says what our list does not have. The step for ATA is separate. With one more step the plan did not fit on one Letter page, so its paper margin is 12 mm instead of 14 mm.
- **The search** finds all the words that found nothing before, and “itf theory”, “itf terminology”, “jumbi”, “charyot”, “kyong-ye”, “gunnun”, “niunja” and “green belt meaning”. A result says when a word is only WT’s or only ITF’s, or how ITF spells it. “Obverse punch”, “inner forearm block” and “ready stance” lead to ITF words too.
- The six ITF lessons have no link to the practice, so nothing was changed there.

#### Sources

The spelling is that of the ITF Germany booklets where they have the word in the same form; five words show another common spelling too. For the stances the booklets write “So” (Gunnun So); we use “Sogi”, as the other lists do, and the search knows both. Each word stands in lists of at least two organizations, and each entry links to the page:

- the word index of the Condensed Encyclopedia (1999), printed in a thesis of 2025 on the website of one International Taekwon-Do Federation
- the test sheets, the handbook sample and two essays of International Taekwon-Do New Zealand
- the word list of the Czech Taekwon-Do ITF federation (January 2019), with Korean letters
- the technique names of the ITF association of Japan, with Korean letters
- two booklets of ITF Germany, the ITF protocol, and the grading syllabus of the Oxford University club

The Czech page numbers are those of the 2019 file. Its Korean letters could not be read by machine, so they were read in the edition of 2011 and in the Japanese list. The two editions differ for the punch (지르기 and 찌르기); we use 찌르기, as the 2019 and the Japanese lists do. The numbers of the second set and the word Hong are not in the word index itself. The thesis that prints the index names them on page 5 as words in use, and the Czech list has them with their Korean letters. For ten names no list prints the whole name in Korean letters. They were put together from printed parts and are marked in the table.

#### Left out, and why

- Kyokpa (breaking): not in the ITF index.
- Ap Chagi, Yop Chagi and Dwit Chagi: only the Czech list has them, as short names for the snap kick and the piercing kicks. Our entries for the WT kicks lead to the full ITF names.
- Hechyo (break, in a match) and other words for matches, except Chong, Hong and Kamjom.
- Junbi Jase (ready posture) and Ppaegi (releasing): only one ITF list has each.
- Jungshin, words for moving and dodging, flying kicks, vital spots, and techniques after Joong-Gun: too much for color belts at the start. The plan says that we have few words for matches and none for higher grades.
- “Nopunde Makgi” (high block) has no entry of its own. It is explained under Nopunde.

#### What was checked

- Tests: a new file with 18 tests, and the tests of the neighbors. Each repair was undone once, and a test failed each time.
- Back and Forward after a link to the other style, with real presses on a phone size: the style, the count and the place on the page come back.
- Tests changed on purpose: the group size of 5 to 15 words, and “no word twice”, count for each style now; the search lists of the glossary test run with WT chosen; the practice tests open with WT; the belt test plan expects a step for each style. The test of the introduction looks for the origin of the spellings in the sources. The test of an old link to a group that only WT has uses the group of strikes, because the second group of blocks has ITF words now. The stand-in for the browser in the tests keeps the state of a step in the history.
- In the browser: 320, 360, 390, 402 by 680, 750 by 292, 768, 844 by 390, 1024 and 1280 px, with no sideways scrolling. Letters at 200 percent at 320 and 390 px. Keyboard, names for screen readers, storage refused, and without JavaScript.
- On paper the plan is one page on Letter and A4, with and without a chosen form. The practice prints as the form on the screen; it has no sheet of its own.

#### Open

- An instructor of an ITF school should read the short explanations, above all those of the stances and the tenets.
- A word of both styles is one word in the list of words not known: someone who missed Charyot sees Cha-ryeot under WT too.
- There is still no ATA list.
- The word list page is larger: about 26 KB instead of 14 KB when sent compressed.

#### All ITF words

| Word | Korean letters | Meaning | Korean letters from | Sources |
| --- | --- | --- | --- | --- |
| **Counting to ten** | | | | |
| Hana | 하나 | One | the same as the WT word, printed | ITF word index, p. 15; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Dool | 둘 | Two | the same as the WT word, printed | ITF word index, p. 11; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Set | 셋 | Three | the same as the WT word, printed | ITF word index, p. 22; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Net | 넷 | Four | the same as the WT word, printed | ITF word index, p. 19; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Dasot | 다섯 | Five | the same as the WT word, printed | ITF word index, p. 11; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Yosot | 여섯 | Six | the same as the WT word, printed | ITF word index, p. 27; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Ilgop | 일곱 | Seven | the same as the WT word, printed | ITF word index, p. 15; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Yodul | 여덟 | Eight | the same as the WT word, printed | ITF word index, p. 27; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Ahop | 아홉 | Nine | the same as the WT word, printed | ITF word index, p. 8; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Yol | 열 | Ten | the same as the WT word, printed | ITF New Zealand handbook, p. 25; Czech ITF list, p. 13; Oxford ITF-style club |
| **Numbers in names** | | | | |
| Il | 일 | One | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| I | 이 | Two | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Sam | 삼 | Three | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Sa | 사 | Four | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Oh | 오 | Five | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Yuk | 육 | Six | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Chil | 칠 | Seven | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Pal | 팔 | Eight | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Ku | 구 | Nine | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| Sip | 십 | Ten | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 13 |
| **Commands in class and in a match** | | | | |
| Charyot | 차렷 | Attention | the same as the WT word, printed | ITF word index, p. 10; ITF New Zealand handbook, p. 25; Czech ITF list, p. 12 |
| Kyong Ye | 경례 | Bow | the same as the WT word, printed | ITF word index, p. 17; ITF New Zealand handbook, p. 25; Czech ITF list, p. 12 |
| Junbi | 준비 | Ready | the same as the WT word, printed | ITF word index, p. 16; ITF New Zealand handbook, p. 25; Czech ITF list, p. 12 |
| Si Jak | 시작 | Start | the same as the WT word, printed | ITF word index, p. 22; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Baro | 바로 | Return | the same as the WT word, printed | ITF New Zealand handbook, p. 25; ITF word index, p. 10; Czech ITF list, p. 12; Oxford ITF-style club |
| Swiyo | 쉬어 | At ease | the same as the WT word, printed | ITF word index, p. 23; ITF New Zealand handbook, p. 25; Czech ITF list, p. 13 |
| Kesok | 계속 | Continue | the same as the WT word, printed | ITF word index, p. 17; Czech ITF list, p. 12 |
| Guman | 그만 | Stop | the same as the WT word, printed | ITF word index, p. 13; ITF New Zealand handbook, p. 25; Czech ITF list, p. 12 |
| Chong | 청 | Blue | the same as the WT word, printed | ITF word index, p. 10; Czech ITF list, p. 14 |
| Hong | 홍 | Red | the same as the WT word, printed | ITF word index, p. 5; Czech ITF list, p. 14 |
| Kamjom | 감점 | Minus point | the same as the WT word, printed | ITF word index, p. 17; Czech ITF list, p. 14; Oxford ITF-style club |
| Hae San | 해산 | Dismiss | printed in the lists | ITF word index, p. 15; ITF New Zealand handbook, p. 25; Czech ITF list, p. 12 |
| **People and things in the dojang** | | | | |
| Do Jang | 도장 | Training hall | the same as the WT word, printed | ITF word index, p. 11; Czech ITF list, p. 14 |
| Do Bok | 도복 | Uniform | the same as the WT word, printed | ITF word index, p. 11; Czech ITF list, p. 14 |
| Ti | 띠 | Belt | the same as the WT word, printed | ITF word index, p. 24; Czech ITF list, p. 14 |
| Sabum | 사범 | Instructor | the same as the WT word, printed | ITF word index, p. 22; ITF New Zealand handbook, p. 5; Czech ITF list, p. 10 |
| Kihap | 기합 | Yell | the same as the WT word, printed | ITF New Zealand handbook, p. 25; Czech ITF list, p. 10 |
| Gup | 급 | Color belt grade | the same as the WT word, printed | ITF word index, p. 14; ITF New Zealand test sheets, p. 1; Czech ITF list, p. 10 |
| Dan | 단 | Black belt grade | the same as the WT word, printed | ITF word index, p. 11; ITF New Zealand handbook, p. 5; Czech ITF list, p. 11 |
| **What you train** | | | | |
| Sogi | 서기 | Stance | the same as the WT word, printed | ITF word index, p. 22; ITF New Zealand handbook, p. 26; Czech ITF list, p. 17 |
| Makgi | 막기 | Blocking | the same as the WT word, printed | ITF word index, p. 18; Czech ITF list, p. 17 |
| Jirugi | 찌르기 | Punching | printed in the lists (another word than in WT) | ITF word index, p. 16; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 17 |
| Chagi | 차기 | Kicking | the same as the WT word, printed | ITF word index, p. 10; Czech ITF list, p. 17 |
| Tul | 틀 | Pattern | printed in the lists | ITF word index, p. 24; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 11; Oxford ITF-style club |
| Matsogi | 맞서기 | Sparring | printed in the lists | ITF word index, p. 18; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 10 |
| Taerigi | 때리기 | Strike | printed in the lists | ITF word index, p. 24; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 17 |
| Tulgi | 뚫기 | Thrust | printed in the lists | ITF word index, p. 24; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 17 |
| **Stances** | | | | |
| Moa Sogi | 모아서기 | Close stance | the same as the WT word, printed | ITF word index, p. 18; ITF New Zealand test sheets, p. 5; ITF New Zealand on stances, p. 26; Czech ITF list, p. 20 |
| Narani Sogi | 나란히서기 | Parallel stance | the same as the WT word, printed | ITF word index, p. 19; ITF New Zealand test sheets, p. 9; ITF New Zealand on stances, p. 28; Czech ITF list, p. 20 |
| Charyot Sogi | 차렷서기 | Attention stance | printed in the lists | ITF word index, p. 10; ITF New Zealand test sheets, p. 9; ITF New Zealand handbook, p. 26; Czech ITF list, p. 20 |
| Junbi Sogi | 준비서기 | Ready stance | printed in the lists | ITF word index, p. 16; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 20 |
| Gunnun Sogi | 걷는서기 | Walking stance | printed in the lists | ITF word index, p. 13; ITF New Zealand test sheets, p. 9; ITF New Zealand on stances, p. 4; Czech ITF list, p. 20 |
| Niunja Sogi | ㄴ자서기 | L-stance | printed in the lists | ITF word index, p. 19; ITF New Zealand test sheets, p. 8; ITF New Zealand on stances, p. 6; Czech ITF list, p. 20; Oxford ITF-style club |
| Annun Sogi | 앉는서기 | Sitting stance | printed in the lists | ITF word index, p. 8; ITF New Zealand test sheets, p. 8; ITF New Zealand on stances, p. 10; Czech ITF list, p. 19 |
| Guburyo Sogi | 구부려서기 | Bending stance | printed in the lists | ITF word index, p. 13; ITF New Zealand test sheets, p. 5; ITF New Zealand on stances, p. 18; Czech ITF list, p. 20 |
| Gojung Sogi | 고정서기 | Fixed stance | printed in the lists | ITF word index, p. 13; ITF New Zealand test sheets, p. 5; ITF New Zealand on stances, p. 8; Czech ITF list, p. 20; Oxford ITF-style club |
| Kyocha Sogi | 교차서기 | X-stance | printed in the lists | ITF word index, p. 17; ITF New Zealand test sheets, p. 4; ITF New Zealand on stances, p. 12; Czech ITF list, p. 20 |
| Nachuo Sogi | 낮춰서기 | Low stance | printed in the lists | ITF word index, p. 19; ITF New Zealand test sheets, p. 3; ITF New Zealand on stances, p. 24; Czech ITF list, p. 20 |
| Dwitbal Sogi | 뒷발서기 | Rear foot stance | printed in the lists | ITF word index, p. 12; ITF New Zealand test sheets, p. 3; ITF New Zealand on stances, p. 22; Czech ITF list, p. 22 |
| Soojik Sogi | 수직서기 | Vertical stance | printed in the lists | ITF word index, p. 23; ITF New Zealand test sheets, p. 1; ITF New Zealand on stances, p. 20; Czech ITF list, p. 21 |
| **Blocks** | | | | |
| Naeryo Makgi | 내려막기 | Downward block | the same as the WT word, printed | ITF word index, p. 19; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 20 |
| An Makgi | 안막기 | Inside block | the same as the WT word, printed | ITF word index, p. 8; Czech ITF list, p. 17; Oxford ITF-style club |
| Bakat Makgi | 바깥막기 | Outside block | the same as the WT word, printed | ITF word index, p. 9; Czech ITF list, p. 17; Oxford ITF-style club |
| Ollyo Makgi | 올려막기 | Upward block | the same as the WT word, printed | ITF word index, p. 21; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 20 |
| Hechyo Makgi | 헤쳐막기 | Wedging block | the same as the WT word, printed | ITF New Zealand test sheets, p. 6; Czech ITF list, p. 20; Oxford ITF-style club |
| Najunde Makgi | 낮은데 막기 | Low block | put together from printed parts | ITF word index, p. 19; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 15 |
| Chukyo Makgi (also Chookyo Makgi) | 추켜막기 | Rising block | printed in the lists | ITF Germany, Dan-Gun booklet; ITF word index, p. 10; ITF New Zealand test sheets, p. 7; Czech ITF list, p. 20 |
| Yop Makgi | 옆막기 | Side block | printed in the lists | ITF word index, p. 27; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 20 |
| Daebi Makgi | 대비막기 | Guarding block | printed in the lists | ITF word index, p. 11; ITF New Zealand test sheets, p. 7; Czech ITF list, p. 21 |
| Golcho Makgi | 걸쳐막기 | Hooking block | printed in the lists | ITF word index, p. 13; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 20; Oxford ITF-style club |
| Nullo Makgi (also Noollo Makgi) | 눌러막기 | Pressing block | printed in the lists | ITF Germany, Joong-Gun booklet; ITF word index, p. 20; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 20 |
| **More blocks in the forms** | | | | |
| Sang Palmok Makgi | 쌍팔목 막기 | Twin forearm block | put together from printed parts | ITF word index, p. 22; ITF New Zealand test sheets, p. 7; Czech ITF list, p. 19 |
| Sang Sonkal Makgi | 쌍손칼 막기 | Twin knife-hand block | put together from printed parts | ITF word index, p. 22; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 19; Oxford ITF-style club |
| Doo Palmok Makgi | 두팔목 막기 | Double forearm block | put together from printed parts | ITF word index, p. 11; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 19; Oxford ITF-style club |
| Dollimyo Makgi | 돌리며막기 | Circular block | printed in the lists | ITF word index, p. 11; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 21 |
| Digutja Makgi | ㄷ자막기 | U-shape block | printed in the lists | ITF word index, p. 11; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 21 |
| **Punches, strikes and the hand** | | | | |
| Joomuk | 주먹 | Fist | the same as the WT word, printed | ITF word index, p. 16; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 18 |
| Dung Joomuk | 등주먹 | Back fist | the same as the WT word, printed | ITF word index, p. 11; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 18 |
| Palkup | 팔굽 | Elbow | the same as the WT word, printed | ITF word index, p. 21; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 18 |
| Yop Jirugi | 옆찌르기 | Side punch | printed in the lists (another word than in WT) | ITF word index, p. 27; Czech ITF list, p. 20 |
| Baro Jirugi | 바로 찌르기 | Obverse punch | put together from printed parts | ITF word index, p. 13; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 15; Oxford ITF-style club |
| Bandae Jirugi | 반대 찌르기 | Reverse punch | put together from printed parts | ITF word index, p. 13; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 15; Oxford ITF-style club |
| Sewo Jirugi | 세워찌르기 | Vertical punch | printed in the lists | ITF word index, p. 22; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 21 |
| Dwijibo Jirugi | 뒤집어찌르기 | Upset punch | printed in the lists | ITF word index, p. 12; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 21 |
| Kiokja Jirugi (also Giokja Jirugi) | ㄱ자찌르기 | Angle punch | printed in the lists | ITF Germany, Joong-Gun booklet; ITF word index, p. 13; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 20 |
| Sonkal Taerigi | 손칼 때리기 | Knife-hand strike | put together from printed parts | ITF New Zealand test sheets, p. 7; ITF word index, p. 20; Czech ITF list, p. 21 |
| Ap Palkup Taerigi | 앞팔굽 때리기 | Front elbow strike | put together from printed parts | ITF word index, p. 9; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 18; Oxford ITF-style club |
| Wi Palkup Taerigi | 윗팔굽 때리기 | Upper elbow strike | put together from printed parts | ITF word index, p. 26; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 19; Oxford ITF-style club |
| Sun Sonkut Tulgi | 선손끝 뚫기 | Straight fingertip thrust | put together from printed parts | ITF New Zealand test sheets, p. 6; Czech ITF list, p. 19; Oxford ITF-style club |
| **Parts you block, strike and kick with** | | | | |
| Ap Joomuk | 앞주먹 | Forefist | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 18; Oxford ITF-style club |
| Sonkal | 손칼 | Knife-hand | printed in the lists | ITF word index, p. 23; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 18; Oxford ITF-style club |
| Sonkal Dung | 손칼등 | Reverse knife-hand | printed in the lists | ITF word index, p. 23; ITF New Zealand test sheets, p. 7; Czech ITF list, p. 18; Oxford ITF-style club |
| Sonbadak | 손바닥 | Palm | printed in the lists | ITF New Zealand test sheets, p. 5; Czech ITF list, p. 18; Oxford ITF-style club |
| Sun Sonkut | 선손끝 | Straight fingertip | printed in the lists | ITF word index, p. 23; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 19 |
| Palmok | 팔목 | Forearm | printed in the lists | ITF word index, p. 21; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 12 |
| An Palmok | 안팔목 | Inner forearm | printed in the lists | ITF word index, p. 8; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 18; Oxford ITF-style club |
| Bakat Palmok (also Pakat Palmok) | 바깥팔목 | Outer forearm | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 18; Oxford ITF-style club |
| Ap Kumchi | 앞꿈치 | Ball of the foot | printed in the lists | ITF word index, p. 9; Czech ITF list, p. 18; Oxford ITF-style club |
| Balkal | 발칼 | Footsword | printed in the lists | ITF word index, p. 9; Czech ITF list, p. 18; Oxford ITF-style club |
| Dwichook | 뒷축 | Back heel | printed in the lists | ITF word index, p. 12; Czech ITF list, p. 18 |
| Moorup | 무릎 | Knee | printed in the lists | ITF word index, p. 18; Czech ITF list, p. 18 |
| **Kicks** | | | | |
| Dollyo Chagi | 돌려차기 | Turning kick | the same as the WT word, printed | ITF word index, p. 11; ITF New Zealand test sheets, p. 8; Czech ITF list, p. 21 |
| Naeryo Chagi | 내려차기 | Downward kick | the same as the WT word, printed | ITF word index, p. 19; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 20 |
| Apcha Olligi | 앞차올리기 | Front rising kick | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 19; Oxford ITF-style club |
| Apcha Busigi | 앞차부시기 | Front snap kick | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 19; Oxford ITF-style club |
| Yopcha Olligi | 옆차올리기 | Side rising kick | printed in the lists | ITF word index, p. 27; ITF New Zealand test sheets, p. 8; Czech ITF list, p. 20 |
| Yopcha Jirugi | 옆차찌르기 | Side piercing kick | printed in the lists | ITF word index, p. 27; ITF New Zealand test sheets, p. 7; Czech ITF list, p. 20; Oxford ITF-style club |
| Dwitcha Jirugi | 뒷차찌르기 | Back piercing kick | printed in the lists | ITF word index, p. 12; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 22; Oxford ITF-style club |
| Bandal Chagi | 반달차기 | Crescent kick | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 21 |
| Bandae Dollyo Chagi | 반대돌려차기 | Reverse turning kick | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 21 |
| Bituro Chagi | 비틀어차기 | Twisting kick | printed in the lists | ITF word index, p. 10; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 21 |
| **Set sparring and exercises** | | | | |
| Sambo Matsogi | 3보맞서기 | Three-step sparring | printed in the lists | ITF word index, p. 22; ITF New Zealand test sheets, p. 8; Czech ITF list, p. 17; Oxford ITF-style club |
| Ibo Matsogi | 2보맞서기 | Two-step sparring | printed in the lists | ITF word index, p. 15; ITF New Zealand test sheets, p. 5; Czech ITF list, p. 17; Oxford ITF-style club |
| Ilbo Matsogi | 1보맞서기 | One-step sparring | printed in the lists | ITF word index, p. 15; ITF New Zealand test sheets, p. 3; Czech ITF list, p. 17; Oxford ITF-style club |
| Jayu Matsogi | 자유맞서기 | Free sparring | printed in the lists | ITF word index, p. 16; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 17 |
| Saju Jirugi | 사주찌르기 | Four direction punch | printed in the lists | ITF word index, p. 22; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 17; Oxford ITF-style club |
| Saju Makgi | 사주막기 | Four direction block | printed in the lists | ITF word index, p. 22; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 17; Oxford ITF-style club |
| Hosin Sul | 호신술 | Self-defense | printed in the lists | ITF word index, p. 15; Czech ITF list, p. 10 |
| **Levels and sides** | | | | |
| Orun | 오른 | Right | the same as the WT word, printed | ITF word index, p. 21; Czech ITF list, p. 15; Oxford ITF-style club |
| Wen | 왼 | Left | the same as the WT word, printed | ITF word index, p. 26; Czech ITF list, p. 15; Oxford ITF-style club |
| Nopunde | 높은데 | High | printed in the lists | ITF word index, p. 20; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 15 |
| Kaunde | 가운데 | Middle | printed in the lists | ITF word index, p. 17; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 15 |
| Najunde | 낮은데 | Low | printed in the lists | ITF word index, p. 19; ITF New Zealand test sheets, p. 9; Czech ITF list, p. 15 |
| Bandae | 반대 | Reverse | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 6; Czech ITF list, p. 15; Oxford ITF-style club |
| Anuro | 안으로 | Inward | printed in the lists | ITF word index, p. 8; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 15 |
| Bakuro | 밖으로 | Outward | printed in the lists | ITF word index, p. 9; ITF New Zealand test sheets, p. 4; Czech ITF list, p. 15 |
| **The five tenets** | | | | |
| Ye Ui | 예의 | Courtesy | printed in the lists | ITF word index, p. 27; ITF New Zealand on the tenets; ITF protocol, p. 9; Czech ITF list, p. 5 |
| Yom Chi | 염치 | Integrity | printed in the lists | ITF word index, p. 27; ITF New Zealand on the tenets; ITF protocol, p. 9; Czech ITF list, p. 5 |
| In Nae | 인내 | Perseverance | printed in the lists | ITF word index, p. 16; ITF New Zealand on the tenets; ITF protocol, p. 9; Czech ITF list, p. 5 |
| Guk Gi | 극기 | Self-control | printed in the lists | ITF word index, p. 13; ITF New Zealand on the tenets; ITF protocol, p. 9; Czech ITF list, p. 5 |
| Baekjul Boolgool (also Baekjool Boolgool) | 백절불굴 | Indomitable spirit | printed in the lists | ITF word index, p. 9; ITF New Zealand on the tenets; ITF protocol, p. 9; Czech ITF list, p. 5 |

### The way into a movement, after the official texts

In seven WT / Kukkiwon forms the figure ended in the right place but got there in another way than the official texts describe. The held poses are the same as before, except for the three grabs in Taebaek. No ITF or ATA form changed.

Sources:

- **KR:** Korea Taekwondo Association, poomsae competition rules 2026, https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf
- **DC:** German Taekwondo Union, poomsae cards 2025, https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf
- **DB:** Danish Taekwondo Federation, poomsae book, 1999, https://oddertaekwondo.dk/userfiles/downloads/dtaf_officielle_poomse_bog.pdf (pages of the file)

What changed:

- **Taebaek 11, 13 and 15 are no palm block any more.** The hand comes round in front of the chest, goes out again, turns over and takes hold of the attacker's wrist. The next pose pulls that wrist to the hip and punches. The pose is now called "Knifehand turnover grab", after the Korean 손날 엎어잡기, and both poses have a note that explains this. The recorded sentence ("Press the attack away with your right palm.") stays. It is still true for the way out, but it does not mention the grab; the note does.
- **Taegeuk 6, poses 8 and 19:** the twisting block now starts with crossed arms, not with one hand beside the ear.
- **Sipjin 35, 38, 45 and 46:** the fork punch now starts with both fists at one hip.
- **Opening blocks:** the arms cross with the arm on the side of the moving foot outside. This is one rule for all WT opening blocks, with no exceptions. Where both feet move, the arm on the side of the foot that ends in front counts. On the spot it is the left arm, as the German cards say for Sipjin.
- **Taebaek 2 and 6, Pyongwon 2, Sipjin 28 and 29:** before these knifehand and ridgehand opening blocks the open hands cross, as the Korean rules say (KR p. 43). Before, the hands were fists while the arms crossed, even where they were open in the pose before.
- **Sipjin 43:** the low cross block now starts with both open hands already crossed at one hip, and they stay crossed, the left arm underneath, until the end. Before, the hands came from both sides of the belly and only crossed on the way down. The Korean rules call that a fault (KR p. 63).
- **Found while looking for the same faults, Pyongwon 14 and 27, Sipjin 11 and 20:** before both elbows strike to the sides, the arms now lie one above the other, with the arm on the side of travel underneath. Before, the left arm was always the inner one and the arms were crossed at the wrists.

What did not change:

- **Sipjin 30 is still wrong, on purpose.** The official texts have no new block here: the open hands of pose 29 close to fists where they are, and at about two thirds the knees straighten (KR p. 63, DC p. 23 no. 7, DB p. 97). Our recorded voice says "Spread both forearms outward at a low level." With the right movement the forearms would not spread at all, so the voice would give an order that the figure does not follow. A new recording is needed first, for example: "Slowly close your hands to fists, then straighten your knees." The movement was built and looked at, and works. Until then only the crossing before it follows the general rule (left arm outside).
- **ITF and ATA:** Do-San's wedging block and the ATA's double low block are as before. No source of theirs was found that says which arm is outside.
- **Keumgang 12, 15, 22 and 25:** the plain mountain blocks are as before. No source names the outer arm for them.
- The poses where the sources differ (Koryo 4 and 10, Taebaek 33, 36 and 40, Yul-Gok 36, the ITF's high punch with side kicks, Joong-Gun's kick titles) were not touched.

| Pose | Before | Now | Source | For an instructor |
| --- | --- | --- | --- | --- |
| Taebaek 11, 15 (right), 13 (left) | open palm pushed forward, "palm block" | hand comes round before the chest, turns over, takes hold | KR p. 59; DC p. 18 no. 3; DB p. 56–57, photos 6-1, 7-1, 8-1 | Is the hand high enough, and is the arc wide enough? The German card says that the arc covers the area from the face down to the low section. Ours is a sweep at chest height: the wrist goes from 47 cm above the hips (pose 11; 31 cm in 13 and 15) down to 27 cm and up to 40 cm. In the Danish photo 6-1 the left hand is still above the forehead while the right wrist turns; in our pose 11 the left fist is already at the hip halfway through. It was the same before. The Danish book does it slowly, in about 5 seconds; ours takes the normal pace. |
| Taebaek 12, 14, 16 | punch from the pushed palm | the grabbing hand pulls to the hip during the punch | KR p. 59; DB p. 56 | Pull and punch at the same time: right? |
| Taegeuk 6, 8 and 19 | hand starts beside the ear | arms cross first | KR p. 50; DC p. 9 no. 1 | Which arm is on top in the crossing? The texts only say crossed. |
| Taegeuk 6, 18 | right arm outside | left | KR p. 57; DC p. 9 no. 3 | |
| Taegeuk 7, 19 | right arm outside | left | KR p. 57; DC p. 10 no. 4 | |
| Taegeuk 7, 23 | left arm outside | right | KR p. 57; DC p. 10 no. 4 | |
| Koryo 24 | left arm outside | right | KR p. 57; DC p. 14 no. 4 | Both feet move here; the cards name the right arm. |
| Koryo 27 | right arm outside | left | KR p. 57; DC p. 14 no. 4 | |
| Keumgang 2, 13, 14 | right arm outside | left | KR p. 57; DC p. 4 | |
| Taebaek 2 | right arm outside, fists | left, open hands | KR p. 43 and 57; DC p. 4 | |
| Taebaek 6 | left arm outside, fists | right, open hands | KR p. 43 and 57; DC p. 4 | |
| Pyongwon 2 | right arm outside, fists | left, open hands | KR p. 43 and 57; DC p. 4 | |
| Pyongwon 28 | right arm outside | left | KR p. 60; DC p. 22 no. 3 | |
| Sipjin 17 | right arm outside | left | KR p. 57 and 63; DC p. 4 | |
| Sipjin 28 | right arm outside, fists | left, open hands | KR p. 43, 57 and 63; DC p. 4 | |
| Sipjin 29 | right arm outside, fists | left, open hands | KR p. 43 and 57; DC p. 23 no. 6; DB p. 97 | |
| Sipjin 30 | right arm outside | left; still a second opening | the general rule only | See above: the movement itself waits for a new voice line. |
| Sipjin 35, 38, 45, 46 | fists at both hips | both fists at one hip | KR p. 63; DC p. 23 | In 45 and 46 the hinge is at the hip of the rear leg. The texts do not name the hip. |
| Sipjin 43 | hands come from both sides, cross on the way down | hands crossed at the right hip from the start | KR p. 63 | Which hip? The text only says crossed, at the hip bone. We took the hip of the rear leg, as for the fork punch. The left arm is underneath because it ends there, and the rules forbid changing the hands. |
| Pyongwon 14, 27; Sipjin 11, 20 | wrists crossed, left arm always inside | forearms one above the other, right one below in 14 and 11, left one below in 27 and 20 | DC p. 21 no. 4 and p. 23 no. 4 (which arm is lower); KR p. 60 (only that the hands cross and must not change places) | How far apart should the forearms be? |

Right before and still right: Keumgang 23 and 24, Pyongwon 15, Sipjin 8 (right arm outside).

What follows the change: the text version of Taebaek, the technique list, the search and the name quiz. The quiz does not ask for the new grab. No form picture or share picture shows a changed pose. The tests hold every pose of the table by name, so a later change of the rule can't turn one of them round unnoticed.

How it was checked: pictures of every changed way in from the front, the side and above, next to the version before (for some poses the side view shows the new version only). Every changed movement was also looked at from the front at the lesson's own speed, one picture every 40 ms. Of the source photos, only the grab in Taebaek (photo 6-1) and the fork punch show the arms closely enough to compare; for the crossing arms the texts were followed. Photo 6-1 also shows a difference that is still there: the left hand comes down later than ours (see the table). The pages of Taebaek and Sipjin were looked at in four window sizes. All 23 forms were compared with the version before: only the poses of the table differ. The checks for arms that go through each other, the body or a leg still pass.

Open:

- A new voice line for Sipjin 30, and if one is recorded, also one for Taebaek 11, 13 and 15 that names the grab.
- An instructor has not looked at any of this yet.

### The tournament guide for parents, and event cards that say more

#### What changed and why

- **For parents.** The tournament guide begins with a part for parents, as the belt test page does. Five chips lead to five short answers with the same names: What it costs, What to bring, Is it safe?, How the day goes, May a beginner enter? Prices and times are examples of named events, with their dates and the day they were read. The part does not change with the choice of organization, so nothing moves above the checklists.
- **Is it safe?** A small table says for six sets of rules what may touch the head of a color belt, by age. It names the kinds of sparring apart: in AAU point sparring, hands may score at the head too. Below it stands that full head contact starts at USA Taekwondo at 12 for some black belts, and at 17 for color belts who enter the Senior division. The AAU rows are compared by a test with the data of the referee practice, so the two cannot drift apart. The signs of a concussion, the stop for the day, who decides and when to call 911 are the CDC's, with links. The list for 911 has all danger signs of the CDC for children, and the page says that signs can come hours or days later. The page promises nothing about safety.
- **The choice stands where the checklists begin.** It was in the part about organizations. The checklists now follow the part for parents, and the parts below them follow the choice and say what is shown, with a link back. Whoever comes from an event card finds a first line there with links up to the answers about cost, safety and the day. Old addresses such as `?org=aau` work as before.
- **The guide is shorter.** What few readers need is folded: details of each organization, score tables, questions, glossary, sources, example prices and plans. A link into a fold opens it, and paper gets everything open. Sentences that stood twice were taken out.
- **"The organizer's own information"** (flyer, event page or packet) replaces "packet" where many events have only a flyer.
- **Event cards and state pages.** "You can enter" stands before the disciplines of local tournaments and of ATA tournaments, where a school's students sign up themselves. Team trials, national and international championships, Grand Prix events, cups, games and World Taekwondo's opens say "Disciplines", because they can ask for an invitation, an earlier result, a black belt or a national team. After the event it is "Disciplines" for all; for courses it is "About". Every ATA event says "Only for students of ATA schools." Where the flyer names an earlier day for the lowest fee, the card says "Cheapest until Feb 28, last day Mar 29, 2027". The button names what opens ("Organizer's flyer (PDF)", "Organizer's page"), and every link that leaves the site has the same arrow. Coming tournaments of the four organizations link to their checklists ("Checklist for this AAU event"), but not team trials.
- **Search.** The questions of parents ("how much does it cost", "entry fee", "is it safe", "is it safe for kids", "dangerous", "hurt", "concussion", "kicked in the head", "white belt tournament", "how long does a tournament take", "what to bring", "weigh in") lead to these answers.
- **Start here** names all four organizations with checklists.

#### Length on a phone

Screens of the whole guide, before and after. The ATU view is longer than before: by 0.2 screens at 390 px and 0.7 at 320 px. The repairs about safety needed the space.

| View | 390 px before | 390 px after | 320 px before | 320 px after |
|---|---|---|---|---|
| All organizations | 43.0 | 32.2 | 59.7 | 44.0 |
| USA Taekwondo | 30.3 | 27.8 | 40.8 | 37.5 |
| AAU | 27.9 | 26.2 | 38.0 | 35.6 |
| ATU | 24.3 | 24.5 | 32.6 | 33.3 |
| ATA | 27.5 | 25.2 | 37.5 | 34.2 |
| AAU, sparring only | 21.8 | 21.5 | 29.4 | 29.0 |

#### Every fact, with its source

All read on December 24, 2026.

| Fact on the page | Source | Words that carry it |
|---|---|---|
| Ohio: $109, $129, $149; each further event $30 | AAU Ohio flyer | "Early Registration: $109 - One Event - closes Sunday February 28, 2027"; "Regular … $129 … March 21"; "Late … $149 … March 29"; "($30 Each Additional Event)" |
| Ohio: tickets $15 and $20 | same | "$15 Presale"; "$20 At the Door" |
| Ohio: doors 8:00, start 9:00, sparring first, breaking all day, may change | same | "8:00 AM Doors Open 9:00 AM Competition Begins"; "TENTATIVE EVENT SCHEDULE"; "Breaking (Throughout the Day)" |
| Georgia: membership $20 for a child | AAU Georgia flyer | "This requires a $20 fee for youth" |
| Georgia: color belts bring their gear | same | "All color belts must supply their own sparring gear" |
| Georgia: 8:45, 10:45, 11:00, 2:30; may change | same, p. 3 | "8:45 AM COLOR BELT SPORT / ALL BOARD BREAKING / WEAPONS"; "Schedule is subject to change"; "10:45 AM ALL FORMS"; "11:00 AM OLYMPIC SPARRING - COLOR BELTS"; "2:30 PM … POINT SPARRING" |
| Florida: $135 and $25 a division; tickets $25; no refunds | USA Taekwondo Florida packet | "Athlete Registration $135.00 $25.00"; "Spectator Entry $25.00"; "USATKD HAS A NO REFUND POLICY" |
| Florida: weigh-in the day before, only for sparring | same | "Weigh-ins are required for all sparring competitors. Weigh-ins will be held Saturday, February 13th" |
| Florida: birth certificate for a child without an ID | same | "If the athlete is a minor and does not have a valid ID, they may provide a copy of the athlete's birth certificate" |
| Florida: belt from the member profile | same, p. 6 | "eligible to compete at the event at the current belt they hold on the Sport80 platform" |
| USA Taekwondo: lists for head contact and forms start at yellow | Modified Head Contact Rules, p. 10; Traditional Poomsae rules, Art. 8, p. 12 | the first belt in both lists is yellow |
| ATU: no refunds | ATU 2026 Nationals packet, p. 4 | "ALL FEES ARE NON-REFUNDABLE AND NON-TRANSFERABLE" |
| American Open East: $195, $30 a division, $5 card fee; one-day ticket $20, then $25; no refunds | its packet | "Athlete $195 $5 $30"; "Single Day – Adult (18+) $20.00 $25.00"; "USATKD has a no-refund policy" |
| American Open East: times the night before | same | "Final report times and brackets will be posted the night before" |
| ATU 2026: $120, then $130; tickets $20 and $25 | ATU 2026 Nationals packet, pp. 3–4 | fee table with "$130" and "$120"; "Online Purchase $20.00. At the Door $25" |
| ATU 2026: 9:00, 11:00, 1:00, 2:00 until done; from age 4; lists from yellow | same, pp. 3, 5–7 | "2:00pm until ALL divisions are completed"; "ALL competitors ages 4+"; "Yellow to Red Belt" |
| ATU 2026: head contact 6–11 none, 12–17 light | same, p. 7 | "Yellow to Red Belt No Head Contact"; "Yellow to Regular Black Belt Light Head Contact" |
| USA Taekwondo: color belts up to 11 none, 12–17 light; full contact for some black belts from 12 | Modified Head Contact Rules, from January 1, 2027, Art. 2, 3, 5 and chart, pp. 2–10 | the chart on p. 10 |
| USA Taekwondo: full head contact at 17 for color belts in the Senior division | same rules, Art. 5, p. 9; American Open East packet | "Ages 17–32 All Belts"; "Senior (17+)". The chart on p. 10 starts Senior at 18, and Art. 3 gives light contact to color belts aged 15–17 in the Junior division |
| AAU point sparring: light, hands and feet, where the headgear covers the head; continuous: anywhere on the head | AAU handbook, Ch. 5, pp. 73 and 80 | "any valid hand technique executed to the legal body or head area"; "with light contact"; "All areas of the head, including the face shield" |
| Light contact is a touch to a tap | same, p. 5; AAU handbook, p. 59 | "anything from a touch to a tap"; "ranging from a touch to a light tap" |
| AAU Olympic-style light, Grassroot none | AAU handbook, Art. 22–23, pp. 59–61 | the two articles, as in the referee practice |
| Harder contact: stop, medical staff, penalty | both rule books, same places | the steps after excessive contact |
| After a hard hit: no more sparring that day, check, 50 and 40 days, clearance | both rule books, same places | "Shall not compete further in sparring that day"; "14 and under: 50 days"; "15 to 17: 40 days"; USA Taekwondo: "unless fully cleared" |
| ATA: headgear is the target, light to moderate, with feet only | ATA rules 2026–2027, point sparring | "Hand techniques may only strike the front of the torso"; "may make light to moderate contact to legal areas"; "Any area of the head covered by headgear" |
| ATA: concussion, not back that day, nobody overrules | same, Injuries and Concussions | "NO ONE MAY 'OVERRULE' THE HEALTH-CARE PROFESSIONAL!" |
| ATA: members of ATA schools with the instructor's permission; Recreational divisions | same | "Be a member and train regularly at an ATA-licensed school or club. Have his/her instructor's permission"; "for any student wanting to compete but not yet ready" for a Champions ring |
| AAU: Novice is white, yellow and orange | AAU handbook, p. 9 | "Novice White, Yellow, and Orange Belts" |
| AAU: a district qualifier comes first | same, p. 7 | "qualify at a District or Regional Qualifying tournament" |
| Signs, stop for the day, who decides, danger signs | CDC HEADS UP, signs and response pages | "Only a healthcare provider should assess an athlete for a possible concussion"; "Call 911 or go to your nearest emergency department" |
| Signs can come later | CDC HEADS UP, signs page; CDC sheet for parents, p. 2 | "may take hours or days to appear"; "may not show up for hours or days" |
| No helmet prevents every concussion | CDC sheet for parents | "There is no 'concussion-proof' helmet" |
| Lowest fee until: Georgia Jan 5, Ohio Feb 28, Indiana Mar 31, Super Regional South Dec 25, East Dec 15 | the five AAU flyers | the first line of each fee list |

#### Checked

- Pages at 320, 360, 390, 402x680, 750x292, 768, 844x390, 1024 and 1280 px: no sideways scroll. Letters at 200 % at all these widths, with all folds open: words in the table about the head stay whole, and the table scrolls inside its frame on phones. Links into folds land below the header. Print of the AAU view: seven pages, checklists first, folds open. Without JavaScript, a closed part keeps its line on paper, so that one sees what is missing.
- The tests of all files concerned and all generators with --check. Changes were undone one at a time in a copy, and a test failed for each.

#### Tests changed on purpose

- First tournament: prices and the word "concussion" are allowed only in the part for parents; the CDC and the AAU flyers are allowed as sources; the dates of the sources are said once, under Sources.
- Events: ATA events of every class say who can enter, not only Class C; "You can enter", the arrow and the new names of the buttons; the deadline of the Georgia event.
- Search: "what to bring" and "cost" lead to the new answers.

#### Open

- The Georgia flyer does not explain "color belt sport". The page quotes the words and says to ask.
- USA Taekwondo's rules disagree with themselves about color belts aged 17 (Junior: light; "17–32 All Belts": full). The page names the Senior division only.
- The American Opens are open to all belts, but as national championships their cards say "Disciplines". Their note says "open to all belts".
- We found no public price, plan or entry rule for a single regional ATA tournament. The page says so for prices.
- Whether white belts may enter at USA Taekwondo and ATU events is not stated in what we read. The page says to ask.
- Canada Open 2027 has a higher fee from February 8, but it is not clear whether a still lower one ends earlier, so its card names only the last day.
- The Super Regional East's lowest fee ended on December 15; its card shows only the last day.
- When the examples are over, new ones are needed (the first is over on February 14, 2027).

### Small changes in many places

- **Maps of the floor.** In cat and back stances a number stands at the front foot, so steps to the left are left of the middle and those to the right on the right. Sipjin’s plus sign has four arms of equal length, as in the books.
- The quiz of the moves no longer offers eight pairs of names that are both true. On a projector or a TV the answers have letters of 31 px (they had 18 px).
- The checklists for a belt test and a tournament say once where checkmarks are kept, and their buttons are 44 px high.
- While the account pages and the comparison load, the footer stays below the window. It used to stand in the first window for a moment and then jump (layout shift at 1280 px: sign-in page 0.35, now 0.02).
- A school can put its own title and a note on the printed list of forms. Both are on paper only. The frame of the list is no longer cut at the edge of the sheet.
- In a lesson, "Repeat this move" goes on when a movement is chosen on the floor pattern, and Back no longer brings an old speed back. The page of a place keeps an event under "Coming events" until its last day has ended everywhere on earth.
- GitHub runs the release checks in four parts side by side.

### Repairs after the review and two pairs of first-time visitors

Two reviewers of the text, of the merged whole and two pairs of people who saw the site for the first time (a student and a parent of an ATA school; an adult beginner and a teenager before a test for the first black belt) went through the release. Put right:

- **A finger that scrolls the page may set off from the time slider.** The slider jumped to the finger at once, so Koryo went from pose 1 to pose 40 and that wrong place was saved. When the browser takes the finger over to scroll, the lesson goes back to where it was.
- With enlarged letters the figure scrolls away with the page instead of covering half of a phone.
- "Your list: 0" in the test sheet can no longer be pressed. The name of the form is repeated on paper only from the second sheet on.
- Events: three letters are the beginning of a word, so "ATU" finds 2 events instead of 25 and "ATA" no longer finds "strategic".
- "Study view" is no longer called larger: on a phone held upright it is not. It has the figure and all buttons on one screen.
- "Lesson by Meghna Sankar" in "About this form" (it said "Created by", as if the form were hers).
- The word list named the ITF of Vienna as the publisher of two files of the ITF at itftkd.sport. "Both" stays chosen when the page loads again. Two Czech letters no longer load a second font file of 85 KB.
- Text: the page of the AAU handbook about the jacket; the yearly membership of USA Taekwondo in the list of costs; who a poom is for; what stands in the address of a page (privacy text and the draw); what the page of videos holds; Taegeuk 1 is for white and yellow belts in the title and the description too.
- A search for "uniform" no longer shows Guk Gi, the ITF word for self-control. "How to start taekwondo" leads to the page about the first class, which now has links on the home page, in the footer and in the learning resources.
- The belt test plan is one Letter sheet again when no form is chosen.

## 24 December 2026 — Release 7: Korean names, learning in parts, basic techniques

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### One page for each basic technique

New visitors ask how to do one technique before they ask for a whole form. Eleven new pages answer that: `techniques/walking-stance.html`, `front-stance`, `back-stance`, `horse-stance`, `tiger-stance`, `low-block`, `inward-block`, `palm-block`, `middle-punch`, `knifehand-strike` and `target-kick`. The plan was about twenty. The others are left out because the figure and an official text differ (list below).

- **What a page has.** The name in English, Hangul and Latin letters, one sentence about learning with an instructor, and the lessons' figure doing the move again and again, with Front, Side, Behind, Pause and Slower. On an upright phone all of this is on the first screen. Below: what it is, four to six steps, points to check in a mirror, mistakes that an official text names, names and differences in ITF where a source of theirs has them, links to the poses in the WT lessons, and the sources with page links.
- **The rule.** A step is only on a page if the texts say it and the figure does it, from the start over the way to the end. The joints of the figure were measured for that, and the tests keep measuring: length and angles of the stances, start, height and end of the hands, the bend of the elbows, the way of the kick.
- **The figure** is the one of "Which move is this?", from the same files. New is only that it can go half as fast. A still picture of the finished move (about 10 KB) stands there first. It stays, with a line that says why, if a file does not arrive, if the browser has no 3D, or without JavaScript. With reduced motion she stands still until Play is pressed. While she is out of sight nothing is drawn. On a phone held sideways her box is as high as the space below the header and a little wider, so that she and all five buttons stay in view while the steps are read.
- **Ways to the pages.** The technique groups in "Find a technique" (Step by step), the glossary entries, an overview at the end of "Find a technique", the site search ("how to do a low block", "arae makgi", "cat stance"), the sitemap, and one share picture for all. A search that begins with "how to" now shows such a page first if there is one. "How to do a front kick" still leads to the lessons that show it, because there is no page for it.
- **How it is made.** `scripts/build-basics.mjs` makes the pages from `layout/basics.json`; it is part of `npm run sync` and `npm run check`. `docs/basic-techniques.md` says how to add a page.

#### What was checked

- Every page and its figure from the front, the side and behind, in eight moments of the move, at 390 px (pictures `figure-1` to `figure-3`) and at 1280 px (`figure-1280-a` to `figure-1280-c`), and every page at both widths. Low block, tiger stance and target kick also at 320, 360, 768, 1024, 402 × 680, 750 × 292 and 844 × 390, and with letters at 200 % at 320, 390, 750 and 1280 px: no text is cut off and nothing scrolls sideways. At 750 × 292, two of the buttons were half below the edge while the steps were read. That is repaired and was measured at several places of the page. On the first screen of such a low window the lower part of the figure is still below the edge until you scroll.
- With the page's script, the lesson, the 3D library, the performer's files or 3D itself missing; without JavaScript; with reduced motion; with the keyboard.
- 20 new tests. Fifteen faults were put in one after another. Thirteen were caught at once. One showed a gap in a test, which was closed; the other showed a line of the script that did nothing, which was removed. The changes after the second reading (next point) were taken back once, all together: the tests for the width, the elbow, the target hand, the other arm of the punch and the sideways phone failed.
- **After a second reading against the texts.** The width of the horse stance is given in the reader's own feet, because “two feet” reads as 24 inches. The target kick says to hold the hand well away from the face. The elbow of the knifehand strike is “still bent” and no longer “a little bent”: it is bent as much as in the palm block. The ITF names are called short forms, because the booklets print longer ones. The ITF width of the horse stance is no longer called a difference, because a German text on WT forms gives about the same width.
- **Middle punch, another pose.** Both texts want the other arm out toward the target before it is pulled back. In the pose used first (Taegeuk 1, pose 5, with a step) that arm came from a low block and stayed bent at about 110 degrees. The page now shows the second of two punches (Taegeuk 3, pose 5), without a step: the other arm is stretched out at the height of the punch until the punch begins. The punching elbow also stays closer to the side.
- Three older tests were adapted on purpose: the list of page folders, the list of pages with their own share picture, and the order of headings in "Find a technique" (it now has the overview).

#### Read this first (for an instructor)

Nobody has looked at these pages as an instructor yet. The most useful points, in this order:

1. **Middle punch, the turn of the fist.** The texts disagree. KTA 44 calls a turn at the last moment a mistake; WTF 23 asks for exactly that. The figure turns along the way. The page names both and sends the reader to the instructor. The page shows a punch without a step. In the lessons, a punch with a step differs from the texts in one point: the other arm is bent at about 110 degrees before it is pulled back, and its fist passes 16 to 22 cm beyond the middle. This is for the drawing of the punches.
2. **Knifehand strike, where the hand starts.** No text says how high. The figure starts beside the head. The page says so.
3. **Palm block, height and elbow.** Only one text (KTA 50) gives them.
4. **Target kick.** No text we found says how far from the face the hand is, or how high beginners should hold it. The page says “well away from it”, as the figure does it (the arm is almost straight), and sends the reader to the instructor for the height. The figure holds the hand open during the whole kick and stops when the foot touches it. DTU 11 has the hand open shortly before. Folding the leg again and setting the foot down is written on the page, from the general texts about kicks (WTF 33, 34), but the figure does not show it.
5. **How the foot travels in a step.** KTA 38 wants it to brush the floor and the ball of the foot to touch first. The figure lifts the foot several centimeters and sets it down flat, in all lessons. The pages therefore say nothing about it. This is for the drawing of the steps.
6. **Horse stance.** The figure comes from a crossed stance, because no lesson has a plain step from feet together to the same side. The page says so.
7. **Tiger stance.** The figure makes a quarter turn first. The page says that you can practice it straight ahead.
8. **Back stance, when the back foot turns.** The figure turns it during the step, and the page says so. KTA 39 begins with this foot already turned. WTF 8 only gives the finished stance.
9. **Low block, the other arm.** WTF 16 holds it over the belt; the page and the figure do the same. KTA 41 holds it at the height of the solar plexus.
10. **Horse stance, the width.** WTF 6, KTA 38 and Kukkiwon 63 give two foot lengths, and the page says that. DTU 3 recommends about one and a half shoulder widths.

#### Sources of every step

Abbreviations: WTF = World Taekwondo Federation, Poomsae Scoring Guidelines for International Referees; KTA = Korea Taekwondo Association, Competition Rules 2026 (in Korean); DTU = German Taekwondo Union, Poomsae Cards, May 2025 (in German); Kukkiwon = Taekwondo Technical Terminology, 2011; DTaF = Danish Taekwondo Federation, official Taegeuk book, 1999 (in Danish); ITF NZ = International Taekwon-Do New Zealand, essay on the stances, 2011 (written by a third-degree instructor, not a rule book); ITF booklets of ITF Germany (printed page numbers). The numbers are pages of the PDF files. Lines marked "the figure only" say which foot steps or what the figure does, and claim nothing more. ATA: no text of theirs about single techniques was found, so the pages say nothing about ATA.


#### Walking stance (Ap-seogi, 앞서기)

Figure: taegeuk-1, pose 3.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This is the short, upright stance of the first forms. It is one normal walking step, with your weight in the middle. | Kukkiwon 61; KTA 38 |
| Step 1 | **Start.** Stand upright with your left foot one step in front. | KTA 38; Kukkiwon 61 |
| Step 2 | **Step.** Walk forward with your right foot, past the left foot and in a straight line. | KTA 38 |
| Step 3 | **Length.** Put it down as far in front as in a normal walking step. | Kukkiwon 61; KTA 38; WTF 5 |
| Step 4 | **Feet.** Point the front foot straight ahead. The back foot turns out a little: at most 30 degrees, a third of a right angle. | WTF 5; KTA 38; DTU 3 |
| Step 5 | **Legs.** Keep both legs straight, with the same weight on each foot. | WTF 5; KTA 38 |
| Step 6 | **Body.** Stand tall. Your chest turns a little to the side, as it does when you walk. | WTF 5; KTA 38 |
| Check | The inside edges of both feet are on one line. | WTF 5 |
| Check | About one more foot would fit between the back toes and the front heel. | DTU 3; WTF 5 |
| Check | Both knees are straight. | WTF 5; KTA 38 |
| Check | Your body leans to no side. | KTA 38; Kukkiwon 61 |
| Mistake | The step is too long or too short. | KTA 38 |
| Mistake | The back foot turns out more than 30 degrees. | KTA 38 |
| Mistake | The body leans out of the middle. | KTA 38 |
| Difference | In ITF, “walking stance” (Gunnun Sogi) is another, longer stance: one and a half shoulder widths long and one shoulder width wide, with the front knee bent. | ITF NZ 4 |

#### Front stance (Apgubi, 앞굽이)

Figure: taegeuk-1, pose 19.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This is a long, low stance. Most of your weight is on the front leg. | Kukkiwon 61; WTF 7; KTA 39 |
| Step 1 | **Start.** Stand in the same stance with your left foot in front. | the figure only |
| Step 2 | **Step.** Step forward with your right foot, past the left foot and in a straight line. Your head stays at about the same height. | KTA 38; DTU 3 |
| Step 3 | **Length.** Put it down about one and a half walking steps in front. | KTA 39; WTF 7 |
| Step 4 | **Front leg.** Point the foot straight ahead and bend the knee. When you look down, the knee hides your foot. Only the tips of the toes show. | WTF 7; KTA 39; DTU 2 |
| Step 5 | **Back leg.** Make it straight and keep the heel on the floor. This foot turns out about 30 degrees. | KTA 39; WTF 7; DTU 2 |
| Step 6 | **Weight.** Put about two thirds of your weight on the front leg. Keep your upper body upright. | KTA 39; WTF 7 |
| Check | Looking down, you see only the tips of your front toes. | WTF 7 |
| Check | The back knee is straight and the back heel is down. | KTA 39; DTU 2 |
| Check | From the front, one or two fists fit between the inside edges of your feet. | WTF 7 |
| Check | You don’t lean forward. | WTF 7; KTA 39 |
| Mistake | The back heel lifts, or the back knee bends. | KTA 39 |
| Mistake | The back foot turns out more than 30 degrees. | KTA 39 |
| Mistake | The step is so long that you can’t keep your balance. | KTA 39 |
| Mistake | You land on the heel, or you stamp. | KTA 39 |
| Difference | The long stance of ITF patterns is called walking stance (Gunnun Sogi). There, the weight is the same on both legs. | ITF NZ 4 |

#### Back stance (Dwitgubi, 뒷굽이)

Figure: taegeuk-8, pose 2.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This is a low stance with most of your weight on the back leg. | Kukkiwon 62; WTF 8 |
| Step 1 | **Start.** Stand with your feet side by side. | the figure only |
| Step 2 | **Step.** Step straight forward with your left foot, one walking step long. | KTA 39; WTF 8 |
| Step 3 | **Back foot.** Turn your right foot out until it points to the right. The figure does this during the step. Your feet now make the letter L. | WTF 8; KTA 39 |
| Step 4 | **Knees.** Bend both knees, the back one more. The back knee points the same way as the back foot, the front knee points forward. | KTA 39; WTF 8; DTU 2 |
| Step 5 | **Weight.** Put about 70 percent of your weight on the back leg. | WTF 8; Kukkiwon 62 |
| Step 6 | **Body.** Stay upright, with both heels on the floor. | KTA 39 |
| Check | The front foot points straight ahead, the back foot straight to the side. | WTF 8; KTA 39 |
| Check | The front heel is down. | KTA 39 |
| Check | The back knee is over the back foot, not in front of it. | WTF 8; DTU 2 |
| Check | Your bottom doesn’t stick out. | KTA 39 |
| Mistake | The knees open. | KTA 39 |
| Mistake | The front heel lifts. | KTA 39 |
| Mistake | The hips go back, so that it looks like a tiger stance. | KTA 39 |
| Mistake | The back shoulder turns too far to the back. | KTA 39 |
| Difference | ITF has a similar stance called L-stance (Niunja Sogi). There, both feet turn 15 degrees inward, and the stance has its name from the back foot: with the right foot behind, it is a right L-stance. | ITF NZ 6 |

#### Horse stance (Juchum-seogi, 주춤서기)

Figure: sipjin, pose 10.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | You stand wide and low, as if you sat on a horse. Both legs carry the same weight. | Kukkiwon 63; KTA 38; WTF 6 |
| Step 1 | **Start.** Stand with your feet together and your knees a little bent. (The figure starts with crossed feet.) | the figure only |
| Step 2 | **Step.** Step out to the side with your right foot. Leave a space between your feet that is as long as two of your own feet, one behind the other. | Kukkiwon 63; WTF 6; KTA 38 |
| Step 3 | **Feet.** Point both feet straight ahead. Their inside edges are parallel. | KTA 38; WTF 6; DTU 3 |
| Step 4 | **Knees.** Bend both knees until they are over your toes. Look down to check. | KTA 38; Kukkiwon 63 |
| Step 5 | **Body.** Keep your upper body upright, with the same weight on both legs. | KTA 38; WTF 6; Kukkiwon 63 |
| Check | Both feet point straight ahead. | WTF 6; KTA 38 |
| Check | Each knee is in line with the toes of its foot. | KTA 38; Kukkiwon 63 |
| Check | Your back is upright and not hollow. | KTA 38; DTU 3 |
| Check | Your bottom doesn’t stick out. | KTA 38 |
| Mistake | The knees or toes turn out or in. | KTA 38 |
| Mistake | The bottom goes back. | KTA 38 |
| Mistake | The upper body leans forward. | KTA 38 |
| Difference | ITF calls this kind of stance sitting stance (Annun Sogi). | ITF NZ 10 |

#### Tiger stance (Beom-seogi, 범서기)

Figure: taegeuk-7, pose 2.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This is a short, low stance. Nearly all your weight is on the back leg, and only the ball of the front foot touches the floor. | Kukkiwon 61, 62; WTF 11 |
| Step 1 | **Start.** Stand with your feet side by side. The figure turns a quarter turn to its left. You can also practice straight ahead. | the figure only |
| Step 2 | **Back leg.** Turn your right foot out about 30 degrees and bend the knee until it is over the toes. | KTA 39; WTF 11 |
| Step 3 | **Front foot.** Put your left foot a short step in front. Its heel is level with the toes of the back foot. | Kukkiwon 61, 62; WTF 11 |
| Step 4 | **Heel.** Only the ball of the front foot touches the floor. Lift the heel as high as you can. | DTU 3, 10; WTF 11; KTA 39 |
| Step 5 | **Weight.** Keep 90 percent of your weight or more on the back leg, and the knees close together. | WTF 11; KTA 39; Kukkiwon 61 |
| Step 6 | **Body.** Keep your upper body upright. | WTF 11; KTA 39 |
| Check | It feels as if all your weight is on the back leg. | WTF 11 |
| Check | The front heel is up. | WTF 11; DTU 3 |
| Check | The knees are close together. | Kukkiwon 61 |
| Check | You don’t lean back. | KTA 39 |
| Mistake | The knees open too much. | KTA 39 |
| Mistake | The step is too short or too long. | KTA 39 |
| Mistake | The upper body leans back. | KTA 39 |

#### Low block (Arae-makgi, 아래막기)

Figure: taegeuk-3, pose 28.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This block stops an attack to the belly or below, such as a front kick. | Kukkiwon 50; DTaF 23 |
| Step 1 | **Step.** Start with your left foot in front. Step forward with the right foot while your arms get ready. | the figure only |
| Step 2 | **Blocking arm.** Bring your right fist to your left shoulder. The palm side looks toward your face. | WTF 16; KTA 41 |
| Step 3 | **Other arm.** Hold your left arm in front of your belly, with the palm side down. | WTF 16 |
| Step 4 | **Way.** Sweep the right arm down across your body. Your body turns a little with it, and the elbow stays down. The left fist goes back to your hip. | KTA 41; WTF 16 |
| Step 5 | **Finish.** The right arm stops straight above your right thigh. Two fists, one on top of the other, would fit between them. | WTF 16; KTA 41 |
| Step 6 | **Together.** Your foot and your fist arrive at the same time. The left fist is at your hip, palm side up. | DTU 2; KTA 29, 41 |
| Check | The fist is above the front thigh, not beside it. | KTA 41; WTF 16 |
| Check | The blocking arm is straight. | WTF 16 |
| Check | There is room for two fists between your fist and your thigh. | WTF 16; KTA 41 |
| Check | The other fist is at your hip. | KTA 41; WTF 16 |
| Mistake | Only the arm moves and the body does nothing, or the body twists far too much. | KTA 41 |
| Mistake | The elbow lifts or sticks out. | KTA 41 |
| Mistake | The arm goes out straight like a punch. | KTA 41 |
| Mistake | The arm stops beside the thigh. | KTA 41 |
| Difference | The first ITF pattern has a low block with the forearm too. The short form of its name there is Palmok Najunde Makgi. | ITF booklet 1 2 |

#### Middle inward block (An-makgi, 안막기)

Figure: taegeuk-3, pose 17.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This block pushes an attack to your chest, such as a punch, from the outside to the inside. | Kukkiwon 44; DTaF 24 |
| Step 1 | **Step.** Start with your left foot in front. Step forward with the right foot while your arms get ready. | the figure only |
| Step 2 | **Blocking arm.** Lift your left fist out to the side, a little higher than your shoulder. The elbow is bent about as much as a corner and points down. | WTF 18; DTU 4 |
| Step 3 | **Other arm.** Hold your right arm bent in front of the middle of your chest. | WTF 18 |
| Step 4 | **Way.** Swing the left forearm in front of your body. The elbow stays low and moves together with your body. The right fist goes back to your hip. | KTA 42; Kukkiwon 44 |
| Step 5 | **Finish.** Stop when the wrist is in front of the middle of your body, with the fist as high as your shoulder. The elbow is bent at a right angle or a little wider. | WTF 18; KTA 42 |
| Step 6 | **Together.** Your foot and your arm arrive at the same time. The right fist is at your hip, palm side up. | DTU 2; KTA 29, 42 |
| Check | The wrist is in front of the middle of your body. | KTA 42; WTF 18 |
| Check | The fist is as high as your shoulder. | KTA 42; WTF 18 |
| Check | The elbow points down. | WTF 18; KTA 42 |
| Check | The wrist is straight. | WTF 18; KTA 29 |
| Mistake | The elbow lifts. | KTA 42 |
| Mistake | The fist stops before it gets to the middle. | KTA 42 |
| Mistake | The elbow is far away from the body. | KTA 42 |

#### Palm block (Batangson-an-makgi, 바탕손 안막기)

Figure: taegeuk-6, pose 31.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This block pushes an attack from the outside to the inside with the heel of the hand, the firm part of the palm next to the wrist. | Kukkiwon 44 |
| Step 1 | **Step.** Start in a front stance with your left foot in front. Step back with this foot while your arms get ready. Now the right foot is in front. | the figure only |
| Step 2 | **Blocking hand.** Open your right hand and lift it out to the side. The fingertips point up. | DTU 9; DTU 4 |
| Step 3 | **Other arm.** Hold your left arm bent in front of your chest, as in the middle inward block. | DTU 9; WTF 18 |
| Step 4 | **Way.** Swing the palm across to the middle of your body. The left fist goes back to your hip. | Kukkiwon 44; DTU 9 |
| Step 5 | **Finish.** Stop in front of the soft spot just below your breastbone. The wrist is bent back, so that the heel of the hand is in front. | KTA 50 |
| Step 6 | **Elbow.** It is bent at a right angle or a little wider. | KTA 50 |
| Check | The hand is as high as the soft spot below your breastbone. | KTA 50 |
| Check | The wrist is bent back. | KTA 50 |
| Check | The fingers are together. | KTA 29 |
| Check | The elbow is still bent. | KTA 50 |
| Mistake | The hand presses down instead of going across. | KTA 50 |
| Mistake | The wrist is straight. | KTA 50 |
| Mistake | The elbow straightens too much. | KTA 50 |
| Mistake | The fingers are spread. | KTA 29 |

#### Middle punch (Momtong-jireugi, 몸통 지르기)

Figure: taegeuk-3, pose 5.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This is a straight punch to the body with the front of the fist. | Kukkiwon 33; WTF 23 |
| Step 1 | **Start.** Stand in a front stance with your right foot in front. Hold your left fist at your hip, palm side up. | WTF 23; KTA 44 |
| Step 2 | **Other arm.** Stretch your right arm out in front of you. The fist is in front of the soft spot just below your breastbone. | WTF 23; KTA 44 |
| Step 3 | **Way.** Push the left fist straight forward. Your elbow stays close to your side. The right fist goes back to your hip at the same time. | KTA 44; DTU 4 |
| Step 4 | **Turn.** The fist turns over on its way. When the arm is out, the palm side is down. | KTA 44; WTF 23 |
| Step 5 | **Finish.** The two big knuckles stop in front of the soft spot just below your breastbone. The wrist is straight. | WTF 23; KTA 44 |
| Step 6 | **With a step.** The figure punches without a step. If you step, your foot and your fist arrive at the same time. | DTU 2; KTA 29 |
| Check | The fist is in front of the middle of your body. | WTF 23 |
| Check | The back of your hand and your forearm make a straight line. | WTF 23; KTA 44 |
| Check | The other fist is at your hip, palm side up. | WTF 23; KTA 41 |
| Check | The punching shoulder isn’t pushed far forward. | KTA 44 |
| Mistake | The elbow swings out to the side. | KTA 44 |
| Mistake | The fist turns over before it starts, or only at the very end. | KTA 44 |
| Mistake | The fist is pushed upward. | KTA 44 |
| Mistake | The fist is loose or the wrist is bent. | KTA 44 |
| Difference | The official texts differ about the turn of the fist. The Korean rules want it all along the way, as the figure does it. The World Taekwondo Federation’s guidelines say that the fist turns only at the last moment. Do it the way your instructor teaches it. | KTA 44; WTF 23 |
| Difference | The first ITF pattern has a middle punch too. The short form of its name there is Ap Joomuk Kaunde Jirugi. | ITF booklet 1 3 |

#### Knifehand strike (Sonnal-an-chigi, 손날 안치기)

Figure: taegeuk-3, pose 11.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | This strike goes from the outside to the inside with the edge of the open hand, on the side of the little finger. | Kukkiwon 23, 74 |
| Step 1 | **Step.** Start with your left foot in front. Step forward with the right foot while your arms get ready. | the figure only |
| Step 2 | **Striking hand.** Open your left hand, with the fingers together, and lift it out to the side with the elbow bent. The figure lifts it as high as its head. | Kukkiwon 23; KTA 29 |
| Step 3 | **Other arm.** The figure holds its right arm bent in front of its chest. | the figure only |
| Step 4 | **Way.** Swing the left hand in to the middle. It turns on the way. The right fist goes back to your hip. | KTA 44; Kukkiwon 23 |
| Step 5 | **Finish.** The edge of the hand stops at the height of a neck. The elbow is still bent. Don’t straighten it. | KTA 46, 47; KTA 44 |
| Step 6 | **Together.** Your foot and your hand arrive at the same time. | DTU 2; KTA 29 |
| Check | The hand is as high as your own neck. | KTA 46, 47 |
| Check | The elbow isn’t straight. | KTA 44, 47 |
| Check | The fingers are together and the wrist is straight. | KTA 29 |
| Check | The other fist is at your hip. | the figure only |
| Mistake | The hand pushes or stabs forward instead of swinging. | KTA 46, 47 |
| Mistake | The elbow is fully straight. | KTA 44, 47 |
| Mistake | The arm strikes flat, level with the floor. | KTA 44 |
| Difference | The official texts we found don’t say how high the hand starts. Ask your instructor. | no text found (the page says so) |
| Difference | The ITF pattern Won-Hyo has an inward strike with the knife-hand too. The short form of its name there is Sonkal Nopunde Anuro Taerigi. | ITF booklet 4 4 |

#### Target kick (Pyojeok-chagi, 표적차기)

Figure: taegeuk-7, pose 28.

| Part | What the page says | Sources |
| --- | --- | --- |
| What it is | The foot swings from the outside to the inside. In forms, your own open hand is the target. | Kukkiwon 12, 21 |
| Step 1 | **Hand.** Start with your left foot in front. Hold your left hand open in front of you, at the height of your face but well away from it. The figure’s arm is almost straight. This hand is the target. | Kukkiwon 21; DTU 11; KTA 52 |
| Step 2 | **Knee.** Lift your right knee in front of you, with the leg folded. | KTA 45; Kukkiwon 12 |
| Step 3 | **Way.** Swing the foot from the outside to the inside. The knee points up. | Kukkiwon 12 |
| Step 4 | **Touch.** The inside edge of the foot meets the palm. The hand waits there and doesn’t move. | KTA 52; DTU 11; Kukkiwon 12 |
| Step 5 | **Back.** Fold the leg again and put the foot down softly. The figure stops before this part. | WTF 33, 34 |
| Check | The target hand stays still. | KTA 52 |
| Check | The target hand is in front of the middle of your body. | DTU 11 |
| Check | The heel of the standing foot is on the floor. | KTA 45 |
| Check | You look at the target. | KTA 45 |
| Mistake | The hand moves to meet the foot. | KTA 52 |
| Mistake | The standing heel lifts. | KTA 45 |
| Mistake | The kick is high, but the steps before it are skipped or not done well. | KTA 45 |
| Difference | Kukkiwon uses the English words “crescent kick” for another kick, Bandal-chagi. | Kukkiwon 14, 21 |
| Difference | In competitions, the hand and the kick are at the height of the face. The official texts we found give no height for beginners. Ask your instructor how high to hold the hand. | KTA 52; DTU 11 |

#### Left out, and why

For all of them the start and the end of the move fit the texts unless noted. If the figure is corrected, a page can be added with one entry in the data file.

| Technique | The text | The figure |
| --- | --- | --- |
| High block | KTA 42: more than one fist between the blocking hand and the face or body is a mistake, also on the way; the elbow rising first too | On the way up the wrist is about 45 cm in front of the middle of the body, about three fists from it |
| Middle outward block, knifehand block, double knifehand block | KTA 41, 42: the hand passes in a slight curve at about the height of the upper lip | Straight, never higher than the shoulder: about 20 cm lower |
| Backfist to the front | KTA 44, 47: the striking arm passes inside the pulling arm; outside is a mistake | It passes about 17 cm outside |
| High punch | KTA 44, DTU 4: the elbow brushes the body | The elbow moves about 10 cm away from the side |
| Front kick, jump front kick | WTF 33: the standing foot turns; DTU 4: by 45 to 90 degrees | The standing foot stays straight ahead, in all lessons |
| Side kick | KTA 45, DTU 5: the heel is higher than the front of the foot; DTU: the standing foot turns 180 degrees | The toes are about 6 degrees higher; the standing foot turns 140 degrees |
| Roundhouse kick | KTA 45, 50, WTF 34: the foot travels level | It rises steeply, from about 0.96 m to 1.51 m |
| Elbow strike | WTF 30, KTA 48, DTU 8, 13: at the height of the jaw | The elbow ends 9 to 10 cm below the chin |
| Spearhand thrust | KTA 44, 47, DTU 7: pressing and thrusting together | The hand presses first |
| Assisted block | Kukkiwon 45, 48 only say what it is | No steps to compare |

The front kick matters most: beginners ask for it first, and one value (how far the standing foot turns) would settle the difference. It touches about 45 poses in the lessons, so it belongs to the drawing of the kicks.

#### Still open

- If a movement of these eleven poses is changed, a test says that the still picture is old. Then read the page again and take the picture again (`scripts/render-basic-stills.mjs`).
- If the drawing of the punches with a step is corrected, the middle punch can show a step again.
- Tried in one browser engine only, not on a real phone or in Safari and Firefox.

### Lists begin on the first screen of a laptop

#### What changed and why

- **On a laptop (1280 × 720) the page heads took the first screen.** The first event stood at 773 px, the first form at 775 px, the first technique at 870 px, all below the edge. The five pages that are lists (events, forms library, technique finder, word list, word practice) have a low head now: name, one line, and what belongs to it. The first event stands at about 445 px, the first forms at about 500 px, the first technique at about 560 px. Pages that are read keep their head; in a window up to 800 px high it is a little lower.
- **Events: the tabs and the major championships share one row**, tabs first, because they say what the list shows. The link to the tournament checklists stands beside the name. "More filters" no longer takes a whole row while it is closed.
- **ATA has a shortcut to its majors**, as USATKD, AAU and ATU have. The data already marked them (World Championships, Fall and Spring Nationals, H.U. Lee Classic, ATA Euro).
- **The technique finder says things once.** The number of techniques, poses and lessons stood on the page three times. The way to the step-by-step pages and to "Which move is this?" stands above the list, not below 91 groups.

#### How it was checked

- Pictures and measurements at 1280 × 720, 1024 × 768, 900 × 700, 390 × 844 and 320 × 568: nothing is wider than the window, the filters keep their places, a phone sees what it saw before, plus the fourth shortcut.
- The tests about the order of the events page and about the row of shortcuts follow the new layout.

#### Open

- The head of the home page, the lessons and the text versions was left as it is.

### Belts in order

Checked on December 24, 2026.

#### For docs/IMPROVEMENTS

- **A new page, "Taekwondo belts in order" (`/belts.html`).** People ask what comes after a green belt or what a camo belt is, and the site had no page that showed it. The page has one list each for WT / Kukkiwon, ITF and ATA, from white to black. Each row has a drawn belt with a black outline, its name, its grade, and the form learned at that belt with a link to its lesson, or "no lesson here yet".
- **Choosing the style.** A row at the top, or the address (`?org=wt`, `?org=itf`, `?org=ata`). A link to a part, such as `#bo-itf-colors`, opens its style. Nothing is stored, so the privacy text stays as it is. The style remembered by the two word pages is not used, because the privacy text names only those pages. Without JavaScript all three lists stand below each other.
- **WT schools differ, and the page says so first.** "Every WT school can choose its colors. Ask yours." The list is one common order. Denmark, Germany and USA Taekwondo's forms events are shown as examples of other ways, each small belt with its name and grade under it.
- **What the colors mean.** The ITF text is now in one data file and is written into this page and the belt test page. For the Kukkiwon and for ATA the page says that we found no meaning for each color. ATA's own picture of a pine tree and a rock is told in one sentence.
- **Black belts.** Tables with the least times and ages: poom and dan from the Kukkiwon, degrees from the ITF by-laws and from ATA's test requirements.
- **Stripes do not mean the same everywhere.** In ITF and the common WT order, a yellow belt with a green stripe comes right before green. In ATA it is still a yellow belt, and camo comes next. The page says both, and what ATA's black, yellow, blue, red and green stripes stand for.
- **Which belt comes next** is answered for white, yellow, green, blue and red, each time for all three styles. The search leads to the right line.
- **Eight questions**, among them stripes and tags, red or black belt, camo, how long to a black belt (no promise), and changing schools.
- **Printing.** One sheet for each style, to hang up. It also works in gray, because every belt has its name beside it.
- **Ways to the page.** Start here (parents), first class, belt test, the belt filter of the library, the footer, the sitemap, the site's search, and a share picture. The searches "belt", "belt colors" and "belt order" now lead here. Before, the first two led to the forms library and the third was a search word of "My school's forms".

#### Sources (all read December 24, 2026)

The full list with addresses is in `data/belts.json` and on the page. What each was used for is in `docs/belts-guide.md`.

- WT order: British Taekwondo (picture of ten belts); Deutsche Taekwondo Union, rules of September 12, 2026, page 4.
- WT examples: Danish rules of 2012; USA Taekwondo Poomsae rules, in effect from January 1, 2027.
- Kukkiwon: regulations of May 8, 2026; rules of June 1, 2026, Table 1. Both in Korean.
- ITF: by-laws 1/2025; the pattern table of the encyclopedia; the federation of Ukraine; New Zealand handbook; ITF article; ITF Deutschland, rules of 2014.
- ATA: tournament rules 2026-2027; nine form sheets (the belt and grade stand only in their file names); kids manual, pages 4, 8 and 9 of the PDF (grades, the two steps, stripes); Tigers page; test requirements of December 3, 2025.

#### What was checked

- Tests: `tests/belts.test.mjs` (17 tests), and other test files that belong to the changed pages. All passed when last run. The whole test suite was not run, as agreed.
- The new tests were tried against 13 deliberate mistakes. 12 were noticed. Taking "camo belt" out of the finished search index was not, because the question on the page is found without it. Taking out all the new search words was noticed.
- Every generator reports that its files are in sync.
- Browser: widths 320, 360, 390, 402, 750, 768, 844, 1024 and 1280. No sideways scroll. Letters at 200 % at 320, 390 and 1280: text wraps, wide tables scroll inside their own frame.
- Real presses on the row at the top, the Tab and Enter keys, links to parts, no JavaScript, and the browser's accessibility tree. No real screen reader was used. Chrome was the only browser.
- Print to PDF: one page for each style (WT on A4, ITF and ATA on Letter), three pages without JavaScript. ATA was looked at in gray.
- As a parent with "yellow with a green stripe": it is in the first list, 7th geup, Taegeuk 2, and the question about stripes explains it. As an ATA child with a camo belt: the search answers it, and the ATA list shows it. As an adult who changes from ITF to WT: "Do I keep my belt" says that the new school decides and that the Taegeuk forms are new.

#### Corrected after a review

- The answer about stripes was wrong for ATA children: it named only black stripes as different there. Now see above.
- The page said that ATA's form sheets give the grade and the belt. They do not. The grades now come from the kids manual, which shows every belt with its grade, and the page says that the forms are matched by the file names of the sheets.
- "What comes after yellow belt" found only ATA answers, and "next belt after orange" nothing. Both are answered now.
- The small belts of other federations had no names beside them.
- The test of the black belt tables did not look at the ages of the ITF degrees and at two ATA rows. It now compares every cell.
- Ten more deliberate mistakes were tried against the tests, and all were noticed.

#### Found and corrected on the way

- The 8th dan needs 8 years after the 7th, not 7. It was typed wrong first and corrected against Table 1. The German rules say 7.
- The ATA Tigers page says ages 4 to 6. ATA's tournament rules recommend 3 to 6. The page follows the program's own page.
- With very large letters, "(no lesson here yet)" pushed the page sideways. Fixed.

#### Open

- The meaning of a gold stripe along an ATA belt was not found. The tournament rules only allow it. The kids manual shows a black one for the "decided" step.
- The stripes come from ATA's manual for the kids' program of 2023. Whether adults' and Tiger classes use the same colored stripes is not in it.
- That some schools call a stripe a "tag" or "tip" is common speech, without a source.
- The Danish rules are from 2012. The page says so beside the example. Whether there are newer ones is not known.
- The page is long on a phone (about 9,000 to 10,300 px), mostly because of the tables, questions and sources. The list comes first.
- An instructor from each style should look at the lists before they are called complete.

#### Pictures in this folder

`390-*`, `1280-*`: the page. `big-320`: letters at 200 %. `focus`: keyboard. `gray-ata`: print in gray. `others-390`, `next-390`, `stripe-390`: the parts changed after the review. `print-*`: the sheets. `share-picture`: for links.

### Theory questions for your belt test

#### What is new
A page, `theory.html`. A visitor chooses the style (WT / Kukkiwon or ITF) and the form of the test, and gets ten questions. There are two ways: say the answer and then look, or choose from four answers. What was not known comes again, and stands at the end with a link to its place on the site. A sheet with 10 or 20 questions and lines prints with the answers on a second page.

Style and form are in the address (`?org=itf&form=do-san`). The style is the one the word pages remember; choosing one here changes it there too. Nothing else is stored. A running round is kept in the browser's history of that tab, so Back from a lesson and a reload bring it back. The privacy text on About names the page.

#### Where the questions come from
`scripts/build-theory.mjs` makes `data/theory.json` from the forms library, the lessons, the word list, the official list of forms for black belt tests, the belt test page (colors, oath) and the timeline. A corrected fact corrects its question. `js/lib/theory.js` makes the questions, rounds and sheets.

Written by hand are only:
- `data/theory-facts.json`: the wording of five history questions, clearly wrong answers for tenets and oath, what the Kukkiwon says of Koryo (a short answer and one sentence), and the four lists of the page.
- `asked` in `data/form-notes.json`: the names and numbers of the six ITF patterns in a few words. A test compares them with the longer texts.

Kinds of questions. Both styles: number of movements, meaning, first and last technique, words in both directions, counting, dates. WT: signs of the Taegeuk forms, kihap, the form that is always in a Kukkiwon black belt test. ITF: person, meaning of the number, typical belt, tenets, oath, belt colors, founder.

#### What makes a round
- WT: four questions about the own form, three words, two about earlier forms, one about counting or history. ITF: three, three, two and two, because an ITF grading asks more about tenets, oath, belt colors and history.
- Words that are new at the own level come first, but take at most two of the three places. The third is a word of an earlier level. After that, what was asked least often in this sitting comes first. In 20 rounds a student now meets 60 different words. Before, a Koryo student met three and a Do-San student eight.
- For ITF, tenets, oath, colors, history and counting take turns, so each comes within three rounds. The color of the student's own belt comes before the others. A sheet of 20 always has a question about the tenets.

#### Decisions
- **ITF names for the first and last technique.** The lessons call the first move of Do-San an outside block. In ITF it is a side block, and an outside block is another technique. The answer and the sheet now show both names, as the word questions do: "Side block (in the lessons: Outside block)". Dan-Gun has "Guarding block" and Yul-Gok "Double forearm block". The names come from the word list. With four answers only the ITF names stand there, because a second name in brackets would show which one is right. The question then says "Choose its ITF name", and the explanation gives the name in the lesson.
- Names that the word list does not have (middle punch, high punch, forearm guarding block, reverse knifehand block) stay as the lessons have them. None of them is the name of another ITF technique in the word list.
- Korean letters with a figure in them (2보맞서기 for two-step sparring) would show the right answer. They come with the explanation, as on the word page.
- Koryo: the short answer names the Goryeo Kingdom and the seonbae, because the Kukkiwon's page explains the name with the seonbae.
- A group with too few words takes its wrong answers from the nearest group: blocks for a block, words about training for Taegeuk and Jang.
- **No ATA questions.** We found no open list of what ATA schools ask, and there are only three ATA lessons. The page says so and leads to them.
- Typical belt is asked for ITF only, and not for Chon-Ji. The belt right beside the usual one is never a wrong answer.
- No kihap question for ITF: the lessons mark none.
- Pairs that never stand together: signs for light (Taegeuk 1 and 3) and water (2 and 6), names Geon and Gon, techniques the move quiz already keeps apart, and Do-San beside Joong-Gun when the number is asked.
- "What is One in Korean?" is not asked, because Hana and Il are both right. "What comes after Net?" is asked instead.
- No question about the Korean flag: we found no grading paper that asks for it.
- The dates of the Kukkiwon and WT are asked from Taegeuk 7 on. The Danish rules list history at that grade, but not these dates. They stand on our history page with their sources.

#### Sources read
- ITF New Zealand, syllabus sheets: https://tkddigitallibrary.co.nz/wp-content/uploads/2020/08/Syllabus-Check-Sheets.pdf
- Theory tests of a New Zealand club: https://tkddigitallibrary.co.nz/wp-content/uploads/2020/08/Coloured-Belt-Theory-Tests-1.pdf
- Oxford University Taekwondo Club, 10th kup: https://users.ox.ac.uk/~outkd/10kup.html
- Danish Taekwondo Federation, rules of 2012: https://www.taekwondo.dk/files/Dokumenter/Statisk/Love_Politikker/Afsnit_8_regler_for_graduering_2012.pdf
- Kukkiwon on Koryo: https://www.kukkiwon.or.kr/eng/board/read?boardManagementNo=55&boardNo=1356&menuLevel=3&menuNo=72

#### What was checked
- 500 rounds for each of the 20 forms and both ways: ten questions, one right answer, four different answers, no empty text, each kind appears. Every link leads to a place that exists. Sheets have as many answers as questions.
- Twenty-three faults were put in on purpose (for example a wrong fact, similar signs, no repeat, no protection against a double tap, only new words, the lessons' names in ITF). The tests noticed each one.
- In Chrome at 320, 360, 390, 402, 750x292, 768, 844, 1024, 1280 and 1920 px: nothing wider than the window, no button under 44 px. With letters at 200 % at 320 and 390 px too, and the Stop button stays whole there.
- Print: two pages for 10 and for 20 questions, on Letter and A4, for eight forms with several sheets each. A sheet that has both the oath and the tenets needs more lines, so its lines stand a little closer. Such sheets were printed for all six ITF forms. The belt test plan still prints on one page.
- Three visitors: a child with Do-San who comes from the belt test plan, looks at the lesson and goes back; an adult with Koryo and only the keyboard; an instructor who prints a sheet for Won-Hyo.
- Not checked: Safari, Firefox, a real printer, a real screen reader. The whole test suite was not run.

#### Tests changed on purpose
- `tests/belt-test.test.mjs`: the plan has one more link.
- `tests/itf-words.test.mjs`: the search for "itf theory" now shows this page first. The section of the belt test page must still be among the results.
- `tests/social-cards.test.mjs`: the new page has its own picture.

#### Open
- At 320 x 568 the Start button is just below the first screen.
- ITF schools can use longer names than this page, for example "low outer forearm block". The page says that names differ.
- In the lessons themselves the ITF moves keep their names. Only the theory questions and the word list show the ITF names beside them.
- The lessons have no link to the page, because it would need a new line.

### Korean names of the movements in all lessons (point 36)

- **The names are there.** Under the English name of a pose, the lesson now shows its Korean name in Korean letters and in ours: "왼 아래막기 Wen-arae-makgi". The same line is in the list "All poses" and in the text versions, also on the printout with the words. Before, only Taegeuk Il Jang had Korean names, in Korean letters only.
- **WT / Kukkiwon forms: 490 of 499 poses.** Nine poses show no name, because no source gives a sure one: Koryo 30 and 38; Sipjin 4, 9, 13, 18, 22 and 30; Jitae 16. Those lessons say so. The spelling is that of Kukkiwon's book of technical terms (2011). Where a name is not in it, the other sources are the poomsae rules of the Korea Taekwondo Association (2026), the referee guidelines of the World Taekwondo Federation, the two poomsae books of the Danish federation (1999) and the cards of the German Taekwondo Union (2025). A pose with two techniques (Taegeuk Il Jang 6 and 11, Taebaek 32) has both names, each Korean name with its reading beside it.
- **ITF patterns: every movement.** The names follow the ITF Germany booklet for each pattern, some of them shortened. Four names in Joong-Gun are not the booklet's: the backfists (movements 14 and 17, "yop taerigi") and the wrist releases (15 and 18, "jappyosul tae"). They are the names in the Korean dictionary of ITF New Zealand; the booklet has "bakuro taerigi" and "pulgi tungja". The lesson and the text version say so, with a link to both. The closing return has none. Korean letters stand only where ITF Japan prints exactly the same name: 100 of 162 movements. Where the ITF's own English word is another one, it stands in front: "ITF: rising block · …", "ITF: sitting stance · …".
- **ATA Songahm forms: no Korean names.** No source was found, and the lessons say so in one sentence.
- **One place for the names.** They are in one file for each style, with the source of each WT name. The lessons, the text versions and the technique finder all read it. WT names are counted by pose, ITF names by movement; the file says which. The old list inside Taegeuk Il Jang is gone.
- **Each lesson and text version says where the names are from**, with links, and that a school may use other words. The text version also links the words of the form that the glossary explains.
- **Nothing moves from pose to pose.** The box under the picture keeps room for the longest name with its instruction. The heights were measured with the names of all 748 poses, on the page from 320 to 1440 px wide and in Study view from 320 × 568 up. To keep picture, Play, name and instruction on the first screen of a phone, the picture there is 34 instead of 37 percent of the screen height. In a low window in Study view the Korean name follows the English one on the same line. Study view fits without scrolling at 750 × 292, 402 × 714 and 844 × 390, checked with the poses that have the longest texts. At 320 × 568 it scrolls 76 px; it was 44 px before.
- **"All poses" is longer inside its own scroll box**, which has the same height as before. At 390 px the rows of Koryo are together 19 percent longer, those of Yul-Gok 33 percent: many ITF names need two lines. At 320 px it is 36 and 58 percent.
- **On paper:** the printout with the words has the names. The chart with the pictures does not: for six forms they would have cost one more sheet. The section with the sources adds a sheet to some printouts with words.
- **Stances in the technique finder.** "Back stance", "front stance", "horse stance", "L-stance", "sitting stance", "뒷굽이" or "niunja sogi" now find the poses in that stance, and each says so: "in a back stance (L-stance)". "Back stance block" finds the blocks in it. The names of the stances are also found written apart or with a k: "ap gubi", "apkubi", "dwit gubi", "앞 굽이". With "itf", "wt" or "ata" in front, a search shows only that style: "itf back stance", "itf side kick". A kick has no stance there. The stance is the one of the lesson's own figure.
- **Korean names in the searches.** "아래막기", "arae makgi", "arae makki", "najunde makgi" and "Chookyo makgi" find the technique in the finder. The forms library and the site search lead there; the site search also does it for names that only the finder knows, such as "ap chagi", "아래막기", "sitting stance" and "L-stance", below the word of the glossary. In our letters a word must be whole: "palm" does not find Palmok, the forearm.

#### What was checked

- Every WT name was compared with the research list, 499 poses, no difference. Tests compare lessons, lists, text versions and finder with the name files, and the finder is also tested on the page itself, not only on its data.
- The names of all six ITF patterns were compared word by word with the lines of the booklets. Apart from spelling ("Yop Apcha", printed "yopapcha") and left-out words, only the four in Joong-Gun differ. The booklet and the dictionary were read again for these four.
- The height of the box was measured again for the three poses with two names, from 320 to 1440 px and in Study view. Up to 389 px wide it got 2 px more room. The printout of Joong-Gun with words has as many sheets as before the added sentence.
- Looked at: Taegeuk 1, Taegeuk 8, Koryo, Yul-Gok and Songahm 2 at 320, 390, 1024 and 1280 px (not every form at every size), Study view, Koryo and Yul-Gok with letters at 200 percent, and the printed text versions of Taegeuk 8 and Yul-Gok.

#### Open

- **Spelling of three ITF words.** The booklets and our glossary write Chukyo, Nullo and Kiokja; the research list had Chookyo, Noollo and Giokja. The lessons use the first; the finder finds both.
- **Backfist and wrist release in Joong-Gun:** the sources disagree. An instructor may prefer the booklet's words, "Bakuro Taerigi" and "Pulgi Tungja".
- **62 ITF movements have no Korean letters**, because no list with exactly that name was found.
- **No instructor has read the names yet.** That would be worth doing, first for the ITF names that are shortened.

### Small changes

#### What changed and why

- **Learning resources** left out pages that visitors looked for there: draw a form, the videos, the history. They are in the list now, with the new pages on basic techniques, belts and theory. A test compares the list with the footer.
- **Search:** "USA Taekwondo" leads to its part of the tournament guide first, not to a heading on the belts page.
- **Belt test plan:** "Let the page draw one of your forms" opened an empty list, even with a form chosen. Now it opens the list of the black belt test that always has the form (Koryo, Keumgang, Taebaek, Pyongwon, Jitae), or the visitor's own list from the first form of the style up to the chosen one.

### Kicks and steps

The figure's front kick, side kick, roundhouse kick and steps now follow the texts for the Kukkiwon forms. Each is one general rule in the drawing, not a correction pose by pose. The ITF and ATA forms are unchanged. The three kicks each have a technique page.

#### What changed

"Poses" counts the held poses in the 14 Kukkiwon forms.

| Movement | Before | Now | Source | Poses | An instructor should look at |
| --- | --- | --- | --- | --- | --- |
| Front kick, with the three jump front kicks of Taegeuk 8 | The standing foot pointed at the target all the time | It turns out by 45 degrees on its ball while the leg goes out, never before. The hips open by 20 degrees | World Taekwondo Federation guidelines, p. 33 (it turns); German cards, p. 4 (45 to 90 degrees); Korea Taekwondo Association, p. 45 (turning early is a mistake) | 52 | Is 45 degrees enough? The chest stays square to the target |
| Side kick, with the two turning side kicks of Pyongwon | The toes of the kicking foot were a little higher than the heel. The standing knee was bent by 24 degrees | The heel is higher by 12 degrees. The standing knee is bent by 15 degrees | Korea Taekwondo Association, p. 45; German cards, p. 5; guidelines, p. 35 | 18 | The standing foot still turns by 140 degrees, not 180 |
| Roundhouse kick (Taegeuk 6, poses 9 and 20) | The foot rose steeply from below. The standing foot turned by 105 degrees, and its knee was bent by 36 | The knee comes up first, then the foot swings around on one level. The standing foot turns by 135 degrees, and its knee is bent by 11 | Guidelines, p. 34; Korea Taekwondo Association, pp. 45 and 50 | 2 | The standing foot: the Kukkiwon's own demonstration turns it less, about 90 to 100 degrees |
| Steps | The foot was lifted (about 11 cm on average with all kinds of steps) and came down flat | It brushes along the floor and comes down on the ball, then the heel. In 154 of 168 long steps the ball stays under 6 cm; before it was 20 | Korea Taekwondo Association, pp. 38 to 40 | none, only the way | Taegeuk 2, pose 2, close to the feet |
| Foot after a kick | It came down flat | It comes down on the ball first, and hips that opened close again on the way | the same pages; guidelines, p. 33 | none, only the way | Taegeuk 4, pose 11 |

The steps that do not come down ball first are stamps, stances in which the heel stays up (cat and cross stance), and steps in which the foot has stood since the first part of the movement.

#### The choices

- **Front kick, 45 degrees.** The task was to take the smallest turn that a text supports. The German cards say 45 to 90. The guidelines say that the foot turns, without a number. A foot that already stands turned further, as in a back stance, stays there.
- **Side kick, 140 degrees stays.** The guidelines (p. 35) want the toes backward, without a number. The Korean text wants the heel toward the target. Only the German cards say 180. 140 is more backward than sideways, so it agrees with two of the three. The page tells about the 180.
- **Roundhouse kick, 135 degrees.** The guidelines (p. 34) say that the toes point backward. 135 is the smallest turn that is more backward than sideways. The demonstration shows less than the text. The text was followed. The page names the text and the figure's 135 degrees, but not the demonstration.
- **ITF and ATA.** No text of theirs was found that asks for these changes. An ITF school (Kido Kwan) writes that the standing foot must not turn at the moment of impact, so turning it there would be wrong. ITF steps go up and down on purpose.
- **Balance.** With the standing foot turned further, the weight fell 2.7 cm beside it in one roundhouse kick. The hips now stand further back, and the weight is over the sole.

#### The other kicks

- **Target kick** (Taegeuk 7, poses 28 and 31) and **knee strike** (Taegeuk 7, poses 20 and 24): compared with the Korean text (p. 52), the German cards (pp. 10 and 11) and the Kukkiwon's film. Nothing clearly differs, so they are unchanged.
- **Axe, twisting, back and hook kicks** are in none of the 23 lessons.
- **Jump front kick** (Taegeuk 8, poses 4 and 5, and pose 28 after the front kick of pose 27): differs, and is not repaired. The Korean text (pp. 53 and 54) wants the second kick before the first foot touches the floor. The Kukkiwon's book of terms (p. 16) also has both kicks in one jump. In the figure the first foot comes down flat about a third of the way into the second kick. Only then the figure hops and the second leg stretches. The version before did the same. The heights fit: first the trunk, then the face.
- **Flying side kick**: the lessons have turning side kicks in Pyongwon. They follow the side kick.

#### Compared with the version before

All held poses and all ways into them of all 23 forms were compared.

- **Held poses:** only the 72 kicks above differ. Front kick: legs up to 7.7 cm, the standing foot by 45 degrees, arms not at all. Side kick: legs up to 3.6 cm, foot tilted by 17 degrees, body and arms 1.2 cm higher. Roundhouse kick: legs up to 9.8 cm, body and arms up to 3.8 cm.
- **Ways:** in steps and landings the legs differ by up to 10 cm, and the body with the arms by up to 4.7 cm. Eight ways that are listed as standing still differ too: each has a real step in it.
- **Target kicks and knee strikes:** no difference.
- **ITF and ATA forms:** no difference at all.
- **Hands and arms** were not touched. They only move with the body.
- **The recorded voice:** all its sentences about kicks and steps are still true.

#### The new pages

Front kick, side kick and roundhouse kick are in the list of basic techniques, in the search and in the glossary. Every step, check and mistake names its source in the page data.

- The line at the top of the front, side and roundhouse kick pages also says: "Kick into the air with nobody near you, and don't snap the knee straight." On the target kick page, where your own hand is the target, it says: "Kick only your own hand, with nobody near you, and don't snap the knee straight."
- No taekwondo text was found that warns of snapping the knee without a target. General medical and training pages only say that forceful kicks can hurt the joint. So the page gives a careful instruction and no medical claim.
- No source was found for holding on to a wall or a chair. It is left out.
- No official text gives a height for beginners. The pages say so and send the reader to the instructor.
- There is no page for the jump front kick, because the figure and the texts differ (see "The other kicks"). The Korean text (p. 53) also asks for a landing about one step forward. The heights are in the German cards too (pp. 12 and 13).

#### What was looked at

- Front kick: Taegeuk 1, 4, 5, 7 (from a cat stance), 8 (two in a row), Sipjin and Pyongwon (followed by a turning kick). Side kick: Taegeuk 4 and 5, Koryo (two in a row), Taebaek and Jitae. Roundhouse kick: both, because there are only two. Steps: Taegeuk 2 and 3. Each from front, side, above and close to the feet.
- The three kicks in the real lesson at normal speed, one picture every 33 milliseconds.
- The three pages at nine sizes from 320 to 1280 pixels, also with letters of double size: nothing sticks out, and all buttons are at least 44 pixels. Keyboard and reduced motion work.
- All 72 new pose pictures, four form pictures and three technique pictures. Five link pictures and the general link picture, which shows the side kick of Taegeuk 4, were made again and looked at.

#### Tests

- New tests for the kicks and the steps. Each repair was undone for a moment, and its test failed.
- Every kick page has to say at the top what to kick: the air, or your own hand if that is the target. The test fails with the sentence the target kick had before.
- Two older limits are a little higher: the greatest speed of a limb from 2 to 2.05, and the greatest acceleration from 18 to 19.5. In the front kick the hips open, so the foot has 3 cm further to go in the same time; in Taegeuk 8 the foot that turned out has 45 degrees more to turn in the next step. The reasons stand in the tests.
- One control number in the test of drawn details changed from "more than 20" to "20 or more", because the open hips move one thigh.
- The stored fingerprints of poses and ways were written again for the Kukkiwon forms.

#### Open

- An instructor should decide on the standing foot in the side kick (140 or 180 degrees) and in the roundhouse kick (135, or about 90 to 100 as in the demonstration).
- An instructor should look at the two double kicks of Taegeuk 8 (poses 4 and 5, 27 and 28): the figure puts the first foot down between the kicks, the Korean text does not. A repair changes the jump itself and is a task of its own.
- When this is merged with other changes of the figure, the stored fingerprints and all pictures with a kick must be made again.

#### Sources

- World Taekwondo Federation, Poomsae Scoring Guidelines for International Referees: https://d17nlwiklbtu7t.cloudfront.net/983/document/Poomsae_scoring_guidelines.pdf
- Korea Taekwondo Association, Competition Rules 2026 (Korean): https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf
- German Taekwondo federation, Poomsae Cards, May 2025 (German): https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf
- Kukkiwon, Taekwondo Technical Terminology, 2011: https://research.kukkiwon.or.kr/homepage/boardMedia/11621
- Kido Kwan, on the ITF front kick: https://kidokwan.org/?p=557

Pictures: `before-after-…` (red: before, green: now), `real-speed-…`, `new-pose-pictures`, `pages`.

### Arms: the ways of the hands follow the official texts

#### In short

In the WT lessons the hands now take the ways that the official texts describe. The change is one rule for each technique in the drawing itself, not pose by pose. Seven new pages show how to do these techniques. The ITF and ATA lessons did not change at all.

Sources: World Taekwondo Federation, Poomsae Scoring Guidelines for International Referees (WTF); Korea Taekwondo Association, Competition Rules 2026, in Korean (KTA); German Taekwondo Union, Poomsae Cards, May 2025, in German (DTU); Kukkiwon, Taekwondo Technical Terminology, 2011 (KKW); Danish Taekwondo Federation, Official Taegeuk book, 1999, in Danish (DTAF).

#### What changed

One fist is about 10 cm wide. The height of the upper lip is 65.5 cm above the hips, the chin 58.5 cm. "Way" is the greatest distance between the old and the new way of a hand or elbow, the middle value of all poses of the kind.

| Technique | Before | After | Source | Poses | Way |
| --- | --- | --- | --- | --- | --- |
| High block | The fist went up 23 to 38 cm in front of the body and the face, 5 to 9 cm below the elbow | At most 9 cm in front of them, 3 to 5 cm above the elbow once it is at chest height (Jitae 9, an open hand: at most 12 cm in front, 2 to 3 cm above) | KTA 42, WTF 17 | 9, and 2 with an open hand (Jitae 9, Taebaek 10) | 24 cm |
| Middle outward block | The top of the fist was at most 40 to 45 cm high, below the shoulder | 61 to 68 cm, the height of the upper lip | KTA 41, WTF 19 | 9, and 2 high ones (Taegeuk 6, 10 and 14) | 34 cm |
| Knifehand block | The same | The same, measured at the fingertips | KTA 41, WTF 20 | 6 | 35 cm |
| Double knifehand block | The same | The same | KTA 42, WTF 21 | 15 | 41 cm |
| Middle punch with a step | The other arm was bent (112 to 114 degrees), its fist 14 to 25 cm beyond the middle | Stretched toward the target (156 degrees), 2 to 6 cm from the middle | KTA 44, WTF 23 | 30 | 18 cm |
| High punch | The elbow went 11 cm outward | It stays at the side; the other arm is stretched here too | KTA 44, DTU 4 | 2 | 21 cm |
| Backfist to the front | The fist passed 18 cm outside the other arm | It passes about 15 cm inside, between that arm and the body | KTA 44 and 47, WTF 28 | 7 | 26 cm |
| Elbow strike (Taegeuk 5: 16 and 18, Taegeuk 8: 33 and 37) | The elbow ended at 49 cm, 6 cm beside the middle, the fist 33 to 35 cm from the body's middle | 60 cm, 1 cm, 23 to 25 cm | WTF 30, KTA 48, DTU 8 and 13 | 4 | 22 cm |
| Spearhand thrust | The pressing hand was already down when the thrust began, and the thrusting hand sagged 5 to 11 cm below the straight line | The pressing hand starts in front of the chest and presses while the other hand thrusts. The thrusting hand goes straight from the hip to its end, at most 2.5 cm beside the line, with the forearm rising by at most 10 degrees | KTA 44 and 47, DTU 7 | 3 (Taegeuk 4: 3 and 5, Taebaek 32) | 23 cm |

All 748 poses of the 23 forms were compared with the version before. 658 are unchanged. The held pose is different only in the four elbow strikes, by at most 14 cm. The legs differ by at most 0.8 cm. One low block differs on its way because it follows an elbow strike. A punch that follows another technique in the same pose still starts where that one ended.

Four punches with a step kept their old way: Taegeuk 3, poses 13 and 15, and Taegeuk 8, poses 3 and 15. There the front foot only slides on after a block. The arm that blocked stays bent (at most 114 degrees) and is drawn back from there. For Taegeuk 3, KTA 46 takes points off when that arm is stretched out for the punch. For Taegeuk 8 no text says it (KTA 53 is silent), but the movement is the same.

Low block, inward block, palm block and knifehand strike kept their own ways.

The strike of a hand that passes such a place takes 0.04 seconds longer, so that no hand is flung. The start and end times of the poses, and so the voice, did not move. The spoken cues for these poses are still true.

#### Repaired after a review

A reviewer measured the first version of this change and found four flaws. All four were right.

1. The arm that made the knifehand block in Taegeuk 3 stretched to 156 degrees before the punch. It no longer does (see above).
2. In the high blocks the blocking fist went through the hanging sleeve of the other arm, 2 to 4 cm deep. The simple shapes that the movement is planned with don't show the sleeve. The arm that is drawn back now passes farther in front, and the blocking hand comes up behind it. On the way out the hand is at most about 1 cm in the sleeve in all high blocks, backfists and spearhand thrusts. In the backfists this was about 2 cm in the version before the change too.
3. The arm that is drawn back swung out to the side, more on one side than on the other (the elbow up to 37 cm from the middle, 27 cm at the hip). Now it is at most 30.5 cm in a high block and 29.5 cm in a backfist, the same on the left and on the right.
4. The thrusting hand of the spearhand went up in an arc, up to 11 cm above the straight line. Now it goes straight, and the pressing hand goes around it.

#### What follows the changed pose

- The four pose pictures, the picture of Taegeuk 5 in the library and its share picture show the elbow strike as it is now. They were looked at.
- The quiz takes its movements from the lessons and needed nothing.

#### New pages

High block, middle outward block, knifehand block, double knifehand block, spearhand thrust, backfist, elbow strike. The knifehand block and the double one have two pages: the hands start and end in different places (WTF 20 and 21).

- Every step, check and mistake names its text and page in the data file. What a step says was measured on the figure.
- Five pages also say where the texts differ from each other: the start of the high block, of the outward block and of the knifehand block, the place of the helping hand in the double knifehand block, and the height of the elbow strike.
- The glossary, the technique finder, the search and the overview link to the pages. It now says "How to do an elbow strike" and no longer "a elbow strike".
- The search index left its size limit of 72 KB with the new pages (72.7 KB). The limit was not raised. The lists of poses and of sources of these pages are no longer searched; the technique finder has the poses. It is now 71.2 KB, so there is less than 1 KB left for other new pages.
- The pages were looked at in widths of 320, 360, 390, 402, 768, 844, 750, 1024 and 1280 pixels, with normal letters and at 200 percent. Nothing sticks out.

#### What an instructor should look at once

1. High block, Taegeuk 2, pose 15: is the fist close enough to the body, and is the start right for your school? WTF 17 puts it in front of the belt, KTA 42 outside and below the other elbow. The figure follows WTF.
2. Outward and knifehand block, Taegeuk 4, pose 12, and Taegeuk 3, pose 12: the hand starts near the other elbow (WTF 19 and 20). KTA 41 wants it one fist below. The figure's hand is a little above.
3. The same blocks at the end: KTA 41 wants the fist in line with the shoulder and the elbow above the front thigh. In the figure the hand is about 10 cm farther out. Only the elbow strike's held pose was allowed to change, so this stayed, and the pages don't mention it.
4. Double knifehand block, Jitae, pose 37: the hand that goes back is as high as the shoulder, with the elbow bent sharply. WTF 21 says "naturally bent", and KTA 42 has its palm facing back.
5. Elbow strike, Taegeuk 5, pose 16: jaw height (WTF, KTA, DTU) against shoulder height (DTAF 79).
6. Middle punch with a step, Taegeuk 1, pose 5: the other arm is now stretched out clearly before it is pulled back.
7. Taegeuk 8, poses 3 and 15: is it right that the arm stays bent there, as in Taegeuk 3?
8. Spearhand thrust, Taegeuk 4, pose 3: the pressing hand moves inward and down, then under the elbow. Is that how your school presses?

#### Open

- The side blocks with the open hand (Taegeuk 7: 33, Koryo 28 and 36, Pyongwon 5, Jitae 26) still go straight. No text was found for their way.
- The side punches keep a bent arm at the start, although WTF 25 wants it extended.
- The backfists of Taegeuk 7 (11, 13, 27, 30) and Taebaek (34), and the elbow strikes into the hand, are other movements and stayed as they were. The new pages don't link to them.
- In a middle punch with a step the elbow goes about 5 cm outward.
- The pressing hand of the spearhand goes 4 to 5 cm below its last place and comes up again under the elbow. It has to leave room for the straight thrust. In the version before the change it was 7 to 12 cm.
- While the arms still get ready for a backfist, the fist touches the other sleeve for about a tenth of a second: at most 2.6 cm deep in Taegeuk 5 (12 and 14), 1 cm or less in the others. In the version before the change it was up to 2.9 cm, but only 0.5 cm in Taegeuk 5, pose 14.
- The high punch follows the texts now and could have a page.

#### Checks

- A new test measures the seven rules in all WT lessons. All seven parts fail with the version before.
- Four more parts were added after the review: the bent arm in Taegeuk 3 and 8, the straight line of the spearhand, the arm that is drawn back, and the drawn hands against the drawn sleeves. Each fails when its repair is taken out.
- Two parts changed on purpose. The four punches above are no longer in the list of punches with a stretched arm. The page test of the high block asked for the fist above the elbow from belly height on, which it only seemed to see because it looked at a few moments. It now looks at 51 moments: the elbow may rise at most 8 cm before the fist has passed it, and the fist then stays above it.
- The page test measures each new page's figure: start, way and end. Five of these fail with the hands' ways of the version before. The test for "a" and "an" fails with the old wording.
- The recorded fingerprints of the movements were renewed for the 11 changed WT forms, and those of the held poses for Taegeuk 5 and Taegeuk 8. The reason stands in the files. No limit in a test from before this change was loosened.
- Every kind was looked at in five or more poses where there are that many: twelve moments from the front, the side and above, next to the version before. Five poses were also looked at every 40 milliseconds. After the review the high block, the backfist and the spearhand were looked at again in this way, and three of the new pages with the moving figure. The punches of Taegeuk 3 and 8 are the same as in the version before the change.

Pictures in this folder: rows "BEFORE" and "AFTER" for each technique, five movements every 40 milliseconds, the seven new page pictures, and two of the pages.

### Learn a form piece by piece

#### What changed

**Repeat a part.** Each of the 23 forms is cut into 3 to 6 parts of 3 to 8 movements, 106 parts in all. Under "Practice" a visitor chooses "The whole form", "Part 1: 1 to 6" and so on, "Repeat this move" or "From … to …". Play then shows the part from its first movement to its last, again and again. Between two rounds there are 6 seconds (3 at double speed): for the first half the figure stays in the last pose and the picture says "End. Go back to where it starts.", then the picture fades in at the start of the part with "Once more, from movement 7." Voice and sounds are silent in that time. The line stands below the figure's feet, and beside its head where the picture is low, so that the last stance can be seen. A dark bar under the time line shows where the part is. Choosing a part starts nothing by itself; "Practice this part" in the list of poses does, and brings the player with Pause into sight.

**From … to ….** It opens with four movements from the one on the screen, and with one more where the fourth is a kick, so that the figure ends with both feet on the floor (Won-Hyo from 17: 17 to 21). Two numbers the wrong way round become one movement.

**Leaving a part.** A pose tapped outside the part goes on with the part that pose belongs to. Outside chosen movements it goes back to the whole form and plays on from there to the end of the form, also after Next or a pull on the time line. Previous and Next go by a whole movement while something repeats.

**Links.** `?part=2#player` opens a part, `?moves=17-20#player` opens movements. The link, copy and share buttons below the player hold the part while one is chosen. A link that names no part of the form says so and starts at pose 1. Links with `?pose=` work as before.

**One move at a time.** A switch beside Play, on every screen size. It is kept for the next lesson like the voice. It works with the whole form, a part or chosen movements; at the end of a part the button says "Again". Turned on in the pause between two rounds, it stops the lesson there. Until the lesson is ready, the switch and the buttons of the plan are off, like Play; a day that is checked by then counts.

**Where the other controls went.** First pose, Last pose, Small step back, Small step forward and Replay move are behind "More", each with its name. "More" opens over what is below it, so nothing moves. It closes with Escape (in full screen the next Escape leaves full screen), when the keyboard goes on to another control, and with a press on another control. Its own buttons leave it open. No control was removed.

**Names.** "Study view" is "Full screen" and "Leave full screen". "Voice on" is "Voice: on" with a loudspeaker sign. "Effects on" is "Effects: on". The buttons for one frame are "Small step back" and "Small step forward" and now move the figure by a visible amount (0.2 seconds of movement, stillness is passed over); before, one press changed a thirtieth of a second. The arrow keys still go by one picture. The same words are in the lessons, Start here, the belt test plan and About. The search also finds "study view", "full screen", "repeat a part" and similar words.

**A plan for some days.** Below the player: "Learn it part by part: 4 days" (one day for each part, and one for the whole form). Each day has "Practice part 2" and "Parts 1 and 2 together". A day can be checked off, and the closed line then says "day 2 is next". Checkmarks stay in the browser; About says so.

**Text versions.** A line "Part 2: movements 7 to 12" stands above the first pose of each part and leads to the lesson with that part. On the picture chart it stands on the picture, in the word print at the end of the first line. No form needs an extra sheet for it.

#### Where the forms are cut, and why

The base is the floor pattern of each lesson and its own list of movements, both already on the site. A part is one line of the floor pattern, with the steps that lead to the next line if these are fewer than three. It begins at a turn or a new line and ends in a stance one can stand in, never on a kick or inside a combination.

- Left and right that mirror each other stay together up to 8 movements (Koryo 1 to 8, Do-San 13 to 20). Longer ones are split between left and right (Taegeuk 8 from 24, Koryo 16 and 21, Pyongwon 6 and 14, 10 and 18).
- Pyongwon is cut after 13, not 12: movement 12 ends on one leg and a kick follows.
- Joong-Gun is cut after 26, not 25: 25 is a side kick, and the foot comes down in 26.
- Jitae 10, a slow high block without a step, stays with 5 to 9.
- Taegeuk 1: one pose holds movements 5 and 6, another 11 and 12, so no cut goes between them.
- A part takes about 20 to 65 seconds with the voice at 1×. The way back is at most about 3.5 meters.

These cuts are our own. No instructor has looked at them.

#### What was checked

- Real taps on a 390 × 664 phone screen. The child: opens the plan in Taegeuk 1, practices part 1, sees the end, the way back and the next round, turns on One move at a time, checks off day 1; the next visit says day 2 is next. The adult: taps movement 17 of Won-Hyo, chooses "From … to …" (17 to 21 is set), plays, takes a small step, takes the link, goes to full screen and back.
- Sizes 320 × 568, 390 × 664, 402 × 680, 402 × 714, 568 × 320, 750 × 292, 768 × 1024, 844 × 390, 1200 × 561, 1280 × 720 and 1280 × 900.  At 390 × 664 the picture grew from 192 to 236 px.
- Full screen with the whole form, a part and "From … to …", each with "More" closed and open, at 17 sizes from 320 × 568 and 568 × 320 to 1920 × 1080: nothing has to be scrolled and no button lies outside.
- The switch "One move at a time" pressed in both halves of the pause, at 1× and 2×, with and without the voice: the lesson stops once and no sound starts. Before, voice and effects could start and stop each other without end, and the page could freeze. Late messages from the sound are now ignored, and a stretch with nothing left to play is not started.
- A slow connection: a day checked before the lesson was ready stays checked.
- 390 × 664 on the page: picture, Play or Pause, name and instruction are on the first screen.
- Letters at 200 % (320 and 390 px), without the 3D view, with storage refused (the plan says that the checkmarks are not kept), with reduced motion (no fade), and with the Tab key.
- Printing: all 23 forms, chart and words, A4 and Letter, with and without the part lines: the same number of sheets.
- The new tests were tried against the code with one feature taken out at a time: a shorter rest, a wrong end, no link, no leaving of a part, no kept switch, no next day, a wrong cut, and each of the later repairs (the pause, leaving chosen movements, "More", early presses, the landing after a kick, the rows of full screen). A test failed each time.

#### Changed tests

Tests that named the old words or the old rows of buttons now name the new ones. In the test about hidden labels, the "From" and "To" boxes may be hidden while they are not in use. The test of the pose pictures lets a line about the part stand before a picture, and the test of a phone held sideways names the new height up to which the lowest rows are used (345 instead of 330 px). The test of "From … to …" now expects the landing after a kick, and the test of the pause the shorter line. The test of the lesson link and share texts passes the words of the link instead of a number.

#### Open

- "Full screen" fills the browser window; it does not hide the browser's own bars.
- In a low window held sideways, some secondary buttons are 34 to 40 px high, as before.
- On a page 320 px wide, and on wider phones with "From … to …", "More" has a row of its own. In full screen on a phone, the closed list then shows only the beginning of "From … to …"; the two numbers stand beside it.
- "From … to …" can still end on one leg where that is a stance of its own (a bending ready stance, for example), or where somebody chooses a kick as the end.
- Not tried on a real iPhone or Android phone, nor with a real screen reader.
- An instructor could look at the cuts; they are in one small file.

### Small changes (second round)

#### What changed and why

- **Word list on a phone:** the source references took a quarter of the list. They are folded now: "Show sources" brings them back, a word that a link leads to shows its source at once, and without JavaScript all of them stand there. The way to a lesson or to a step-by-step page has a line of its own. The whole list is about a sixth shorter, and counting to ten fits on one screen.
- **Home page:** it downloaded the whole calendar (670 KB, 48 KB compressed) to show one number. The sentence about the events is now written into the page when the calendar is updated (`scripts/build-event-pages.mjs`, part of `npm run sync`): about how many events are coming, in how many countries. The label "Worldwide" on that card said nothing and is gone.
- **Small hints a first-time visitor missed:** "Draw a form" says next to "1st poom" and "1st dan" which list has Koryo and one Taegeuk form (the 2nd poom or dan in the Kukkiwon's table). The belt test page calls its part about the styles "What tests ask for in WT, ITF and ATA schools". The forms library says "Draw a form, as at a tournament or black belt test".
- **Search:** "first dan requirements", "black belt requirements", "how to become a referee", "referee certification" and "what form comes next" found nothing or the wrong page. They lead to the right part now.

### Newcomers: what the three names mean, starting as an adult, prices

- **What WT / Kukkiwon, ITF and ATA are.** The section "Styles and schools" of Start here first says how to choose: the school near you and its teacher matter more than the letters; take a trial class and the ten questions. It says before the cards that the lines about the head come from rules for competitions, and that each school decides when and how beginners spar. Then each card says in open text who the organization is, what its competition rules say about the head in sparring, and what it calls a form, with links to the sources that name whose rules they are. Details about the WT and ATA forms are folded; the way to the lessons is not. Question 2 of the first class page has the same in three short lines. The history page has a sentence about ATA, which has schools in other countries too, and says that several organizations use the name ITF.
- **Is it too late to start?** A new part of the first class page for adults, with a link in the first box of the page. When to ask a doctor stands open, and says that Britain's health service counts martial arts as hard exercise. For a child it leads to question 8, which now asks from which age children can start and names the ages of two ATA programs. What to expect at 40 or older is folded: the same belts and forms, mixed ages, getting tired, a choice about sparring, what to tell the instructor. That fold is general advice, and says so.
- **Prices.** Four examples in a fold under question 6, with place, source and date. The page says that they are no average and no recommendation. The Houston example says that adults, college students and families get a discount.
- **The way of the belts.** The page about belts already has the order, the least times and ages, and how long a first black belt takes. Start here and the part for adults link to it; nothing is repeated.
- **Home.** The first sentence says what a form is and replaces the old one. With letters at 150 % on a phone the first button now stands before that sentence. With the usual letters the order is as before and the button is 16 px higher.
- **Referee guide.** The first line under the title says that the page is about sparring and leads to "How forms are judged". The menu is unchanged.
- **Search.** "Too old", "am I too old to start", "what age", "adult beginner", "taekwondo for adults" and "martial arts for adults" lead to the part for adults. An adult's age in the question changes nothing: "am I too old at 42" and "start taekwondo at 50" lead there too. Before, they found nothing. "What age can kids start", "how old do you have to be" and "minimum age" lead to question 8. "Which style is right for me" leads to the three styles.

#### Sources, read on December 24, 2026

| On the page | Source |
|---|---|
| WT: the head is a target for the foot only | [World Taekwondo rules of November 1, 2026](https://www.taekwondobond.nl/wp-content/uploads/WT-Competition-Rules-and-Interpretation-November-1-2026.pdf), Article 11, page 32 (copy on the site of the Dutch federation) |
| ITF: hands and feet to the head score, with control | [Rules 2026-1 of itftkd.sport](https://itftkd.sport/wp-content/uploads/2026/01/Official-ITF-Rules-of-Competition-Version-2026-1.pdf), T33 to T36, page 31; [rules of March 2026 of itf-tkd.org](https://itf-tkd.org/wp-content/uploads/2026/03/itf-tournament-rules-ver.22.03.2026.pdf), Articles 9.3 to 9.5, pages 43 and 44 |
| ATA: kicks to the head score, hands to the head are not allowed, contact is not needed for a point | [ATA tournament rules 2026–2027](https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/), traditional sparring, in the document linked on that page |
| ATA: programs for ages 4 to 6 and 7 to 12 | [ATA Tigers](https://atamartialarts.com/programs/ata-tigers/), [ATA Martial Arts Kids](https://atamartialarts.com/programs/ata-martial-arts-kids/) |
| ATA: since 1969, licensed schools; for every age | [About ATA](https://atamartialarts.com/about/about-ata), [About Songahm Taekwondo](https://atamartialarts.com/about/about-songahm-taekwondo). The year is also in the [Encyclopedia of Arkansas](https://encyclopediaofarkansas.net/?p=4836) |
| Groups up to 66 and older, for black belts | [World Taekwondo poomsae rules, 2024](https://www.worldtaekwondo.org/att_file/documents/Poomsae%20Competition%20Rules%20and%20Interpretation%20(In%20force%20as%20of%20September%2030%202024).pdf), Article 4, page 6 |
| When to ask a doctor; martial arts as vigorous exercise (NHS) | [CDC](https://www.cdc.gov/physical-activity-basics/adding-adults/index.html), December 4, 2025; [NHS](https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64/), May 22, 2024 |
| Prices | [The J, St. Louis](https://jccstl.com/programs/taekwondo/) (September 1, 2026), [Treasure Valley YMCA, Boise](https://treasurevalley.recliquecore.com/programs/22526349/martial-arts) (December 2026 to December 2027), [Stanford](https://web.stanford.edu/group/Taekwondo/FAQ) and [Champions Taekwondo, Houston](https://cktkd.com/faq) (both pages without a date) |

#### Checked

- Changed pages at 320 x 568, 390 x 664, 844 x 390 and 1280 x 720, and with letters at 200 % at 320 px: no sideways scrolling. Home, the part for adults, the prices and the styles were also opened at 402 x 680 and 750 x 292. At 360, 768 and 1024 px all changed pages were measured with the folds open: no sideways scrolling.
- Home with letters at 150 %, end of the first button: 402 px from the top on a phone of 390 x 664 (826 before), 388 px on 320 x 568 (927 before). With the page zoomed to 150 % the button is on the first screen too.
- Height on a phone of 390 px, before and after: Start here 16,781 and 17,784 px; first class 16,500 and 17,913; history 7,543 and 7,853; referee guide 14,930 and 15,021; home 6,225 and 6,209.
- The first class page still prints on two sheets, Letter and A4. The part for adults, the three lines on styles and the prices are left out on paper. The first sheet is full on Letter paper: one more line in the ten questions makes a third sheet, so print it again after every change there.
- The link to the part for adults with a mouse press, and its fold with the Enter key. In Chrome only, not on a real iPhone.
- Nine new tests. All of them fail on the pages as they were before the repairs or the change they belong to.
- Two existing tests list the websites a page may link to. The Dutch federation was added for Start here; ATA and two ITF organizations for the history page.

#### Open

- Prices change, and two of the four pages have no date. They should be read again now and then. We found no commercial school in the United States whose own page we could read and that names the price of a belt test. The page says that only the university club names one.
- Text that an Android phone enlarges by itself, without telling the page, may keep the usual order on the home page. Not tested on a phone.
- The referee practice page (the 3D arena) has no line about forms; the menu leads to the guide, not to it.
- No source was found that says which style suits an adult beginner better, so the page does not say so.

### The first tournament for an ATA family, and what a child does in the ring

#### 1. The chosen organization comes first
- With ATA, USA Taekwondo, AAU or ATU chosen, the part for parents begins with that organization: costs, what to bring, head contact, the plan of the day, whether a beginner may enter, and the first practice tip. The others stay in the folds. A line above says whose facts come first and leads to the choice.
- Without a choice the page still speaks about all of them. On an upright phone it did not grow: 21,739 px high at 390 px (21,771 before) and 25,332 px at 320 px (25,402 before). Room came from folding the two cards "Forms or sparring?". This holds only for upright phones: on a phone held sideways, a tablet or a computer the page is 160 to 285 px longer than before (for example 15,628 px instead of 15,464 at 750 px, and 14,406 instead of 14,123 at 1280 px).
- The part for parents stands above the two lists and changes its height with the choice. The list that was used now stays at its place on the screen, also in browsers that do not hold the place themselves, such as Safari.
- ATA costs: one official price list was found, the flyer of a regional tournament in Tennessee in February 2026 ($55 for traditional forms and sparring together, $20 for each further event, $10 for a spectator, $15 more on the day). The pages of 75 coming ATA events gave no entry price in their text. The page says so and sends families to their school.
- ATA plan of the day: from four official flyers (Tennessee 2026, Indiana 2025, Kentucky 2027, Alabama 2027) and the arrival times in the ATA rules. The page says that beginners can be first: in Tennessee white, orange and yellow belts from age 8 were called at 8:00 a.m., before the opening ceremony, and ATA Tigers were called between 8:00 and 9:45 at the four events. The flyers disagree on how early to come, and the page says that too.

#### 2. What you do in the ring
- A new part with numbered steps for ATA, USA Taekwondo with World Taekwondo, AAU and ITF, and what happens after a forgotten move. Folded without a choice; the chosen organization's steps are open.
- Every part names its rule. Where the ATA rules leave something open (a second bow, saying the name of the form), the page says so. The advice above the steps has two halves: before and after the form, stand still and wait for the judge; during the form, do not stop and go on with the next move you know, because stopping costs points.
- For ATA the steps also say what happens in a ring of two or three (the judges point to the best instead of giving scores) and after a tie in a ring of four or more (the same form once more, one at a time; a different form loses the tie).
- ATU publishes no such steps that we could find. The page says that and shows the steps of USA Taekwondo with a warning.
- ITF: only the rules of itftkd.sport for its world events were found. The page says that local events can differ.

#### 3. A plan for the weeks before
- The plan of the belt test page now serves both: `/belt-test.html?for=tournament`. It has its own title and steps (how you go in and bow, whether you may choose the form, practicing the whole way), its own checkmarks for each form, and prints on one page. It leads to "Test yourself", "Practice the draw" and the steps in the ring.
- Each plan says when there are checkmarks in the other one.
- With ATA chosen in the guide, the plan opens without the steps for WT and ITF and with the Songahm forms first in the list, and the way back to the guide keeps ATA chosen. The other organizations have no such view: their events are not limited to one of the three styles on this site, or we could not confirm it.

#### 4. Words on event cards
- ATA Class A and Class B are explained in one sentence on the card, on the state pages and in the calendar files. Class C kept its longer sentence. The checklist link on the same card leads to the guide.
- ATA and ATU have their full names on the card, in the filter and on the state pages. The page of ATA tells it once at the top.
- "Dates TBA" and "Dates to be announced" are now "No date yet": tab, badge, dates, saved events, search and state pages. Left as they are: sentences about what an organizer has still to announce, and "City to be announced".

#### 5. The page of ATA events
- Its first line is "First tournament? Checklists for ATA events", with ATA chosen. AAU and USA Taekwondo have the same line, because the pages are made by one script.

#### Sources, read on December 24, 2026
- [ATA tournament rules 2026–2027](https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/)
- ATA flyers: [Tennessee](https://atamartialarts.com/media/shvgyl1e/schedule-cordry.pdf), [Indiana](https://atamartialarts.com/media/mhwfewp3/2025-evansville-tournament-1.pdf), [Kentucky](https://atamartialarts.com/media/04rj23ft/2abacf76-30ea-45d0-9834-0522efaa6e13-update.jpeg), [Alabama](https://atamartialarts.com/media/kelniiq1/updated-flyer-mccraine.png)
- [USA Taekwondo poomsae rules](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt6408541822f2137a/6b05a22f32e090392a98e689/USATKD_Poomsae_Rules.pdf), Art. 13 and 16; [traditional poomsae rules](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/bltef58111bc05dfda6/6b229b5f81cc6bf75032c59a/USATKD_Traditional_Poomsae_Rules.pdf), Art. 11
- [World Taekwondo poomsae rules](https://www.worldtaekwondo.org/att_file/documents/Poomsae%20Competition%20Rules%20and%20Interpretation%20(In%20force%20as%20of%20September%2030%202024).pdf), Art. 13
- [AAU handbook](https://drive.google.com/file/d/1POLryUPZUwdIX03Texak8eYgY9vKfxx2/view?usp=sharing), pp. 6, 32, 46–47, 76–78
- [ITF rules 2026-1](https://itftkd.sport/wp-content/uploads/2026/01/Official-ITF-Rules-of-Competition-Version-2026-1.pdf), p. 25, 66, 134

#### Checked
- In a browser at 320, 360, 390, 402, 750, 768, 844, 1024 and 1280 px, and letters at 200 % at 320 px: nothing scrolls sideways. At 200 % the table of head contact rules scrolls inside its own frame, as before.
- The whole way with real presses: ATA events, checklists, steps in the ring, plan, checkmarks, and back from the belt test plan. Keyboard, no JavaScript, and a browser that refuses storage.
- Paper: the guide has 11 pages without a choice and 7 with ATA, as before. The plan has one page, with and without a form.
- New tests were seen failing with the change taken away.
- After a second look: the four flyers and the ATA rules on small rings, ties and unfinished forms were read again. The place of the organization list was measured at 390 and 320 px for every organization, and that of the discipline list with ATA chosen, with and without the browser's own holding of the place: it moves by 1 px at most. This was measured in Chrome with a choice set by script, not on an iPhone.

#### Open
- The parts of a form are not in this version. When they are, step 2 of the plan can link to them.
- Without JavaScript, `?for=tournament` shows the plan for a belt test, because the page cannot read the address then.
- The Tennessee price list is from an event that is over. A newer one should replace it when an ATA school publishes one.
- An ATA instructor should read the ATA steps: they follow the rule text, and schools may do small things differently.
- One search test for "usa taekwondo" expects another first result. It fails in the same way in the version before this work.

### What judges look at in each form (December 24, 2026)

#### What a visitor gets

- **In every lesson** there is a new closed line below "About this form": "What judges look at". Opened, it has four to eight points in the order of the form. Each point says what is right first, then the usual mistake, and its pose numbers open the lesson at that pose with the player in view. The first sentence names the books behind the points, each with a link (for most World Taekwondo forms the tournament rules of the Korea Taekwondo Association and the cards of the German Taekwondo Union). Then it says that a school or another organization may look at other things, and that a belt test is not a tournament. Below them are the rule books with a link to each page.
- **Taegeuk 1 and 2** say that neither of the two books has a page for them, and that their points are from the general pages. (The Korean tables begin with Taegeuk 3, the German cards with Taegeuk 4.)
- **ITF and ATA lessons** have what counts in every form of their style, from their own rules.
- **The text versions** have the same part below the poses; there a pose number leads to the pose on the same page. The books are linked once, above the points, and their pages are plain numbers below: with a link for every page the text of Koryo would be larger than the limit of 45,000 bytes for a text version. It is hidden while "Test yourself" is on, because it names the poses.
- **On paper** the part is left out. With it, the words-only sheet needed one more page on A4 or Letter for 19 of the 23 forms. The page counts stay as they were: Koryo 6 (A4) and 7 (Letter) in words, 2 as a chart; Sipjin 6 and 6, 2; Taegeuk 1 3 and 3, 1.
- **The first-tournament guide** has two new parts under "How forms are judged": what judges look at in every World Taekwondo form, with links to all 14 lessons, and ITF events, with links to the 6 lessons. Both name the rule books above the list. The start of “How forms are judged” says that these are rules for tournaments and that a belt test is something else, with a link to the page about belt tests. The sentence that we had not read the ITF rules is gone, because now we have.
- **The search** answers "koryo mistakes", "common mistakes in koryo", "taegeuk 4 mistakes", "koryo examiner" and "koryo differences" with the part of that form, and "what do judges look for", "what do examiners look for", "poomsae deductions" and "how to score higher in poomsae" with "How forms are judged". "Common mistakes", "mistakes" and "typical mistakes" show "How forms are judged" first and then the eleven technique pages: a heading that stands on many pages no longer comes before a part with a name of its own. "Common mistakes back stance" still leads to that technique.
- **Four technique pages** have one more mistake: tiger stance (the hips go back, page 39), low block (the other fist ends behind the hip or in front of it, page 41), middle punch (the shoulder is pushed far forward, page 44), target kick (you do not look at the hand you kick, page 45). All from the Korean rules.

#### Sources (all read on December 24, 2026)

- Korea Taekwondo Association, Competition Rules, 2026 (in Korean): general pages 28–31 and 37–45, a table for each form on pages 46–64, slow moves on page 67. https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf
- German Taekwondo Union, Poomsae Cards, May 2025 (in German): basics on pages 2–6, forms on pages 7–25. https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf
- World Taekwondo, Poomsae Competition Rules, in force since September 30, 2024: pages 28–30 of the PDF (printed 25–27).
- ITF (itftkd.sport), Official ITF Rules of Competition, Version 2026-1: page 66.
- ITF (itf-tkd.org), ITF Tournament Rules (2026), March 22, 2026: pages 35–39.
- ATA Tournament Rules 2026–2027, chapter "Judges’ Areas of Concentration" (online, without page numbers).

Both ITF books take points off for a shout, so our ITF lessons, which have none, are right for both. They differ on a long stop (more than two seconds, or as long as three moves); the page says both. They also differ on the last step with the other foot: 0.2 points off in one book (page 66), 0 points for the whole pattern in the other (page 38). The page names no foot, because it is the left one in Chon-Ji, Dan-Gun, Yul-Gok and Joong-Gun and the right one in Do-San and Won-Hyo; our figure does the same as the printed patterns. The Korean and the German text differ on the time of the hammerfist in Koryo (about 8 seconds, or 5 to 8); the page says both.

#### Where our figure, a name or a spoken sentence shows what the rules call a mistake

Nothing of this was changed. These points are not in the lessons, with three exceptions, where the point says what the lesson does: Koryo pose 1 ("Our lesson starts after this move"), Koryo pose 44 ("In our lesson it takes 5 seconds") and the high blocks of Taegeuk 1 and 2. The rules are for tournaments and are strict; not every line is wrong teaching. Heights were measured from the hip joints of the figure (solar plexus 27 cm, shoulder 46, chin 58, upper lip 65, eyes 70). "K" is the Korean, "G" the German text.

| Form, pose | What the rule says | Page | What we show |
| --- | --- | --- | --- |
| Taegeuk 8: 4–5 and 27–28, two kicks | The second kick comes before the first foot lands | K 53, 54 | The first foot stands on the floor for a moment, and then she jumps |
| Taegeuk 8: 27, first kick | Head height | G 13 | Belt height |
| Taegeuk 4: 3, 5; Taebaek 32, spearhand | The other hand presses down at the same time as the thrust | K 44, 47; G 7 | The hand is down after about 60 percent of the move, then the thrust starts |
| Taegeuk 5: 16, 18; Taegeuk 8: 33, 37, elbow strike | The elbow ends as high as the chin | K 48; G 8, 13 | About 9 cm below the chin |
| Pyongwon 6, 19, rising elbow | Elbow as high as the chin | K 60; G 20 | About 8 cm below |
| Taegeuk 8: 11, 13; Taebaek 18, 25, pulling uppercut | Fist as high as the chin | K 59 | About 9 cm below |
| Taegeuk 4: 20; Taegeuk 5: 9, backfist | The striking arm moves inside the pulling arm | K 44, 47 | It moves outside |
| Taegeuk 4: 6, 18, swallow strike | The upper body is turned 45 degrees | G 7 | 30 degrees |
| Taegeuk 5: 33; Sipjin 41, stamp | One and a half steps ahead | K 49, 63 | About 62 cm, a little more than one step |
| Taegeuk 5: 25, 28; Taebaek 21, 28; Pyongwon 18, 31, side kick | The other hand does not go below the hip | K 48, 59, 61 | The fist hangs a little lower (about 6 cm) than in the other poses |
| Koryo 1, ready position | The hands push forward slowly, about 5 seconds | K 38, 67; G 14 | The lesson begins with the hands already in front; the move itself is not shown |
| Koryo 4, 10, second side kick | Face or head height | K 55; G 14 | Middle height |
| Koryo 30, 38, "Grasp chamber" | The hands pull back at the same moment as the side kick | K 55; G 14 | A pose of its own before the kick |
| Koryo 44, hammerfist | About 8 seconds (G: 5 to 8) | K 56, 67; G 15 | 5 seconds |
| Keumgang 3, 4, 5, palm strike | Fingers turned 45 degrees (G: 30 to 45) | K 57; G 16 | Fingers almost straight up |
| Keumgang 9, 16, 19, 26, diamond block | The low fist does not go past the side of the body; about 8 seconds | K 57, 67; G 16 | The fist is 45 cm beside the middle; 10 seconds |
| Keumgang 12, 15, 22, 25, stamp | The foot is lifted to knee height or higher | K 58; G 17 | The ankle is a little lower than the other knee, the sole about 10 cm lower |
| Taebaek 11, 13, 15 | The wrist pushes away, then the hand grabs and pulls | K 59 | The name says "turnover grab", the voice "press the attack away" |
| Taebaek 33, wrist release | The left foot steps, as low as in the horse stance (K); in a front stance (G). The two texts differ: K calls a front stance on the diagonal a mistake | K 59; G 19 | The feet are crossed |
| Pyongwon 18; Jitae 30, side kick | With the small hinge (both fists at the hip) | K 64; G 21, 25 | Both hands come up in a guard. Jitae 33 has it right |
| Sipjin 33, 36, 39, before the front kick | The small hinge and the kick are finished at the same time | K 63; G 23 | The small hinge is a pose of its own before the kick |
| Sipjin 35, 38, fork punch | Both elbows straight in the front stance | K 63 | Bent (119 and 137 degrees) |
| Sipjin 30 | The fists close and the knees straighten slowly | K 63, 67; G 23 | A second opening block, and the voice says so too |
| Sipjin 2, bull block | One fist between the two fists (a hand span is allowed) | K 62 | 16 cm |
| Jitae 3, 6, 15; high block in every form | The fist rises before the elbow | K 42, 64; G 24 | The elbow is higher until about 70 percent of the way, and the arm is far from the body |
| Taegeuk 1: 12, 15; Taegeuk 2: 14, 15; the same words in Taegeuk 5: 24, 27 and Jitae: 3, 6, 15, high block | The arm stops one fist in front of the forehead; back over the forehead is a mistake | K 42 | The figure is right. The spoken sentence says "above your head", which can be taken for the top of the head. In Taegeuk 1 and 2 the point says that both are meant: higher than the eyes, in front of the forehead. A better sentence would be "Raise your left forearm in front of your forehead to block" |
| Outward and knifehand blocks | The hand passes in a small curve as high as the upper lip | K 41, 42 | About 20 cm lower |
| Punches with a step | The elbow brushes the body, the pulling hand starts on the line of the target | K 44; G 4 | The elbow goes a little outward, the other arm is bent |
| Front kicks | Face height; the standing foot turns 45 to 90 degrees | K 45; G 4 | Belt height; the standing foot points straight ahead |
| Side kicks | The heel is higher than the toes | K 45; G 5 | The toes are higher |
| Roundhouse kicks | The foot goes level into the target | K 45, 50 | It rises steeply |
| Steps | The foot brushes over the floor; the ball of the foot touches first | K 38 | The foot is lifted and lands flat |

Pictures of these poses, front and left side, are in `pictures/figure`.

These agree with the rules in time: Taegeuk 6 pose 18 and Taegeuk 7 pose 14 (5 seconds), Taegeuk 8 poses 11 and 13 (8), Pyongwon poses 2 and 3 (8 together), Sipjin poses 2, 27, 29, 32 and 42 (5), Jitae poses 3 and 4 (10 together) and 12 and 15 (5; the rules allow 5 to 8).

#### Points that can be added when the figure is corrected

Other work is going on at the same time on arms and kicks. When a line of the table is repaired, its point can go into `data/form-judging.json`:

- Koryo 4, 10: "The second side kick is at face height or higher. Mistake: Both kicks have the same height." (kta 55, dtu 14)
- Koryo 24, 27: "Cross your arms in front of the chest and open them to the width of your shoulders. Mistake: The fists strike forward." (kta 55). This one agrees with the figure already; it was left out because Koryo has eight points.
- Koryo 45, 47, 49: "Strike in front of the middle, as high as the neck. Cross both hands before the low block." (kta 56). Also right already, left out for the same reason.
- Taegeuk 8, 5 and 28: "The second kick comes before the first foot lands. Mistake: The first foot stands on the floor before you jump." (kta 53 54)
- Taegeuk 4, 3 and 5: "One hand presses down while the other thrusts. Mistake: First you press, then you thrust." (kta 44 47)
- Taegeuk 5, 16 and 18; Taegeuk 8, 33 and 37: "The elbow ends as high as the chin." (kta 48, dtu 8 13)
- Keumgang 12, 15, 22, 25: "Lift the foot to the height of the knee before you stamp." (kta 58, dtu 17)

If a pose is added or taken out of a lesson, the numbers in the file have to move with it. Each point has the names of its poses beside the numbers, and a test compares them with the lesson. It also stops when a pose only gets a new name; then the name in the file has to follow. It cannot see a shift between two poses of the same name that follow each other, such as the two side kicks of Koryo.

#### What was checked

- Each point against the figure, from the front and the side, and in numbers for heights, stances and times.
- New tests: number and order of the points, that each pose, source and page exists, that each point still belongs to the pose with that name, whose rules are named above the points, which foot ends each ITF pattern, sentences of 25 words at most, the figure's heights and times, the parts in lessons, text versions and guide, the search questions. Taking a piece out makes them fail.
- After a second reading three points were corrected: in Koryo 23 and 26 both hands are open, and a fist is only the measure of the gap (page 55); in Sipjin 31 only the left fist lifts (page 63); and the last step of the ITF patterns, see above. The numbers of the poses have no gap before the colon any more, and a finger still has 24 pixels.
- One test was changed on purpose: the guide no longer says that the ITF rules were not read. The list of allowed official addresses in that test has five more, the rule books, and a link may now open a certain page of a PDF. All five are in the guide’s list of sources.
- In the browser at 320, 360, 390, 402, 750, 768, 844, 1024 and 1280 pixels, and with letters at 200 percent at 320, 390 and 1280: nothing is cut off or scrolls sideways. The closed line is 50 pixels high, on one line. Pressing "18" in Koryo opens pose 18 with the picture in view. By keyboard the line opens and closes, and the first link is next. Without scripts it opens too.

#### Open

- No instructor has read the points. The Korean and German texts were put into our own English words; a reader of Korean should look at them once.
- Which of the lines in the table to correct first is for the owner to decide. The two kicks of Taegeuk 8 and the height of the second kick in Koryo are the easiest to see.
- "What do examiners look for" leads to the rules for tournaments, because we have no source for what examiners look at in a belt test. The part now says so at its start and links to the page about belt tests.

### Repaired after the reviews

Four rounds of reviews read the pages as first-time visitors would, tried them on small windows, with the keyboard, with large letters and in forced colors, compared the facts with their sources and watched the movements frame by frame.

- **Two Korean names for one block.** The low and the high block have two names in the sources. The word list, the theory questions, the word practice and the pages of both blocks now name both.
- **A way out of the part.** While a part repeats, the list of movements, the next buttons and a link to one pose lead out of it where they have to. "Replay move" plays the move once. When a part starts, Pause can be seen: on laptops and tablets it could be hidden behind the picture that stays at the top.
- **Words.** "Part" means a part of a form everywhere; a movement of several moves is no longer called one.
- **Blocks are fast when they are heard.** A block that passes a high place on its way was fastest half a second before its end and crept while its swish was heard. Each half of the way now takes as long as its path is long, as far as the arms stay clear of each other.
- **The foot on the floor.** In a front kick it began to turn while the knee was still coming up, which the Korean rules call a mistake. It now turns while the lower leg goes out, as the page of the front kick says.
- **Pages of the techniques.** Print rules, larger letters, links that name the style, ways to the next page. On the page of the high block a note about the Korean rules stood under the mistakes; it is a note now.
- **Theory questions.** Wrong answers that gave the right one away were replaced, and the answer scrolls into sight with large letters.
- **Searches** whose first answer had become worse than before: "how to punch", "how to kick", "olympics", "print belts".

Left as they are: a hand that brushes the belly of the jacket for a moment in the high block of Taegeuk 2 and Jitae, fists that touch the other sleeve for a tenth of a second, and a small slit in the seat of the trousers in some front kicks. "Above your head" in nine spoken sentences about the high block goes further than the Korean rules ("in front of the forehead"); it needs new voice lines.

The table of differences between our figure and the rules was written before the kicks and the arms were worked over. The spearhands of Taegeuk 4 and the elbow strikes in it are settled.

## 24 December 2026 — Release 8: a practice plan, large print, Korean words to hear

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### About this form: what it means, what is new in it, and the sources in one line

#### What the forms mean

- Each of the 23 lessons now says what its name means, in short sentences for a belt test. The eight Taegeuk forms say what their sign stands for and how to move because of it. The six black belt forms say what the name means and what the line on the floor is: 士 scholar (Koryo), 山 mountain (Keumgang), 工 craftsman, whose strokes stand for heaven, people and earth (Taebaek), 一 one (Pyongwon), 十 ten (Sipjin), and the Korean vowel ㅗ (Jitae). The Taegeuk forms share 王, king.
- The eight Taegeuk forms also say what the word itself means: “source of all things.” It is taken from the glossary, which has it from the Standard Korean Language Dictionary, and the word links to that entry.
- The text stands in one place, `data/form-notes.json`, after the first sentence in `data/forms.json`. The lesson, the text version, the theory questions, the comparison and the search take it from there. The separate sentence about Koryo in the file of the theory questions is gone.
- Sources: Kukkiwon's own page about each of the 14 forms, and the two official books of the Danish Taekwondo Federation from 1999. The Korean Encyclopedia of Korean Culture (article 팔괘) is the source for "joy" (Taegeuk 2) and "stillness" (Taegeuk 7), which Kukkiwon does not say.
- Some older words had no source and were replaced: "infinity" (Taegeuk 8), "lightness and precision" (Taebaek), "dominance and grace" (Pyongwon). The short label of Taegeuk 8 is now "Earth & Life". It is also painted on the library picture, so that one line of text was painted again. The preview picture for shared links was made again from it.
- The floor lines of the Taegeuk forms, Koryo and Pyongwon come only from the Danish federation's books.
- 工 (Taebaek): the Danish book translates it as “craftsman,” and Korean dictionaries of Chinese characters do the same (장인 공). Kukkiwon explains the three strokes. The lesson says both.
- ATA: its sheets print "Pine Tree and Rock" under the name Songahm, and its page about Songahm Taekwondo explains the star with eight points and the start facing east. What pine tree and rock stand for was found only on the site of one ATA school, so it is left out.
- The text of the six ITF patterns is unchanged.
- The theory questions have a new kind for the black belt forms: what the line on the floor looks like. Every answer gives what the character means, and the explanation has the rest.

#### What is new in a form

- "New in this form" is worked out from the lessons by `scripts/form-news.mjs`. A WT technique is told apart by its official Korean name, because one English name in the lessons can cover two techniques. ITF and ATA go by the groups of the technique finder. Left and right are one, and a known block in a new stance is not new. The first form of a style has "The techniques of this form".
- Every name opens its pose without loading the page again. Beside it is a link to the step-by-step page (WT only) or to the word in the glossary, where there is one.
- No form is without something new, so the sentence for that case was not needed. The build stops if it ever happens.

#### Compared with official texts

- **ATA, sheets of 2024:** the same lists, with two differences. Our Songahm 1 also has the high punch. The sheets count their numbered kinds of front kick (#2, #3) as separate kicks; ours are one front kick, and the jump front kick of Songahm 3.
- **Taegeuk, Danish book of 1999:** it names a selection. It lists the middle inward block again in Taegeuk 2 and the turning elbow strike again in Taegeuk 8; in our lessons they come first in Taegeuk 1 and Taegeuk 5. In Taegeuk 5 it names the side kick together with a punch; the side kick itself is in Taegeuk 4.
- **Black belt forms, Danish book of 1999:** all techniques it names are in our lists, with two exceptions that come earlier in our lessons: the outward backfist (book: Taebaek, lessons: Taegeuk 7) and the low knifehand block (book: Sipjin, lessons: Koryo). Our lists have some more, such as the turning side kick (Pyongwon), the assisted backfist (Sipjin) and the low side block (Jitae).
- **ITF, New Zealand syllabus sheets:** the main new techniques of Do-San, Won-Hyo, Yul-Gok and Joong-Gun agree. The sheets also list exercises that are not in the patterns, and teach some kicks before the pattern that has them.

#### Where it stands

- A link “What it means” stands beside “Back to the forms library” at the top of all 23 lessons and leads to “About this form.” On a phone that part is about four screens down. The link takes no height: the player stays where it was, also at 320 px. With letters at 200 % on a phone it has a line of its own.
- Lesson: under "About this form". Text version: one paragraph for the meaning and one for what is new. Comparison: one row, "New in it", with two names and how many more.
- Paper: some forms would have needed one more sheet, so the new parts are not printed. The number of sheets was compared for A4 and Letter.
- "Sources for this lesson" is one line that opens. It holds the movement references, the sources of the name and those of the Korean names. Each has an address (`#movement-references`, `#name-sources`, `#move-names-sources`), and a link to it opens the line. Without a script the line opens by a press.
- Taegeuk 1 had a small table of its own with trigram, techniques and kihap. The first two are now in the shared parts; the kihap is marked in the list of poses.

#### Search

- "what does koryo mean", "meaning of taegeuk 4", "koryo floor line", "what is new in taegeuk 5" and "which form has the first knifehand block" lead to the right part first. The last one gives one form for each style, at the pose.

- “trigram” and “gwae” find the eight Taegeuk forms, in the site search and in the forms library, although the descriptions say “sign” now. The name of a sign with one of these words finds its form: “jin trigram” is Taegeuk 4. “The 8 trigrams” are all eight.
- In the text version the character on the floor says its language, as in the lesson, so that a screen reader can read it as Chinese or Korean.

#### Checked

- In a browser: 320, 390 and 402 px wide, a phone held sideways, a low window, a tablet and a desktop, and letters at 200 %. No sideways scrolling. A link into the folded sources, a changed address on the page, a press on a technique, and Back.
- New tests in `tests/about-form.test.mjs` and one in `tests/lesson-page.test.mjs`. The repairs were undone for a moment, and the tests failed each time.
- Tests that describe changed behavior were adapted: what stands above the player (now also the link to the meaning), ITF notes, addresses of headings, the reference of Taegeuk 1, the camera note (now in all 23 lessons), the comparison row, the answer about Koryo, two library searches ("con ji" and "all") and the spelling of the signs.

#### Open

- For the owner: read the 17 new texts once.
- “what does taegeuk mean” lists the eight lessons first, which now have the answer, and the glossary entry below them.
- The spelling “Geon” for the sign Keon stands in the glossary, but the searches do not know it.
- The text version of Koryo is close to its size limit in the tests (48,000 bytes).

### Sheets to print and read

#### Large print

- Every sheet page (`/companions/<form>.html`) has a third choice, “Large print”, between “With pictures” and “Words only”. Pictures are 46.5 mm high, three stand in a row, and number, name and turn have 16 points. A form takes 3 to 6 sheets.
- The arrow stands at the edge of its own picture, more than 10 mm nearer to it than to the next one. KIHAP stands below the picture with the other words. Before, both stood between two pictures, and a reader could take them for part of the next move.
- The first sheet says “Sheet 1 of 3” beside the name of the form. Every other sheet begins with a line such as “Songahm 2 · Sheet 2 of 3”. The rows are shared out so that no sheet has a single one.
- The number of the movement now stands first and bold on all three kinds of sheet. The number of the study pose is no longer printed, because it is a different number. A line at the top says what the bold number, the arrow and left and right mean.
- The choice stands above the Print button, so that readers, the Tab key and screen readers come to it first. A link that ends in `#large` opens the page with “Large print” chosen. Otherwise the choice is kept exactly as before. Without scripts there is no choice, as before: the chart with six in a row is printed.
- In the chart with six in a row, forms of 31 to 36 poses had one row alone on the second sheet. One more row goes with it now. The letters of this chart are 8 points instead of 7.5.

#### Larger letters

- On paper, “Words only” used to enlarge only the headings and the line with the count when a reader had set larger letters. Now everything grows. With letters at 200 % the words about the floor pattern stand below the map, not in a narrow column beside it. The sources stay together, so no last sheet has a single line.
- On the screen nothing on a card is cut at 150 % and 200 %. The arrow below the picture kept its small size; it grows too now.

#### The way there

- The links are called “Print a form” (footer, home page, forms library, start page). The list is called “Print a form, or read it” and names the three choices. Each form in it has a link “large print”, which opens the sheet with that choice made.
- Every lesson has the link “Print this form” in the row of “Back to the forms library”. The player stays where it was at all widths checked, with one exception: at a width of 402 px with letters at 200 % it begins 45 px lower, because “Back to the forms library” needs a second line. On the narrowest phones and with large letters the link shows “Print”; a screen reader still says all of it.
- The search leads to the list for “large print”, “larger print”, “big letters”, “bigger letters”, “large font”, “print”, “sheet”, “PDF” and also for the old word “companion”. “Songahm 2 large print” has the answer “Songahm 2: large print”, which opens the sheet with large print chosen. The answer for “songahm 2 sheet” says that there is large print, too.

#### Which foot is in front

- In large print the feet and the front foot can be seen in Songahm 1 to 3, Taegeuk 1 to 3 and Chon-Ji, also in gray for Songahm 2, including its back stances (1, 10, 12, 21 and 23). No picture was drawn anew.

#### Every other page on paper

- Pages without a print style of their own print without header, footer, buttons and fields. Cards, boxes, tables and list items are not cut in two, and the small line above a heading stays with it. A lesson prints its name, all its poses and the part about the form, also from Study view.
- Safari's engine cuts the cards of a grid wherever a sheet ends. On paper the lists of cards are therefore plain blocks, and small cards stand side by side like words in a line. The forms library prints three cards in a row and needs 6 sheets instead of 8 on Letter. The empty last sheet of the home page is gone. A page about a basic technique prints the picture of the end of the move in place of the moving figure.
- Pages with a print style of their own carry `data-paper="own"` on the body and are not touched. A test compares this mark with the styles of each page, so a new page with print styles needs the mark.

#### What was checked

- All 23 forms, printed to PDF in all three ways on Letter and A4; “Words only” also with letters at 150 % and 200 %. Page counts and the last sheet were read for each. The fullest large sheet is 241 mm high; Letter has room for 259.
- Looked at as pictures, sheet by sheet: large print of Taegeuk 1, Koryo, Songahm 2, Yul-Gok, Sipjin, Songahm 1 and 3, Taegeuk 2 to 4 and Chon-Ji, each on at least one of the two papers, and a selection of the charts and of “Words only”. No picture was cut.
- After the arrow and KIHAP were moved, the height of every large sheet of all 23 forms was measured again, and Songahm 2, Koryo and Sipjin were looked at again on paper size, sheet by sheet.
- The engine of Safari printed large print of two forms and these ordinary pages: home, forms library, start page, founder, glossary, techniques, one basic technique, community, events, events in Ohio, form draw, search and one lesson. No card was cut in those that were looked at (home, forms library, start page, glossary, techniques, community and events).
- The pages with print styles of their own were compared point by point with prints from before, on both papers. Belt test, belts, first class, first tournament, my school’s forms and theory are identical. History, videos and the two referee pages differ only in one line of their printed footer, where the link has its new name.
- Screens from 320 to 1280 px, at 100 % and 200 %: nothing is wider than the screen.
- Each new test was seen to fail with its change undone.

#### Open

- Safari's engine does not keep a heading together with what follows. On some sheets of the glossary, the forms library and the start page a heading is the last thing on the sheet, and its cards begin on the next one. Chrome keeps them together.
- That engine also prints the poses of a lesson in one column, on 3 sheets. Chrome prints two columns on 2 sheets.
- On Letter, the last sheet of the founder page and of the scoreboard page has only one short paragraph.
- No paper printer, iPhone or real Safari was tried, and no person who needs large print has used the sheets.
- History, videos and the two referee pages still print their header and footer, as before.
- Two tests failed before this work and still do: the order of two steps in the sync command, and the search for “usa taekwondo”.

### Practice plan for a test or tournament (/practice-plan.html)

Before this, the site had a plan for one form (belt test page) and the parts of one form (lesson). Nobody could plan several forms until a date.

- **Choosing.** One form, all forms up to it, the list from My school's forms (only shown if this browser has one), or single forms. Each form is "New", "Has gaps" or "I know it". With "All forms up to it", the last one starts as new and the others as known. Then the day (belt test, tournament, or no date yet: four weeks), 2 to 6 days of the week, and 10, 20 or 30 minutes. The visitor picks the days themselves, not only how many, because the plan has dates.
- **The plan.** New forms come part by part, the parts so far are repeated from memory on the next practice day, and the first whole run comes after the last part. A form with gaps begins with "Test yourself". The parts with gaps then come on three practice days if there are enough, before words and slow practice fill the time. The marks of "Test yourself" are gone when the tab is closed, so the plan says to write down the movement numbers. Known forms come back after 3, 7, 14 and 21 days. About a sixth of the days at the end, at least two, bring nothing new. Then a trial run, and a short, easy day before the date. The links open the lesson at the part, "Test yourself", "Draw a form" with these forms, the theory questions and the words.
- **Minutes.** A whole lesson plays for 1:48 (Taegeuk 1) to 4:50 (Koryo), much longer than the form takes. Only the first whole run has time for the whole lesson: its length plus at least one minute. The tasks that repeat a form or its parts say "from memory, then look up only what you forgot", and the page explains this. A test compares the numbers with the recordings.
- **Too little time.** The last new form is left out until the rest fits. The page says which forms have no room and advises asking the instructor which one counts most. Example: 23 new forms in one week leaves only Taegeuk 1.
- **Doing it.** "Today" is on top. Each day has a box. "Spread the rest again" puts what is left on the remaining days, and what was learned does not come back as new. Changing the choices keeps the days that are done. Without a date, the button says "Go on from today", and four new weeks begin. The line on top names their first day.
- **Changing.** The boxes for single forms are open, and a line says that the list above them takes the place of the chosen forms.
- **After the day.** "Make a new plan" begins at week 1 without the old days. Forms that were learned in the old plan are set to "I know it".
- **What is kept.** One plan in this browser. The privacy part of About says so. A copied link holds the forms, how well they are known, the date, the days and the minutes, but no name and no checkmarks. A plan from a link replaces nothing until somebody presses "Use this plan". The links in the lessons and on the belt test and tournament pages open the visitor's own plan if there is one. A form that is not in it yet is added to the choices, and nothing changes before "Change my plan".
- **My learning** shows "Today's practice" when there is a plan.
- **On paper.** Two columns with a box for each day. Long plans use small letters (7.3 pt) and leave out the explanations. Twelve weeks with 6 days a week and 30 minutes take two pages on Letter and on A4 with 14 or 23 known forms, with 13 forms with gaps, and with 8 new and 5 known forms. With 14 forms that are all new it is three pages.
- **Calendar file.** All-day entries for the days still to come and one for the test. They do not change with the plan, and the page says so.
- **Ways to it.** Belt test page (keeps the chosen form), tournament guide, one line in the folded "Learn it part by part" box of each lesson, footer, Learning resources and search.
- **Search.** The new page name made the search offer "plan" for "plane". A word that only has an added "e" is no longer taken for a misspelling.

#### Sources

- Weinstein, Madan and Sumeracki (2018), Teaching the science of learning, https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5780548/ : spreading practice and trying to remember both have strong support. It is about school learning and gives no best distance.
- Lee and Genovese (1988), Distribution of practice in motor skill acquisition, https://doi.org/10.1080/02701367.1988.10609373 : breaks between tries helped people learn movements. It is about breaks between tries, not about days. The link leads to the publisher, where the full text may cost money.

The numbers of days, the minutes and the parts are our own choice. The page says so, and that nobody has tested this plan with taekwondo forms.

#### Checked

- Widths 320, 360, 390, 402, 750, 768, 844, 1024 and 1280: nothing sticks out, and buttons are at least 44 px high. Letters at 200 % on 320.
- Mouse, Tab key through the choices, refused storage, no JavaScript, Letter and A4 as PDF, no script errors on the plan page. All in Chrome's engine.
- A change from another tab was checked by sending the browser's message by hand, not with two real tabs: that attempt ran into the time limit.
- After a second look: a link with an own plan, a plan whose day has passed, and a plan without a date, on 320, 390, 750 and 1280 wide. Nothing sticks out.
- For each repair after the second look, taking it out made a test fail.
- For eleven features, taking them out for a moment made a test fail. Two of these needed a better test first.

#### Open

- Not tried in Safari or Firefox, on a real phone, with a screen reader, or in a calendar app.
- An instructor should look at the distances and the minutes. The minutes for doing a form from memory, for "Test yourself" and for the questions are estimates that nobody has timed with students.
- The days are worked out from the choices each time. If the rules change later, plans people already have change too. Their checkmarks stay with the dates.
- After missed days the week numbers can jump (week 1, then week 3), because they count calendar weeks.

### The names of the ATA sheets in the Songahm lessons

Songahm 1, 2 and 3 now name each movement as ATA's form sheet names it. Where our usual word is another one, it stands after it, smaller and in parentheses: “Left double outer forearm block (assisted block)”. The voice, the animation and the sentence of each pose are unchanged.

#### Sources, read December 24, 2026

- ATA's form sheets for Songahm 1, 2 and 3 (“last update: 1.8.24”). Their addresses were already in the sources of each lesson. Only names and numbers were taken, no sentences and no drawings.
- For the numbers of the kicks: ATA's manual for kids' classes (February 2023), a first-level curriculum of ATA, and ATA's tournament rules for 2026–2027, plus three web searches.

#### 1. The names in the data

- A movement has the new field `sheetName` where the sheet uses other words than we do, apart from side and section. That is 45 of the 69 movements. The note `sheet` in each lesson file says where it is from.
- Our word → the sheet's: middle or high punch → reverse punch (10 movements) or punch (6); roundhouse kick → #2 round kick (6); front kick → #2, #3 or #4 front kick (6); backfist → backfist strike (4); assisted block → double outer forearm block (3); side kick → #3 side kick (2); jump front kick → #3 jump front kick (2); inner forearm outward block → inner forearm block (2); outside block → outer forearm block (2); spearhand → vertical spearhand strike (2).
- A plain “Punch” on the sheet reads “Left punch (middle punch)” or “Left punch (high punch)”. So every name without parentheses is the sheet's, and every name in parentheses is ours.
- “Vertical spearhand strike” is the name on the first page of the sheet of Songahm 3, in the list of new strikes and for movements 9 and 10. The table on its last page leaves out “strike”. The lesson has the whole name.
- The ready pose at the start and the end is no numbered movement. It keeps our name “ready stance”; the sheet says “natural ready position”.
- All 69 movements were compared one by one: side, stance, section, ki-hap and order agree with the lessons. No animation needs a change.
- The sheet of Songahm 3 disagrees with itself twice, and the lesson was right to follow the other place. Movement 18: the table says left, the first page says right; the lesson has right. Movement 27: the table says middle for a knifehand low block, but low for the same block in movement 5; the lesson has it low.
- ATA calls our horse stance “middle stance”, and names a back stance by the rear leg. The steps are the same.

#### 2. Where the names are shown

- Decision: the sheet's name first, ours after it. A student has the sheet in hand and looks for its word. Our word stays because the other lessons and the finder use it, and the voice says some of our words.
- Shown in the player, “All poses”, the text version, both printed sheets, the technique finder (the group keeps our name, the poses have the sheet's), the shared text of a pose, the label for screen readers, the floor pattern and “Which move is this?”.
- A short note above the poses says whose names these are. It also says that the voice tells you what to do and often leaves out the name, and which of our words it does say: “horse stance” for the middle stance, and in Songahm 2 and 3 “roundhouse kick” for the round kick. The voice never says “assisted block”, “outside block”, “middle punch” or “high punch” in these lessons, so the note does not promise it.
- The quiz shows “Double outer forearm block (assisted block)” and so on in ATA questions, also in the verdict and the list of missed moves. The number of a kick is left out there, because one move alone does not show it. A punch reads “Middle punch (punch or reverse punch)”. No wrong answer is true under either name.
- Phone: the first name fits one line at 390 px. The second goes on the same line or moves down as a whole. The box and the buttons below did not move in any pose at 320, 360, 390, 402, 750×292, 768, 1024 and 1280 px.

#### 3. What “#2” means

No ATA text was found that says it, so the site does not explain it. The note says so and sends the student to the instructor.

#### 4. Search

- Tried and found in the site search, the technique finder and the forms library: double outer forearm block, outer forearm block, round kick, reverse punch, twin low block, knifehand low block, double knifehand block, #2 front kick, side kick #3, vertical spearhand strike, middle stance.
- The site search says what a name stands for: “ATA's name for our ‘assisted block’”.
- In the finder “#2” is the number of a kick: “#2 front kick” gives the two poses of Songahm 1. Beside the name of a form it stays the number of the form: “Songahm #2”, “Taegeuk Il Jang #1”.
- Without the # sign, “2 front kick” still also gives Taegeuk 2 and Songahm 2 in the finder, as before.
- “Middle stance” leads to the 12 ATA poses whose spoken instruction says “horse stance”. The finder and the site search say that it is ATA's name for our “horse stance”. As with every stance, the finder shows them only with “Also search spoken instructions” on; the links from the other two searches turn it on.
- A search for “punch” gets no answer of its own for the six plain punches of ATA, because it asks for every punch. In the finder the groups “High punch” and “Middle punch” now come first for it.
- “Low block #2” finds nothing in the finder, because a number with # belongs to a kick or a form. “Songahm 2 low block” works.

#### 5. Segments

- Each sheet has eight segments. They now stand in “All poses”, in the text version and on both printed sheets, only for the ATA forms. On the picture chart the words stand beside the head of the figure.
- First movements: Songahm 1: 1, 3, 5, 7, 10, 12, 14, 16. Songahm 2: 1, 4, 6, 10, 13, 15, 17, 21. Songahm 3: 1, 3, 7, 11, 15, 19, 23, 25.
- Compared with the practice parts that are being made separately. Songahm 2 (1, 6, 10, 17) and Songahm 3 (1, 7, 11, 19, 23) begin their parts where a segment begins. Songahm 1 (1, 6, 9, 15) does not: 6, 9 and 15 lie inside segments 3, 4 and 7. Parts from 1, 5, 10 and 14 would fit the sheet.

#### 6. About this form

Unchanged. The statement “Pine Tree & Rock” agrees with the title of all three sheets.

#### Checked

- `tests/ata-names.test.mjs` is new. It holds the tables of the three sheets and compares every movement, the names on the pages, the note with the words of the voice, the searches and the quiz answers. More cases are in the tests of the first screen and of the quiz page. Each group was seen to fail with the old code or with a wrong name.
- Three tests were adapted because the text version now has a second name and a segment line, and because an ATA pose no longer contains the name of its group.
- Printed as PDF on Letter and A4: the picture charts stay one page, the words three, four and four pages, as before.
- With letters at 200 % nothing is cut off. The box of a pose with two long names is then up to 70 px taller than before.
- The share pictures did not change, only their descriptions (“Right #3 side kick”).

#### Open

- In the quiz a punch has our word first, “High punch (punch or reverse punch)”, while the other ATA answers have the sheet's word first. It is true as it stands. With the sheet's word first, a middle and a high punch would begin with the same words, and “reverse” only at the right answer would give it away.
- `tests/pose-pictures.test.mjs` has one failing case (the order of two steps in the check command). It failed before this work too.
- When the practice parts are joined with this, an ATA form would have “Part” and “Segment” lines at the same places, on the chart in the same corner. One of the two should give way.
- When the Korean names are joined with this, both add something behind the name of a pose.

### The site's search answers what beginners ask

#### What a visitor notices

- **Korean names.** "Low block in Korean", "palm block Korean" or "Korean word for bow" now shows the word first, with the way WT schools and ITF schools say it. "Koryo Korean names" opens the list of all poses in that lesson, where each move has its Korean name. The Songahm lessons say that no source for Korean names was found. If the glossary has no entry for a word, the search says so and leads to the glossary. It does not say so while the last word may still be unfinished, or for a word that asks for a list ("techniques in Korean"). "10 in Korean" shows both words for ten; "1 to 10 in Korean" and numbers above ten lead to the list of numbers. "Commands in Korean" and "moves in Korean" lead to the lists as before. "Teacher", "school", "gym" and "begin" in Korean find Sabeom, Dojang and Shi-jak; these words by themselves answer as before. "How to say", "how to pronounce" and "pronunciation" lead to the glossary. "Korean", "Korean words", "Korean stances", "Korean commands" and "Korea Open" answer as before.
- **Who founded taekwondo.** The answer is now a short part of the history page. The ITF names General Choi Hong Hi; the Kukkiwon's history names no single founder and tells of the Five Kwans. A second short text gives the days on which the ITF, the Kukkiwon and World Taekwondo were founded; "when was the ITF founded" leads there. The page of the site's founder still comes first for "founder", "Meghna" and "who made this site".
- **Step by step first.** "Front stance", "low block", "ap gubi" or "arae makgi" shows the page that teaches it as the first answer. This is also so for "inward block", "an makgi", "an chagi" and "crescent kick". "Kick", "punch" or "stance" alone still shows the list. "Belt order" and "belts" show the belts page first. Other pages that contain the words stand further down as "More pages and guides". In the technique finder, the link to the step-by-step page stands above the results for a stance too.
- **A word that only ITF uses** ("Niunja Sogi", "sitting stance") still shows the word first, because the step-by-step page shows the WT way.
- **Parents and beginners.** New short texts: What is a form? and What does "chamber" mean? (Start here); How often and how long to practice at home, and What to practice at home (belt test page); How long does it take from one belt to the next? (belts page); How do I wash the uniform and the belt?, and Is taekwondo for girls and women too? (first class page); Who founded taekwondo?, and What is the difference between taekwondo and karate? (history page).
- **Getting started.** "How to get started in taekwondo" leads to Start here. "How did taekwondo get started" still asks for the history.
- **The head of a school.** The first class page now names the title Kwanjang, or Kwanjangnim. "Kwan" and "kwans" lead to the history of the Five Kwans first.
- **Facts about one form.** "How many movements does Koryo have" shows "Koryo: 30 movements". "Kihap Koryo" shows the movements with the kihap. This works for WT and ATA forms; for the six ITF patterns the lessons mark no kihap, and the answer says so. "Form 10" shows Keumgang and says that this is counted on from Taegeuk 8.
- **Spelling.** "Sabumnim", "kyong nay", "kwanjangnim", "belt colours", "practise at home" and "self defence" find the answer at once.
- **Turn around.** The glossary has Dwiro-dora among the commands, also in the word practice. Its entry says that it is a general Korean command, also used in military drill. The label on it still says WT, because the data knows only "ITF" and "not only ITF".

#### Sources of the new texts

- Founder: the ITF's "Our history" and the Kukkiwon's "History of Taekwondo", both already used on the page.
- Karate: Nippon.com, "Karate" (it began in Okinawa). One source; the statement is only about the place.
- Founding days: the ITF's "Our history", the Kukkiwon's introduction and World Taekwondo's annual report, the same sources as in the timeline.
- Kwanjang: Stanford Taekwondo's word list (head of a school or program) and the Standard Korean Language Dictionary (the head of an institution whose name ends in "-gwan").
- Time between belts: British Taekwondo, Gradings (about every three months); Deutsche Taekwondo Union, examination rules of September 12, 2026, page 49; ITF Deutschland, examination rules, page 2. Both ask for six months before the last color grade and then at least one year before the black belt. The ITF rules allow one skip, from the 10th to the 8th grade, so "at least four months" to the yellow belt is said only of the WT rules.
- Practice on several days: Smith and Scarf, 2017, a review of studies. No official number of minutes or days was found, and the text says so.
- Washing: National Athletic Trainers' Association, position statement on skin diseases, 2010 (wash practice clothes every day). No good source was found for washing a belt, so the text says to ask the school.
- Women: World Taekwondo competition rules, November 1, 2026, Article 5 (four Olympic weight classes each).
- Turn around: Standard Korean Language Dictionary (the command, and a half turn to the right) and the English-Korean dictionary of WordReference ("about-face"). A list of commands of a school group in Australia has it too.
- "What is a form?" and "chamber" are explained in our own words, without a source. No federation's definition of "chamber" was found.

#### How it was checked

- The first three answers to 459 questions, before and after, stand in questions-before-after.md; 234 are different. A review found answers that had got worse (numbers, commands, moves and the founding of the ITF); these are repaired. About 960 questions were then compared with the version before the repair, and the differences were read.
- Speed with the processor four times slower, measured while the computer was busy: 24 questions took about 135 thousandths of a second on average, before the whole change about 157. The slowest are wishes without a word of their own ("commands in Korean", "thank you in Korean"), with 270 to 290; before about 205 to 235.
- The index is 80 KB compressed; the limit is 88 KB.
- Seen in the browser at 320, 360, 390, 402, 768, 1024 and 1280 pixels wide and in two low landscape sizes. Nothing is wider than the screen.
- The new tests fail with the old search, and those of the repair fail with the version before it. The tests that belong to the changed files pass. The whole suite was not run to its end.

#### Tests that were changed because the task changes the behavior

- site-search and search-page: "front kick" and "back stance" lead to the step-by-step page first.
- basics: "low block" shows the page first; "block" still shows the techniques.
- event-pages: the pages of organizations may now stand under "More pages and guides".
- history: Nippon.com is an allowed source. glossary: the Korean letters of the new word.
- itf-words had one failure before this work ("niunja" led to the finder and not to the word). It passes now without a change to the test.

#### Open

- "Low block in Korean" says "Downward block", the Kukkiwon's English name for it. A Korean speaker could look at the order of the two WT names.
- "When was World Taekwondo founded" still leads to the history of the organizations, which gives the year; "when was WT founded" leads to the day.
- "Tornado kick in Korean", "hello in Korean" and "thank you in Korean" have no word in the glossary.
- If other areas add an explanation of "chamber" or more technique pages, the words for the search in scripts/build-search-index.mjs should be looked at once more. New technique pages are found by themselves.

### Hear a Korean word

Visitors before a belt test, parents and an instructor looked for a way to hear the Korean words. The site still has no recordings of them. Instead, a button with a loudspeaker lets the visitor's own device read the word, if it has a Korean voice.

- **Only a voice on the device.** `js/lib/say-korean.js` uses a Korean voice only if the browser marks it as part of the device (`localService`). An online voice is never used, because the browser would send the word to a company. If there are several voices, a downloaded better one comes first and the robot-like ones come last.
- **What a press does.** The first press reads the word, the second reads it more slowly, and a press while it speaks stops it. A second tap within 0.4 seconds is ignored, because children double tap and would stop the word before they hear it. Another word, another part of the page, or leaving or hiding the page stops it too. If the voice does not start within two seconds or reports an error, the button goes back and a line says “The voice did not start. Try again.” It goes with the next press on any word. If a browser never reports the end, the button goes back after a time that is longer than the word can take.
- **A word right after another.** A word that cuts another one off waits a tenth of a second. Without this pause, Safari's engine sometimes told the late end of the old word to the new one: the button went back, and the page took the word for heard. With the real voice this came in 2 of 8 tries before, and in none of 44 with the pause. If a word still “ends” without a beginning, it is asked for once more, and then the page says that the voice did not start. The next press after another word is always at the normal pace.
- **The slow pace is 0.5, not 0.6.** Measured in Chrome on a Mac for 거들어막기: 1.14 seconds at 0.85, 1.25 at both 0.7 and 0.6, 1.35 at 0.5. The Korean voice there changes its pace only in steps, and 0.6 could hardly be told from the normal pace. Other voices may become clearly slower.
- **What is read.** Always the Korean letters. Words with a single letter or a figure are written out for the voice in one place: 니은자서기, 기역자찌르기, 디귿자막기, 일보, 이보 and 삼보맞서기, 태극 일장 to 팔장. All 201 different words were turned into sound files with one Korean voice and measured: none is silent, and none is unusually long for its number of syllables. Nobody who speaks Korean has listened to them.
- **Word list.** A button in the corner of each card, one after each of the four names under “Also called” (Arae-makgi, Momtong-makgi, Eolgul-makgi and Kaljaebi; three of them are the names used in the lessons), and “Hear all” beside “Counting to ten”, which marks the word that is read. The list did not get longer: on a 390 px phone the whole page is about 285 px shorter than before with both styles, and at 320 px the list of WT words is the same within 5 px. For that, the cards lost one pixel of space above and below, and numbers stand in five columns on a computer. The four other names add nothing on a phone or tablet and 47 px at 1280 px. While a word is read, a dark disc of 28 px stands behind the sign, smaller than the 44 px to press, so that it does not cover the end of the word beside it.
- **Practice the words.** A button with each answer, and a third direction, “Hear it in Korean”: the word is not written until it is answered. The word is spoken when the button is pressed, not by itself, so that a screen reader and the voice do not speak at the same time. With the answer, the word is written in the heading and in the explanation (or on the card), and its button stands beside “Next word”: on a phone the page scrolls down to there, and the heading can be behind the header.
- **Cards on a phone held sideways.** The answer on a turned card stood partly behind the header (this was so before). Now the answer comes into view first; with a long explanation, the buttons are a short scroll below it.
- **Theory questions.** With the answer to a question about a word, a number or a tenet. The keys 1 and 2 work as before. Here and in the practice, the line about the voice is shown only while there is a button to press.
- **Technique pages (14) and “Your first taekwondo class”.** A button beside the Korean name and beside each of the ten words. On a 320 px phone the list of ten words is 66 px longer than before; on 360 and 390 px it is 15 px shorter.
- **Lessons were left out on purpose.** They have a spoken guide of their own, their page is full, and the words of the techniques can be heard in the word list.
- **Without a Korean voice** there is no button. One line in the word list says so and where a voice can usually be added. Without JavaScript nothing is promised. The place for the line is kept free while the page looks for a voice, so nothing jumps; where there is no voice, a small gap can remain. On the technique pages a voice that is found only after some seconds brings the button and the line too.
- **Honest words.** Each of these pages says once that the device reads the word and that an instructor may say it a little differently. “Said like …” stays.
- **Privacy text.** It says that a voice on the device reads the word, that only voices listed as part of the device are used, that TKDflow does not send the word anywhere, and that nothing is stored.
- **Search.** “Pronunciation”, “pronounce” and similar words now lead to the word list.

#### Checked

- `tests/say-korean.test.mjs` (17 tests) and `tests/words.test.mjs`. 27 changes that break the behavior were tried, one at a time, and each makes a test fail.
- Chrome without a window on a Mac has the computer's voices, nine Korean ones among them. The words were really spoken there with the volume at zero: start, end, stop, second press and counting to ten were seen in the browser's own messages. Nobody listened. The engine of Safari was tried on the same Mac with its real Korean voice, also silent.
- “Hear it in Korean” in three groups, with four answers and with cards, at 320, 360, 390, 402, 750 x 292, 844 x 390 and 1280 px: after every answer the written word was in view. The button to hear it was in view too, except below a long card at 750 x 292.
- The pages at 320, 390 and 1280 px with and without a Korean voice; the word list, the first class page and one technique page also at 360, 402, 750 x 292, 768, 844 x 390 and 1024 px: no sideways scrolling, buttons at least 44 px, none on top of a link. Letters at 200 % at 390 px.

#### To try on a real iPhone and a real Android phone

1. Word list: do the buttons come, and within a second? Does the first press speak?
2. Is the second press slower, and is the word still clear?
3. Press another word while one is read, several times: does the second one speak each time, and only once?
4. “Hear all”: do all ten come, one after the other, on one press?
5. Lock the phone or change the app while it counts: does it stop, and does a press work afterward?
6. iPhone with the ring switch on silent: is there sound? If not, the button looks as if it plays and nothing is heard.
7. Android with Korean not downloaded: do buttons appear, and what happens on a press? Then in flight mode: does the word still come? This shows whether the voice really lives on the phone.
8. With VoiceOver and TalkBack: is the word heard clearly after the press?
9. A better Korean voice downloaded on the iPhone: is it used?
10. In the browser inside another app: no button, or one that works?
11. Someone who speaks Korean listens to ㄴ자서기, ㄱ자찌르기, ㄷ자막기, 3보맞서기, 태극 6장 and the counting.

### Every page is found by the people it is for

Checked and changed on December 24, 2026. The rules and the map are in `docs/site-map.md`; `tests/ways.test.mjs` checks them.

#### Four first visits on a phone (390 × 664)

"Presses" are counted from the home page. Pictures side by side: `four-paths.png`.

| Who | Before | After | What this person did not learn before |
|---|---|---|---|
| White belt, ten years old | red button: 1 press to the first lesson | the same, 1 press; the Korean words of the style are 1 press more, from the lesson | that the lesson has words, theory and a test plan that go with it |
| Parent, first tournament | "Start here" (below the first screen), then 3.5 screens down to the tournament guide: 2 presses | "I'm a parent" (first screen), then the guide on the next screen without scrolling: 2 presses | how to help at home |
| Adult before a belt test | a card almost 5 screens down: 1 press to the plan, 2 to the theory questions | "My belt test" (first screen): 1 press to the plan; theory questions 3 presses by the menu without scrolling | that theory questions, words and belts exist, unless they scrolled to that card |
| Teacher, class tonight | nothing on the home page or in the menu said "teacher"; the way was the menu, then the search: 2 presses to an empty search field | "I teach a class" (first screen): 2 presses to the round timer, the school list, the large view or the text versions | the school list, the round timer, "Which move is this?" |

#### What changed

- **Home page.** The first screen keeps the red button ("Continue …" for those who come back) and the first form of each style. Below them stand four short ways: All forms by belt, My belt test, I'm a parent, I teach a class. "Explore TKDflow" comes next and has six cards by purpose with three or four links each. Said twice before and now once: the way to the forms library, the three styles, and a row of numbers. The page is about 950 px shorter on a phone.
- **Menu.** One new entry, "Practice", with a new page that lists everything beside the lessons in five groups. It is a list of links, not a new feature. The entry is marked on the words, quiz, belt, test, theory, draw, school list, timer, first class and My learning pages. To make room, "Home" is no longer written in the wide header; the logo leads there. The folded menu still has "Home". For a screen reader the name of the logo now ends in "home", and on the home page it is marked as the current page. "Home" was not put back at 1280 px: a guest has 102 px free there, a member who is logging out only 42 px, and the entry needs about 70 px. With very large letters (from 25 px on a phone 390 px wide) the short words beside "Practice" are left out and the entries stand closer, so the whole menu fits on a 390 × 664 screen at 200 %.
- **Footer.** Every page that is to be found is in it, in five groups. On a phone two links stand side by side, and the footer is about 240 px shorter.
- **Start here.** A fourth path, "I teach a class". The parent's path names how to help at home. "Full screen", "One move at a time" and "part by part" lead to the explanation of exactly that tool, not to the top of the long list of tools. Shorter sentences elsewhere, so the page did not grow.
- **"Page not found"** leads to Practice and guides instead of to one lesson.
- **Learning resources.** Two counts that can become wrong were taken out (how many videos, how many sparring exchanges).
- **Lessons.** One line below the player, in the list of poses: "Belt test: plan, Korean words, theory", with this form chosen. ATA lessons name the plan only, because there is no ATA word list and there are no ATA theory questions.
- **One name.** Every link to the list of a school says "My school's forms". The videos are "Video gallery" in every list. The last line of Practice says "Learning resources, with short descriptions", the name in the footer; it no longer claims to have everything, because My learning has no card there. The text versions still have two names (see Open).

#### Checked

- Page heights at 390 and 320 px: every page measured is shorter than before (home −955/−989, Start here −12/−122, lessons about −200/−180, others about −240).
- Widths 320, 360, 390, 402 × 680, 750 × 292, 768, 844 × 390, 941, 1024, 1161, 1280: nothing scrolls sideways. Not every page at every width.
- Header row at 941 px and wider, for guests and for the long "Logging out…" button (built into the page for the measurement, not a real sign-in): one row.
- Letters at 200 % by the browser's own setting at 320, 390 and 1280: nothing is cut on home, Practice, Start here and a lesson.
- Keyboard on home and Practice: every stop is visible and below the header. Links in lists are at least 44 px high on a phone; the links in the lesson line are 31 px, like the lines around them.
- No layout shift on the home page above 0.0002, for a new visitor and for one who comes back. Without JavaScript and with storage refused, the ways are there.

- The links to single lesson tools, pressed at 390, 320 and 1280 px: the tool stands 84 px from the top, clear of the header.
- The open menu at 390 and 402 px with letters at 200 %: it ends at 597 px. At 320 × 568 with 200 % it ends at 626 px and scrolls inside itself.
- Tests now also notice when "Home" is missing in the folded menu or shown in the wide one (with and without container queries), and when the room for "Continue learning" is kept too late.

#### Not checked

- Only one browser engine was used. Safari and Firefox were not opened.
- The four visits were walked through as a check, not by real visitors. Nobody was asked.

#### Where the coming pages get their line

- "Compare your video with a lesson" (`/my-video.html`): `practice.html`, group "Your forms".
- "Practice plan for a test or tournament" (`/practice-plan.html`): `practice.html`, group "Belts and tests", after "Belt test plan".
- Both also need a line in the footer group "Practice" and a card in `data/community.json`. Their `key` in `layout/pages.json` is `practice`.
- Large print belongs to the text versions and needs no line of its own.
- "Print a form": change "Read and print companions" (footer, page list and the constant in `scripts/sync-layout.mjs`), "Read or print a form" (home page, Practice, Start here) and "Read or print any lesson as text" (Learning resources).

#### Open

- The text versions are "Read and print companions" in the footer and on their own page, and "Read or print a form" in the other lists, until they become "Print a form" everywhere.
- One test of the site search failed before this change and still fails: the question "world taekwondo" should bring the tournaments of World Taekwondo first and brings a part of the tournament guide. The search was not part of this work.
- On a small phone (320 × 568) the four ways are just below the first screen.

### Lessons: what belongs to the pose on the screen (December 24, 2026)

#### What changed

**1. Words of the buttons**
- "One move at a time" now says "Stops after each move. “Next move” plays the next one." A screen reader hears the same words after each move. The button reads "Next move" there. Start here names it the same way.
- A press on the small step while the lesson plays changes the picture and stops the voice and the sounds. That was already so; now a test holds it.
- "Effects: on" stays. The word stands in the help, the settings and several pages; to change it is a task of its own.

**2. From a pose to its explanation**
- Below the instruction there is one line with links: "Low block step by step", "Walking stance step by step". WT poses lead to our technique pages, or to the word list ("Small hinge meaning") where there is no page. ITF poses lead only to ITF words. At most 3 in 100 poses of WT and ITF have no link.
- An ITF pose leads to the word for just that technique: "Elbow strike" to Ap Palkup Taerigi, "Spearhand" to Sun Sonkut Tulgi, the bending ready stance on one leg to Guburyo Sogi. Where the word list has the ITF's name but no explanation, the link reads "ITF name" and not "meaning". A backfist has no link, because the word list has only the general word "strike" for it. "New in this form" and the text versions use the same words.
- Koryo 30 and 38 ("Grasp chamber") have no link. The small hinge comes with the side kick after this pose. The note in the word list now says so too.
- ATA lessons have no such links: we have no page and no word for the ATA way, and the WT pages would teach another way.
- The links are made from the data by the code behind "New in this form". New technique pages are linked by themselves after `npm run sync`.
- The line has the same height for every pose, so nothing below it moves. It is not inside the part that a screen reader reads out. "Back" from a linked page returns to the pose, also while a part of the form is practiced. A jump to the list or to the judges' points after that leaves the pose on the screen as it is. A link opened in a new tab changes nothing in the lesson.
- "Chamber" is explained in that line on every pose where the voice says it.
- "More about this pose" no longer repeats the name and the instruction. If nothing is left, the part is not shown. While the lesson plays it keeps its height, so the page does not jump. It has a link "What judges look at here" if there is a point for this pose. The link goes to that very point, which is marked with a color.
- The sign for a turn (a bent arrow) is gone, in the lessons and the text versions. "Korean:" stands before the Korean name. On a phone it is left out where two moves are named at once, because the line would get too long.

**3. What the hands do** (in "More about this pose", with the pages of the sources)
- Koryo 1, 30 and 38; Sipjin 33, 36 and 39. Jitae 16 keeps its sentence, which already says it.
- Both texts ask for the small hinge together with the kick only at the two front kicks before the fork punches (Sipjin 33 and 36). At Sipjin 39 the lesson says just that.
- The spoken sentences and the movements were not changed.

**4. The list of poses**
- "All 52 poses" (with the number of the form) stands at the end of the line with the links, on phones and upright tablets. On wide screens the list is beside the player, and the link is not shown. A press on a row leads back to the picture, as before.

**5. Start button**
- "Play lesson" now stands at the foot of the picture, over the legs. Her hands are free in all 23 lessons. The button is as large as before (60 px, 52 px in small windows).
- On a phone held sideways the rows below the picture stand closer together, so that the name of the pose is seen together with Play. The links stay above the second row of buttons there: with them below the name, Tab would jump down and up again.
- The line "voice is off" moved to the top right corner of the picture, because it pushed the button up over the hands.

#### Spoken sentences that should be recorded again some day

| Form, pose | The voice says | What is wrong |
| --- | --- | --- |
| Koryo 1 | "open hands in front of your chest" | The fingertips end at the height of the upper lip, in the rules and in the figure |
| Koryo 30, 38 | "Set a cross stance." | Nothing about the hands: they stay where the punch ended |
| Sipjin 33, 36, 39 | "Draw your hands in to prepare the next technique." | It is a small hinge: both fists at one side, one above the other. At 33 and 36 both texts want it together with the kick; the lesson shows it before |
| Jitae 16 | "Draw your hands in to prepare the next technique." | It does not say where the fists go |

#### Sources

- Korea Taekwondo Association, Competition Rules, 2026 (in Korean), pages 38, 55 and 63.
- German Taekwondo Union, Poomsae Cards, May 2025 (in German), pages 14 and 23.

#### What was checked

- New tests: `tests/pose-more.test.mjs` (15) and one in `tests/lesson-first-screen.test.mjs`. For each repair the change was undone for a moment, and the test failed each time.
- Back from a technique page was tried in a browser that brings the page back from its memory, and in one that loads it again.
- Tests changed on purpose, because the behavior changed: `lesson-play-start` (no sign for a turn, place of the start button and of the voice line, the new line in the tab order), `practice` and `player-settings` (new words), `companions` (no sign for a turn).
- In the browser: all poses of all 23 lessons at 320, 360, 390, 402, 481, 600 and 768 px: the line has one height at each size, no word runs over another, and nothing scrolls sideways. Five lessons at 750 × 292, 844 × 390, 1024 and 1280. Letters at 200 % at 320, 390 and 768 px. From pose to list and back, and to a technique page and back, at 390, 768 and 750 × 292.
- With letters at 200 % on a phone, the line takes more rows and its height changes from pose to pose. Nothing overlaps.

#### Shared files

`layout/lesson-player.html`, `scripts/sync-layout.mjs`, `scripts/form-news.mjs`, `scripts/form-notes.mjs` (how an ITF word is found), `scripts/form-judging.mjs` (each point has a place to link to), `js/lib/lesson-nav.js` (the address on the way out), `data/glossary.json` (one note), `scripts/build-companions.mjs` (the sign), `start-here.html` (one sentence), `SETUP.md` (one row), `docs/basic-techniques.md`. The lesson pages, text versions and the search index are generated: after joining, run `npm run sync`.

#### Open

- "Chamber" in Start here and in the search comes with the area "ask"; it is not in this folder.
- The word list has no explanation yet for four ITF techniques of the lessons: knife-hand strike, front elbow strike, straight fingertip thrust and front snap kick. It has no word for the ITF backfist. Both need sources.
- ATA lessons need words of their own before their poses can link anywhere.
- The sentences in the table need a new recording.
- "Effects: on" could become "Sounds: on".

### Practice on the mat, without touching the phone

#### What changed

**A pause after each move.** Under "More" there is a new choice, "Next move": "Without a stop", "When I press Play", or "After 2, 4 or 8 seconds". It is the longer form of the switch "One move at a time" beside Play, and the two always agree. With a pause chosen, the switch reads "One move, 4 s pause". No row of buttons was added. The pause begins when the sentence and the sounds of the move are over. The poses of a combination stay together, as with "One move at a time". The pause has its full length at every speed. Voice and effects are silent in it.

**3-2-1 before it starts.** "Count 3-2-1 first", also under "More", shows large numbers on the picture. With the voice on there is a short beep for each number, the same tone as in the round timer. With a pause after each move it is on unless somebody turns it off. It can also be turned on for playing without pauses. It counts when the learner presses Play, also after a pause, because the learner then has to walk back. "Replay move" does not count. The line "The voice is off, as last time." waits until the countdown is over, so the number does not cover it. The number gets its size again when the picture changes its size.

**A view for the mat.** Play with a pause opens a large view over the whole window: the picture, the number and the name of the move in letters as large as they fit, and a line that gets shorter during the pause. Four buttons are left: Previous, Pause, Next and "Show all controls". A press on the picture or on the words pauses, and another press goes on. Dragging the picture still turns the camera. "Show all controls" or Escape goes back to the page, or to full screen if the lesson was there before. The screen lock that keeps a phone awake holds through the countdown and the pauses.

- Somebody who opened the large view with "Practice this part", or from the plan "Learn it part by part", finds the player and Pause on the screen after closing it, not the list far below.
- The keyboard goes to Pause when the large view covers the button that was pressed, so the space bar pauses at once.
- While the lesson stands still, a screen reader hears the number and name of the move that Previous or Next leads to. While it plays, the name is not read out over the voice.

**On the usual page** a thin line at the upper edge of the picture shows how much of the pause is left. It is there when a pause is chosen while the lesson plays already, and after "Show all controls". The large view opens with Play, and Start here says so.

**Again.** "Practice" has a new choice, "Repeat the whole form". A part, chosen movements and one repeated move work with the pause too. After the last move there is first the chosen pause and then the way back of 6 seconds (3 at double speed; 2 for a single move). In that time the large view says "End. Go back to where it starts." and then where it begins again. "The whole form" stops at the end.

**Previous and Next** go by a whole movement while the lesson goes on by itself, and it plays on from there without counting.

**Scrolling the page with a finger that starts on the time line** leaves the lesson where it was. It goes on without counting and without opening the large view. A countdown counts on, a pause begins again, and movements chosen with "From … to …" stay chosen (before, they were lost).

**Settings.** The pause and the countdown are kept in the browser with the other player settings. About says so. "Repeat the whole form" is not kept, like the other choices under "Practice".

**Where it is explained.** Start here has an entry "Hands-free" under "Lesson tools", its entry "One move at a time" says that a chosen pause makes the lesson go on by itself, and the tips below each lesson have one sentence. The search finds it with "hands free", "practice without touching", "pause between moves" and "countdown".

**"More" in full screen** has two more fields. It now opens upward there, because there is more room above. On phones held sideways it still opens downward. All its buttons are on the screen at the 18 sizes that were measured, with "From … to …" open. At 568 × 320 the empty edge of the box reaches 4 px below the screen.

#### What was checked

With a stopwatch in the page (one look every 20 milliseconds), each from the beginning to the end:

| Form | Voice | Speed | Pause chosen | Pauses | Measured |
|---|---|---|---|---|---|
| Taegeuk 1 | on | 1× | 4 s | 17 | 4.00 to 4.02 s |
| Taegeuk 1 | on | 0.5× | 2 s | 17 | 2.00 to 2.02 s |
| Taegeuk 1 | off | 1× | 8 s | 16 | 7.98 to 8.02 s |
| Taegeuk 1 | off | 0.5× | 4 s | 16 | 4.00 to 4.02 s |
| Won-Hyo | on | 1× | 2 s | 29 | 2.00 to 2.02 s |
| Won-Hyo | on | 0.5× | 4 s | 29 | 4.00 to 4.02 s |
| Won-Hyo | off | 1× | 4 s | 28 | 3.98 to 4.02 s |
| Won-Hyo | off | 0.5× | 2 s | 28 | 2.00 to 2.02 s |

The countdown took 2.98 to 3.00 seconds. No sentence was cut off, the voice was never heard in another move, and nothing was heard in a pause or in the countdown. After these runs the clock got one small repair (the message on the way back came too late). Three runs after it gave the same picture: Taegeuk 1 at 1× with and without the voice, and Won-Hyo at 2× with the voice.

- Real presses: pause and go on in the countdown, in a move and in the pause; a drag; Previous; the space bar; Escape. A page that reports itself as hidden pauses and stays paused. This was simulated, not done with a second tab.
- The large view at 320 × 568, 390 × 664, 402 × 680, 402 × 714, 568 × 320, 750 × 292, 768 × 1024, 1280 × 720 and 1920 × 1080, and turned from upright to sideways while it plays. Letters at 200 % and a lesson without the 3D figure work too.
- Seen at a tenth of its size (`tenth-of-the-size.png`), number and name can be read at all six sizes of the task. This was judged on the small picture enlarged three times, not by a person two meters away. On a phone the letters are about 60 px high for the longer names.
- Parts of the new behavior were taken out for a moment (15 trials), and a test failed each time. One trial first went unnoticed (the beep with the voice off); the test was extended and now notices it.

- After a review, these were tried again with real presses, keys and touches at 390 × 664 and 1280 × 720: closing the large view after "Practice this part" and from the plan (Pause at 350 to 402 px of 664), the space bar and Escape, Next while paused, a swipe that starts on the time line, the countdown with the voice off, and closing the large view in the countdown. The line on the usual page was looked at at 390 × 664, 750 × 292 and 1280 × 720 and in full screen. "3-2-1" stays in one piece at 320, 360, 568, 750 and 1280 px. Each repair was taken out for a moment (13 trials), and a test failed each time. The runs in the table are from before these repairs; the lengths of the pauses were not changed.

#### Changed tests

The lists of the choices under "Practice" and of the fields behind "More", the quoted words in the tips, the sentence about the settings on Start here, and the sentence in the privacy text name the new things. The test for Start here reads the names of the buttons without the markup inside them.

#### Open

- What a screen reader says in the large view was read from the page (which text changes in which announced place), not heard with a real one.
- On a phone held sideways the page can be scrolled so that Pause is on the screen and the upper edge of the picture is not. The line for the pause is then out of sight.
- On a page 320 px wide the circle of the countdown touches a corner of the button "Voice". The word on it can be read, and the button works.
- Not tried on a real iPhone or Android phone. Safari lets a sound begin after the countdown only if the press itself has started it once. The lesson does that, and a test holds it, but only a phone can show that it works. The same goes for keeping the screen awake: a test holds the request, not what a phone does with it.
- The page "My lesson questions" (lesson-help.html) got no sentence: it lists private questions and does not explain the player. The sentence stands in the tips below each lesson instead.
- The large view adds no step to the browser history, so the browser's own Back button does not close it. This was read from the code, not tried.
- On a page 320 or 375 px wide and low, full screen with "From … to …" scrolls by about 35 px. It did so before.
- 2, 4 and 8 seconds were given. Whether they suit children and beginners has to be tried in a class.

### Repairs after the reviews, and what the search was asked

Four reviews (facts, paper, menu and ways, code) and two visits, one as a teacher before a belt test and one as somebody who comes back after a week, read the joined pages.

**Practice plan**

- A new form always gets its first run as a whole before the trial run. Of 22,080 plans that were tried, 2,994 had it the other way around before; none has now. If the first whole run falls on the last day, the page says so.
- On a day without practice the next one can be checked off early. The box then shows that day, checked, and a second press takes back that day. `early` in `js/pages/practice-plan.js` holds it; it is not kept in the browser.
- A part that was missed comes again, also when the part after it is already checked off (`carryOut` in `js/lib/practice-plan.js`).
- The page stays at its place after a reload: the text below the plan is no anchor for the browser (`overflow-anchor` in `css/practice-plan.css`).
- Each entry of the calendar file has a code of its plan in its id. Two plans in the calendar of a family no longer share entries. The same plan saved twice still does.
- The list shows the form that is chosen, alone or with all before it. In contrast themes the chosen boxes can be seen. A plan on paper has a box to check for each day, also one that somebody sent.

**Ways**

- The home page has one line back to a plan that was made on this device: what to do today, or the next day.
- Start here names the first steps for parents and teachers: practice plan, theory questions, belts, a lesson on a TV or projector, a form to print.
- The ATA belts come first and their sources below them.
- The menu folds at 956 px instead of 940, so that “Logging out...” still fits beside it. The widths are in em (`59.75em`), in `styles.css` twice and in `js/site.js`.

**Search**

- “Moves of Taegeuk 4” leads to the list of its movements, “Koryo movement 5” to this movement, “Koryo pose 20” to the pose.
- The names of our technique pages find the same technique in the lessons: “target kick” the lessons’ crescent kick, “down block” the low blocks. `scripts/build-technique-index.mjs` writes them to `js/lib/technique-names.js`.
- Words that visitors typed: class plan, lesson plan, yellow belt test, how much is a belt test, for parents, seniors, bad knees, up chagi. They stand in `ALSO_ASKED` in `scripts/build-search-index.mjs` and in the table of `tests/site-search.test.mjs`.

**On paper**

- The first class page is two sheets again, also on Letter. History and the list of all forms print in black and without the menu.
- A page without print rules of its own says at its end where it is from (`.paper-address`, made by `js/site.js`). A page of events for one place shows the address of each official page.
- A closed part does not print, and neither do sentences that only make sense on the screen (`class="on-screen"`). The lists of the technique finder are the exception: their headings are the content.

**Facts**

- History says that the ITF calls General Choi the father of taekwondo. The timeline keeps “The ITF names General Choi Hong Hi as its founder”.
- “New in this form” has ATA’s own words, such as middle stance, and says when ATA’s sheet counts a kick as new because of its number (the #3 front kick in Songahm 2, #4 in Songahm 3).
- We found no list of ATA words that is open to everyone. The glossary says so, and that the commands are ordinary Korean words.

**Left open:** the calendar file was not opened in a real calendar app. In very full plans (many forms in few days) a form “with gaps” may never come as a whole, and the page does not say so. The Korean voice was tried with a stand-in voice only.

## 24 December 2026 — Release 9: the first sparring match, a plan for a class, short lists, real jumps

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

### The jumps, and the moves that rules call a mistake (December 24, 2026)

#### What a visitor gets

- **Taegeuk 8, movements 3 and 19 (poses 4 and 5, 27 and 28).** The two front kicks are one jump now. After the first kick the knee stays up. The figure bends the standing knee, jumps, changes the legs in the air and kicks with the other foot. Before, the first foot stood flat on the floor between the two kicks. The figure is in the air for 0.44 seconds and lands on the ball of the foot, with a knee that gives way. The foot of the second kick then steps down ahead into the front stance of the block.
- **Songahm 3, movements 13 and 17 (poses 14 and 18), and Yul-Gok, movement 36 (pose 37).** They leave the floor in the same way (0.44 and 0.37 seconds). Before, the body rose and sank as slowly as in a step.
- **The first kick of Taegeuk 8 (pose 4) is thrown from the floor,** and the voice says so. Before, the figure hopped a little on the way to pose 4, and the sentence was "Lift off and extend a right front kick." Now it is "Chamber your right knee, then extend a front kick.", as in pose 27. "Lift off" is said only where the figure leaves the floor. Nothing was recorded: the sentence is cut from pose 16 of the same lesson.
- **With and without the voice.** The number of poses, the names and all other spoken sentences are the same. The new sentence is half a second longer, so everything after pose 4 in Taegeuk 8 comes 0.58 seconds later (225.5 seconds in all, before 225.0). The times of the other lessons are the same. While the voice speaks, the figure waits on one leg with the knee up. Then it jumps at a real pace.
- **A new page, "Jump front kick"**, with a picture that moves, five steps, checks, mistakes and the sources. It is in the list of techniques, in the finder under "Front kick" and under "Jump front kick" (there with the words "two kicks in one jump, as in Taegeuk 8", because Songahm 3 has a jump front kick with one kick), in the glossary (Dubaldangseong-chagi, "flying kick") and in the search ("jump front kick", "flying kick"). At the top it says to learn the kick without a jump first, to have room and a floor that isn't slippery, and to have nobody near. It doesn't say "slowly", as the other pages do: nobody can jump slowly.
- **Nine kinds of moves follow the rules more closely**, see the table. What is right now has its point under "What judges look at".

#### The table from the notes on judges, line by line

K is the Korean text, G the German one. Heights are measured from the hip joints of the figure (chin 58 cm).

| Form, pose | State | What was done, or why not |
| --- | --- | --- |
| Taegeuk 8: 4–5, 27–28, two kicks | Repaired | One jump, see above (K 53, 54) |
| Taegeuk 8: 27, first kick | Repaired | Head height; the ankle is 1.51 m above the floor (G 13) |
| Taegeuk 4: 3, 5; Taebaek 32, spearhand | Was already right | The work on the arms had settled it: the hand still goes down while the other one thrusts. Measured again |
| Taegeuk 5: 16, 18; Taegeuk 8: 33, 37, elbow strike | Was already right | The elbow is at 60 cm since the work on the arms |
| Pyongwon 6, 19, rising elbow | Repaired | The elbow is at 56 cm, 2 cm below the chin (before 50). The inner side of the fist is beside the ear, 3 cm from it. With the elbow this high, the knuckles reach a little behind the ear (K 60, G 20) |
| Taegeuk 8: 11, 13; Taebaek 18, 25, pulling uppercut | Repaired | The fist is at 59 cm (K 59) |
| Taegeuk 4: 20; Taegeuk 5: 9, backfist | Was already right | The striking fist passes inside the other arm since the work on the arms |
| Taegeuk 4: 6, 18, swallow strike | Left | Only the German text gives the 45 degrees, and the line was not in the order for this job |
| Taegeuk 5: 33; Sipjin 41, stamp | Repaired | One and a half steps, about 84 cm (K 49, 63) |
| Taegeuk 5: 25, 28; Taebaek 21, 28; Pyongwon 31, side kick, the other fist | Left | The fist is about 1 cm below the hip joint. That is close, and it was not in the order for this job |
| Koryo 1, ready position | Left | Told to leave: the move itself is not in the lesson |
| Koryo 4, 10, second side kick | Repaired | Face height: the ankle is 1.63 m above the floor. The first kick stays at the knee. (K 55, G 14) |
| Koryo 30, 38 | Left | Told to leave: a pose of its own before the kick |
| Koryo 44, hammerfist | Left | Told to leave: 5 seconds agree with the German text |
| Keumgang 3, 4, 5, palm strike | Repaired | The fingers are turned by about 42 degrees; before it was 29 (K 57: 45; G 16: 30 to 45) |
| Keumgang 9, 16, 19, 26, diamond block | Repaired, but not the time | The low fist is 28 cm beside the middle, before 45. It stays 10 seconds long, because another time would need a new recording. The same block in Pyongwon 16 and 29 changed with it |
| Keumgang 12, 15, 22, 25, stamp | Repaired | The sole comes up as high as the other knee before the stamp (K 58, G 17). The other stamps of Pyongwon and Sipjin rise as high |
| Taebaek 11, 13, 15 | Left | Needs another spoken sentence |
| Taebaek 33 | Left | The two texts contradict each other |
| Pyongwon 18; Jitae 30, side kick | Repaired | Both fists are at the hip, as in the small hinge (K 64; G 21, 25) |
| Sipjin 33, 36, 39 | Left | The small hinge is a pose of its own; to join it to the kick would need other spoken sentences |
| Sipjin 35, 38, fork punch | Left | Not in the order for this job, not looked at closely |
| Sipjin 30 | Left | Needs another spoken sentence |
| Sipjin 2, bull block | Left | A hand span is allowed, and the gap is 16 cm |
| Jitae 3, 6, 15; high blocks, way of the fist | Settled by the work on the arms | Not measured again here |
| High block, "above your head" | Left | It is the spoken sentence |
| Outward and knifehand blocks; punches with a step | Settled by the work on the arms | Not measured again here; its notes say what is still open |
| Front kicks, side kicks, roundhouse kicks, steps | Settled by the work on the kicks | Not measured again here. The other front kicks keep their height |

Thirteen points under "What judges look at" are new or say more. For the two side kicks of Koryo the mistakes are the ones that the Korean text names: the first kick looks like a roundhouse kick, or it is below the knee (K 55). Not added, because eight is the most for one form: Koryo 24 and 27, Koryo 45, 47 and 49, Pyongwon 18, and Sipjin 41.

#### What else changed, and what did not

- All 748 poses and the ways to them were compared with the version before. In Chon-Ji, Dan-Gun, Do-San, Won-Hyo, Joong-Gun, Songahm 1 and 2 and Taegeuk 1, 2, 3, 4, 6 and 7 nothing moved. In Songahm 3 and Yul-Gok only the way of the jumps changed, no held pose. In Taegeuk 8 the way to pose 4 changed too: the standing foot stays on the floor.
- In Taegeuk 5 and Sipjin the longer stamp moves the last poses forward by about 20 cm. All other poses of these two forms stand up to 2.4 cm somewhere else on the floor, because each form is fitted to its starting point. The pose itself is the same. Taegeuk 5 now ends 47 cm from its start, before 68.
- The pictures of the changed poses, four pictures in the forms library, five pictures for shared links and three technique pictures were drawn again. Each was looked at.
- In the quiz and in the pictures of the poses, the diamond block is seen from another side, so that the low fist is not hidden. The rising elbow is seen a little more from the side of the striking arm, so that the elbow, the fist and the eyes show.
- The notes about basic techniques no longer say that the jump front kick is missing.

#### Where the texts differ

- **Height of the first kick.** The Korean and the German text want the first kick of movement 3 at the height of the trunk or higher. The Kukkiwon's book of terms describes a low first kick that tricks the other person. The page names both.
- **Landing.** No text that we found says which foot lands first, or how. The page calls it something the figure does.

#### Sources

- Korea Taekwondo Association, Competition Rules, 2026 (in Korean), pages 45–64. https://www.koreataekwondo.co.kr/ebook/2026/p_2026.pdf
- German Taekwondo Union, Poomsae Cards, May 2025 (in German), pages 7–25. https://www.dtu.de/fileadmin/user_upload/Poomsae_Cards_2025.pdf
- Kukkiwon, Taekwondo Technical Terminology, 2011, page 16. https://research.kukkiwon.or.kr/homepage/boardMedia/11621#page=16

#### What was checked

- **New tests for the jumps.** Between the two kicks no foot touches the floor, with the voice and without it. In the air the middle of the body follows a free fall to within 1.5 cm in height. The standing foot pushes off from a bent knee, the foot that has to land first does so, on the ball, and no standing foot slides by more than 8 mm. Nine of these ten fail on the version before. One more test compares the voice with the figure in all lessons: "lift off" is said in the five jumps and nowhere else, and the standing foot stays down in the first kick.
- **New tests for the other moves.** An eighth test, added after a review, measures the drawn fist and the drawn ear in Pyongwon. Other new tests check the mistakes of Koryo's side kicks, the link in the finder and the line of care. Each of them fails without its repair. Of the first seven, six fail on the version before. The seventh, about the pressing hand, passes there too, because that was already right.
- **Tests changed on purpose.** Five tests of movement now treat a jump apart, because the body goes at its real pace there: limits for speed and acceleration (two tests), for the belt ends (60 degrees in one picture, before 30), for the knee in the air (2.5 cm, before 2), and the foot that pushes off in Yul-Gok, which now may turn but not slide. The recorded values of the poses were renewed. The glossary has one more kick, so its search test and the word practice test count one more.
- **In the browser.** The page, Taegeuk 8 and the glossary at 320, 360, 390, 402, 750, 768, 844, 1024 and 1280 pixels, and with letters at 200 percent at 320, 390 and 1280: nothing scrolls sideways. The jump was watched in Taegeuk 8 with the voice and without it. Songahm 3, Yul-Gok, Keumgang, Pyongwon and Koryo were opened at a changed pose. The finder, the glossary and the search lead to the new page. No errors in the lessons and searches where they were recorded.
- **The changed sentence.** The new voice track of Taegeuk 8 was compared with the old one line by line: only this sentence differs. The lesson was played over poses 3 to 5, and voice, text and figure fit. No person has listened to it yet.
- The whole set of tests was not run, only those that concern this work.

#### Open

- **An instructor should look at it:** the jump of Taegeuk 8 (poses 5 and 28), the landing, the second side kick in Koryo (pose 4) and the rising elbow in Pyongwon (pose 6).
- **Someone should listen** to pose 4 of Taegeuk 8 once.
- The times of the diamond block and the lines marked "Left" above.
- A change to the stamp or the diamond block also changes Pyongwon and Sipjin, because the forms share these moves.
- The search data is nearly full: 89.2 of 90.1 thousand bytes. The next new page needs room first.

#### Pictures

In `pictures`: the jumps before and now, the other moves, the new page on a phone and a computer, and the jump in the lesson with and without the voice.

### The first sparring match

**Your first sparring match (tournament guide).** Beside “What you do in the ring”, which is about forms, there is now a part for someone who is about to spar for the first time. Seven steps: get checked, go in, bow, start, break and go on, the end of a round, the end. Then what gives points, what costs points, and what to do when something hurts. The steps are Olympic-style and come from USA Taekwondo’s rules for 2027. The first sentence says so, and says to read the event’s own information and ask the coach. With AAU chosen, two links lead to what is different there: the rounds and ties, and contact to the head. ATA’s point sparring is another sport, so it is a part of its own. It opens when ATA is chosen, or when a link leads into it. The links to the whole part leave it closed, so nobody reads two sets of rules one after the other by accident. ATU publishes no steps of its own, and the page does not make any up. The part is about two phone screens long (1,308 px on a phone 664 px high). Details stay in the referee guide, with links. It is not on the printed checklist.

Sources: [USA Taekwondo sparring rules](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/bltd8cd03055749b57d/6b05a22eafd7866f9ab3c23a/USATKD_Kyorugi_Rules.pdf), in effect from January 1, 2027: Art. 4.5 (p. 9), 7 (p. 20), 10 (pp. 24–25), 11–12 (pp. 26–28), 14 (pp. 31–34), 19 (pp. 46–47). [USA Taekwondo head contact rules](https://assets.contentstack.io/v3/assets/blteb7d012fc7ebef7f/blt5089793bfec99d7c/6b0d93669d4b522ca649394a/USATKD_Kyorugi_Modified_Head_Contact_Rules_11302026.pdf), in effect from January 1, 2027: Art. 2 (p. 2), Art. 3 (pp. 4–6). [ATA tournament rules 2026–2027](https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/), point sparring and injuries. The 30-second rest is the one for color belts at USA Taekwondo and AAU.

**Contact to the head.** Directly above the points table in the referee guide stands one line for young people and color belts: contact to the head is light only or not allowed, depending on the event. It links to the table for each organization. The same words stand beside “Kick to the head” in the new part. With light contact a kick to the head gives 3 points, and a turning kick gives no extra points (USA Taekwondo head contact rules, Art. 3.3.2, p. 4; AAU handbook, Art. 22.4.1–22.4.2, p. 60). Both places say so, because the general table gives 6 for a turning kick. The new part also says that a kick to the head costs a point if it is too hard or not allowed (USA Taekwondo, Art. 2.3.1 and 3.3.3). PSS is explained as “Sensors” where it first comes in the text. Before this, a reader of the points table could think that every beginner may kick to the head.

**Words for the gear.** The glossary has a new group, “What you wear for sparring”, with eight words: hogu, and the words for head protector, forearm guard, shin guard, groin guard, gloves, mouthguard and sensing socks. Each names the page of the rules, or the entry of the Standard Korean Dictionary, where the word stands. They are found by hogu, chest protector, body protector, trunk protector, headgear and sparring gear. The pages now say “chest protector (hogu)”; “trunk protector” stays only where it is explained or where a rule is quoted. This includes the explanations in the referee practice. The gear words are not questions in the theory practice, because that practice would otherwise ask for them from white belt on, and we have no source for a belt test that does.

Paddles are not in the glossary. Two searches found no official Korean source for the word.

**The list for the bag.** Each piece of sparring gear has its own checkbox, under “For sparring”. The older item for all the equipment keeps its place in memory and its meaning, so an old checkmark is not lost and says nothing about a single piece. “What to pack” stands among the links at the top. With ATA chosen, hand pads and foot pads have their own boxes. The older ATA item now says only what the single pieces do not: headgear with a face shield, a black chest protector with the ATA logo, and a groin guard for boys and men. It keeps its place in memory. On paper the pieces stand side by side. The checklist has 12 sheets on Letter paper without a choice, 7 with ATA and 7 with USA Taekwondo: the same as before. On A4, without a choice, it has 12 instead of 11.

**A school’s own tournament, or I don’t know yet.** This is a new choice under “Which event is it?”. The list then leaves out every item that only one organization asks for (48 items instead of 60 for forms and sparring). The address keeps the choice, and its checkmarks are kept apart like those of the other choices. The rest of the page shows the four organizations as examples, and the choice says so.

**The referee’s words can be heard.** In the referee guide each of the 15 commands has its Korean letters, its meaning and a button to hear it. Without a Korean voice on the device there are no buttons, and a line says why. Kye-shi is the injury time-out, one minute for first aid (World Taekwondo Art. 19.1, p. 55). Shi-gan means time; in the Korean text of the rules the referee stops the match with it to ask the judges (officiating guideline, p. 62).

**Search.** “sparring gear”, “what to pack”, “first sparring match”, “hogu”, “head kick allowed” and “am i allowed to kick to the head” now lead to these places.

#### What was checked

- Each of the seven points has tests. Twenty-three single changes were taken back for a moment, and each time a test failed. The layout (columns, spacing, the two columns on paper) has no test of its own; it was only looked at.
- In a browser at 320, 360, 390, 402, 768, 1024 and 1280 px, on phones held sideways (844 × 390, 750 × 292), and with letters at 200 % at 320, 390 and 1280 px: nothing leaves the page or is cut off, except the long name of the school choice in the closed selection box on a phone. The whole name shows in the open list.
- The links land below the header, the choice stays after a reload, the buttons work by touch and are reached with the Tab key, and without JavaScript everything can be read.
- The printed pages were counted and looked at, before and after.

#### Changed on purpose in older tests

- The list of what ATA shows has the new items.
- A test that asked for the old paragraph about equipment now asks for each piece.
- The search for “headgear” leads to “Pack your bag: For sparring”.
- The practice says “red chest protector”.
- The test of the new part asks for “3 points” for a kick to the head, and no longer for “3 or more”.

#### Open

- Nobody who teaches or referees has read the new part yet.
- The sound was not heard on a real phone; the voice belongs to the device.
- AAU’s points and times come from what the site already had. The current AAU handbook was not read again.
- The tournament guide is about 2,260 px longer on a phone (25,004 instead of 22,744 px at 390 px), most of it the new part and the list of gear.
- The referee guide prints on 11 Letter sheets instead of 10; the last one has only the end of the footer.
- The search index is about 95 KB compressed; the limit is 96 KB. If more pages grow, the limit or the index needs a decision.

### Practice plan for a class and for a family

#### What is new

1. **Start on.** Step 3 of the form asks for the first day. It is today unless another day is chosen. A day in the past, or on or after the test, is refused with a sentence. The plan, the link and the calendar file keep the day. Whoever opens the link reads "It begins on" with the first practice day, for example "It begins on Monday, January 4." The first day can be changed until it has come, also if somebody did a day early. If the test is moved to before the first day, the page asks for an earlier one. What is missing now stands right below its field, so that it is seen on a phone.
2. **Name or group (for the paper).** Up to 40 characters, and it may stay empty. The name stands in the heading, on paper, in the titles of the calendar entries and in the link. The form says that the name is kept only in this browser and in the link, and that everyone who has the link can read it. In the link it stands after the "#", a part that browsers do not send to the site. Without a name the paper has an empty line, "Name: ____", and the heading names the form ("Taegeuk 2, new").
3. **Several plans.** One browser keeps up to six. From the second plan on there is a list with Open, Print and Delete. A plan kept before this change is read as the first one. "Use this plan" no longer replaces the own plan, it puts the new one beside it. Two tabs do not undo each other. With six plans the page says that one has to be deleted first. If the browser refuses to store, no second plan is offered. "My learning" shows today's practice for each plan, with its name.
4. **From the paper back to the plan.** The paper has a code for the phone, 34 mm wide, that opens this very plan. In the browser that keeps the plan, it opens with its checkmarks. In another browser a plan that has already begun is spread from today on, and a button shows it from its first day. Beside the code stand the pages that the lines speak of, with their addresses.
5. **For teachers.** Below "Your instructor's plan comes first" stands: "Do you teach? Make a plan for each belt, print it, or send the link to the families."
6. **Test yourself.** If this browser keeps a plan with the form, "Keep for my practice plan" stands below the marked poses, with a link back to the plan. The next days then name the movements: "Practice what you were not sure about: Taegeuk 3, part 1 (movements 1 and 2), part 2 (movement 10)". If nothing is marked the next time, the old marks can be taken out. On the trial run they are named too. A plan whose day has passed takes no marks: on a phone with two plans they go into the one that is still running. The page says "The plan names it when this form comes again" only if a day that is left does so. If not, it says to practice the movement now. The page About tells what is kept.
7. **Pack your things.** On the last day these words lead to the list "Pack your bag" of the tournament guide, or to "The day before" on the belt test page.
8. **Calendar file.** A plan has a short code that stays when the date, the forms or the name change. A calendar that recognizes entries by their code can then replace them instead of showing each day twice. Days that the plan no longer has stay in the calendar, so the page says to delete the old days before a new file is added.
9. **Two links that differ only in the name.** Opened one after the other in the same tab, each shows its own plan.

#### What was checked

- Every point has tests. Twenty single changes were undone for a moment, one at a time, and each time a test failed. For the way back from "Test yourself" the first test did not notice; it was made stricter and now does.
- Looked at in a browser: the plan page at 320, 360, 390, 402, 750 by 292, 768, 844 by 390, 1024 and 1280, and with letters at 200 percent at 320 and 390. Nothing runs over the edge. In the plan and the form, no button or field is lower than 44 pixels.
- Keyboard: after Open and after "Make another plan" the focus stands on the heading, below the header.
- Paper: plans with one form and with nine, on A4 and Letter, take one or two sheets. The codes were read back from pictures of the printed pages and gave exactly the link, with the name.
- The changes were put together with the repairs of release 8 in a separate copy. The tests of the plan, "Test yourself", "My learning", search, belt test and printing pass there, and the paper looks right.
- After a second look, four more points were repaired (first day, marks, calendar file, links with names). Sixteen single changes were undone for a moment, and each time a test failed. The refused first day and the sentence about the calendar were looked at at 320, 390 and 750 by 292, the sentences after "Test yourself" and the links with names at 390. The paper was not printed again after this; only the line of the trial run can be longer on it.

#### Changed on purpose

- One older test expected the question "replace your plan?" when a plan from a link is used. The plan is now kept beside the own one, so the test expects that.
- A test of this change expected that the first day cannot be changed after a day was done early. It can be changed now until it has come.
- Two tests compared a new plan with all its fields. They now know the code for the calendar.

#### Open

- The code was read from pictures, not with a phone from a sheet out of a printer.
- A link with very many forms and a long name in Korean letters would need a code too fine to print. Then no code is printed, and the paper only has the address of the page.
- The marked movements are named in the plan and on paper, not in the calendar file.
- The line about the plan on the home page (release 8) speaks only of the plan that was open last.
- The calendar files were compared with each other, not loaded into a calendar app. A changed plan sent as a new link has a new code if its date, forms or name are different, so a family has to delete the old days.
- A plan is made of forms, theory and words. Kicks or sparring of a class cannot be added.

### Three short lists to read or print

- **The names of a form on one sheet.** The text version of each form has one more choice beside "On paper": "Names only". It prints the number of each movement, its English name and its Korean one, in Hangul and in our letters, in order. ATA's forms have ATA's own English names, with our usual name in parentheses where it differs, and no Korean column. The page prints the same list as always and hides the rest, so no name is written twice. The script takes the largest letters, from 16 down to 10 points, with which the form fits on one sheet of Letter and of A4. 22 of the 23 forms fit on one sheet (Koryo, Taebaek and Sipjin in 10 points, Jitae, Won-Hyo and Joong-Gun in 11, all others in 12 to 16). Yul-Gok takes two sheets in 12 points, and the second begins at movement 22, where a part of the pattern begins. An address that ends in `#names` opens the page with this choice made; the list of all sheets links to it. Where a Korean name or its Korean letters are missing, the small line at the top says why: we have no source for them, or no certain one. For Taebaek it says that two names are those of the kick alone.
- **The search finds it.** "Taegeuk 4 names list", "Korean names Koryo to print" and "list of moves Koryo pdf" lead to that sheet. Who asks for large print, a chart or a poster of the moves (“large print Koryo moves”) gets the large print or the picture chart, because the names of a long form have small letters. A question without a word for paper ("names of Koryo moves") still leads to the list in the lesson, now with a link "Print the names" below it.
- **A short word list on one sheet.** "Practice the words" has a list below the practice: 71 words for WT / Kukkiwon and 55 for ITF, with our letters, Hangul and English, in two columns and on one sheet each (10 and 11.5 points). The words are whole groups of the word list that beginners meet in class: commands, counting to ten, people and things in the dojang, what you train (with the words for punch, kick, block and stance), stances, blocks, punches and strikes, kicks. For ITF not all of them fit on one sheet, so the list has those up to the second pattern, Dan-Gun, by the same levels as the theory questions. The page says so. We have no source that says at which WT belt a word is asked, so that list has the groups as they are. The page also says that a school asks only some of the words at a first test, and that there is no list for ATA. The meaning stands on the right, so one side can be covered. The list is part of the page and needs no JavaScript. With JavaScript only the chosen style shows, and a button beside "Print this list" shows the list of the other style in its place. The list is away while words are asked. The word list page has a button "Short list to print". The two columns are written into the page, because Safari's engine makes no columns on paper.
- **All theory questions of a belt with their answers.** Below "Start 10 questions" a button says how many there are: "All 112 questions and answers" for Taegeuk 4. It opens a list by topic: the form, the forms before it, tenets and oath, belt colors, history, and the words by group. Each question has its answer below it on a phone, and beside it on a wide screen and on paper. No question is parted from its answer at the end of a sheet, and no heading from its first question. The address keeps style and form (`?org=wt&form=taegeuk-4&all=1`), so an instructor can send it; it also stands at the foot of the printed list. A word is listed once, from Korean to English; the page says that the practice also asks the other way round. Nothing new is stored. As before, the theory questions need JavaScript.
- **Sources.** No new facts. All names, words, questions and answers come from the data that the site already had.
- **Checked.** Printed from Chrome to files on Letter and A4: the names of all 23 forms, both word lists, and the questions for Taegeuk 4 (5 sheets) and Joong-Gun (7 sheets). Printed from Safari's engine too, on both papers: both word lists (one sheet each, with at least 13 mm to spare in Chrome on Letter), the names of the ten forms with a line about missing names, and the questions for Chon-Ji, Taegeuk 4 and Yul-Gok. The other print choices, the test sheet, the sheet with theory questions and the end of a word round still print as before. On the screen: 320, 360, 390, 402, 750, 768 and 1280 pixels wide, and letters at 200 %. Nothing scrolls sideways and nothing jumps while loading. The search index is 93,171 bytes compressed (limit 98,304). Each new test was seen to fail without its change.
- **Changed on purpose in tests.** The choices on paper are now four, and the text at the top of the list of sheets names the new one.
- **Open.** Not printed from Firefox, nor from the Safari app itself, only from its engine. Koryo's names have only about 5 mm to spare on Letter, so another browser could put the last line on a second sheet. The last sheet of a list of theory questions can have a single question on it (Chon-Ji on A4 in Chrome). In the ITF lists the Korean column also has the ITF name of a move where it differs from ours, as in the lessons.

### Ten new step-by-step pages for the later forms

New pages: high punch, cross stance, scissor block, opening block, knee strike, double uppercut, pulling uppercut, palm strike, diamond block, crane stance. Together with the first 21 there are now 31.

No instructor has checked these pages yet.

#### Repaired after the review

- **Scissor block, a change to the figure.** The fist that blocks outward started at the height of the belt, with the palm toward the body, about 28 cm below the other elbow. The Korean rules (pages 51 and 41) begin it as the single outward block: about one fist below the other elbow, palm up. They count a start at the hip bone as a mistake. The figure now does that (about 11 cm below the elbow), and the page says it. Six movements changed on their way: Taegeuk 7, poses 15 to 18, and Taebaek, poses 36 and 40. Their end positions, and every other movement of the 23 lessons, are the same as before.
- **Cross stance.** The points about the heels now say that they are for the rear cross stance. The page also says that World Taekwondo's guidelines (page 12) keep the front foot of the front cross stance on its ball, while the figure in the lessons ends with this foot flat.
- **Opening block.** The page and its card say that the one at the height of the shoulders comes first in Taegeuk 7, and that Taegeuk 6 already has a low one.
- **Technique finder.** The line above the results says "How to do an opening block", not "a opening block".
- **Table of differences.** The guidelines (page 12) give about 30 degrees for the back foot of the front cross stance, the German cards (page 3) for the front foot.

#### All candidates

A page was made only where the figure does what the texts say over the whole way, and where the texts describe that way.

| Candidate | Decision | Why |
| --- | --- | --- |
| High punch | Page | The other arm is out first, the elbow stays close, the fist ends at the face |
| Palm strike | Page | From the hip to the chin with tilted fingertips, front stance finished |
| Knee strike | Page | Open hands with bent elbows, knee above the hip, fists beside the shin |
| Double uppercut | Page | From the hips, turned over, to the ribs. The figure's elbows end at about 105 degrees, one text says 120 |
| Pulling uppercut | Page | Slow, from below the breastbone past the chest to the chin |
| Scissor block | Page | The arms start as for the two single blocks (the figure was corrected for this), cross in front of the chest and end as the two single blocks |
| Opening (wedging) block | Page | The arm of the moving foot is outside, the fists end at the shoulders |
| Diamond block | Page | Arms cross, foot at the knee, slow |
| Cross stance | Page | Rear cross stance by the figure, front cross stance as a part of its own in words |
| Crane stance | Page | As low as the horse stance, foot at the knee |
| Arc hand strike | Left out | The figure's thumb isn't spread. The hand has the shape of a palm strike, which the Korean rules name as a mistake (kta 55, kkw 69). A page was started and taken out again |
| Hammerfist | Left out | The fist should go past the armpit and over the head (kta 48). The figure's fist goes across in front of the forehead |
| Swallow strike | Left out | The blocking hand starts at the wrong place (kta 42), the trunk turns 30 instead of 45 degrees (dtu 7) |
| Mountain block | Left out | The foot is not lifted as high as the texts want (kta 58, dtu 17), and the elbows rise until the end |
| Side punch | Left out | The other arm isn't stretched out first (wtf 25) |
| Knifehand low block | Left out | The texts give only parts of the way |
| Large hinge, small hinge | Left out | The texts give only the end |

#### What an instructor should read first

1. **Knee strike.** The page tells children never to pull on a head or neck. That sentence is ours, not from a text.
2. **Double uppercut.** Two official texts begin with the fists turned differently. The page names both.
3. **Pulling uppercut and diamond block.** "About 8 seconds" is the number for competition. A school may do it faster.
4. **Cross stance.** Which way the front foot turns in Taegeuk 5 and in Taegeuk 7, and the part about the front cross stance, which the figure doesn't show. In Koryo (poses 30 and 38), Pyongwon (14 and 27) and Sipjin (9 and 18) the figure ends it with the front foot flat and the back foot on its ball; the guidelines (page 12) have the front foot on its ball.
5. **Arc hand in Koryo.** The figure in the lesson should probably spread the thumb. This is a change to the figure, not to a page.
6. **Scissor block.** The new start of the outward arm. A single outward block passes as high as the upper lip on its way (kta 41); the figure's scissor block goes straight up to the shoulder. No text was found that says which is right here, and the page says nothing about it.

#### Where every sentence comes from

wtf = World Taekwondo Federation, Poomsae Scoring Guidelines for International Referees. kta = Korea Taekwondo Association, Competition Rules, 2026. dtu = German Taekwondo Union, Poomsae Cards, May 2025. kkw = Kukkiwon, Taekwondo Technical Terminology, 2011. dtaf = Danish Taekwondo Federation, official Taegeuk book, 1999. dtafp = Danish Taekwondo Federation, official poomse book, 1999. itfnz = International Taekwon-Do New Zealand, essay on stances, 2011. The numbers are pages of the files.

#### High punch (figure: taegeuk-2, pose 10)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | This is the straight punch to the height of the face. The fist starts at the hip, as in the middle punch. | wtf 24, kta 44 |
| Step 1 | The figure comes from a front kick. Without the kick, start with your left foot in front and step forward with the right foot. | (what the figure does) |
| Step 2 | Keep your right fist at your hip, palm side up. | wtf 24, kta 44 |
| Step 3 | Stretch your left arm out in front of you, with the fist as high as your face. | wtf 24, kta 44 |
| Step 4 | Push the right fist forward and up. Your elbow brushes your side. The left fist goes back to your hip at the same time. | kta 44, dtu 4 |
| Step 5 | The fist turns over on its way. When the arm is out, the palm side is down. | kta 44, wtf 24 |
| Step 6 | The two big knuckles stop at the height of the face, in front of the middle of your body. The wrist is straight. Your foot and your fist arrive at the same time. | wtf 24, dtu 2, kta 29 |
| Check | The fist is as high as your face. | wtf 24 |
| Check | The back of your hand and your forearm make a straight line. | wtf 24, kta 44 |
| Check | The other fist is at your hip. | wtf 24 |
| Check | The punching shoulder isn’t pushed far forward. | kta 44 |
| Mistake | The elbow swings out to the side. | kta 44 |
| Mistake | The fist turns over before it starts. | kta 44 |
| Mistake | At the end, the fist is pushed upward instead of forward. | kta 44 |
| Mistake | The fist is loose or the wrist is bent. | kta 44 |
| Mistake | The shoulder is pushed far forward. | kta 44 |
| Differences | The official texts differ about the turn of the fist. The Korean rules want it all along the way, as the figure does it. The World Taekwondo Federation’s guidelines say that the fist turns only at the last moment. Do it the way your instructor teaches it. | kta 44, wtf 24 |

#### Cross stance (figure: taegeuk-7, pose 25)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | The feet cross on the way to the front, the back or the side. The figure shows the rear cross stance: the foot that moves goes behind the other one. | kkw 63 64, kta 40 |
| Step 1 | Start with your left foot in front. | (what the figure does) |
| Step 2 | Turn this foot out by 45 degrees, half of a right angle. | kta 40, wtf 13, dtu 3 10 |
| Step 3 | Bring your right foot up behind it. Only the ball touches the floor, diagonally behind the left heel. | kta 40, wtf 13 |
| Step 4 | One fist fits between the left heel and the ball of the right foot. | kta 40, dtu 3, wtf 13 |
| Step 5 | Bend both knees, as low as in a front stance or a horse stance. | dtu 3, kta 40 |
| Step 6 | The shin of the back leg lies against the calf of the front leg. | kta 40, wtf 13 |
| The front cross stance | This one is for steps to the side. The foot that moves crosses in front of the other one. | kta 40, kkw 64 |
| The front cross stance | Put it down on its ball, beside the little toe of the standing foot and about one fist away. | kta 40, wtf 12, dtu 3 |
| The front cross stance | Bend both knees. Shin and calf touch here too. | wtf 12, dtu 3, kta 40 |
| The front cross stance | Koryo has it before the side kicks to the side. | kta 55, dtu 14 |
| Check | Both knees are bent. | kta 40, dtu 3 |
| Check | In the rear cross stance, the heel of the front foot is on the floor, and the heel of the back foot is up. | kta 49, wtf 13 |
| Check | No more than one fist fits between the feet. | kta 40, wtf 13 |
| Mistake | The knees are straight. | kta 40 |
| Mistake | One knee sits in the hollow of the other knee, instead of shin against calf. | kta 40 |
| Mistake | The feet are more than a fist apart. | kta 40, wtf 13 |
| Mistake | In the rear cross stance, both heels are off the floor. | kta 49 |
| Mistake | The front foot points straight ahead or all the way to the side. | wtf 13 |
| Differences | Which way the front foot turns depends on how you stand. In Taegeuk 7 you face the front, and it turns out. At the end of Taegeuk 5 you stand side-on, and it turns in. | dtu 3 10, dtaf 85 |
| Differences | In the front cross stance, World Taekwondo’s guidelines keep the front foot on its ball. In the lessons here, the figure ends with this foot flat and the heel of the other foot up. Ask your instructor which one your school uses. | wtf 12 |
| Differences | ITF has an X-stance, Kyocha Sogi. There, both feet point the same way, and after a normal step the weight is on the back foot. | itfnz 12 |

#### Scissor block (figure: taegeuk-7, pose 16)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | Two blocks at the same time: one arm blocks outward at the middle of the body, the other one blocks low. | kkw 47 48, kta 51 |
| Step 1 | Stand in a front stance with your left foot in front. The figure has done one scissor block already and now does the next one, so it takes no step. | (what the figure does) |
| Step 2 | Bring your left fist to your right shoulder, with the palm side toward your face, as for a low block. | kta 51 41 |
| Step 3 | Bring your right fist across your body, about one fist below your left elbow, as for a middle outward block. The palm side looks up. | kta 51 41, wtf 19 |
| Step 4 | Move both arms at the same time. They pass each other in front of your chest, like the blades of scissors. | kkw 47 48, kta 51 |
| Step 5 | The right arm swings outward. It stops with the elbow bent and the fist as high as your shoulder. | kta 41, kkw 47 |
| Step 6 | The left arm sweeps down and stops above your left thigh. | kta 41, kkw 47 |
| Check | The upper fist is as high as your shoulder. | kta 41 |
| Check | The upper forearm isn’t outside the line of your body. | kta 51 |
| Check | The lower fist is above the front thigh, not beside it. | kta 41 |
| Check | Both arms arrive at the same time. | kkw 47 |
| Mistake | The upper arm goes out past the side of the body. | kta 51 |
| Mistake | The upper arm strikes forward like a backfist. | kta 51 |
| Mistake | An elbow lifts. | kta 41 |
| Differences | In Taegeuk 7 you do two of them in each front stance, one right after the other. The second time, the arms change jobs. | dtaf 112 |

#### Opening block (figure: taegeuk-7, pose 19)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | The wrists cross and then go apart, one to each side. So this block can push two hands away. | kkw 49, dtaf 120 |
| Step 1 | The figure turns around first. You can also practice straight ahead: step forward with your left foot. | (what the figure does) |
| Step 2 | Cross your arms in front of your chest. | kta 43 57, kkw 49 |
| Step 3 | The arm on the side of the foot that moves is on the outside. Here it is the left one. | kta 57, dtu 4 10 |
| Step 4 | Pull the arms apart, one to each side. The forearms turn on the way. | kkw 49, kta 43 |
| Step 5 | Stop with the fists as high as your shoulders and as far apart as your shoulders. The palm sides look away from you. | kta 43 55 57, kkw 50 |
| Step 6 | Both elbows are bent and point down. | kta 43 |
| Check | Neither fist is higher than your shoulders. | kta 43 |
| Check | The forearms aren’t outside the lines of your body. | kta 43 |
| Check | The elbows point down. | kta 43 |
| Mistake | The fists end above the shoulders. | kta 43 |
| Mistake | The arms go too far apart. | kta 43 |
| Mistake | The fists strike forward like two backfists. | kta 43 57 |
| Differences | In Koryo and Keumgang, the inner sides of the forearms block. There, the palm sides look at you at the end. It is called An-palmok-hecheo-makgi 안팔목 헤쳐막기. | kta 43 55 57, kkw 50 |
| Differences | Taegeuk 6 has a low one, Arae-hecheo-makgi 아래 헤쳐막기. It ends in front of the thighs and is done slowly. | kta 43 67 |

#### Knee strike (figure: taegeuk-7, pose 20)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | The knee strikes up while both hands pull down. In the form, you only imagine the other person. | kkw 27, kta 51 |
| Step 1 | Stand in a front stance with your left foot in front. The figure has just done an opening block. | (what the figure does) |
| Step 2 | Open both fists and reach forward, as if you took hold of a head or of two shoulders. Don’t straighten the elbows all the way. | kta 51, dtu 10 |
| Step 3 | Lift your right knee in front of you. It goes clearly higher than your hip. | dtu 10, kkw 27 |
| Step 4 | Pull both hands down while the knee is up, and close them to fists. | kta 51, dtu 10, dtaf 113 |
| Step 5 | The fists stop below the knee, beside the shin. | kta 51, dtu 10 |
| Check | The knee is higher than your hip. | dtu 10 |
| Check | At the end, both hands are fists. | kta 51, dtu 10 |
| Check | The fists are below the knee. | dtu 10, kta 51 |
| Mistake | The hands are fists already when they reach out. | kta 51 |
| Mistake | The hands stay open to the end. | kta 51 |
| Mistake | The arms are fully straight when they reach out. | kta 51 |
| Differences | In Taegeuk 7 a double uppercut follows at once: the raised foot goes down in front, and the other one crosses behind it. | kta 51, dtaf 113 |

#### Double uppercut (figure: taegeuk-7, pose 21)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | Both fists punch at the same time, from below, to the ribs of someone who has come close. | kkw 35, wtf 26 |
| Step 1 | The figure comes from a knee strike. It puts the right foot down in front and brings the left foot up behind it. | (what the figure does) |
| Step 2 | Land in a cross stance: the right foot turned out by 45 degrees, the left foot behind it on its ball. | kta 51, dtu 10 |
| Step 3 | Hold both fists at your hips, with the backs of the hands up. | kta 51 |
| Step 4 | Punch with both fists at the same time, forward and a little up. They turn over on the way. | kta 51, kkw 35, wtf 26 |
| Step 5 | The fists stop at the height of the ribs, palm sides up, with straight wrists. | wtf 26, kta 51 |
| Step 6 | They stay bent, a little wider than a right angle. | wtf 26, kta 51 |
| Check | Both fists are at the height of your ribs. | kta 51, wtf 26 |
| Check | Both elbows are bent. | kta 51, wtf 26 |
| Check | The wrists are straight. | wtf 26 |
| Mistake | The fists end above or below the ribs. | kta 51, wtf 26 |
| Mistake | The elbows straighten. | kta 51 |
| Mistake | The wrists bend. | wtf 26 |
| Mistake | The front foot isn’t turned out by 45 degrees. | kta 51 |
| Differences | The official texts differ about the start. The Korean rules begin with the backs of the hands up, as the figure does it. The World Taekwondo Federation’s guidelines begin with the fists facing up. Ask your instructor. | kta 51, wtf 26 |

#### Pulling uppercut (figure: taegeuk-8, pose 11)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | One hand pulls the other person in by the collar. The other fist goes up to the chin, turned over. | kkw 33 34, kta 59 |
| Step 1 | Start in a front stance with your left foot in front. The figure turns into it from a mountain block. | (what the figure does) |
| Step 2 | Hold your left fist out in front of you, as if it held a collar. | kkw 34 |
| Step 3 | Begin with your right fist in front of the soft spot just below your breastbone, not at your hip. The back of the hand is up. | kta 53, dtu 12 |
| Step 4 | Move the right fist up past your chest. It turns over as it goes, until the palm side looks at you. The left hand pulls at the same time. | kta 53, kkw 34 |
| Step 5 | The right fist stops at the height of your chin. The left fist stops at your right shoulder. | kta 53 59, dtu 19 |
| Step 6 | Take about 8 seconds from the start to the end, and don’t snap the last part. | kta 53 67, dtu 12 |
| Check | The punching fist is as high as your chin. | kta 59 |
| Check | The other fist is at your shoulder. | kta 53 59 |
| Check | The speed was the same all the way. | kta 53 |
| Mistake | The fist starts at the hip. | kta 53 |
| Mistake | The punch is fast, or it is snapped at the end. | kta 53 |
| Mistake | The pulling fist isn’t at the shoulder. | kta 53 59 |
| Differences | The German cards allow 5 to 8 seconds, and recommend 8. | dtu 12 |
| Differences | The list of slow moves in the Korean rules has the one in Taegeuk 8, but not those in Taebaek. | kta 67 |

#### Palm strike (figure: keumgang, pose 4)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | This strike goes to the front with the heel of the hand, the lower part of the palm, at the height of the chin. | kkw 24 70, kta 57 |
| Step 1 | Start with your right foot in front. Step forward with the left foot while your arms get ready. | (what the figure does) |
| Step 2 | Keep your left hand at your hip until you strike. | kta 57 44 |
| Step 3 | The figure holds its right arm bent in front of its body. | (what the figure does) |
| Step 4 | Push the heel of the left hand forward and up, straight to the chin. The right fist goes back to your hip. | kkw 24, kta 57 |
| Step 5 | The heel of the hand stops at the height of a chin. The wrist is bent back, and the fingertips are tilted, about halfway between up and to the side. | kta 57, dtu 16 |
| Step 6 | End in a clear front stance, with the back leg straight. | kta 57, dtu 16 |
| Check | The heel of the hand is as high as your own chin. | kta 57 |
| Check | The fingertips are tilted and don’t point straight up. | kta 57, dtu 16 |
| Check | The back leg is straight. | dtu 16 |
| Mistake | The palm looks up. | kta 57 |
| Mistake | The strike is much too fast. | kta 57 |
| Differences | In Keumgang, three of them follow each other, each with a step. The names there are also Batangson-teok-chigi 바탕손 턱치기, palm strike to the chin. | kta 57, dtafp 40 |

#### Diamond block (figure: keumgang, pose 19)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | A high block and a low block to the side at the same time. It is named after the Diamond Warrior, a statue that guards temples. | kkw 35 49, kta 57 |
| Step 1 | Start in a horse stance and look to your right. | (what the figure does) |
| Step 2 | Cross your arms in front of you: the right fist near your left shoulder, the left fist low in front of your belly. | kta 57 41, wtf 17 |
| Step 3 | Draw your right foot up to the inside of your left knee. Don’t drag it along the floor. Now you stand in a crane stance. | kta 57, dtu 16 |
| Step 4 | The left arm goes up as in the high block. At the same time, the right arm goes down to your right side as in the low block. | kkw 49, kta 57 |
| Step 5 | The left wrist is in front of your forehead, about one fist away. The right fist is low, beside your body. | kta 42 57, wtf 17, kkw 49 |
| Step 6 | Take about 8 seconds. Both arms arrive at the same time. | kta 57 67, dtu 16 |
| Check | The upper wrist is in front of the middle of your forehead. | kta 42, wtf 17 |
| Check | The standing knee is bent. | kta 57, dtu 16 |
| Check | The raised knee points to the front. | kta 57 |
| Check | Both arms and your eyes finish at the same time. | kta 57 |
| Mistake | The foot drags along the floor before it lifts. | kta 57 |
| Mistake | The standing leg straightens. | kta 57 |
| Mistake | The raised foot isn’t at the knee. | kta 57 |
| Differences | In Pyongwon the diamond block is fast. | kta 60, dtu 21 |
| Differences | The texts give different times: the Korean rules about 8 seconds, the German cards 5 to 8, and an older Danish book about 10. | kta 57, dtu 16, dtafp 42 |

#### Crane stance (figure: taebaek, pose 20)

| Part | Sentence | Text |
| --- | --- | --- |
| What it is | In this one-leg stance you stand low, like a crane. The other foot rests against the inside of the knee. | kkw 62 63, kta 40 |
| Step 1 | Start with your left foot in front and your weight on the right leg. | (what the figure does) |
| Step 2 | Bend your right knee, so that you are as low as in a horse stance. | kta 40 57, dtu 3, wtf 14 |
| Step 3 | Lift your left foot off the floor without dragging it. Put its inside edge loosely against the inside of your right knee. | kta 40 57, kkw 62, wtf 14 |
| Step 4 | The raised knee points to the front. The thigh is nearly level with the floor. | kta 40, dtu 3 |
| Step 5 | It points straight ahead. | wtf 14, dtu 3 |
| Check | The standing knee is bent. | kta 40, wtf 14, dtu 3 |
| Check | The raised foot is at the knee, not below it. | kta 40, wtf 14 |
| Check | The raised knee points to the front. | kta 40 |
| Check | The raised foot is loose. | kta 40, dtu 16 |
| Mistake | The standing leg straightens. | kta 40 57, wtf 14 |
| Mistake | The raised foot isn’t against the knee. | kta 40 57, wtf 14 |
| Mistake | The raised knee opens to the side. | kta 40 57 |
| Mistake | The raised foot rests on top of the knee. | kta 40 57 |
| Mistake | The foot drags along the floor before it lifts. | kta 57 |
| Differences | ITF has a one-leg stance, Waebal Sogi. There, the standing leg is straight. | itfnz 16 |

#### Pictures

- stills.jpg: the ten still pictures
- overview-computer.jpg, overview-phone.jpg: the list with "For the later forms"
- cross-stance-phone.jpg, diamond-block-phone.jpg, crane-stance-computer.jpg: whole pages
- arc-hand-left-out.png: the hand that has the wrong shape
- scissor-block-way.jpg: the corrected scissor block from its start to its end, from the front, the side and behind
- scissor-block-computer.png: its page

### The menu of a phone, and the voice of a lesson

- **"My learning" in the menu of a phone.** Whoever saved or began a form in this browser, or is signed in, finds "My learning" in the folded menu, below "Practice". Before, the way there was a small sign in the header or the home page. The entry is made when the menu opens, so a new visitor does not see it. The wide header has no room for one more entry and stays as it was. Reading whether something is kept uses what the browser has already; nothing new is stored.
- **A lesson fetches its voice when it is used.** The voice of a form is a file of 1.3 to 3.5 MB, and every lesson fetched all of it as soon as the figure was there, also for somebody who only reads. Now the browser fetches the beginning (65 to 97 KB) and the rest from the first press on: Play, a pose, the slider. With the voice off nothing is fetched until it is turned on.

Measured in Chrome on emulated lines: before Play 1.2 to 3.1 MB of sound before, 65 to 97 KB now. The first start waits about 25 ms longer. After a jump to a far movement the voice waits about 260 ms on a good line (120 before) and about 600 ms on a slow one. In Safari's engine the first start takes about 300 ms, before and now. In the iPhone simulator both start at once.

Tests: `tests/site-menu.test.mjs` (the entry comes for a kept form, a kept session, not for a new visitor), `tests/lesson-play-start.test.mjs` (what is fetched before and after the first press, with the voice off and on). Taking back each part of the change made a test fail.

Not checked: a real phone on a mobile line.

### Repaired after the reviews

Seven reviews read and used this release before it was published: the facts against the rule books, the paper, the code, and walks through the site as a parent before a first sparring tournament, a family with two children on one phone and a teacher with a class. What they found, and what was changed:

#### The first sparring match

- **How long, and who wins.** A new part names the rounds, their length and how a match is won at USA Taekwondo, AAU and ATU, and for ATA's point sparring the five points and the two minutes. Each number has the article and the page of the rule book. ATU's packet gives no time for a round, and the page says so.
- **Contact to the head.** Directly under the table stands what "light contact" means in the rules of USA Taekwondo: from a touch to a tap. AAU's Grassroot divisions, which allow none, have a row of their own. Only AAU's event is asked about them; at USA Taekwondo a division with nearly the same name allows light contact.
- **Nervous or afraid?** The part says that a competitor may stop, and how. At AAU the coach asks for it, and the handbook names only an injury as the reason, so the page says to talk to the coach before the day.
- **The choice of the organization** stands at the top of the page and works before the script has loaded. Without JavaScript it is hidden, because it could do nothing.
- The referee guide begins with three links for people who only watch.
- A waiver is not on the list of papers: none of the sources that we read asks for one.

#### The practice plan

- Whoever changes only the name keeps every day, every checkmark and the calendar entries.
- A link that is opened after its first day has the days of the person who sent it, because the paper has them too. "Start it today instead" is the second button.
- Before days are planned again, the page says which ones, and asks to check off days that were practiced.
- A part that was missed is learned later, and the parts are joined after that. Plans that were made before today keep their days: 1,500 plans made with the published code were opened with the new one, and all had the same days, checkmarks and calendar codes.
- **Several plans.** The plan that was open last stays under its old name in the browser, and the others stand under a second one. A tab that is still open from before writes only the first. In the version that was reviewed it would have deleted the others at the next checkmark.
- Each row of the list has its own "Copy link" and says how the plan stands today. The line on the home page names the plan that is open today.
- **Paper.** The code keeps its white border. Two millimeters of it were cut off before, and a long name in Korean made a code that could not be read. The box "Not everything fits" stands beside the code, not behind it. A plan for two forms and five weeks takes one sheet instead of two.

#### Words, menu, search

- Corrected after a second reading of the rules: contact to the head is light also from age 33 on; what ATA and AAU point sparring ask for as gear; glasses, watches and hair clips; the low fist of the diamond block, which stays at the side line of the body. A flying kick is explained as two front kicks in one jump.
- On "My learning" the entry of that name is the marked one in the menu.
- The line under a printed word list stands on every sheet of it.
- The search answers "how many rounds", "how long does a match last", "nervous", "electronic scoring", "referee words" and the like.

#### Left as it is

- The search needs every word of a question. "My daughter is nervous" finds nothing, "nervous" does.
- The link to a plan carries no checkmarks. If somebody changed a plan after some days were done, a person who opens the link gets nearly the same days, not always the same tasks.
- Nobody tried these pages in Safari 15.4, Firefox, with a screen reader or on a real phone, and no code was read with a camera from real paper.

## 24 December 2026 — Release 10: plain words, one number for each movement, large letters, a TV

The numbers are those of the site review of 22 December. Each part was built, then tried and reviewed again before it was put together.

The parts came one after the other. "One number for one place in a form" changed some of the new sentences of "Plain words" again: where both name a place in a form, the pages now say what stands in the second part. The third part is written with the words of its time; "pose" in it is a picture of a movement.

### Plain words

The site now uses one name for each thing, says how many movements a form has before it says how many poses a lesson has, and no longer uses words that only its makers know. Facts, sources, privacy, ages and moderation text are as they were. No new fact was added, so there is no new source.

#### What changed

- **One name for the Taegeuk forms.** “Taegeuk 1 (Il Jang)” stands in headings, cards, lists, buttons, search results and share pictures. One small file makes the name. The Korean name stays beside it. The names in the data did not change, so addresses, saved lists and links work as before, and the search still finds “Taegeuk Il Jang”.
- **Movements first.** A text version says “30 movements in 52 poses”, and each pose there, in Find a technique and in the line under the player starts with the movement: “Movement 2 (1) · Pose 3”. In a text version these numbers stand on a small line of their own, so that the name below stays in one piece. Only “Test yourself” starts with the pose, because its button says “Show pose 3”. One sentence says why there are more poses than movements. The notes that Taegeuk 1 is counted as 18 or 20 are still there.
- **Kihap** is explained once on a page, where it comes first: “kihap (a short shout)”. This is so in the list of a lesson, in a text version and in Find a technique, there at the first one in an open group. It is not printed on paper.
- **Search.** “Movement” or “move” finds no pose by its number. In the search of the whole site “catalog” still leads to the Forms library.
- **Find a technique** starts with one short sentence. A row of links leads to the step-by-step pages.
- **The sources of a lesson** have plain titles: “to compare” instead of “crosscheck” or “laterality”.
- **A list of words** is in `docs/words.md`. A test finds the old words in all pages and in the texts of the scripts.

#### Old and new sentences, by page

#### All Taegeuk pages, lists and cards

| Old | New |
|---|---|
| Taegeuk Il Jang (and 2 to 8 in the same way) | Taegeuk 1 (Il Jang) |
| Line under the name: Taegeuk 7 · WT · usually red belt · 25 movements | WT · usually red belt · 25 movements |
| Taegeuk 1 · first WT form · 18 movements | First WT form · 18 movements |
| Share picture: Form 1, Taegeuk Il Jang | Taegeuk 1 (Il Jang) |

#### Home

| Old | New |
|---|---|
| Explore TKDflow | What you can do here |
| Loading featured forms… | Loading the forms… |
| Explore full-body animations, discussion guides and the worldwide events calendar. All learning resources are free to browse. | Study the 3D lessons, read the guides, or find an event. All of it is free. |
| Button: Project status | About TKDflow |

#### Forms library

| Old | New |
|---|---|
| A catalog of WT/Kukkiwon poomsae, ITF patterns and ATA Songahm forms. | WT/Kukkiwon poomsae, ITF patterns and ATA Songahm forms. |
| 23 forms cataloged across 3 styles · 23 interactive lessons so far. | 23 forms in 3 styles, each with a 3D lesson. |
| Sort: Curriculum order | Belt order |
| The forms catalog is empty right now. | The list of forms is empty right now. |

#### Lessons

| Old | New |
|---|---|
| How to read poses, counts and directions | How to read poses and directions |
| Movement references | The movements |
| Reference edition: DTaF 1999 reference edition. | This lesson follows: The poomsae book of the Danish Taekwondo Federation, 1999. |
| Original 3D visualization of the referenced movement sequence. Source videos and illustrations have not been copied. Camera directions, such as front or left side, are measured from the starting stance. | The 3D figure is our own work. No video or drawing was copied from a source. The sides of the view, such as front or left, are measured from the starting stance. |
| Frontline Martial Arts own teaching notes, supplementary cross-check | Frontline Martial Arts: the school’s own teaching notes (to compare) |
| Elite Martial Arts Centers own Sipjin curriculum, explicit laterality and pivot cross-check | Elite Martial Arts Centers: Sipjin (to compare left, right and turns) |
| Springwater own Jitae curriculum, corroboration of lifted right leg only | Springwater Taekwondo: Jitae (only for the lifted right leg) |
| NP/Intrepid Dan-Gun numbered curriculum crosscheck (and the other four ITF forms) | NP/Intrepid: the school’s numbered movements of Dan-Gun (to compare) |
| Southbury Taekwon-Do school movement crosscheck; … source crosscheck for counts 18/27; … curriculum timing crosscheck | Southbury Taekwon-Do: Do-San (to compare); Joong-Gun (to compare movements 18 and 27); Yul-Gok (to compare the timing) |
| Your study position is saved when you use the lesson controls. | Your place is saved when you use the lesson controls. |
| This animation could not load. Reload the page to try again, or use the movement references below. | This animation could not load. Reload the page to try again, or read the text version. |
| kihap | kihap (a short shout), the first time |
| Line under the buttons: Pose 21 of 52 · Movement 11 (3) | Movement 11 (3) · Pose 21 of 52 |

#### Text versions and their list

| Old | New |
|---|---|
| 52 study poses · 30 movements | 30 movements in 52 poses |
| Pose numbers count the lesson’s study poses. “Movement” gives the number of the movement in the form. | A movement can have several poses, and the ready position has two: one at the start and one at the end. |
| Each pose links to the lesson, paused on that pose. | Each pose links to the lesson. |
| Pose 3 Right side kick, with “Movement 2 (1)” below | Movement 2 (1) · Pose 3, with “Right side kick” below |
| Link in the list: How to read poses, counts and directions | How to read poses and directions |
| List: Koryo, 52 study poses | Koryo, 30 movements |

#### Find a technique

| Old | New |
|---|---|
| Look up a stance, or a block, strike or kick by the name each TKDflow lesson gives its poses, and open the lesson paused on that pose. | Find a stance, block, strike or kick, and open the lesson at that pose. |
| Link at the end: How to read poses, counts and directions | How to read poses and directions |
| Pose numbers are each lesson’s study poses, not official movement counts. Each link opens the lesson paused on that pose. | (gone) |
| Links: Basic techniques, step by step; Which move is this? Practice the names | Step by step: Front stance, Low block, Middle punch, Front kick, Roundhouse kick, All basic techniques. “Which move is this?” is now in “About this list”. |
| About this index | About this list |
| Names follow each lesson’s own pose labels. The index covers the techniques those labels name; turns are not indexed. Groups are by wording only: techniques with similar names in different styles are listed separately and are not claimed to be the same. | Names are those of the lessons. Turns are not in the list. Two techniques with similar names in different styles stand apart, because they may not be the same. |
| Study poses, not official counts. Results are the animation’s study poses, numbered as in each lesson. One counted movement can be split into several poses, so each pose also shows the number of its movement, as the lesson does. | Poses and movements. One movement of a form can have several poses in the lesson. Each line has the number of the pose and the number of its movement, as in the lesson. |
| Spoken instructions are optional. With “Also search spoken instructions” checked, a search also looks in each pose’s spoken instruction, word for word … | Check “Also search spoken instructions” to find words that the voice says in a lesson, such as “chamber” or “turn left”. The instruction then stands under the pose. |
| 91 techniques in 702 study poses, from all 23 lessons. | 91 techniques in 702 poses, from all 23 lessons. |
| 26 study poses in 10 forms, 3 technique groups matching “side kick”. | 26 poses in 10 forms, 3 techniques matching “side kick”. |
| No study poses match. | No poses match. |
| Pose 28 · Right crescent kick, Movement 21 (1) | Movement 21 (1) · Right crescent kick, Pose 28 |

#### Compare two forms

| Old | New |
|---|---|
| Choose two forms to see their style, series, typical belt or level and lesson counts side by side, with links to each lesson. | Choose two forms to see their style, typical belt and number of movements side by side, with a link to each lesson. |
| Study poses | Poses in the lesson |
| The forms catalog couldn’t load. | The list of forms couldn’t load. |
| Link: How lessons count poses | How to read poses and directions |

#### Start here

| Old | New |
|---|---|
| Animation poses, official counts and directions | Poses, movements and directions |
| Poses are not the official count | Why a lesson has more poses than movements |
| Each lesson splits the form into study poses. Pose numbers include the ready and return positions, and one counted movement can become two poses: a kick and the punch that follows it, for example. … Taegeuk Il Jang is commonly counted as 18 movements; its animation has 20 poses. | Taegeuk 2 has 18 movements; its lesson has 25 poses. The ready position has a pose at the start and one at the end, and five of the movements have two poses: one for the kick and one for the punch after it. … (Taegeuk 1 did not add up: two of its poses show two movements each.) |
| Study pose: One step of a TKDflow animation. Not the same as an official movement count. | Pose: One step of a TKDflow lesson. A movement of the form can have several poses. |
| Taegeuk Il Jang is also written Taegeuk 1 | Taegeuk 1 is also Taegeuk Il Jang |
| sort by Curriculum order | sort by Belt order |
| Compare two forms shows their style, series, typical belt or level and lesson counts side by side. | Compare two forms shows their style, typical belt and number of movements side by side. |
| Each lesson lists its own movement references. | Each lesson lists its own sources. |
| Practical advice on this page is TKDflow editorial guidance. | Practical advice on this page is TKDflow’s own. |

#### About (top part only)

| Old | New |
|---|---|
| TKDflow is a free taekwondo forms catalog and training resource, created by Meghna Sankar to make taekwondo education clearer and easier to explore. | TKDflow is a free website for learning taekwondo forms. Meghna Sankar created it to make taekwondo clearer and easier to learn. |
| Forms library — a searchable catalog of WT/Kukkiwon, ITF and ATA forms. | Forms library — find a WT/Kukkiwon, ITF or ATA form by name, belt or style. |
| 3D form lessons — source-based, step-through animations across the catalog. | 3D form lessons — a 3D figure shows every form in the library, one pose at a time. Each lesson names its sources. |
| The guides help students explore forms and understand how curricula vary between schools. | The guides help students study their forms and understand how teaching differs between schools. |

#### Founder

| Old | New |
|---|---|
| Explore the forms library and Community for discussions and learning resources. | See the forms library, and Community for discussions and learning resources. |
| Catalog | Find a form |
| Study lesson: An animated, step-through study aid with Korean terms, speed control and links to any pose. | First lesson: A 3D lesson, one pose at a time, with Korean words, a choice of speed and a link to every pose. |
| Explore discussions about forms, technique and competitions, alongside practical learning resources. | Discussions about forms, technique and competitions, and practical learning resources. |

#### Community and lesson questions

| Old | New |
|---|---|
| Ask questions, compare curricula and explore learning resources for your taekwondo journey. | Ask questions, compare what schools teach, and find guides and other learning resources. |
| Explore a question about forms, technique or competitions. | Choose a question about forms, technique or competitions. |
| Find a form and study its movement sequence | Find a form and learn it step by step |
| … open each lesson paused on the exact study pose. | … open each lesson paused on that pose. |
| Lesson companion | Print or read |
| … series, typical belt or level and lesson counts together | … typical belt or level and number of movements together |
| … so others can understand the movement or curriculum you mean. | … so others can understand what you mean. |
| Pose numbers count the animation’s poses, not the form’s official movements. | Pose numbers are those of the lesson, not the numbers of the movements. |
| Animation pose 5 of 25 | Pose 5 of 25 |

#### My learning

| Old | New |
|---|---|
| Your private saved taekwondo forms and lesson study positions. (description) | Your private list of saved taekwondo forms, and where you stopped in each lesson. |
| “Practiced” is your own study mark. It is not a belt award or assessment of skill. | “Practiced” is a mark that you set yourself. It is not a belt or a grade. |
| Clear your study position and practiced mark for …? Your saved-form choice will stay. | Clear your place and the practiced mark for …? A saved form stays saved. |
| Button: Explore forms | Find a form |
| Your form catalog could not load. | The list of forms could not load. |

#### Events, First tournament, Video gallery, Belt test

| Old | New |
|---|---|
| Explore 2026 and 2027 tournaments worldwide. | Tournaments all over the world in 2026 and 2027. |
| General advice on this page is TKDflow editorial guidance, not an organizer requirement. | General advice on this page is TKDflow’s own. It is not a rule of an organizer. |
| Links to what judges look at: Taegeuk Il Jang | Taegeuk 1 |
| Chon-Ji, a reference performance | Chon-Ji, the whole form |
| the other is Taegeuk Pal Jang, number 8 | the other is Taegeuk 8 (Pal Jang) |

#### What was checked

- The new test fails on the site as it was before (five of its six parts; the sixth checks the test itself) and passes now. The tests of the pages that changed pass. For each later repair, the new test fails without it. One older test asked for the old sentence about the sides of the view; it now asks for the new one. The whole set of tests was not run here.
- Pages were looked at on phones of 320, 360 and 390 pixels, on a phone held sideways, on tablets and at 1280 pixels. Nothing scrolls sideways, also not with letters twice as large on the smallest phone. The name of every Taegeuk lesson that was measured stays on one line from 360 pixels on; for this its letters are a little smaller on phones.
- Eight forms were printed to a file in all three ways on A4 and Letter: the same number of sheets as before.
- Page heights on a phone of 390 pixels: every text version is shorter than before, from 11 pixels (Taegeuk 2) to 504 (Koryo). Home is 51 shorter, Find a technique 69, Start here 5, and most lessons 5 or 6. A few pages are a little taller: About 27, the lessons of Taegeuk 3 and Taegeuk 6 18 each, a search for “side kick” in Find a technique 5. At 320 pixels every text version is 354 to 1788 pixels shorter, because the picture is a little narrower there and the names no longer break. About is 27 taller and the lesson of Koryo 25.
- On a phone held sideways (844 pixels wide) the links to the form before and after it fit into one row again.
- Four forms were printed again in all three ways on Letter after the last change to the text versions: the same number of sheets as before.

#### Open

- The Community category “Forms & curriculum” keeps its name, because the name is part of an address.
- The form that moderators use on the lesson questions page still says “Animation pose number” and “official movement counts”. It belongs to the accounts.
- The privacy text on the About page says “study positions” and “animation pose”. It was left as it is on purpose.

### One number for one place in a form

What people read is the number of the movement. A movement with more than one picture says which one in a word: "Movement 10 (kick)", "Movement 10 (punch)". Two pictures with the same word are counted: "Movement 4 (punch 1 of 2)". The number of the pose stays in addresses, anchors and stored places.

#### Places: before and after

| Place | Before | After |
| --- | --- | --- |
| Lesson, counter line | Pose 12 of 25 · Movement 10 (1) · Turn left 90° | Movement 10 of 18 (kick) · Turn left 90° |
| Lesson, counter line at the start and the end | Pose 1 of 25 / Pose 25 of 25 | Ready / End |
| Lesson, link to the list and heading of the list | All 25 poses / All poses | All 18 movements / All movements |
| Lesson, sentence over the list | The lesson shows 25 poses for the 18 movements: … | 18 movements in 25 pictures: … |
| Lesson, numbers in the list | movement numbers, "R" and "E" | stay (they are the movement already) |
| Lesson, slider and picture for screen readers | pose 12: Left front kick | movement 10 (kick): Left front kick |
| Lesson, announcements | Paused on pose 12: Left front kick. | Paused on movement 10 (kick): Left front kick. |
| Lesson, link and buttons for sharing | Link to pose 12 / Copy pose link / Share this pose | Link to movement 10 (kick) / Copy movement link / Share this movement |
| Lesson, large view for the mat | 10 | stays (the movement already) |
| Lesson, What judges look at | Poses 9 and 12 | Movements 8 (kick) and 10 (kick) |
| Lesson, a link that does not work | … so the lesson starts at pose 1 | … so the lesson starts at the beginning |
| Lesson, private question | Attached: Animation pose 12 of 25 … Pose numbers count … | Attached: movement 10 (kick) … |
| Lesson, "Previous pose", "More about this pose" | | stays: how somebody stands, no number |
| Home page, red button | Continue Taegeuk 2, movement 10 | stays |
| Home page and My learning, cards | Last studied today: pose 12 of 25 | Last studied today: movement 10 of 18 (kick) |
| Forms library | 18 movements | stays |
| Text version, head | 25 study poses · 18 movements | 18 movements in 25 pictures |
| Text version, line of a pose | Pose 12 … Movement 10 (1) | Movement 10 (kick) (the link to the lesson) |
| Text version, note on the two numbers | Pose numbers count the lesson's study poses … | one sentence on the word in parentheses |
| Text version, "What judges look at" and side kicks | Poses 9 and 12 / pose 10 | Movements 8 (kick) and 10 (kick) / movement 8 (kick) |
| Picture chart, large print | 8 (1), 8 (2) | 8 (kick), 8 (punch) |
| Test yourself, test sheet | Pose 12 Movement 10 (1) / Show pose 12 | Movement 10 (picture 1 of 2), because the word would tell the answer / Show movement 10 (1 of 2); on a phone Show 10 (1 of 2) |
| List of the text versions | 25 study poses | 18 movements |
| Technique finder | Pose 12 · Left front kick, Movement 10 (1) / 78 poses | Movement 10 (kick) · Left front kick / 78 times |
| Pages of the basic techniques | Pose 9, Pose 12 | Movements 8 (kick), 10 (kick) |
| Site search | at pose 6 / 78 poses in 18 lessons | at movement 5 / 78 times in 18 lessons |
| Site search, a pose that the form does not have ("Taegeuk 2 pose 30") | pose 30. It opens there. | 18 movements, with the link to their list |
| Community, two discussion guides | The pose-link button lets you share the exact study pose / add a pose link | The button “Copy movement link” lets you share the exact place / add a link to it |
| Community, cards of the learning resources | the exact study pose; tag Study poses; each pose with its count; pose link | paused at each movement that uses it; tag Movements; each movement with its picture; a link to the movement |
| Community and profile, private questions | a question about a lesson pose | a question about a movement |
| Lesson, when the 3D view cannot load | The pose descriptions, movement list and pose links are still available | The descriptions, the list of movements and their links are still available |
| Compare two forms | Study poses 25 | Pictures in the lesson 25 |
| Lesson questions and answers | Animation pose 12 of 25 / Open pose 12 | Movement 10 (kick) / Open movement 10 (kick) |
| Practice plan | Mark every pose …, and write down its movement number | Mark every movement you are not sure about, and write down its number |
| start-here.html | Poses are not the official count / Study pose | What is a movement? / Movement |
| Move quiz, theory | links to the lesson, no pose number | stays |

#### Why

A lesson had two numbers for one place. Pose 12 of Taegeuk 2 is movement 10, and both stood side by side in the lesson, the text versions and the search. In class only the movement is counted.

#### How it works

- The word is the last word of the first technique in the name of the pose: "Left front kick" gives "kick". Five words say too little alone and get a second one, such as "knee break". Before, only Taegeuk 1 had words; the other forms had (1) and (2).
- Pages that do not load a lesson (My learning, search, questions) read the names of the places from a small table of 5 KB. It is made from the lessons with the text versions, and the usual check finds it when it is old.
- Addresses with ?pose=12, the anchors #pose-12 and the stored places are as before. The narration names no numbers and is unchanged.
- "Pose" stays where it means how somebody stands: Previous pose, First pose, More about this pose.
- The finder counts "times", because a picture is not a movement: "Found 68 times in 20 forms".
- Taegeuk 1 keeps the sentence that schools count it as 18 or 20.
- The large view for the mat shows the number of the movement and the name of the technique. The name already tells the kick from the punch, so no word was added.
- The form in which moderators write an answer still asks for the number of the picture, because that is what is stored. A line under it says which movement it is.
- The database still has the first wording of the two discussion guides. The page shows them in the new words, in the same way as it already did for two guides with British spelling. Nothing in the database was changed, and posts of members are never touched.

#### What was checked

- All 23 forms: every place has its own name, a word stands only where a movement has several pictures, and the last number is the number of movements.
- No page shows the number of a pose, and every old address and anchor is still there.
- The cards and guides of the Community, the pages around them and the search index no longer use the old words, also when a guide comes from the database.
- In the browser: the Community at 320 and 390 and the search at 320 and 390, with nothing wider than the screen; the lesson at 320, 390, 402, 750 by 292, 844, 768, 1024 and 1280, with letters at 200 % at 320, in full screen and in the view for the mat. Nothing is wider than the screen, and the counter line with the longest usual words stays on one line at 320.
- The bar of "Test yourself" got a second row with the longer words. It now has one row from 320 up, for every pose of three forms. With letters at 200 % it is lower than before (138 instead of 211 pixels at 320), and it keeps its height from pose to pose.
- Paper: picture chart, large print, words only and test sheet of all 23 forms need as many pages as before, on both paper sizes.

#### Open

- On the small picture chart "2 (punch 1 of 2)" takes two lines under its picture. It is readable and needs no extra page.
- The private question to moderators was not tried with an account. Its words are covered by tests.
- The privacy page still says that an "animation pose" is stored, because that is exactly what is stored.
- The seed file for the discussion guides has the old wording of two guides. The owner can change it, and the stored guides, at a good moment; visitors see the new words already.
- The tests that need the local database could not run, because the package is not installed in this folder.

### Large letters, full screen, sheets to print, My learning

What visitors with weak eyes, teachers with a tablet and people who come back to a lesson had trouble with. Nothing about accounts or about how saving works was changed.

#### The lesson

- **The way out of full screen is always seen.** "Full screen" is now one button in a corner of the picture (44 px or more). In full screen it stands in the upper left corner with a cross and the words "Leave full screen", at every size and letter size, and it does not scroll away. Escape works as before. On a page only 195 px wide (Safari enlarged to 200 %) the buttons show only their signs, so that her head stays free; a screen reader still hears the words. The same holds for the voice button on phones up to 380 px wide with enlarged letters, where “Voice: on” covered her head in most poses.
- **Back closes only full screen.** Opening full screen adds one entry to the history of the browser. Back takes it away and keeps the move that was reached. The poses chosen before follow after that, and Forward opens full screen again. Closing with the button or Escape removes the entry, so no Back is needed twice. If a browser refuses the entry, full screen still works and Back leaves the lesson, as it did before.
- **Large letters: the words stay under the figure.** The order of the page is now the same at 100 % and at 200 %: figure, Play, name and instruction. With large letters the picture stays at the top of the screen, smaller, while the words are read. Shift+Tab stops below this picture, on the page and in full screen, so the control with the focus is always seen. On a phone held sideways the screen is too low for a picture that stays; there the order stays as it was. The gray line about the pace is now the last thing under "More". The button for the sound effects is there too.
- **Full screen on a tablet.** Held sideways, from 960 px wide and 561 px high, a tablet has the view for a class: the performer on the left as high as the screen, the name, the Korean name and the instruction in large letters beside her. At 1024 × 768 the picture is 742 px high (393 before) and the name 33 px (14 before). Upright, at 768 × 1024, the name is 29 px (14 before) and the picture a little larger. With enlarged letters the name grows to 32 px and the instruction to 24 px, and the box keeps room for the longest words, so Play does not move from pose to pose. The price: at 150 % the picture is 435 px high there, less than before this change (545 to 593), because the words are much larger.
- **The picture no longer lies over the buttons.** "Full screen" moved into the picture. At 390 × 664 no figure reaches its corner in any of the 748 poses.
- **Messages on the low picture.** With large letters the line about a voice that is off is short (“The voice is off. Turn it on”), and “Play lesson” stands beside “Full screen”. On a page 195 px wide the link to the next form stands below the two corner buttons, over the whole width; the line about the voice is left out there, and the crossed-out sign says it. “Floor pattern” stays on the picture at 1024 × 768 with letters of 200 %.
- **After "Continue".** The large button says "Go on from movement 10" and stands at the lower edge of the picture. It says "Play lesson" again at the ready position and after the last move.

#### Sheets to print

- **"Large print, with pictures".** Names and turns have 18 points (16 before), "Part", "Segment" and the notes 14, and there are 6.5 mm between two columns. "Part" and "Segment" stand below the picture; in the larger letters they would have run over her head. The first sheet gets one row less where that costs no sheet more.
- The American Council of the Blind asks for 18 points in the text of large print (https://www.acb.org/large-print-guidelines, read on 24 December 2026). It also asks for one column on a page and another typeface. Our sheet has three columns of pictures, so the site does not say that it follows the guideline. Only docs/pose-pictures.md names it.
- **Number of sheets.** All 23 forms were printed to files on A4 and on Letter; the numbers are the same on both, except where two are given.

| All 23 forms together | Before | After |
| --- | --- | --- |
| Large print | 93 | 94 (Songahm 2 has 4 instead of 3) |
| Test sheet, everything hidden | 43 on A4, 45 on Letter | 23, one for each form |
| Test sheet, only the names hidden | 76 on A4, 83 on Letter | 47 |
| With pictures, six in a row | 36 | 36 |

- **Test sheet.** It begins with a line for name and date. Every form fits on one sheet; forms with more than 25 poses have two columns. No line is lower than 7 mm. With "Only the names" hidden the instruction is printed as well, so a form takes 1 to 3 sheets, and none has only a few lines.
- **Test sheet with enlarged letters.** If a reader has set the letters of the browser to 19 px or more, they stay large on paper. The poses then stand in one column in the order of the form, with every label on one line. At 200 % Koryo takes 3 sheets and Taegeuk 2 takes 2; with the instructions they take 5 and 3.

#### My learning

- The saved and begun forms stand right under the heading. Today's practice, the suggestion, the filters, the order and the line about saving follow below. A press on a filter brings the forms back into view. The heading above them says what is shown, for example “Saved forms (3)”, and gets the focus; “Choose another list” beside it leads back to the filters. A new order also brings the forms into view, but not when it was chosen with the keyboard. If something went wrong, the message and Retry stand above the forms. So does the line that this browser cannot keep anything.
- The new sentence, also on the page of all forms: "Your saved forms are kept on this device only. Sign in to see them on other devices too."

#### What was checked

- All 748 poses in full screen at 320 × 568, 360 × 640, 390 × 664, 402 × 680, 667 × 375, 750 × 292, 844 × 390, 768 × 1024, 820 × 1180, 960 × 600, 960 × 680, 960 × 740, 1024 × 768, 1112 × 834, 1180 × 690, 1194 × 834, 1199 × 800, 1200 × 800 and 1280 × 720: nothing overlaps and Play does not move. Play was also measured in all poses with letters of 106, 112, 125, 150 and 200 % at 768 × 1024, of 112, 125 and 150 % at 820 × 1180, and of 200 % at 1024 × 768. Tab and Shift+Tab through the controls at 195, 320, 390 and 768 px with large letters. Letters of 125, 150 and 200 %, forced colors, keyboard (Tab, Enter, Space, Escape), a browser without the 3D view, hands-free.
- Back, Forward, five quick presses, a reload in full screen, and the return to the same place on the page, in Chrome; Back and Forward also in Safari's engine.
- The sheets in Chrome (all forms) and in Safari's engine (some long and short forms), looked at as pictures.
- Each new test fails when its change is taken back. New: tests/full-screen.test.mjs; more in the tests for print, test-yourself, learning and learning-focus.
- Tests that described what was changed on purpose were adapted: study-view, lesson-page, start-here, practice, lesson-play-start, lesson-first-screen, print, move-names, replay-move, learning, learning-focus.

#### Open

- At 390 × 664 with letters of 200 % “Voice: on” touches her head or a hand in 40 of the 748 poses (55 before). The words were kept there because the button is easier to understand with them.
- The test sheet with enlarged letters was printed to files in Chrome only.
- At 320 × 568 the controls in full screen scroll a little (32 px), as before.
- At 960 × 600 with the floor pattern open, the controls beside the picture scroll.
- In browsers without `:has()` (Firefox before 121) the letters do not get smaller when the floor pattern is open; the controls then scroll more.
- Not tried on a real iPhone or iPad, nor on a printer.

### Small things that visitors stumbled over

- **A lesson on a TV or projector** (start-here.html). Visitors looked for it and found nothing. Two ways without a cable are described in one sentence each, with a link to the steps of the maker: [Apple, AirPlay and screen mirroring](https://support.apple.com/en-us/102661) and [Google, casting from Chrome](https://support.google.com/chrome/answer/3228332). They were read on 24 December 2026 and not tried with a TV.
- **Parents** find their three guides (first class, belt test, first tournament) at the top of their part of start-here.html.
- **One practice plan.** Two pages were called a plan. The page about the belt test is now a checklist everywhere, also in the menu at the foot of the page, in the search and on its share picture; "plan" means the page that plans the days.
- **Paper.** The second and later sheets of a picture chart begin with the name of the form. The captions are shorter, so that five rows still fit on a sheet. The sources stand on a chart once.
- **Links to sheets lead to the sheets.** "Theory questions to print" opens the part of the page where they are printed.
- **"Movement", not "pose", where a place in a form is meant**, also in the practice plan, the theory questions and the help texts. "Pose" stays in the names of the buttons that go from one picture to the next, and in addresses.
- **The label above a page title** has 10 pixels of space below it. It is a paragraph, and the rule for the text under the title had put it right onto the title on some twenty pages. No page is higher than before.
- The step-by-step pages and the theory questions name forms like all other pages.

### Repaired after the reviews

Five reviews (code, words, screens, paper, and kept data) and two walks through the site (an instructor with a boy of ten; a woman of 67 with a tablet and a man of 35 who comes back). None found lost data or a broken lesson.

- **Leaving full screen** jumped down to the list when the address ended in `#move-list`, and no button had the focus when it ended in `#player`: on the way back a browser goes to the heading in the address again. The heading now goes when full screen opens. The box with the list of movements shows the move that was reached.
- **"Full screen" is on the picture**, and start-here.html still said "below the figure".
- **Paper:** "(a short shout)" made the lesson of Taegeuk 2 one sheet longer on Letter; it is left out there. Two pictures in a row with the same name (Koryo, movements 2 and 6) have a count on the sheets that leave out the word. The labels of the test sheet stay on one line. Later sheets of a test say "Koryo · Sheet 2 of 3".
- **What is on which sheet** stands beside the choice: the instructions are on "Words only", and "Test yourself" makes the sheet to fill in.
- **The search** understands "taegeuk 2 movement 10 (kick)", "television", and "pose" for people who know the old word. start-here.html says how old sheets counted.
- **The instruction of a move** has 16 pixels on screens from 600 pixels (13 before).
- **"Leave full screen"** shows only its cross on phones up to 345 pixels with enlarged letters: with its words it lay over her head.
- "Checklist" also in the links to the belt test, and "movement" in ten more sentences.

#### Open

- "My learning" moves more than before while it loads on a phone with a slow connection (0.24; 0.11 before), because the forms come first now.
- On a tablet held sideways the name of the move begins higher or lower from move to move in full screen, as on a laptop.
- Wishes of the visitors for later: a button for practice without hands beside Play, a list to jump to a movement in full screen, the ITF's own names first in ITF lessons, a finder for kicks with pictures, one place that says how to move everything to a new phone.
