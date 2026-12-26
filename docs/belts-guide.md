# Belts page (`/belts.html`)

Written 2026-12-24.

## What it is

A public, static page: the belts of WT, ITF and ATA from white to black, with a drawing, the grade and the form of each belt. Below each list: what the colors mean, and the least times and ages for black belts. Then questions people ask, and the sources.

- **One data file:** `data/belts.json` has the belts, the ITF color meanings, the black belt tables and all sources. `scripts/build-belts.mjs` writes them between the marks `<!-- belts:… -->` in `belts.html`. It also writes the ITF color meanings into `belt-test.html`, so both pages say the same. `npm run sync` runs it. Never edit between the marks by hand.
- **Forms:** names and lesson links come from `data/forms.json`. The words there for the usual belt (`beltLabel`, “Yellow Belt, Green Stripe (7th Geup)”) are what the lesson, its printed sheets, the theory list, the library and the search show. A test compares each of them with this list, for all styles, so “which belt has which form” has one answer. Change both together.
- **A belt without a form:** the white belt of ITF has no pattern and no page. Its row names the pattern that comes with the next belt and leads to the first class page.
- **The style:** the row at the top, `?org=wt`, `?org=itf` or `?org=ata`, or a link to a part such as `#bo-itf-colors`. Without any of these it is WT / Kukkiwon. Nothing is stored in the browser.
- **The script** `js/pages/belts.js` is a small classic script in the head, not a module. It names the style before the page is drawn, so the page does not jump.
- **Without JavaScript** the three lists stand one below the other and the row at the top leads to them.
- **On paper** only the list of the chosen style is printed, on one sheet (Letter and A4), with its address. Without JavaScript there are three sheets.

## The page of one belt (`/belts/wt-green.html`)

Written 2026-12-26. A student knows the color of the belt, not the name of the form. Every belt with a lesson for its form has a page: 12 for WT, 6 for ITF, 3 for ATA. `scripts/build-belt-pages.mjs` makes them from what the site already knows, and `npm run sync` runs it.

- **On it, in this order:** the belt with its grade, what is usual and that schools differ, the form with the one main button, what is new in the form, what to repeat, the ways to get ready for a test (each address carries the form), what the form means, the belts before and after, and “This is my belt”.
- **Three belts, one form:** Taegeuk 1 stands at white, white with a yellow stripe, and yellow. So that no page is a copy, white begins with the seven first moves, white with a yellow stripe has the form in its three parts, and yellow has the whole list of techniques.
- **A belt without a lesson** has no page. Its row in `belts.html`, and the page of the belt before it, lead to the sheet or page of the organization: ATA’s sheet from `sources`, otherwise `elsewhere` of the style in `data/belts.json`.
- **“Copy the link to this page”** is for a teacher who sends the page to a class or to parents. It stands below the first box, so the main button stays the only red one. It copies the bare address. “Send link” is there only where the browser can send. Without JavaScript both are not there. Where copying is not allowed, the line shows the address.
- **“This is my belt”** (`js/pages/belt-page.js`) keeps the belt with `js/lib/my-belt.js` in this browser only. Without JavaScript it is not there.
- **The names of the files** are the ids of the belts (`beltId()` in `scripts/build-belts.mjs`). People have links to them, and browsers remember them: never change one.
- **The search** finds these pages by the list of the belts (`js/lib/belt-search.js`), not by their text. They are not in `data/search-index.json`, which is nearly full.
- **On paper** one sheet (Letter and A4), without the parts that only have links.

## The belt on “Print a form” (`/companions.html`)

Written 2026-12-26. A parent knows the belt of the child, not the name of the form.

- **Every row** names the usual belt in full words (`beltInFull` in `scripts/form-notes.mjs`), also without JavaScript. Above the list stands that schools differ.
- **“Do you know only your belt?”** (`js/pages/companions.js`) shows the form of the belt and a button to its sheets. Nothing opens by itself. A belt that this browser remembers is chosen already, with the form of the school if one was told. The page keeps nothing and changes nothing that is kept.
- **A belt whose form has no lesson here** gets a sentence with what the organization has (the same words as on the page of the belt before it) and the last form that has sheets. `renderBeltNotes` in `scripts/build-companions.mjs` writes these sentences from `data/belts.json`.
- **The room of the answers** is always as high as the longest one, so the list below does not move when a belt is chosen.
- **The numbers of sheets** in the first box were counted from printed files of all 23 forms, on Letter and on A4 (December 26, 2026). “Words only” says “about”, because its letters grow with the letter size of the browser. After a new form or a change to the paper styles, count again and change the page and `tests/print.test.mjs`.

## When something changes

- **A new lesson** for a form that is under `later` in `data/belts.json`: move it to `forms` with its id. A test fails until this is done. The page of its belt is then made by `npm run sync`. Look at it, and add it to the list in `tests/belt-pages.test.mjs`.
- **A new source or a new edition of the rules:** change `sources`, then the rows, then the date at the end of `belts.html`. The tests hold the order and the tables a second time: change them only after reading the paper.
- **The links in the text of `belts.html`** are written by hand. A test checks that each one is also in the list of sources.
- **Which belt comes next** is written by hand in the questions, one line for each color with all three styles. A test compares it with the lists.
- **Stripes** mean the next color only in ITF and the common WT order. In ATA they do not change the belt. Keep the two apart in every text about stripes.
- **The picture for sharing** has the colors of the belts in `scripts/build-social-cards.mjs`.

## Sources and what they were used for

- **WT order:** British Taekwondo (picture of the ten belts) and the examination rules of the Deutsche Taekwondo Union (September 12, 2026, page 4). Denmark (2012) and USA Taekwondo (forms events, from January 1, 2027) show that others do it differently. It is called one common order on the page, never the official one.
- **Kukkiwon:** the regulations (May 8, 2026) define geup, poom and dan. The rules (June 1, 2026, Table 1) have the least times and ages. Both are in Korean.
- **ITF:** by-laws, version 1/2025: colors on page 23, degrees on pages 16 and 17. Patterns by grade: the table in the ITF encyclopedia and the Taekwon-Do Federation of Ukraine. Color meanings: the New Zealand handbook and an ITF article.
- **ATA:** tournament rules 2026–2027 for the colors. The kids manual for the grade of each color, “recommended” and “decided” (page 8 of the PDF) and what stripes mean (page 9). One form sheet for each belt: its belt and grade stand only in the file name, not on the sheet. And the requirements for rank tests (December 3, 2025) for the black belts.

Not found, and said so on the page: a meaning of the colors from the Kukkiwon, an ATA page with a meaning for each color, and an ATA time from white to black belt.
