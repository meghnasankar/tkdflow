# Basic techniques (`techniques/*.html`)

One page shows one technique: the figure repeats the move, and the text says how to do it. `scripts/build-basics.mjs` makes the pages, their entries in `layout/pages.json` and the overview in `techniques.html` from `layout/basics.json`. It is part of `npm run sync` and `npm run check`.

## The rule

A technique has a page only if the figure does what the official texts say, from the start of the hand or foot over its way to the end. If a text and the figure differ, the page is not made, and the difference is written down below. Do not write the text around the figure, or the other way round.

- `from` names the texts behind a sentence, with their pages: `"kta 41, wtf 16"`. A step that only says which foot steps has `"figure"`.
- What could teach something wrong should have two texts. A mistake is only listed if a text names it.
- `figure` is a pose of a lesson and the side it is seen from, in degrees from the front.
- `care` is the last sentence of the line under the heading. Every kick needs one: what to kick (the air, or your own hand if that is the target), and nobody near.
- `except` are poses that have the name in the lessons but are another movement (an outward strike, a pressing block).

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
| Horse stance | Two foot lengths between the feet (guidelines, page 6; Korea Taekwondo Association, page 38) | About one and a half shoulder widths (German cards, page 3) |
| Front kick | The standing foot turns out by 45 degrees while the leg goes out (the least the German cards allow, page 4) | 45 to 90 degrees (the same page); it turns, without a number (World Taekwondo Federation, Poomsae Scoring Guidelines, page 33). The page names both |
| Side kick | The standing foot turns by 140 degrees | 180 degrees (German cards, page 5); its toes point backward, without a number (guidelines, page 35). The page names the first |
| Roundhouse kick | The standing foot turns by 135 degrees, the least that is more backward than sideways | Its toes point backward (guidelines, page 34). The Kukkiwon’s own demonstration turns it by about 90 to 100 degrees |

The middle punch shows the second of two punches (Taegeuk 3, pose 5), without a step. In the poses with a step the pulling arm is bent at about 110 degrees; both texts want it out toward the target first.

## Left out, because the figure and a text differ

| Technique | What the text says | What the figure does |
| --- | --- | --- |
| High block | The hand stays within one fist of the body on its way up (Korea Taekwondo Association, Competition Rules 2026, page 42) | The wrist is about three fists in front of the body |
| Middle outward block, knifehand block, double knifehand block | The hand passes in a slight curve at the height of the upper lip (pages 41 and 42) | The hand goes straight and stays about 20 cm lower |
| Backfist to the front | The striking arm passes on the inside of the other arm (pages 44 and 47) | It passes about 17 cm outside |
| High punch | The elbow brushes the side of the body (page 44) | It moves about 10 cm outward |
| Jump front kick (Taegeuk 8, poses 4 and 5, and pose 28 after the front kick of pose 27) | The second kick follows before the first foot touches the floor (Korea Taekwondo Association, pages 53 and 54; the Kukkiwon’s Technical Terminology, page 16, has both kicks in one jump, the first one low). In poses 4 and 5 the first kick is at the height of the trunk or higher, the second at the height of the face, and the landing is about one step forward (page 53). The heights are also in the German cards (pages 12 and 13) | The first foot comes down flat between the two kicks and stands. Only then the figure hops and the second leg stretches. An instructor should look at it |
| Elbow strike | The elbow ends at the height of the jaw (German cards, pages 8 and 13) | It ends about 9 cm below the chin |
| Spearhand thrust | The pressing hand and the thrust move together (page 44) | The hand presses first |
| Assisted block | No text was found that gives its steps | |
