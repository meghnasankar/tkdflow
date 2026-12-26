# First class page (`/first-class.html`)

Written 2026-12-24.

## What it is

A public, static page for two groups: a parent or adult who looks for a school, and someone whose first class is this week. The first box sends each group to its part. It uses the frame and styles of the first tournament guide and the belt test page (`docs/belt-test-guide.md`).

- **Content:** ten questions for choosing a school, what to wear and bring, how a class goes, ten words, the uniform, the belt in six drawn steps, and the sources.
- **Without JavaScript** everything is there except the print button (`js/pages/first-class.js`), which stays hidden.
- **On paper** the page is two sheets, Letter and A4: before the class, and the class with the belt. The first sheet is nearly full on Letter. After a change to the text, print both sizes.
- **Addresses that other pages use:** `#fc-doctor` is the paragraph “Ask a doctor first” itself; the page for people who come back leads there. `#fc-late` is the question “Is it too late to start?” around it. Its first sentence keeps new people apart from those who trained years ago: only who is new begins with a white belt for certain.
- **Not there, on purpose:** names of schools as a recommendation, a ranking, prices of schools, legal or medical advice.

## The belt drawings

`assets/belt/step-1.svg` to `step-6.svg` and `done.svg`, 320 × 290. One end is dark and the other light, so they work in black and white. Left in a picture is always the wearer’s left: the front is drawn as in a mirror, the back as seen from behind. So both ends change sides in picture 2. What lies on top is drawn last. The order shows a square knot: the dark end goes over the light one both times. If it went under the second time, the knot would be a granny knot, which stands crooked and slips. The side matters too: in step 5 the dark end is folded back to the side it came from in step 3. Folded to the other side, it is a granny knot as well, although dark still lies over light. That is why the text, the alt text and the help under the last picture name the side. `tests/first-class.test.mjs` checks the order, and works out from the crossings that the second half turns against the first. If you change a drawing, tie a belt after it.

We found no instructions for tying the belt from the Kukkiwon, World Taekwondo, USA Taekwondo, ITF or ATA, and the page says so. The steps follow the Blue Wave handbook (page 15) and three more guides that make the same knot. If one of the large organizations publishes its own, compare the steps with it and link it.

## When something changes

- **The date in the yellow box** is the day on which all sources were read. Change it only after reading them again.
- **Changes soonest:** the USA Taekwondo membership price ($60 on December 24, 2026), the phone number of the U.S. Center for SafeSport, the rules for background checks, the Kukkiwon app, which is to be made usable outside Korea, and the member lookup of the ITF.
- **The ten words** are compared with `data/glossary.json` by the test. The buttons to hear them come from `js/lib/say-korean.js`, only on a device with a Korean voice.
- **The search** used to answer “TKDflow has no page about tying a belt”. That sentence is gone from `js/lib/site-search.js`; the words for this page are in `scripts/build-search-index.mjs`.

## Not found

- A public page of the Kukkiwon or ATA where everyone can look up a black belt by name. (The ITF linked on the page has one, for its own members: `members/search.asp`, and a list of its International Instructors. It says that members of an expired organization do not show.) One school’s blog says that the Kukkiwon has one; we could not find it on the Kukkiwon’s own pages.
- An official list of what classes cost.
- Current advice of the Federal Trade Commission on joining a gym. The page links a consumer alert of 2025 instead.
