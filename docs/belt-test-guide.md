# Belt test page (`/belt-test.html`)

Written 2026-12-24.

## What it is

A public, static page for students and parents before a belt test. It uses the frame and the styles of the first tournament guide (`docs/first-tournament-guide.md`).

- **Content:** what a test usually has, a plan in five stages with 23 steps, the test day, what WT/Kukkiwon, ITF and ATA have published, a part for parents, and the sources.
- **For parents** (`#bt-parents`): “A belt test is coming” on Start here leads to this part, behind everything else. So its first line has links to what stands above it: what a test has, the checklist, the day before, the test day. Under “How often and how long to practice at home” one link leads to the practice plan; with a form chosen, the plan begins with it (`data-to="weeks"`).
- **The plan for one form:** the list has the 23 lessons. `?form=yul-gok` opens the plan for Yul-Gok. The links then lead to its lesson, its text version and “Test yourself”, and only the steps for its style are shown. An unknown name gives the plan for any form.
- **Before a tournament:** `?for=tournament` shows the same plan with other words and steps: how you go in, bow, begin and finish, whether you may choose the form, and practicing the whole way. The parts about belt tests are hidden. `data-for="tournament"` marks what is only for a tournament (with `hidden` in the page), `data-for="test"` what is only for a belt test; a step without the mark is in both. `?for=tournament&form=songahm-1` opens it for one form. `?for=tournament&org=ata`, the link from the tournament guide with ATA chosen, leaves out the steps of the other styles and puts the Songahm forms first in the list. It shares the checkmarks of the general plan, and those of hidden steps stay. For a Songahm form, the links back to the guide keep ATA chosen. Without JavaScript this address shows the plan for a belt test.
- **Words:** each style has a step of its own: WT / Kukkiwon and ITF lead to the practice of their words (`/words.html?group=…&org=…`), ATA to the school's own list. The theory of ITF tests (tenets, student oath, belt colors) is under “Tests in ITF schools”; the oath is told in our own words with a link to the official text, not copied.
- **Without JavaScript:** the plan is complete, in general words. The list and the tools appear only when the script runs.
- **Checkmarks** stay in the browser (`localStorage` key `tkdflow.beltTestPlan.v1`), one list for each form and one, `any`, for the general plan. The plans for a tournament have names of their own, `tournament:koryo` and `tournament:any`, so a form can have checkmarks for both. The storage code is `createChecklistStore` of the tournament guide, with its own key.
- **On paper** only the plan is printed, on one page (Letter and A4), with the address of the plan, because the links are not printed. After a change to the steps, print the plan without a chosen form too: it is the longest.
- **Not there, on purpose:** prices, promises, medical or weight advice.

## When something changes

- **What the ITF belt colors stand for** comes from `data/belts.json` and is the same text as on the belts page (`docs/belts-guide.md`). Do not edit it in `belt-test.html`; run `npm run sync`.
- **A new lesson:** add its form to the list in `belt-test.html`. The test compares the list with `data/forms.json`.
- **A step:** give it an id of its own that was never used before, because the id is what the browser keeps. `data-org` (`wt`, `itf`, `ata`) limits it to a style. A link with `data-to` changes with the form; the kinds are in `js/lib/belt-test.js`.
- **The study tools of the lessons:** two steps need them, so the page must not go live before them. One step names the switch “One move at a time” and the button “Next move”. The other links to `#test`, which opens the text version with “Test yourself” already on. Two tests in `tests/belt-test.test.mjs` are skipped as long as the lessons do not have the switch, and run by themselves once they do. Before publishing, check that this file reports no skipped test.
- **The date in the yellow box** is the day on which all sources were read. Change it only after reading them again.

## Sources and what they were used for

- **Kukkiwon, Promotion Test Regulations** (May 8, 2026, Korean): color belt tests are held by the instructor in the dojang (Article 5); poom is under 15, dan from 15 (Article 3).
- **Kukkiwon, Promotion Test Rules** (June 1, 2026, Korean): subjects and forms for each poom and dan (Table 3), drawing the forms on the test day (Article 17), repeating one subject (Article 16), uniform and jewelry (Article 23).
- **British Taekwondo:** what clubs test for color belts; the entry pack for the national test of November 2026 (parts of the test, coming 30 minutes early, who may watch (page 19) and pictures (page 20), not passing).
- **International Taekwon-Do New Zealand:** syllabus sheets for 10th to 2nd gup (there is none for 1st gup); belt colors in the sample pages of the handbook, page 5 of the PDF (the printed page number is 19).
- **ITF:** an article of 2006 that gives the belt colors from the ITF book of 1999.
- **ITF Deutschland:** examination rules of 2014, in German.
- **ATA:** Midterm & Testing Requirements, December 3, 2025. It covers only people who already have a black belt: the rank tests start with the 1st degree (page 10). The page says so.
- **Oxford and Chicago university clubs:** bowing when entering. These are club rules, given as examples.

Not found, and said so on the page: a Kukkiwon list for color belt tests, and an ATA list for color belts or for the first black belt that is open to everyone.

Not found, and not mentioned on the page: anything on belt tests from World Taekwondo, and a list of test parts from USA Taekwondo. Its [Kukkiwon page](https://www.usatkd.org/kukkiwon) has guides for applying for certificates and for high dan tests, but does not say what a first black belt test has. Its former dan office page no longer opens (December 24, 2026).
