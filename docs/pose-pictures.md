# Pictures of the poses

Every pose of the 23 lessons has a small picture: 748 WebP files of 320 × 400 pixels in `assets/poses/<lesson>/<pose>.webp`, about 3 MB together. The text versions (`companions/`) show them beside the words, and print them as a chart. `scripts/build-pose-pictures.mjs` draws them with the lesson’s own figure, light and poses. Nothing is posed or painted by hand.

## After a change to a pose or the figure

1. `npm run sync`, or only `node scripts/build-pose-pictures.mjs`. It draws the pictures that are missing or out of date (`--all` draws every one, which takes about half a minute) and says which.
2. Look at every new picture, at full size and at 96 px, the size on a phone. Can you tell the move? Are both hands and both feet there?
3. If a move cannot be seen, give the pose another side in `OWN_SIDE` in the script, and draw again.

`node scripts/build-pose-pictures.mjs --check` needs no browser. It is part of `npm run check`, and names each picture that is out of date. For each picture `layout/pose-pictures.json` holds a hash of what it was made from (the pose, the side, the look, the files that draw the figure, the character), a hash of the file, and the edges of the figure in it. Comments in the drawing code do not count; any other change to that code makes all 748 out of date.

## Without Chrome

Drawing needs Chrome and Node 22 or later. If one of them is missing, `npm run sync` does everything else, leaves the pictures alone and says how many wait. `npm run check` then fails and names them. Do not edit `layout/pose-pictures.json` to make it pass: the page would show an old pose next to new words. Ask someone who has Chrome to run the script on the same branch, and to commit `assets/poses/` together with `layout/pose-pictures.json`.

## The side

The camera turns with the performer. Seen from one fixed place, about half of the poses of a form show only a back, and a punch towards the viewer hides itself. So left and right in a picture say nothing about the way over the floor. The arrow says that: it is the way the stance faces, with ↑ for the way faced at the start. In most side kicks the hips are turned away from it, and the arrow is the way the kick goes; the note above the poses names those poses. It is the arrow of the lesson’s list of poses, and the same direction as on the floor pattern. The tests compare all three.

The side of most poses comes from “Which move is this?” (`data/move-quiz.json`), where each was chosen so that the move can be recognized. For that reason the pictures are built after the quiz. Poses that the quiz does not ask about follow the same rules. The first and the last pose are seen almost from the front.

All pictures have one scale, and the camera has no perspective. A low stance is lower in the picture too.

## On the page

- The words beside a picture say what it shows, so its `alt` is empty and a screen reader passes over it.
- Pictures load when the reader comes near them. Their room is kept free, so nothing moves.
- The arrow stands below the picture. In a corner of it, it covered a foot in many poses.
- “Test yourself” hides the picture with the words. “Picture” shows the next pose without its words, as a hint. With “Only the names” the pictures stay.

## On paper

“With pictures” prints a chart with six poses in a row; every form fits on one or two sheets of A4 or Letter. Each pose has the number of its movement, which stands first and bold, its name, arrow, turn and kihap. A movement with more than one picture says in a word which one it is: “8 (kick)”, “4 (punch 1 of 2)” (`js/lib/place-words.js`). The number of the pose is not shown anywhere: it is only in addresses (`?pose=9`) and data. The turn is needed: a full turn ends with the same picture and the same arrow. The first pose of each row names the form, because Safari cannot repeat a head on the second sheet. The pictures lose a strip of 8 pixels above and below on paper; a test checks that no figure reaches into it. “Words only” prints the text with the floor pattern. Its letters grow with the letter size a reader has set in the browser; the two charts have fixed sizes.

“Large print, with pictures” is the chart for a reader who holds the sheet at arm’s length: pictures 45 mm high, three in a row, at most three rows on a sheet. Names and turns have 18 points, the size that the American Council of the Blind gives for the text of large print (https://www.acb.org/large-print-guidelines, read in December 2026); “Part”, “Segment” and the notes have 14. The sheet does not follow that guideline in everything: it has three columns and the typeface of the site. Between two columns stand 6.5 mm. The arrow stands at the edge of its own picture, and the kihap, “Part” and “Segment” below it with the other words, so that nothing can be read as part of the next pose. A form takes 3 to 6 sheets. The first sheet also has the head of the page, so it gets one row less, but only where the form then needs no sheet more. With the note about ATA’s names it always gets one row less. A link that ends in `#large` opens the page with this choice made. The script (`js/lib/print-chart.js`) shares out the rows, so that no sheet has a single one, and writes the form and “Sheet 2 of 5” at the head of each sheet. No browser can count its own sheets for a page, and Safari repeats no head. In the chart with six in a row the same script moves one row to the second sheet for forms of 31 to 36 poses, where the last row would stand alone. The rows also say how wide they are, because Safari enlarges a print by 7 % as long as nothing on the page is wider than the paper.

“Names only” is a list to learn by heart or to test somebody with: the number of each movement, its English name and its Korean one, in Hangul and in our letters. ATA’s forms have ATA’s own English names and no Korean column, because we have no source for one. Where another form lacks a Korean name or its Korean letters, the line above the list says why (`gapsNote` in `scripts/build-companions.mjs`). The page prints the same list as always and only hides the rest, so no name is written twice. The script takes the largest letters, from 16 down to 10 points, with which the whole form stands on one sheet of Letter and of A4. Of the forms today only Yul-Gok does not fit in letters of 10 points, so it takes two sheets, and the second begins where a part of the form begins. A link that ends in `#names` opens the page with this choice made. No picture is waited for. The widths are estimates: after a change to a long name or to the font, print Koryo, Taebaek, Sipjin and Yul-Gok and look.

The Print button first loads the pictures that are not there yet, and waits for them for at most 8 seconds. A picture that failed is asked for again at each press. The browser’s own print command cannot wait. If pictures are still missing then, the words are printed, with a line that says how to get the chart. No picture may be asked for at that moment: Safari’s engine then printed empty boxes or blank sheets. One or two pictures that cannot be loaded leave an empty place in the chart; if more than a tenth fail, the words are printed. Without JavaScript the chart is printed.

After a change to `css/companion.css`, print a short and a long form (Taegeuk 1 and Koryo) and one of 25 poses (Songahm 2, which just fits on one sheet) in all four ways to a file on both paper sizes, and look at every page. In large print the fullest sheet of all forms is 249 mm high; Letter has room for 259.

**The test sheet.** With “Test yourself” on, the page prints a sheet to fill in: a line for name and date, then the number of every pose and an empty line. Every form fits on one sheet of A4 or Letter. Up to 25 poses stand below each other, more in two columns that are read down (`testSheet` in `js/lib/test-yourself.js`). A line is 10 mm high where there is room and never less than 7 mm. The two columns are a grid, because Safari prints the `columns` of a text below each other. With “Only the names” hidden the instruction is printed too; at most 20 poses then stand on a sheet, and the script shares them out so that no sheet has only a few. Letters that a reader has enlarged in the browser (from 19 px) stay large on this sheet. Then all poses stand in one column, and a long form takes 2 or 3 sheets, with the instructions up to 5.
