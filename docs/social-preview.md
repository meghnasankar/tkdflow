# Link preview images

## A picture of its own for lessons and main pages

Each of the 23 lessons has a 1200 × 630 JPEG in `assets/social/` with its name, Hangul, style, count and its figure from the forms library; the text version (`companions/`) uses the same one. Start here, the forms library, the glossary, the events calendar, the first tournament guide, the belt test page, the theory questions, the first class page, the page for people who come back, referee practice, the referee guide, the round timer, “Practice the words”, “Which move is this?”, “Draw a form” and the practice plan have one each. The pages of one place or organization (`events/`) use the picture of the events calendar, and the pages of the basic techniques (`techniques/`) share one. All other pages show the general picture described below.

`scripts/build-social-cards.mjs` makes them. Names, Hangul and styles come from `data/forms.json` (a Taegeuk form as “Taegeuk 1 (Il Jang)”, `js/lib/form-name.js`), the counts from the lesson pages, the words from `data/glossary.json`, the colors from `styles.css`, the poses from the lessons and the referee scenarios. It needs Node 22 or later and an installed Chrome with WebGL.

1. After a change to a name, a count, a library picture or a pose: `node scripts/build-social-cards.mjs` makes only the pictures that are out of date (`--all` makes every one).
2. Look at each new picture at full size and at 300 px, the size of a chat bubble.
3. `node scripts/sync-layout.mjs` writes the addresses and descriptions into the pages.

`node scripts/build-social-cards.mjs --check` says which picture is out of date. It needs no browser, and `tests/social-cards.test.mjs` runs the same check. `layout/social-cards.json` holds, for each picture, its description, a hash of what it was made from (text, layout, colors, joints of the pose, the character file, the library picture), a hash of the picture and, where the script draws the lesson figure itself, the edges of that figure. A changed font file, light or drawing code is not noticed: use `--all` then.

To give another page a picture: add it to `pageCards()` in the script, run the script, and write `"card": "<id>"` into the page's entry in `layout/pages.json`. Lessons and text versions need no entry. Put no number or date on a picture that can become wrong, and no emblem of an organization. Keep words and figures 60 px away from the border (`--check` measures the figures; only the four small ones of the forms library picture stand closer), and no text smaller than 40 px, except the names on the scoreboard. Do not rename or delete a picture that has been public: shared links keep using its address.

## The general picture

All other pages point to `/assets/og-animation-v2.png`, a static 1200 × 630 PNG. The new address replaces the original stick-figure sharing image. The legacy `/assets/og-image.png` also contains the updated card for consumers that retain its address.

`assets/social-card.svg` is the self-contained editable source. It embeds the existing `assets/forms/taegeuk-4.webp` thumbnail and crops its labels, retaining the complete approved lesson character and side-kick pose. It does not change or generate a new face, uniform or technique. The source thumbnail's pose provenance remains in `data/form-thumbnails.json`.

To export after editing the SVG, create a temporary same-origin studio with `#status`, `main` and a copy of `scripts/render-social-card.mjs`, using an external module script. Run the local preview server and open the studio. Save the rendered `#social-export` image's PNG data URL to both image paths above. Remove the studio before committing or deploying. Run the release checks and inspect the exported image at full size and card size.

## In the pages

Edit shared metadata in `layout/head.html` and run `node scripts/sync-layout.mjs`; do not edit each page's generated head separately. Existing chat messages may retain a previously cached preview until their chat service fetches the page again.
