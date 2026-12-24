# Warm up (`/warm-up.html`)

- **The steps are in the page.** Name, sentence, time and the mark for the short form (`data-short`) stand in `warm-up.html` only. `js/pages/warm-up.js` reads them from there. To change a step, change its `<li>`: `data-seconds` and the words “… seconds” must agree. The sentence in `.wu-say` is the one read from the mat, so it has at most 50 letters and says when to change legs or sides, as often as the figure does it.
- **The clock** is `js/lib/warm-up.js`. It counts no ticks: each answer comes from the time, so it is right again after a phone slept.
- **The figure’s moves** are in `js/animation/warm-up-moves.js`, one for each step. They go round without a cut and are drawn by `js/animation/move-view.js`. After a change, look at the move from the front and from the side, then run `node scripts/render-warm-up-stills.mjs` and look at the new picture.
- **Large letters:** the script measures name and sentence and makes them as large as they fit. Both need `transition: none !important`: for reduced motion `styles.css` gives everything a very short transition, and the script would measure the old size. The lessons’ hands-free view has the same rule.
- **Paper:** `css/warm-up-print.css`. Ten steps must fit on one sheet, Letter and A4.
- **Kept in the browser:** only the chosen length (`tkdflow.warmUp.v1`), told in the privacy text on About.
- **Content:** every step comes from a source named on the page. The order, the times and the 3-minute form are our own choice. An instructor has not read the routine yet.
- `tests/warm-up.test.mjs` checks all of this.
