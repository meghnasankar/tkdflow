# Practice plan for a test or tournament

`/practice-plan.html` spreads one or more forms over the days before a belt test or a tournament, or over four weeks without a date.

- `js/lib/practice-plan.js`: works out the plan; the address; what the browser keeps; the words of a task. No page in it.
- `js/lib/practice-calendar.js`: the calendar file. `js/pages/practice-plan.js`: the page. My learning (`js/pages/learning.js`) only reads the plan.
- Tests: `tests/practice-plan.test.mjs`.

## The rules

- **New form:** part by part, in order (`js/lib/form-parts.js`). Up to 1, 2 or 3 new parts a day with 10, 20 or 30 minutes. The next practice day repeats all parts so far together. The first whole run comes after the last part.
- **Form with gaps:** first “Test yourself” to find the gaps, the next time only those parts, then as a known form. The parts with gaps come on two more days, before words, questions and slow practice. The marks of “Test yourself” go with the browser tab, so the plan says to write down the movement numbers.
- **Known form:** it comes again after 3, 7, 14 and 21 days. On a day with nothing else to do, a form that rested for two days comes early.
- **Time left on a day:** one part done slowly, the theory questions (belt test or no date) and the Korean words. ATA forms have neither.
- **Last days:** about a sixth of the practice days, at least two, bring nothing new. The practice day before the last one is a trial run. The day before the date is always there, short and easy.
- **Too little time:** the last new form in the list is left out until the rest fits. The only new form stays as far as it goes, if every other form still comes up. The page says what is missing.
- **Minutes:** a lesson plays for 2 to 5 minutes, much longer than the form takes. Only the first whole run plays all of it, and its time comes from `LESSON_SECONDS` (compared with `data/narration/` by a test: after new recordings, correct the numbers there). The tasks that repeat a form or its parts say to look up only what was forgotten.
- A plan starts at most twelve weeks before the date, so that it fits on two sheets. On paper a long plan leaves out the explanations (`.pp-aside`). Fourteen forms that are all new still take a third sheet.

The gaps, the minutes (`TAKES`) and the parts are our own choice. The two sources on the page speak for spreading practice and for trying to remember. They do not give these numbers.

## What is kept, and what a link holds

The browser keeps one plan under `tkdflow.practicePlan.v1`: the choice, the day from which it was last spread (`start`), the days done before that with their tasks (`kept`), and the days checked off since (`done`). The days themselves are not kept: they are worked out again from the choice. **So a change of the rules changes the plans people already have.** Their checkmarks stay with the dates.

`?new=koryo&known=taegeuk-1.taegeuk-2&for=test&date=2027-02-06&days=1356&minutes=20&from=2026-12-24`: forms as new, `gaps` or known; `days` 0 is Sunday; `from` marks a whole plan. Without `from` the address only fills in the choices (`?new=koryo` from a lesson). A plan whose first day has passed begins today for the one who opens the link. A link never replaces a plan by itself. If this browser has a plan, an address without `from` opens that plan; a form that is not in it is offered in addition, on top of the plan’s own choices.

A plan is over when its day has come or, without a date, when all days are checked off (`isOver`). The next plan then begins without the old days, and what was learned is set to known (`afterwards`). Without a date, missed days are not spread over the old four weeks: four new weeks begin.
