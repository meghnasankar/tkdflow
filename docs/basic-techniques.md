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
- `later: true` is for a technique that no beginner needs (first in Taegeuk 5 or later). It stands under "For the later forms" in the overview, in the order of the forms, and its page says when it comes. The form is worked out from the lessons; the dan of each black-belt form is in `scripts/build-basics.mjs`. If an earlier form has a variant with a name of its own (the low opening block of Taegeuk 6), `when` says so instead, on the page and on its card.
- `called` is the name in headings, lists and the title where another organization has something else of that name: “Walking stance (WT)”. `elsewhere` is then the sentence under the heading that says so, with its source, and a `link` if the lessons have the other one. `name` stays the plain name: the search, the glossary and “Call the moves” use it.
- `find` are other names people type. A name that begins with the name of a form ("Keumgang makki") works in the search, but the technique finder reads it as "in Keumgang".

## Add or change a page

1. Look at the pose in the lesson from the front, the side and behind, over the whole movement, and compare it with the texts.
2. Write the entry in `layout/basics.json`. The title is made from the name; the description needs 120 to 155 characters.
3. `node scripts/build-basics.mjs`, then `node scripts/render-basic-stills.mjs` (needs Chrome) for the still picture. Look at the picture.
4. `npm run sync`. Add what the steps say about the figure to `tests/basics.test.mjs`: there the joints are measured.

Do not give a length in “feet”: that reads as 12 inches. Say “as long as two of your own feet”.

A mistake on these pages can have two pictures beside it, “Not like this” and “Right”. They come from “Find the mistake”: [how to make a pair](find-the-mistake.md). If the words of such a mistake change here, change `mistake` in `layout/mistakes.json` too; the build says so.

If a movement of the lessons is changed, `tests/basics.test.mjs` says which still pictures are old. Then read the page again before you take new pictures: its steps may no longer fit.

## Kicks that no lesson has

The back kick and the axe kick are kicks for sparring. No form in the lessons has them, so their figure has a movement of its own: `js/animation/sparring-kicks.js`.

- In `layout/basics.json` their `figure` is `{ "move": "back-kick" }`, without a form and a pose. `where` says what the kick is used for, with links; it takes the place of the list of forms, and the page adds that no lesson has the kick. If a lesson brings it one day, a test says so.
- They stand under "Kicks for sparring" in the overview. "Call the moves" offers them among the other WT moves that can be added (`extra` in `data/drill.json`), never in a ready set.
- The Kukkiwon's Technical Terminology says in a few lines what each kick is. The steps come from teaching pages, and the page says that no organization has checked them. What could hurt somebody has two texts.
- `hipLean` tips the hips of the figure forward or back (`js/animation/avatar-core.js`). Only these two kicks use it. Without it a leg that is stretched straight back does not come out of the hip.
- Our own numbers, because no text gives one: the trunk leans by 50 degrees in the back kick, the heel stops at the height of the belt, the standing knee stays bent by about 15 degrees in both kicks, and the foot of the axe kick goes as high as the face.
- `tests/sparring-kicks.test.mjs` measures them: the standing foot, the balance, the knees, ankles and neck, and what the steps say. After a change, look at every kick from three sides, moment by moment, before new still pictures are taken.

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
| Back kick | She looks over the shoulder during the whole kick (Taekwondobase; Taekwondo Preschool) | Look first, and do not turn the neck while kicking (Thomas Kurz). The page names both |
| Back kick, the kicking foot | The toes point down and a little out | Straight down at best, often about 45 degrees (Michel Pougin, page 3) |
| Axe kick | The knee is folded first (Technical Terminology, page 20) | The leg goes up straight (TKDTutor). The page names both |
| High punch | The fist turns all along the way (Korea Taekwondo Association, page 44) | It turns only at the last moment (guidelines, page 24). The page names both |
| Palm strike | The fingertips are tilted about halfway (45 degrees: Korea Taekwondo Association, page 57) | 30 to 45 degrees (German cards, page 16) |
| Double uppercut | The fists start with the backs of the hands up (Korea Taekwondo Association, page 51); the elbows end at about 105 degrees | They start with the palm sides up, and the elbows end at about 120 degrees (guidelines, page 26). The page names both starts, and says "a little wider than a right angle" for the elbows |
| Pulling uppercut | About 8 seconds (Korea Taekwondo Association, page 53) | 5 to 8 seconds, 8 recommended (German cards, page 12). The page names both |
| Diamond block | About 10 seconds in the lesson of Keumgang. The page says about 8 (Korea Taekwondo Association, page 57) | 5 to 8 seconds, 8 recommended (German cards, page 16); about 10 (Danish poomse book, page 42 of the file). The page names all three |
| Cross stance | The page describes the front cross stance in a part of its own, because the figure shows the rear one | The front foot of the front cross stance: 45 degrees (Korea Taekwondo Association, page 40) or about 30 (German cards, page 3). The guidelines (page 12) give about 30 degrees for the back foot. The page gives no number |
| Cross stance, the front one | In the lessons (Koryo, Pyongwon, Sipjin) the figure ends with the front foot flat and the back foot on its ball | The front foot is on its ball (guidelines, page 12). The page says that the two differ |
| Scissor block | The fist of the outward block starts about one fist below the other elbow, palm side up (Korea Taekwondo Association, pages 41 and 51) | It starts near that elbow (guidelines, page 19) |
| Scissor block, the way | The fist of the outward block goes straight up to the shoulder. The page says nothing about that | A single outward block passes as high as the upper lip (Korea Taekwondo Association, page 41). No text was found that says whether this one does too |

