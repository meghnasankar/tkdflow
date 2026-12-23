# Videos of a person performing each form

Every lesson with a suitable video has one line below its player: "See a person perform it: …". The page `/videos.html` has the same videos in a list, "Whole forms, performed by a person". Both are written from one file, `data/form-videos.json`. The site only links to YouTube. It shows no player and no picture from there in a lesson, so a lesson asks no other host for anything.

## When a video is gone

YouTube videos can be deleted or made private. No test can see that. Look at the 20 links on `/videos.html` now and then, for example once in three months. A link is bad when YouTube says that the video is unavailable or private, asks for a sign-in, or does not begin at the form.

1. Look for another video on the channel of the organization itself: the Kukkiwon or World Taekwondo for the WT forms, an ITF for the ITF patterns, ATA Martial Arts for Songahm. No videos of single schools and no copies.
2. Watch the whole form next to the lesson. See below what to look at.
3. Change the entry of the form in `data/form-videos.json`:
   - `url`: only `https://www.youtube.com/watch?v=` and the 11 characters. Leave out everything from the first `&` on.
   - `start`: the time at which the performer stands ready, for example `"1:16"`.
   - `length`: how long the form takes from there to the end, not the length of the video.
   - `video`: the length of the whole video.
   - `by`, `channel`, `title`, `published`: who performs, and what YouTube says.
   - `watch`: one short sentence on what to watch for. Leave it out if you are not sure that this video shows it.
   - `differs`: each place where the performer does something other than the lesson, with the time.
4. If there is no good video, replace the whole entry by `{ "none": "why there is none" }`. The line in the lesson goes away by itself, and the list names the form.
5. Change `checked` to today's date if you looked at all of them.
6. Run `npm run sync`, then `node --test tests/form-videos.test.mjs`. The test says so if another channel is used: the notes in `scripts/form-videos.mjs` name the channels, so change them too.

## What to look at in a video

- Is it this form, and all of it, without a stop and at real speed? The videos on ITF HQ show single parts first and the whole pattern after them.
- The first two moves: which way does the performer turn, and with which hand?
- Every kick: which leg, how high, and in the right order? How high the kicks go was not compared for every form: `compared` in the data file says for which.
- The last move, and the way back to the ready position.

If performer and lesson differ, write it in `differs`. Do not change the lesson because of a video: the lessons follow the written sources that they name. Ask an instructor.
