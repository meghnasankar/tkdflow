# Words we use

One name for each thing, on every page. The words are chosen for a ten-year-old and for a parent who does not know taekwondo. `tests/plain-words.test.mjs` finds the old words in the pages and in the texts of the scripts.

## Names of things

| We say | We do not say | What it is |
|---|---|---|
| Taegeuk 1 (Il Jang) | Taegeuk Il Jang alone, Taegeuk Il Jang (Taegeuk 1) | The name of a form in headings, cards, lists, titles and links. `js/lib/form-name.js` makes it. In a sentence “Taegeuk 1” is enough. The glossary explains the Korean name. |
| 30 movements | reference count, official count, counted movement | What a form is counted in. |
| pose | study pose, animation pose, study position | One step of a lesson. A movement can have several. Where both numbers stand, the movement comes first: “Movement 2 (1) · Pose 3”. So it is in the lesson, in a text version and in “Find a technique”. Only in “Test yourself” the pose is first, because the button there says “Show pose 3”. |
| lesson | study aid, step-through animation, 3D visualization | The page with the moving figure. |
| text version | companion, lesson companion | The page with the words and pictures of every pose. Its list is called “Print a form”. |
| Forms library | catalog | The page with all forms. |
| Belt order | curriculum order | How the Forms library is sorted at first. |
| The movements; This lesson follows | movement references, reference edition | The sources of a lesson. |
| to compare | crosscheck, laterality, corroboration | Why a second source is in the list. |
| My learning | study space, dashboard | Saved forms and the place in each lesson. |
| your place | study position | Where you stopped in a lesson. |
| Full screen, One move at a time, After each move, Practice, Learn it part by part | other names for the same buttons | The buttons of the player. |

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
