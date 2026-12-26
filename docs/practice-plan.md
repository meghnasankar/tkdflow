# Practice plan, day by day

`/practice-plan.html` spreads one or more forms over the days before a belt test or a tournament, or over four weeks without a date.

When the page opens with a plan, one that this browser keeps or one that somebody sent, the two paragraphs about making a plan are away. `js/plan-early.js` decides that before the page is drawn, so nothing moves. Above a plan that somebody sent stands only one short line about warming up.

- `js/lib/practice-plan.js`: works out the plan; the address; what the browser keeps; the words of a task. No page in it.
- `js/lib/practice-calendar.js`: the calendar file. `js/lib/plan-marks.js`: the way from “Test yourself” to the plan and back. `js/pages/practice-plan.js`: the page. My learning (`js/pages/learning.js`) only reads the plan.
- Tests: `tests/practice-plan.test.mjs`.

## The rules

- **New form:** part by part, in order (`js/lib/form-parts.js`). Up to 1, 2 or 3 new parts a day with 10, 20 or 30 minutes. The next practice day repeats all parts so far together. The first whole run comes after the last part.
- **Form with gaps:** first “Test yourself” to find the gaps, the next time only those parts, then as a known form. The parts with gaps come on two more days, before words, questions and slow practice. The marks of “Test yourself” go with the browser tab, so the plan says to write down the movement numbers or to keep them for the plan (below).
- **Known form:** it comes again after 3, 7, 14 and 21 days. On a day with nothing else to do, a form that rested for two days comes early.
- **Time left on a day:** one part done slowly, the theory questions (belt test or no date) and the Korean words. ATA forms have neither.
- **Last days:** about a sixth of the practice days, at least two, bring nothing new. The practice day before the last one is a trial run. The day before the date is always there, short and easy.
- **Too little time:** the last new form in the list is left out until the rest fits. The only new form stays as far as it goes, if every other form still comes up. The page says what is missing.
- **Minutes:** a lesson plays for 2 to 5 minutes, much longer than the form takes. Only the first whole run plays all of it, and its time comes from `LESSON_SECONDS` (compared with `data/narration/` by a test: after new recordings, correct the numbers there). The tasks that repeat a form or its parts say to look up only what was forgotten.
- A plan starts at most twelve weeks before the date, so that it fits on two sheets. On paper a long plan leaves out the explanations (`.pp-aside`). Fourteen forms that are all new still take a third sheet.

The gaps, the minutes (`TAKES`) and the parts are our own choice. The two sources on the page speak for spreading practice and for trying to remember. They do not give these numbers.

## What is kept, and what a link holds

The browser keeps up to six plans: for the groups of a teacher, or for two children on one phone. A plan is the choice (with the first day `from` and, if there is one, the `name`), the day from which it was last spread (`start`), the days done before that with their tasks (`kept`), the days checked off since (`done`), a short code for calendar files (`code`), and the movements that were not sure (`marks`). The plan that was open last stands alone under `tkdflow.practicePlan.v1`, as the only plan did before; the others stand under `tkdflow.practicePlan.more.v1`. So a plan from the time of one plan is read as it is, and a tab that is still open from then can write its plan without deleting the others. `createPlanStore().load()` gives the plan that was open last. `all()` gives all of them with their numbers (1 to 6), and `/practice-plan.html?plan=2` opens one. Every change reads both entries again and changes only its own plan, so two tabs do not undo each other. The days themselves are not kept: they are worked out again from the choice. **So a change of the rules changes the plans people already have.** Their checkmarks stay with the dates.

**The first day.** A plan begins today unless another day is chosen under “Start on”. It cannot lie in the past, nor on or after the day of the test. A first day that is still to come stays when the plan is changed or spread again. It can be changed until it has come, also when a day was done early. After that, as soon as something is checked off, the field is gone: the plan goes on.

**Without the day.** Nobody has to give a date. A belt test or a tournament without one is kept as a plan without a date that has a goal: `aim: 'none', goal: 'test'`, in a link `for=none&goal=test`. It has four weeks with the tasks and the words of its goal (`aimOf`). The line under the title says “Belt test, no date yet”, and “Add the date” opens the choices at the date box. With a date the goal becomes the aim again (`withGoal`). A page from before there were goals reads a plan without a date; `aim: 'test'` without a date would have been no plan at all for it. A date that is typed only half is asked for.

**The name** has at most 40 characters and stands in the link after the “#” (`#name=Yellow%20belts`), because browsers do not send that part to a server. It comes from a stranger as easily as from a friend, so it is cleaned (`cleanName`) and only ever written as text.

**What was not sure.** “Test yourself” (`js/lib/plan-marks.js`) offers “Keep for my practice plan” when this browser keeps a plan with the form. The numbers of the movements, not of the poses, go into `marks`. The tasks “mend”, “whole” and “trial” then name them. A plan that is over (`isOver`) is passed by. The page says that the plan names them only if a day that is still open does (`namesMarks`); for that it loads `data/forms.json`. The next test of the form replaces them.

`?new=koryo&known=taegeuk-1.taegeuk-2&for=test&date=2027-02-06&days=1356&minutes=20&from=2026-12-24`: forms as new, `gaps` or known; `days` 0 is Sunday; `from` marks a whole plan. Without `from` the address only fills in the choices (`?new=koryo` from a lesson). A plan whose first day has passed begins today for the one who opens the link. Two links that differ only in the name are the same page for a browser, so the page loads itself again when the name after the “#” changes. The page says so and can show it from its first day instead. A link never replaces a plan: “Use this plan” puts it beside the others. If this browser already keeps the same plan (`sameChoice`), the link opens that one, with its checkmarks. If this browser has a plan, an address without `from` opens the plan with that form; a form that is in none is offered in addition, on top of the plan’s own choices, or as a separate plan.

**On paper** the link stands as a QR code of 34 mm. It is left out if the code would have more than 77 squares on a side (a name in Korean and very many forms): each square would be smaller than 0.4 mm. The names of the pages that the lines speak of stand beside it with their addresses. An empty line for a name is printed where none was given.

**In the calendar file** each entry has the code of the plan and its day in its `UID`. Without the code, the entries of a second plan would take the place of the first one's. A plan gets a random code when it is made and keeps it when it is changed, so a calendar that goes by the `UID` can replace the entry of a day. It cannot take away days that the plan no longer has, and not every calendar goes by the `UID`: that is why the page says to delete the old days first. A plan that is only shown from a link has a code made from its forms, aim, date and name (`linkCode`), and keeps that one when it is used. A plan from the time of one plan has no code, and its entries have the `UID` they had then.

A plan is over when its day has come or, without a date, when all days are checked off (`isOver`). The next plan then begins without the old days, and what was learned is set to known (`afterwards`). Without a date, missed days are not spread over the old four weeks: four new weeks begin.

**Links on the page only.** Where a part is repeated from memory, the page also leads to “What comes next?” with that part. Such a link has `onScreen` in `taskWords`. It is not on paper, in the calendar file or on My learning, so sheets that were printed before stay as they were (`lasting`).
