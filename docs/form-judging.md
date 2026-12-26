# Common mistakes, and what judges look at (`data/form-judging.json`)

Each lesson has a closed part "Common mistakes, and what judges look at" (`#judged`), its text version has the same part below the poses, and the first-tournament guide has what counts in every form (its ITF part only as long as no organization is chosen there, because ITF is none of its four). All three are made from `data/form-judging.json` by `scripts/form-judging.mjs`, which `scripts/sync-layout.mjs` and `scripts/build-companions.mjs` use. `npm run sync` writes them, `npm run check` finds stale ones.

## A point

- `poses`: the pose numbers of the lesson, as the lesson counts them. Points stand in the order of the form. Four to eight for each form.
- `names`: the names of these poses, in the same order. A test compares them with the lesson. If it fails, look where the move is now and correct the numbers; if the pose only has a new name, correct the name.
- `do`: what is right, first. `miss`: the usual mistake, if a text names one. No sentence longer than 25 words.
- `from`: the texts behind it, with the pages of the PDF: `"kta 55, dtu 14"`. The names are in `sources`; `short` is how a book is called in the sentence above the points.
- `general: true` marks Taegeuk 1 and 2. The Korean tables begin with Taegeuk 3 and the German cards with Taegeuk 4, so these two have only points from the general pages.
- `common` has what counts in every form of a style. The WT points are shown in the guide, those of ITF and ATA in the guide or in their lessons.

## The rule

A point is only written if the figure of the lesson does what it says. Look at the pose from the front and the side first, over the whole move. If the figure, the name or the spoken sentence shows what the rules call a mistake, leave the point out and correct the lesson first. If only the start or the time of a move is different, the point may stay when it says so (Koryo, poses 1 and 44). `tests/form-judging.test.mjs` measures heights, stances and slow moves again.

If two texts differ, say both (Koryo, pose 44) or leave the point out. The rules are for tournaments. A belt test is something else, and the part says so. It never says that an organization has approved the page.

## When a new edition comes out

The Korean and the ITF rules are of 2026, the German cards of May 2025, World Taekwondo's of September 30, 2024, and ATA's for the season 2026–2027. Read the pages again, then change the year, the address and the pages in `sources` and `from`, and the list of sources in `first-tournament.html`.

On paper the part is left out: for most forms it would need one more sheet.
