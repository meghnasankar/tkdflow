# Saved forms and lesson progress

The library's Save form buttons, the lesson's save/practise controls, the homepage's Continue learning section and `learning.html` share one study state service. My learning is also linked from the footer and private profile page. All 23 lessons use the same lesson integration.

Visitors keep form IDs, animation pose indexes, optional practised marks and timestamps on this browser under `tkdflow.learning.browser.v1`. Storage failures fall back to in-page memory with accurate feedback; a failed write never reloads an older disk snapshot over the newer change. Other people using the same browser profile can see browser-only saves.

Confirmed account holders with completed profiles use private `member_learning` rows via owner-bound functions. The account copy is never placed in visitor browser storage. Teens can keep private study records without gaining public posting rights. Forum/school moderators cannot read another member's learning records. Sign-out/account switching clears the old account's visible state; late requests are discarded, and the server rejects a request whose expected account differs from the authenticated caller.

A paused lesson resumes at the last studied animation pose when no explicit `pose` link was supplied and the user has not already operated the player. Resume links request the current account/browser record and clamp to the current lesson's pose count, so a changed lesson cannot create an invalid pose link. Pose numbers are not official movement counts. No autoplay or automatic skill/completion award is added. Practised is a voluntary, reversible study mark.

## When a form was last studied

Cards, the box above the player and the suggestion on My learning read `studied_at`; nothing extra is stored. The words count calendar days on the visitor's own clock: today, yesterday, up to 13 days ago, 2 or 3 weeks ago, then the date. The exact date is in the `time` element. A date before November 2026 (saved learning did not exist) or more than a day ahead is a clock error and is left out; a few minutes ahead around midnight counts as today. A tab that stays open is drawn again when the visitor returns on another day.

`studied_at` moves when the visitor uses the player (not when a lesson is only opened) and when a form is marked as practiced. A second press on Practiced removes the mark. In the browser the date then stays as it was. The account function `set_learning` also dates a removed mark, so with account saves the lesson box adds that the “last studied” date is now today. A form with the mark from an earlier day gets a second button, "I practiced it again today", which writes the same mark again: the date moves and the mark stays. Once offered, that button stays until the page is opened again, also after it was pressed: Enter pressed twice must not reach the button that removes the mark. The line that says what a press did is cleared when the page is drawn again on another day. Copying browser saves into an account dates the copied progress on that day, because the server writes the time; the notice on the page says so.

My learning sorts by the study date, or by the last change for a form that was only saved; forms without a usable date come last in both orders. The choice is in the address as `sort=longest`, next to `view`. The suggestion needs two forms with a study date, takes the saved or practiced form that was left longest, and stays away when that one was studied today. It is a suggestion only: no streaks, counts of days or goals.

The saved and begun forms stand right under the heading of the page. Today’s practice, the suggestion, the filters, the order and the line about where the forms are kept follow below. A press on a filter brings the forms into view again. The heading above them then says what is shown (“Saved forms (3)”) and gets the focus, and “Choose another list” beside it leads back to the filters. Another order also brings the forms into view, but not when it was chosen with the keyboard: arrow keys may change it step by step. If something went wrong, or if the browser keeps nothing, the message stands above the forms.

Until the forms are there, the page shows only “Loading…” in their place (`is-coming`), and everything below comes with them. So nothing jumps on a slow phone.

Above the suggestion, “Today’s practice” shows what the practice plans of this browser say for today (`docs/practice-plan.md`). With several plans each has its name, and the next day comes first. The page only reads them. Without a plan, or once its day has come, the box stays away.

Bookmark, pose and practice updates are independent patches. Concurrent pending changes are coalesced while retaining newer intentions; owner identity is checked by each write. Failed saves remain visibly unsynced until retried. Account-to-account conflicts use the last successful server write for that field; this is not a real-time shared editing system.

Browser saves are not automatically uploaded at sign-in. An explicit My learning action copies saved choices and missing progress into the account, preserving existing account study positions. Browser-only records remain separate.

## Taken off, and Undo

A form that a press takes off the list that is shown leaves a line in its place, as high as its card, with “Undo”. The line is read out once (`#learning-said`) and gets the focus if the card had it. It goes with the next press on anything, and when another account signs in; there is no clock. In the browser Undo puts back the record with its old dates. An account writes the time itself: there Undo sends only what the last press changed, so after “Clear progress” the study date becomes today.

