# Words we use

One name for each thing, on every page. The words are chosen for a ten-year-old and for a parent who does not know taekwondo. `tests/plain-words.test.mjs` finds the old words in the pages and in the texts of the scripts.

## Names of things

| We say | We do not say | What it is |
|---|---|---|
| Taegeuk 1 (Il Jang) | Taegeuk Il Jang alone, Taegeuk Il Jang (Taegeuk 1) | The name of a form in headings, cards, lists, titles and links. `js/lib/form-name.js` makes it. In a sentence “Taegeuk 1” is enough. The glossary explains the Korean name. |
| 30 movements | reference count, official count, counted movement | What a form is counted in. |
| movement 10 (kick) | pose 13, study pose, animation pose, study position | A place in a form. People read only the number of the movement, as on every form sheet. A movement with more than one picture says which one with a word: “(kick)”, or “(punch 1 of 2)” if there are two of the same kind. The ready position has no number: “Ready” at the start, “End” at the end. `js/lib/place-words.js` makes these words. Addresses and data keep the number of the pose (`?pose=13`), so old links work. Only in “Test yourself” and “What comes next?” it is “Movement 14 (picture 1 of 2)”, because the word would give the answer away. |
| picture | pose | What a lesson or a text version has more of than movements: “18 movements in 25 pictures”. “Pose” is only a word for how the body stands. |
| lesson | study aid, step-through animation, 3D visualization | The page with the moving figure. |
| text version | companion, lesson companion | The page with the words and pictures of every movement. Its list is called “Print a form”. |
| Forms library | catalog | The page with all forms. |
| Belt order | curriculum order | How the Forms library is sorted at first. |
| The movements; This lesson follows | movement references, reference edition | The sources of a lesson. |
| to compare | crosscheck, laterality, corroboration | Why a second source is in the list. |
| checklist | belt test plan | The steps before a belt test or a tournament, to check off (`belt-test.html`). |
| practice plan | schedule | What to practice on which day (`practice-plan.html`). |
| My learning | study space, dashboard | Saved forms and the place in each lesson. |
| your place | study position | Where you stopped in a lesson. |
| Test yourself: say the next move | which move comes next? | The text version with everything covered. In a sentence “Test yourself” is enough. |
| Practice now | workout, session, routine | The two to six steps for today at the top of `practice.html`. One of them is a “step”. The practice plan is something else: it goes over weeks. |
| What comes next? | Test yourself | The page with three pictures to choose from. |
| Quarter turn left, half turn, three-quarter turn | turn left 90° | A turn in “What comes next?” (`turnWords` in `js/lib/next-move.js`): a child may not know degrees. Only 45° and 135° have no such name and keep theirs. Lessons and text versions say “Turn left 90°”. |
| Do it with me, Wait for me, From behind, Full screen, One move at a time, After each move, Practice, Behind the start, Always behind her, Learn it part by part | other names for the same buttons | The buttons of the player. “From behind” is “Always behind her” in the large view, where there is room for two words. |

## Words that need a few more words

- **Kihap**: “kihap (a short shout)” where it comes first in the list of a lesson, in a text version and in “Find a technique”. Once on a page.
- **Chamber**: Start here explains it.
- **Poomsae, pattern, tul**: each style’s word for a form. Start here explains them.

## How we write

- Short sentences. Say what a button does.
- No “explore”, “journey” or “comprehensive”, and no exclamation marks.
- Do not explain how the site works inside.
- The text about privacy, ages, moderation and requests about data on the About page is not made simpler in passing. Its words have to stay exact.
- Titles of books and pages of others keep their own words.
- The names in `data/forms.json` stay the official ones (“Taegeuk Il Jang”). The search, old links and saved lists use them.
