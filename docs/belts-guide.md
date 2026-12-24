# Belts page (`/belts.html`)

Written 2026-12-24.

## What it is

A public, static page: the belts of WT, ITF and ATA from white to black, with a drawing, the grade and the form of each belt. Below each list: what the colors mean, and the least times and ages for black belts. Then questions people ask, and the sources.

- **One data file:** `data/belts.json` has the belts, the ITF color meanings, the black belt tables and all sources. `scripts/build-belts.mjs` writes them between the marks `<!-- belts:… -->` in `belts.html`. It also writes the ITF color meanings into `belt-test.html`, so both pages say the same. `npm run sync` runs it. Never edit between the marks by hand.
- **Forms:** names and lesson links come from `data/forms.json`. A test checks that every form stands at the belt its lesson names.
- **The style:** the row at the top, `?org=wt`, `?org=itf` or `?org=ata`, or a link to a part such as `#bo-itf-colors`. Without any of these it is WT / Kukkiwon. Nothing is stored in the browser.
- **The script** `js/pages/belts.js` is a small classic script in the head, not a module. It names the style before the page is drawn, so the page does not jump.
- **Without JavaScript** the three lists stand one below the other and the row at the top leads to them.
- **On paper** only the list of the chosen style is printed, on one sheet (Letter and A4), with its address. Without JavaScript there are three sheets.

## When something changes

- **A new lesson** for a form that is under `later` in `data/belts.json`: move it to `forms` with its id. A test fails until this is done.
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
