# Basic techniques (`techniques/*.html`)

One page shows one technique: the figure repeats the move, and the text says how to do it. `scripts/build-basics.mjs` makes the pages, their entries in `layout/pages.json` and the overview in `techniques.html` from `layout/basics.json`. It is part of `npm run sync` and `npm run check`.

## The rule

A technique has a page only if the figure does what the official texts say, from the start of the hand or foot over its way to the end. If a text and the figure differ, the page is not made, and the difference is written down below. Do not write the text around the figure, or the other way round.

- `from` names the texts behind a sentence, with their pages: `"kta 41, wtf 16"`. A step that only says which foot steps has `"figure"`.
- What could teach something wrong should have two texts. A mistake is only listed if a text names it.
- `figure` is a pose of a lesson and the side it is seen from, in degrees from the front.
- `care` is the last sentence of the line under the heading. Every kick needs one: what to kick (the air, or your own hand if that is the target), and nobody near.
- `except` are poses that have the name in the lessons but are another movement (an outward strike, a pressing block). `only` is the other way round: the few poses of a group that a page is about (the jump front kick among the front kicks). `also` links the page from another group of the finder too, with a few words on what differs: Songahm 3 has a “jump front kick” of its own.
- `look` is said above the list “Check yourself” instead of the mirror, for a move that can’t be done slowly. The line under the heading then leaves out “slowly” too.

## Add or change a page

1. Look at the pose in the lesson from the front, the side and behind, over the whole movement, and compare it with the texts.
2. Write the entry in `layout/basics.json`. The title is made from the name; the description needs 120 to 155 characters.
3. `node scripts/build-basics.mjs`, then `node scripts/render-basic-stills.mjs` (needs Chrome) for the still picture. Look at the picture.
4. `npm run sync`. Add what the steps say about the figure to `tests/basics.test.mjs`: there the joints are measured.

Do not give a length in “feet”: that reads as 12 inches. Say “as long as two of your own feet”.

If a movement of the lessons is changed, `tests/basics.test.mjs` says which still pictures are old. Then read the page again before you take new pictures: its steps may no longer fit.

## Pages where the texts differ from each other

The figure follows one of the texts. An instructor should know the other one.

| Page | The page and the figure | Another text |
| --- | --- | --- |
| Middle punch | The fist turns all along the way (Korea Taekwondo Association, page 44) | It turns only at the last moment (guidelines, page 23). The page names both |
| Back stance | The figure turns the back foot during the step; the guidelines (page 8) only give the finished stance | The foot is turned before the step (Korea Taekwondo Association, page 39) |
| Low block | The other arm starts in front of the belly (guidelines, page 16) | It starts at the height of the solar plexus (Korea Taekwondo Association, page 41) |
| High block | The fist starts in front of the belt (guidelines, page 17). The page names both | It starts just below the other elbow and a little outside it (Korea Taekwondo Association, page 42) |
| Middle outward block, knifehand block | The hand starts near the other elbow (guidelines, pages 19 and 20). The pages name both | It starts one fist below that elbow, and the block ends straight in front of the shoulder, with the elbow above the front thigh (Korea Taekwondo Association, page 41). The figure's hand ends about a hand's width outside the shoulder; the page says nothing about that |
| Double knifehand block | The helping hand stops at the soft spot below the breastbone (Korea Taekwondo Association, page 42). The page names both | It stops one fist lower (guidelines, page 21). On its way back its palm faces back (Korea Taekwondo Association, page 42); the page says nothing about that |
| Elbow strike | The elbow ends at the height of the jaw (German cards, pages 8 and 13; guidelines, page 30). The page names both | It ends at the height of the shoulder (Danish Taegeuk book, page 79) |
| Horse stance | Two foot lengths between the feet (guidelines, page 6; Korea Taekwondo Association, page 38) | About one and a half shoulder widths (German cards, page 3) |
| Front kick | The standing foot turns out by 45 degrees while the leg goes out (the least the German cards allow, page 4) | 45 to 90 degrees (the same page); it turns, without a number (World Taekwondo Federation, Poomsae Scoring Guidelines, page 33). The page names both |
| Side kick | The standing foot turns by 140 degrees | 180 degrees (German cards, page 5); its toes point backward, without a number (guidelines, page 35). The page names the first |
| Jump front kick | The first kick is at the height of the trunk or higher, the second one higher (Korea Taekwondo Association, page 53; German cards, page 12) | The first kick is a low one, a feint (Kukkiwon’s Technical Terminology, page 16). The page names both |
| Roundhouse kick | The standing foot turns by 135 degrees, the least that is more backward than sideways | Its toes point backward (guidelines, page 34). The Kukkiwon’s own demonstration turns it by about 90 to 100 degrees |

The middle punch shows the second of two punches (Taegeuk 3, pose 5), without a step. In the poses with a step the other arm is stretched out toward the target first, as both texts want it. Taegeuk 3 (13, 15) and Taegeuk 8 (3, 15) are the exception: the front foot only slides on after a block, and the arm that blocked stays bent. In Taegeuk 3 it costs points when it is stretched out (Korea Taekwondo Association, page 46).

## Left out, because the figure and a text differ

| Technique | What the text says | What the figure does |
| --- | --- | --- |
| Assisted block | No text was found that gives its steps | |

The jump front kick stood in this table until December 2026: the first foot came down flat between the two kicks. Now she jumps while it is still up (`js/animation/leap.js`; `tests/jumps.test.mjs` measures the flight and the landing). What no text says is which foot lands first and how; the page tells it as something the figure does. An instructor should look at it.

The high punch follows the texts now (the elbow brushes the side; Korea Taekwondo Association, page 44, German cards, page 4) and could have a page. `tests/arm-ways.test.mjs` measures the ways of the hands in all WT lessons.

## The links in the lessons

Below the instruction of a pose, a lesson links to its technique and its stance. `explains` in `scripts/form-news.mjs` finds them in the data, the same way as the links of "New in this form":

- A WT pose links to a page of this folder if the pose has the technique and is not in its `except`; otherwise to the word in the word list.
- An ITF pose links only to ITF words. These pages show the WT way. The word is found in the ITF's name of the pose: the longest one with the same end whose other parts stand there in the same order ("Gunnun So Ap Palkup Bandae Taerigi" is an "Ap Palkup Taerigi"). "Taerigi" (strike) and "Tulgi" (thrust) alone say too little, so nothing links to them.
- The link reads "meaning" if the word list explains the word, and "ITF name" if it only gives the name.
- Koryo's "Grasp chamber" has no link: the hands are still at the punch there, and the small hinge comes with the side kick.
- An ATA pose has no link: there is no page and no word for it yet.

A new page needs nothing more than `npm run sync`: the poses then link to it by themselves. `tests/pose-more.test.mjs` checks every link.

## "More about this pose"

`scripts/pose-more.mjs` writes this part. It keeps only the sentences of a description that say something the name and the spoken instruction do not. With nothing left, the part is not shown.

`data/pose-notes.json` has our own text for a pose, mostly what the hands do while the voice only names the step. `poses` are the pose numbers of the lesson, `from` the texts behind it with their pages, as in `data/form-judging.json`. An empty text means that the description only repeats what is said. Write only what the figure does too.

The word "chamber" is explained on every pose where the voice says it.
