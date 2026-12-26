# Back to taekwondo after years (`/coming-back.html`)

Written 2026-12-26.

## What it is

A public, static page for people who trained in the 1980s or 1990s. Six buttons lead to six questions: the old belt, new names, the forms, sparring, how to begin again, and what to ask the new school. The first line under each question is the short answer. It uses the frame and styles of the first tournament guide (`css/tournament.css`) and a few rules of its own (`css/coming-back.css`). It has no script of its own.

- **Said once:** what other pages told about coming back is here now. `start-here.html#sh-path-returning`, `first-class.html#fc-late`, `history.html#hi-founded` and `belts.html#bo-change` lead here.
- **No health advice here:** the page only links to `first-class.html#fc-doctor` and `#fc-knees`, where the advice and its sources stand.
- **The old belt:** the color belt comes first, because its answer is short: the instructor gave it, so the new school decides alone. Then the black belt, by who gave the certificate.
- **The 1980s:** the table about sparring begins with the rules of the 1990s, and one sentence above it says so. We have no rule book of the 1980s.
- **On paper** the title, the day of the sources and the answers are printed, in black, and the address of the page is the last line. Parts that are closed on the screen are left out.

## When something changes

- **The date in the yellow box** is the day on which all sources were read. Change it only after reading them again.
- **A new lesson:** the table “Which forms have a lesson on TKDflow?” is written by hand. The test compares it with `data/forms.json`.
- **New WT rules:** the column “Now” is compared with the points of `referee-guide.html` and the rounds of `js/lib/scoreboard.js`. Change the article numbers below the table too.
- **The search** reads only the first line under each question of this page (`FIRST_LINES` in `scripts/build-search-index.mjs`), because the index is nearly full. The words that people type stand in `ALSO_ASKED`. Palgwe in any spelling (“pal gwe sam jang”, “palgae”) finds what “palgwe” finds, and the part about the forms of today is the first answer: a form that is not in the library is looked up by its own name (`lookUp` in `js/lib/site-search.js`).

## Not found

- An official paper with the year in which color belts changed from Palgwe to Taegeuk. Other pages name 1971, 1972, 1974 and 1988, so the page names none.
- An official page that shows the Palgwe forms, looked for on December 26, 2026. We found them only on private pages, in books and in apps. The list of the Kukkiwon’s videos at British Taekwondo has Taegeuk 1 to 8 and nine black belt forms, and one page of the Kukkiwon did not open that day. If an official page turns up, link it in the point about Palgwe instead of the sentence “no official page that shows these forms”.
- The year in which an ITF put Juche in the place of Ko-Dang. The sources that we read name different years.
- An ATA rule for people who come back, and old sparring rules of ITF or ATA.
- An official WT rule book of the 1980s or 1990s. What the page says about the 1990s comes from two studies in a journal and a guide to the Olympic Games of 2000.
- A rule of the Kukkiwon about how long a certificate counts. Its regulations of May 8, 2026 and rules of June 1, 2026 have no end date, and the page says it in these words. It does not promise that a certificate counts forever.
