# Which page leads where

A short map for whoever adds or renames a page. `tests/ways.test.mjs` checks the rules in it. The names of things, and the words we do not use, are in `docs/words.md`.

## The ways in

| Who | On the home page | Then |
|---|---|---|
| New student | the red button (first WT form), or the first form of ITF or ATA below it | the lesson; below its player the line “Belt test: plan, Korean words, theory” with this form chosen |
| Student before a belt test | “My belt test” | the plan, theory questions, words |
| Parent | “I’m a parent” (`/start-here.html#sh-path-parent`) | help at home, belt test, first tournament guide |
| Teacher | “I teach a class” (`/start-here.html#sh-path-teacher`) | My school’s forms, large view, move quiz, text versions, round timer, events |
| Someone with a lesson begun | the same red button says “Continue …” | the lesson at the saved move |
| Someone who comes back after years | “Back after years?” (`/start-here.html#sh-path-returning`) | the first form, Practice now, where to look for a school, forms with few kicks |
| Someone without a school | “Not in a school yet?” | `first-class.html`: where to look, ten questions |

## The lists

- **Header** (`layout/header.html`): sections only. “Home” is shown in the folded menu; in the wide header the logo leads there (its name for a screen reader ends in “home”, and it is marked as the current page there), because the row has no room for more. The words beside “Practice” are shown in the folded menu only. Measure at 941 px with a member signed in before you add an entry.
- **Practice** (`practice.html`): every page beside the lessons, grouped by what it is for. At the top stands “Practice now”: 5, 10, 20 or 30 minutes and a form make two to six steps (`js/lib/today.js`), and the pages of the steps show a line under the header that leads to the next one (`js/today-line.js`, written into them by `npm run sync`). Without JavaScript the page is a list of links and nothing else. An exercise that is to be a step needs its name in `STEP_PAGES` of `scripts/sync-layout.mjs`, and an empty `<div class="today-end" data-today="end" hidden></div>` in the part that is shown at its end. The exercises stand in the order of a practice, here, in the footer and in the learning resources: warm up, (the lessons,) what comes next, call the moves, find the mistake, which move is this. A group has at most eight lines, so that it can be looked through on a phone.
- **Find a technique** (`techniques.html`): the search box, then four kinds (kicks, blocks, punches and strikes, stances) for who knows no name. A kind has an address (`?kind=kicks`, also with `&style=itf`) and shows pictures, the techniques with a page of steps first. A search with several results shows them closed; `#t-side-kick` in an address opens this one. A name that means something else in another organization gets a line in `NOT_THE_SAME` (`scripts/build-technique-index.mjs`) or in `layout/basics.json`.
- **Footer** (`layout/footer.html`): every page that search engines may list, and My learning. Lessons, text versions, technique pages and event pages stand in their own lists: `forms.html`, `companions.html`, `techniques.html`, `competitions.html`.
- **Explore TKDflow** (`index.html`): six cards, three or four links each. Only what people ask for most.
- **Learning resources** (`data/community.json`): the pages for learners with one sentence each. The search page calls it “All the guides and tools”.

## A new page needs

1. its entry in `layout/pages.json`. The `key` is the section that the header marks: `practice` for words, belts, tests and class tools;
2. one line in `practice.html`, in the group it belongs to;
3. one line in `layout/footer.html`;
4. one card in `data/community.json`;
5. `npm run sync`.

A link that names a part of a page leads to that part, not to the section around it. On Start here the lesson tools have addresses for this (`#sh-tool-full`).

A card on the home page or a line in the lesson only if most visitors need it: the home page must not grow on a phone.

## Names

Use one name for one page in every list: “My school’s forms”, “Video gallery”. The home page may say what one does there instead (“Look up a Korean word”).

The sheets and text versions are “Print a form” in every list; on their own page the title says “Print a form, or read it”. In running text one of them is “the text version” of a form.