The middle punch shows the second of two punches (Taegeuk 3, pose 5), without a step. In the poses with a step the other arm is stretched out toward the target first, as both texts want it. Taegeuk 3 (13, 15) and Taegeuk 8 (3, 15) are the exception: the front foot only slides on after a block, and the arm that blocked stays bent. In Taegeuk 3 it costs points when it is stretched out (Korea Taekwondo Association, page 46).

## Left out, because the figure and a text differ

The hook kick has no page yet: nobody has drawn it.

| Technique | What the text says | What the figure does |
| --- | --- | --- |
| Assisted block | No text was found that gives its steps | |
| Arc hand strike (Koryo) | The thumb is spread wide, so that thumb and first finger make a curve (Technical Terminology, page 69). A hand in the shape of a palm strike costs points (Korea Taekwondo Association, page 55) | The thumb stands close beside the bent fingers, and the palm faces the front: the shape of a palm strike. The way from the hip to the height of the neck fits |
| Hammerfist (Taegeuk 5) | The fist goes past the armpit, inside the pulling arm, up past the other side of the face and over the head (Korea Taekwondo Association, page 48) | The fist goes across at the height of the forehead and never comes near the armpit |
| Swallow strike (Taegeuk 4) | The blocking hand must not start inside the opposite hip (Korea Taekwondo Association, page 42), and the trunk turns by 45 degrees (German cards, page 7). No text gives the way as a whole | The hand starts at the opposite hip bone, and the trunk turns by 30 degrees |
| Mountain block (Keumgang) | The stamping foot is lifted at least to the height of the other knee (Korea Taekwondo Association, page 58; German cards, page 17). The elbows are at their final height from the turning point on (German cards, page 17) | The sole is lifted to about 34 centimeters and the knee is at about 45. The elbows rise until the end |
| Side punch (Taegeuk 7, Sipjin) | The other arm is stretched out toward the target first (guidelines, page 25) | In Taegeuk 7 it stays bent. In Sipjin the open hand belongs to that form only (Korea Taekwondo Association, page 62) |
| Single knifehand low block | The texts found give only parts of the way (Technical Terminology, page 50; Korea Taekwondo Association, page 56) | |
| Large hinge, small hinge | The texts found give only the end (Korea Taekwondo Association, page 58; German cards, page 17; Technical Terminology, page 66) | |

The jump front kick stood in this table until December 2026: the first foot came down flat between the two kicks. Now she jumps while it is still up (`js/animation/leap.js`; `tests/jumps.test.mjs` measures the flight and the landing). What no text says is which foot lands first and how; the page tells it as something the figure does. An instructor should look at it.

`tests/arm-ways.test.mjs` measures the ways of the hands in all WT lessons.

## The links in the lessons

Below the instruction of a pose, a lesson links to its technique and its stance. `explains` in `scripts/form-news.mjs` finds them in the data, the same way as the links of "New in this form":

- A WT pose links to a page of this folder if the pose has the technique and is not in its `except`; otherwise to the word in the word list.
- An ITF pose links only to ITF words. These pages show the WT way. The word is found in the ITF's name of the pose: the longest one with the same end whose other parts stand there in the same order ("Gunnun So Ap Palkup Bandae Taerigi" is an "Ap Palkup Taerigi"). "Taerigi" (strike) and "Tulgi" (thrust) alone say too little, so nothing links to them.
- The link reads "meaning" if the word list explains the word, and "ITF name" if it only gives the name.
- Koryo's "Grasp chamber" has no link for the hands: they are still at the punch there, and the small hinge comes with the side kick. Its cross stance has one.
- An ATA pose has no link: there is no page and no word for it yet.

A new page needs nothing more than `npm run sync`: the poses then link to it by themselves. A word in the word list can belong to more than one page (Batangson, Seogi) and then leads to all of them. `tests/pose-more.test.mjs` checks every link.

## "More about this pose"

`scripts/pose-more.mjs` writes this part. It keeps only the sentences of a description that say something the name and the spoken instruction do not. With nothing left, the part is not shown.

`data/pose-notes.json` has our own text for a pose, mostly what the hands do while the voice only names the step. `poses` are the pose numbers of the lesson, `from` the texts behind it with their pages, as in `data/form-judging.json`. An empty text means that the description only repeats what is said. Write only what the figure does too.

The word "chamber" is explained on every pose where the voice says it.

## Ways from a page to practice

Each page links to “Call the moves” with only this move (`/drill.html?only=front-kick`; for a form of another style `?set=form&form=dan-gun&only=rising-block`) and, where it has pairs, to “Find the mistake” with only these (`/find-the-mistake.html?move=front-kick`). The cross stance and the crane stance have no first link: the drill does not call them. In “Find a technique” an opened entry has the same links. `tests/technique-kinds.test.mjs` follows every one of them.