## To another phone or computer

“Take this to another phone or computer” on My learning makes a link that holds what this browser keeps: `https://tkdflow.com/learning.html#take=1.<letters>.<check>`. Browsers do not send the part after the “#” to a server. The page shows the link as a QR code (version 20 at most, as in `docs/school-links.md`), to copy and, where the browser can, to send. A link of more than 1,900 characters is not made; then, and when there is no code, the same letters go into the file `tkdflow-my-learning.txt`.

- `js/lib/carry.js`: what goes along, writing, reading, checking and putting together. `js/lib/carry-ui.js`: the two boxes on the page, loaded only when they are needed. Tests: `tests/carry.test.mjs`, `tests/carry-page.test.mjs`.
- **What goes along** is the list `TAKEN`; what stays, with the reason, is `LEFT`. A new name in the browser's storage fails a test until it stands in one of the two. Settings of the device, rounds that end with the tab and everything of the account stay.
- **Letters**: base64url of bytes, and the same check as in the link of a school's list. The bytes are one value: numbers, days, lists, named entries, and frequent words by their number in `WORDS`. The order of `WORDS` and of `LESSON_CODES` must never change; new words come at the end. A test opens a link from December 24, 2026.
- **Events, words and referee scenes** go along as a short code of their id. The other side finds the name and the address in the site's own files. So a link by a stranger cannot bring in an event with another name or address. What the site no longer has is counted and said.
- **Reading**: everything is untrusted. `tidy()` rebuilds each part with the checks of its own page (known forms only, limits for number and length, names cleaned as in the practice plan). A study date later than tomorrow is dropped, because it would win for ever. Names are put on the page as text only.
- **Asking**: the page first says what the link holds. Nothing is kept before “Add to this device”. Afterwards the address no longer holds the data; if the browser refused to keep something, the link stays.
- **Putting together** never deletes. Of two places in a form the one studied later counts; saved and practiced marks stay. Checkmarks, days and words are put together. The same plan is there once: with the checkmarks of both sides, or in its later state if only one side went on with it. If both went on in different ways, both are kept. There is room for six plans; the page says which did not fit. Levels of a school with the same name get the forms they lack. A referee answer that is here stays.

## Parts of a form and the plan for some days

`js/lib/form-parts.js` holds the parts of all 23 forms, once: the first movement of each part. The choices under Practice, the headings in the list of poses, the plan under the player ("Learn it part by part") and the lines in the text versions are all made from it (`npm run sync` after a change). A link can hold a part (`?part=2#player`) or chosen movements (`?moves=17-20#player`).

Days that are checked off in the plan are kept only in this browser, under `tkdflow.formDays.v1`, a list of day numbers for each form. They are not part of the account and are not study records. The switch "One move at a time" is kept with the other player settings under `tkdflow.player.v1`; the chosen part is not kept.

Hands-free practice keeps two more of these settings: `pause`, the seconds after which the next move comes by itself (0, 2, 4 or 8; 0 means that it waits for Play), and `count`, whether it counts 3-2-1 first. Without a kept `count`, it counts when there is a pause. The rules are in `js/lib/practice.js`, the clock is in `js/animation/lesson-timeline.js`, and the large view is in `js/lib/hands-free.js`. The button "Do it with me" starts it at once with the pause that was chosen last, or 4 seconds. It does not change what is kept: the next lesson opens as before.

The kept side (`side`) can also be `behind-her`: the camera then turns with her ("Always behind her", in `js/animation/camera-rig.js`).

## Deployment

Apply `supabase/learning.sql` to staging before publishing the frontend. It adds one private table and narrow functions, preserving existing profiles, discussions, roles and eligibility. There is no public learning feed or new moderator role. The table has RLS and no direct client-table grants; function calls require the signed-in user's matching account ID, confirmed email and valid profile. Only the 23 published lesson IDs and bounded pose indexes are accepted. Auth-user deletion cascades study records.

Make private copies of `supabase/tests/learning-probe.sql`, substituting the confirmed owner email. Run after the migration: its synthetic study changes are inside one transaction that is rolled back, including on failure. Record before/after profile, learning-row and moderator counts. Test production only after staging passes and the owner approves publication. A frontend rollback can retain the additive learning schema and private history.

The public privacy notice and manual data-request procedure include study data. Public impact metrics must not be inferred or published from private study records without a separate, explicit design and authorization.
