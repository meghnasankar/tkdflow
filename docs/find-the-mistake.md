# Find the mistake: how to make a pair

`/find-the-mistake.html` shows two pictures of one move: one right, one with a mistake that beginners often make. The game asks where the mistake is, as its name does: the picture with the mistake is the answer that counts, and after it both pictures say what is right and what is wrong. A pair is one entry in `layout/mistakes.json`. The rules are those of WT (Kukkiwon) schools.

An open round stays in the tab as version 2: `picked` is the place that was pressed as the one with the mistake. Until December 26, 2026, the question asked for the right picture. A round from then (version 1) is turned around when it is read, so what was found then is still found.

With a remote for slides, one press shows the answer and the next goes on. At the end of a round the same key presses the big button, in all three games (`atEnd` in `js/lib/full-view.js`): not within a second after the end came, and not while the key is held down. If the button is below the window, the page scrolls first. What was shown this way is nobody's answer: it is not counted, and no game says how many were right of it.

## What a pair needs

A mistake that a source names, or a measure that a source gives and the wrong picture misses clearly. Name the pages in `from`, for example `kta 39, wtf 7`. The sources are those in `layout/basics.json` (see [basic techniques](basic-techniques.md)).

| Field | What it says |
|---|---|
| `id`, `group` | the name of the pictures; `stances`, `hands` or `kicks` |
| `technique` | the page of the basic technique it belongs to |
| `ask` | the name of the move, and where to look if the picture shows only a part. It must not tell the answer. |
| `say` | one sentence for the right picture, one for the wrong one, and what the right way is good for |
| `mistake` | the same mistake on the technique's page, word for word (only if it is listed there) |
| `page` | `true`: the pair stands on that page beside the mistake. One pair a page, so that it still prints on one sheet. |
| `form`, `pose` | the lesson and the pose the right picture shows |
| `view` | `from`: degrees around the figure, 0 is the front; `scale`: closer or further; `at`: what the camera looks at (to the front leg's side, up, ahead, in meters); `tilt`: how far it looks down |
| `wrong` | what is changed in the pose |

`wrong` can hold these parts. Lengths are in meters, angles in degrees.

- `stance`: `length` and `width` (added), `turn` (feet further out), `knee` (how far bent), `heel` (how far up), `inward` (knee beside its foot); each of the last four for `lead` and `rear`. `hips`: moved to the front leg's side, up, ahead.
- `trunk`: `lean` (minus is back), `tilt`, `turn`, `head`.
- `left` and `right`: `by` moves the hand (out to its own side, up, ahead), `elbow` is where the elbow points, `roll` turns the hand, `bend` bends the wrist.
- `foot`, for kicks, for `left` and `right`: `turn` and `heel` of the standing foot, `toes` and `spin` of the kicking one.

Bones keep their length and standing feet stay on the floor by themselves. Whether a body can stand like that is for you to see.

## Steps

1. Write the entry. Change one thing only.
2. `node scripts/render-mistake-pictures.mjs` draws the two pictures (it needs Chrome).
3. Look at them large, and then side by side 144 pixels wide, as on a small phone. Leave the pair out if the mistake is hard to see, if the wrong figure looks broken instead of wrong, or if the right one is not quite what the source says.
4. Add a line to `ABOUT` in `tests/mistake-pictures.test.mjs`: which measure the pair is about, what the source allows, and which other measures cannot stay as they are.
5. `npm run sync`, then `node --test tests/mistake-pictures.test.mjs tests/find-the-mistake.test.mjs`.
6. Ask an instructor to read it.

If a lesson's pose changes, `node scripts/render-mistake-pictures.mjs --check` names the pairs that have to be drawn again.
