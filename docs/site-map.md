# Which page leads where

A short map for whoever adds or renames a page. `tests/ways.test.mjs` checks the rules in it. The names of things, and the words we do not use, are in `docs/words.md`.

## The ways in

| Who | On the home page | Then |
|---|---|---|
| New student | the red button (first WT form), or the first form of ITF or ATA below it | the lesson; below its player the line “Belt test: plan, Korean words, theory” with this form chosen |
| Someone who knows the belt | the list “Which belt do you wear?”, or “All forms by belt” | the page of the belt, or its style in `belts.html`; the red button says “Learn Taegeuk 3” as soon as the belt is chosen, and on the next visit the place of the list says “Your belt: green (WT)” |
| Student before a belt test | “My belt test”, or the card “Get ready for a belt test” | the checklist, the practice plan for the days before it, theory questions, words |
| Parent | “I’m a parent” (`/start-here.html#sh-path-parent`) | help at home, belt test, first tournament guide, and something for the wall: first the practice plan with a box for each day |
| Teacher | “I teach a class” (`/start-here.html#sh-path-teacher`), or the card “Teach a class” | warm up together, the games for a class, a practice plan and theory questions, the page of a belt for families (or My school’s forms), a form on a TV, move quiz, text versions, round timer, events |
| Someone with a lesson begun | the same red button says “Continue …” | the lesson at the saved move |
| Someone who comes back after years | “Back after years?” (`/coming-back.html`) | the old belt, new names, the forms of today, sparring then and now, how to begin again, five questions for the school (`docs/coming-back-guide.md`) |
| Someone without a school | “Not in a school yet?” | `first-class.html`: where to look, ten questions |

## The lists

- **Header** (`layout/header.html`): sections only. “Home” is shown in the folded menu; in the wide header the logo leads there (its name for a screen reader ends in “home”, and it is marked as the current page there), because the row has no room for more. The words beside “Practice” are shown in the folded menu only. Measure at 941 px with a member signed in before you add an entry.
- **Practice** (`practice.html`): every page beside the lessons, grouped by what it is for. At the top stands “Practice now”: 5, 10, 20 or 30 minutes and a form make two to six steps (`js/lib/today.js`), and the pages of the steps show a line under the header that leads to the next one (`js/today-line.js`, written into them by `npm run sync`). Without JavaScript the page is a list of links and nothing else. An exercise that is to be a step needs its name in `STEP_PAGES` of `scripts/sync-layout.mjs`, and an empty `<div class="today-end" data-today="end" hidden></div>` in the part that is shown at its end. If the exercise can be ended before its time is over, its script puts `data-early` on that part: then the step does not count as done by itself, and the way on says “Done” for whoever presses it. A link can choose for the visitor: `practice.html?form=koryo&minutes=10&kicks=no#pr-today`, also only one or two of the three; anything else in the address is ignored. Without a link the form is chosen in the order of “The belt” below, and minutes and kicks are as the last time. “Without kicks” says how many kicks a form has: the numbers stand in `js/lib/form-kicks.js`, which `scripts/build-drill.mjs` counts in the lessons. The exercises stand in the order of a practice, here, in the footer and in the learning resources: warm up, (the lessons,) what comes next, call the moves, find the mistake, which move is this. A group has at most eight lines, so that it can be looked through on a phone. “For a class” stands in the order of a class: warm up, the game for everybody, a form on a TV, round timer, a link for each belt; what one prepares comes after that. Beside “Without kicks” two links appear, “Careful knees?” and “Pregnant?”: the advice and its sources stand on the page that each leads to, not here.
- **Find a technique** (`techniques.html`): the search box, then four kinds (kicks, blocks, punches and strikes, stances) for who knows no name. A kind has an address (`?kind=kicks`, also with `&style=itf`) and shows pictures, the techniques with a page of steps first. A search with several results shows them closed; `#t-side-kick` in an address opens this one. A name that means something else in another organization gets a line in `NOT_THE_SAME` (`scripts/build-technique-index.mjs`) or in `layout/basics.json`.
- **Belts in order** (`belts.html`): the name of each belt leads to its page (`belts/wt-green.html`: what to learn for it). So does “Typical belt” in a lesson, and a search for “green belt”. See `docs/belts-guide.md`.
- **Footer** (`layout/footer.html`): every page that search engines may list, and My learning. Lessons, text versions, technique pages, event pages and the pages of the belts stand in their own lists: `forms.html`, `companions.html`, `techniques.html`, `competitions.html`, `belts.html`.
- **Explore TKDflow** (`index.html`): six cards, three to five links each. Only what people ask for most. No two lines of the cards lead to the same place (`tests/site.test.mjs`). “Teach a class” has the first five things of the group “For a class” on Practice, in the same order; its last line, about the page of a belt for families, leads to the teachers’ part of Start here, because the belts themselves stand in the card about the test. That part also has My school’s forms.
- **Learning resources** (`data/community.json`): the pages for learners with one sentence each. The search page calls it “All the guides and tools”.

## The belt

`js/lib/my-belt.js` keeps the belt that a visitor has told, only in this browser. The home page, My learning, the belt test checklist and the pages of the belts ask for it or change it. My learning forgets it; the privacy text on the About page names that place.

A page that asks for a form begins with the first of these that it knows:

1. the form in its address (and in a game, the round that is open in this tab; one that is over counts as practiced last);
2. on Practice now and the belt test checklist: today’s form of a practice plan;
3. the form of the belt;
4. what was practiced or studied last;
5. what it began with before anybody told a belt.

So the sentence on the page of a belt is true: “The practice pages now begin with Taegeuk 3.” What was practiced last stays one press away (“Same again”). The word pages are the exception: they keep the style that was chosen there, because a school can use the words of another style.

Schools differ. So a page says “usually learned with this belt” and never “your form is”, and the choice stays easy to change. For a belt whose form has no lesson (`forms` is empty in `js/lib/belt-list.js`) the exercises begin with the last form before it that has one, and a line under the list says so: “Songahm 4 has no lesson here yet. The last ATA form with a lesson is Songahm 3.” The home page, My learning and the practice plan offer no form then. The belt test checklist leaves out the steps that need a lesson, says so in part 2, and keeps the checkmarks of such a belt under the name of the belt. Where other belts lead to their own page, these lead to their row in the list of all belts (`/belts.html?org=itf#belt-itf-red`). The words and the list are made in one place, `js/lib/belt-choice.js`.

After the browser’s Back, a page can still have the form of an earlier belt. `followBelt()` loads it again, but only if nobody has chosen or pressed anything on it.

“Take this to another phone or computer” on My learning takes the belt along. If the other browser already has another belt, that one stays, and the page says so.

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
