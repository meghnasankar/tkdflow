/* What the search page (search.html) looks through: data/search-index.json, made from what the site already has. Nothing is written for it
   except the few words in ALSO_ASKED below.
     node scripts/build-search-index.mjs           write the file
     node scripts/build-search-index.mjs --check   fail if it is stale
   It reads the finished pages, so it runs after the other generators (npm run sync).

   The file has
     forms       data/forms.json, without what only a card shows; `line` is what its line on the floor is, `news` what comes for the first time in it,
                 each with its pose; `parts` is the first movement of each part; and the places of the kihap: [movement, name]
     techniques  the groups of the technique finder: [name, number of poses, ids of the lessons]; then what ATA's form sheets call some of them, with
                 our word as a fourth part
     stances     the stances of the poses, by the lessons' own words: [name, ids of the lessons]; then what ATA's sheets call one of them,
                 with our word as a third part
     words       the glossary: { id, term, hangul, english, org, itf, names }; org is “ITF” or “WT” for a word that only
                   one style has, itf is ITF's spelling of a word of both, alias another name for it, and names are other spellings and the lessons' own names
     pages       { url, title, parts, place, organization }; `place` has the names of a page with the events of one place or organization: it is
                 an answer only for a search that names it (js/lib/site-search.js adds “tournaments”, “calendar” and such to each name). `organization` is true for one of an organization. A part is a heading with the text under it: { at, above, title, also, text }. `at` is the id its
                 link leads to, `above` the heading above one that has no id, `also` what else people type for it, and `text` has one line for
                 each paragraph, so that the search page can show the sentence that was found
     guides      the discussion guides, and the resources of the Community page that are no page of their own: { url, title, text }
   The events are not in it: they change every week, and the search page reads data/competitions.json itself when it needs them. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildTechniqueIndex, groupKey } from './build-technique-index.mjs';
import { floorLine } from './form-notes.mjs';
import { newIn } from './form-news.mjs';
import { pageFile, placeNames } from './build-event-pages.mjs';
import { askedFor } from './form-videos.mjs';
import { withArticle } from '../js/lib/move-quiz.js';
import { STANCES, STANCE_NAMES } from '../js/lib/technique-names.js';
import { SOURCES } from '../js/lib/site-search.js';
import { PART_STARTS } from '../js/lib/form-parts.js';

const ROOT = new URL('..', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
const json = (f) => JSON.parse(read(f));
export const FILE = 'data/search-index.json';

/** Pages that are no answer: the start page and the list of all practice pages only lead to the others, and the lessons and their text versions are found as forms. */
const LEFT_OUT = ['index.html', 'practice.html', '404.html', 'forum.html', 'search.html'];

/** The one part of that list that is an answer itself. */
const PRACTICE_NOW = { url: '/practice.html#pr-today', title: 'Practice now: 5, 10, 20 or 30 minutes', parts: [{ at: '', title: '',
  also: ['practice now', 'practice', 'practice today', 'short practice', 'quick practice', 'what should i practice today', 'what to practice today', 'what should i do today', 'training', 'workout', 'home workout', 'train at home',
    ...['5', 'five', '10', 'ten', '15', 'fifteen', '20', 'twenty', '30', 'thirty'].flatMap((n) => [`${n} minutes`, `${n} minute practice`]), 'half an hour', 'no time', 'i am bored', 'without kicks', 'practice without kicks', 'no kicks'],
  text: 'Choose 5, 10, 20 or 30 minutes, and get your steps, one after the other: warm up, your form or your first moves, and cool down.' }] };

/** Lists of the lessons: every form's name stands there, and the answer is the lesson itself. Only what comes before the list counts. */
const LISTS = ['companions.html'];

/** Pages that put short answers together, each with a fold and a table below it: only the first line under a heading counts. */
const FIRST_LINES = ['coming-back.html'];

/** The pages with the events of one place: its name, and how people ask for it. The events themselves are searched in the list. */
const places = new Map(json('layout/event-places.json').places.map((place) => [pageFile(place), { names: placeNames(place), organization: place.kind === 'organization' || undefined }]));

/** The pages of one technique, and what people type for it (layout/basics.json). */
const basics = new Map(json('layout/basics.json').techniques.map((t) => [`techniques/${t.slug}.html`, [`how to do ${withArticle(t.name.toLowerCase())}`, t.name.toLowerCase(), t.roman, t.roman.replaceAll('-', ' '), t.hangul, ...t.find]]));

/** Parts that are no answer: their words are only the frame of what a script shows there, or a list of videos with the name of an organization above
 *  it. Who asks “what is ITF” wants the page that explains it. */
const NO_TEXT = ['techniques.html#tf-results-title', 'referee.html#rf-evidence-title', 'competitions.html#by-place', 'techniques.html#tb-title', 'warm-up.html#wu-sources', ...['wt', 'itf', 'ata'].map((style) => `videos.html#whole-forms-${style}`),
  // The list of poses and the list of texts of every technique's page: the finder has the poses, and the texts are nearly the same ones each time.
  ...[...basics.keys()].flatMap((file) => [`${file}#bt-where-title`, `${file}#bt-sources-title`])];

/** “What comes after yellow belt”, for each color. */
const askedNext = (color) => [`what comes after ${color} belt`, `after ${color} belt`, `belt after ${color}`, `next belt after ${color}`];

/** What people type for a page or a part of one that does not say it in these words. The key is the address without the first slash; an address that is
 *  gone stops the build. A word that stands only in the description of layout/pages.json belongs here too: that text is written for search engines. */
const ALSO_ASKED = {
  'start-here.html': ['beginner', 'get started', 'getting started', 'new student', 'parents', 'for parents', 'for kids', 'help', 'finding your form'],
  'start-here.html#sh-styles': ['difference between WT and ITF', 'difference between WT ITF ATA', 'kinds of taekwondo', 'which style is right for me', 'styles of taekwondo'],
  'start-here.html#sh-form': ['what is a form', 'what is a poomsae', 'what is poomsae', 'what is a pattern', 'what is a tul', 'what are forms', 'what is a hyung'],
  'start-here.html#sh-chamber': ['chamber', 'chambering', 'what is chambering', 'what is a chamber', 'chamber position', 'rechamber'],
  // Who types only the name of an organization wants to know what it is, not the words it uses.
  'start-here.html#sh-style-wt': ['wt', 'kukkiwon', 'world taekwondo'], 'start-here.html#sh-style-itf': ['itf'], 'start-here.html#sh-style-ata': ['ata'],
  'forms.html': ['forms', 'poomsae', 'patterns', 'tul', 'hyung', 'kata', 'all forms', 'catalog', 'forms catalog', 'lessons', 'animations', 'forms by belt', 'forms for my belt', 'next belt', 'search for a form', 'search by style, belt and difficulty'],
  'techniques.html': ['techniques', 'kicks', 'blocks', 'strikes', 'punches', 'moves'],
  'techniques.html#basics': ['how to block', 'step by step', 'basic techniques', 'basics', 'basic moves', 'how to do the basic techniques', 'techniques step by step', 'learn the basics'],
  'techniques/middle-punch.html#bt-fist-title': ['how to make a fist', 'make a fist', 'how to hold a fist', 'where does the thumb go', 'clench a fist'],
  'start-here.html#sh-tools': ['middle of a form', 'part of a form', 'slower', 'slow down', 'speed', 'sound off', 'no sound', 'turn off the voice', 'count out loud', 'from behind', 'see it from the back', 'play it again and again', 'slow motion', 'turn the camera', 'lesson controls', 'full screen', 'big screen', 'study view', 'repeat a part', 'loop', 'part by part', 'one move at a time', 'hands free', 'practice without touching the phone', 'pause between moves', 'pause after each move', 'countdown', 'step by step', 'learn a form in a week'],
  'start-here.html#sh-reading-poses': ['pose', 'poses', 'study pose', 'study poses', 'animation pose', 'what is a pose', 'what is a movement', 'number of the pose'],
  'start-here.html#sh-tv': ['phone to tv', 'cast from android', 'android', 'watch on a big tv', 'television', 'smart tv', 'airplay', 'chromecast', 'google cast', 'cast', 'cast to tv', 'screen mirroring', 'show on tv', 'show on a tv', 'watch on tv', 'connect to tv', 'tv', 'projector', 'beamer', 'show a lesson in class'],
  'glossary.html': ['glossary', 'dictionary', 'korean words', 'korean terms', 'terminology', 'vocabulary', 'itf words', 'itf terminology', 'pronunciation', 'how to say it in korean', 'hear korean words', 'pronounce', 'how to say', 'how to pronounce', 'korean pronunciation', 'korean words pronunciation', 'how to say korean words', 'how to pronounce korean words', 'how to pronounce taekwondo words'],
  'glossary.html#g-tenets': ['tenets', 'tenets of taekwondo', 'five tenets', 'itf tenets'],
  'glossary.html#g-counting': ['hana dul set', 'hana dul', 'hana dul set net', 'one to ten', 'numbers from one to ten', 'korean numbers', 'numbers in korean', 'count to ten', 'count to 10'],
  'move-quiz.html': ['names of the moves', 'name the move', 'which move is this', 'move quiz', 'technique quiz', 'quiz', 'test yourself', 'practice names', 'learn the names of moves', 'game'],
  'next-move.html': ['order of the moves', 'what order', 'what comes next', 'next move', 'order of moves', 'learn the order', 'memorize a form', 'order quiz', 'guess the next move', 'guessing game', 'remember the order', 'game for a class', 'games for kids', 'class game'],
  'drill.html': ['practice without a partner', 'practice alone', 'drill', 'call out moves', 'kicking drill', 'drill at home', 'random moves', 'short practice', 'practice kicks at home', 'just kicks'],
  'find-the-mistake.html': ['spot the mistake', 'mistake quiz', 'beginner mistakes', 'what am i doing wrong', 'game'],
  'form-draw.html': ['random poomsae', 'random form', 'poomsae draw', 'random poomsae generator', 'form generator', 'which form will be drawn', 'which poomsae will be drawn', 'draw lots', 'compulsory poomsae', 'surprise me'],
  'warm-up.html': ['5 minute warm up', 'stretch before practice', 'warm up again', 'stretching', 'stretches', 'warming up', 'cool down', 'exercises before practice', 'warm-up for a class', 'warm-up for kids', 'warm-up for kids class', 'class warm-up'],
  'practice-plan.html': ['homework', 'what should i do today', 'what to practice today', 'no time', 'how long to learn a form', 'how long does it take to learn a form', 'practice plan', 'class plan', 'lesson plan', '8 week plan', 'plan for my class', 'practice schedule', 'training plan', 'study plan', 'weekly plan', 'how to learn a form in two weeks', 'learn a form in two weeks', 'learn a form fast', 'plan for black belt test', 'plan for belt test', 'learn all taegeuk forms', 'learn all eight taegeuk forms', 'how to remember a form', 'forgot my form', 'prepare for a tournament'],
  'words.html': ['practice korean words', 'learn korean words', 'flashcards', 'flash cards', 'word quiz', 'itf words', 'itf terminology', 'itf korean words', 'vocabulary quiz', 'vocabulary test', 'word list', 'korean words pdf'],
  'companions.html': ['blank sheet', 'empty sheet', 'sheet to fill in', 'fill in the blanks', 'fill in', 'write down the moves', 'test sheet', 'large print with words', 'print', 'print a form', 'large print', 'large print forms', 'larger print', 'big print', 'big letters', 'bigger letters', 'large letters', 'large type', 'large font', 'big font', 'companion', 'companions', 'sheet', 'sheets', 'form sheet', 'print a sheet', 'sheet to print', 'printable', 'pdf', 'printable forms', 'print forms', 'forms pdf', 'printable poomsae', 'poomsae pdf', 'patterns pdf', 'text version', 'practice sheet', 'worksheet', 'handout', 'handout for students', 'download', 'chart', 'poomsae chart', 'forms chart', 'pattern chart', 'picture chart', 'wall chart', 'poster', 'poomsae poster', 'test yourself'],
  'school-forms.html': ['my school', 'curriculum', 'for teachers', 'for instructors', 'for coaches', 'send a list to students', 'qr code'],
  'videos.html': ['videos', 'youtube', 'movies', 'video gallery'],
  'videos.html#vg-tokyo-2020': ['olympics', 'olympic taekwondo', 'olympic final', 'olympic sparring video'],
  'videos.html#vg-taegeuk-1': ['Taegeuk 1 move by move video'],
  'videos.html#vg-taegeuk-8': ['Taegeuk 8 jumping kicks video'],
  'videos.html#whole-forms': ['real speed', 'full speed', 'real time', 'form videos', 'poomsae videos', 'pattern videos', 'watch a form', 'watch a person do a form', 'whole form', 'videos of Kukkiwon WT poomsae', 'videos of ITF patterns', ...askedFor(json('data/forms.json'))],
  'history.html': ['what is taekwondo', 'where taekwondo comes from', 'when was taekwondo invented', 'history of taekwondo', 'origin of taekwondo', 'origins of taekwondo', 'when did taekwondo start', 'how old is taekwondo'],
  'history.html#hi-timeline': ['history of ITF', 'history of WT', 'taekwondo timeline'],
  'history.html#hi-founder': ['founder of taekwondo', 'taekwondo founder', 'father of taekwondo', 'who founded taekwondo', 'when was taekwondo founded', 'who invented taekwondo', 'who created taekwondo', 'who started taekwondo', 'founder of ITF', 'ITF founder', 'who founded ITF', 'who founded the ITF', 'General Choi', 'Choi Hong Hi'],
  'history.html#hi-origins': ['kwan', 'kwans', 'five kwans', 'moo duk kwan', 'chung do kwan', 'ji do kwan', 'jidokwan', 'song moo kwan', 'chang moo kwan'],
  'history.html#hi-founded': ['ITF founded', 'when was ITF founded', 'when was WT founded', 'when was Kukkiwon founded', 'wtf', 'world taekwondo federation', 'wtf or wt'],
  'history.html#hi-karate': ['difference between taekwondo and karate', 'taekwondo vs karate', 'taekwondo or karate', 'karate vs taekwondo', 'karate', 'is taekwondo karate'],
  'competitions.html': ['tournaments', 'competitions', 'calendar', 'event calendar', 'tournament near me', 'championships', 'saved events', 'google calendar', 'calendar subscription', 'events by year, country and discipline', 'events by state', 'events by country', 'tournaments by state'],
  'belts.html': ['belt', 'belts', 'belt colors', 'belts in order', 'belt order', 'order of belts', 'belt ranks', 'belt levels', 'belt chart', 'belt colors in order', 'taekwondo belts', 'print belts', 'print the belts', 'belt poster'],
  'belts.html#bo-wt': ['wt belts', 'kukkiwon belts'],
  'belts.html#bo-itf': ['itf belts'],
  'belts.html#bo-ata': ['ata belts', 'songahm belts', ...['orange', 'camo', 'purple', 'brown'].flatMap(askedNext)],
  'belts.html#bo-ata-tigers': ['ata tigers', 'tiger belt'],
  'belts.html#bo-wt-black': ['poom ages', 'dan ages', 'black belt degrees'],
  'belts.html#bo-after': ['next belt', 'which belt is next', 'what form comes next', 'which form comes after'],
  ...Object.fromEntries(['white', 'yellow', 'green', 'blue', 'red'].map((color) => [`belts.html#bo-after-${color}`, askedNext(color)])),
  'belts.html#bo-stripe': ['belt stripe', 'stripe on a belt', 'belt tag', 'belt tip', 'yellow belt with green stripe', 'yellow belt green stripe'],
  'belts.html#bo-red': ['red belt or black belt', 'which belt is higher', 'highest belt', 'red and black belt', 'red black belt'],
  'belts.html#bo-camo': ['camo belt', 'camouflage belt'],
  'belts.html#bo-purple': ['purple belt', 'brown belt', 'orange belt'],
  'belts.html#bo-time': ['how long does it take to get a black belt', 'how long to black belt', 'how many years to black belt'],
  'belts.html#bo-between': ['how long between belts', 'time between belts', 'how long between belt tests', 'how often are belt tests', 'how often is a belt test', 'how long until next belt', 'how long until yellow belt', 'how long to get a yellow belt', 'how long does it take to get a yellow belt', 'how long to yellow belt', 'how long until green belt', 'how long until orange belt', 'months between belts'],
  'belts.html#bo-change': ['change schools', 'keep my belt', 'switch from itf to wt', 'new school belt', 'old belt', 'old black belt', 'black belt certificate', 'does my old belt count'],
  'belt-test.html': ['nervous before a test', 'nervous before a belt test', 'nervous before the belt test', 'my child is nervous before the belt test', 'belt test', 'yellow belt test', 'orange belt test', 'green belt test', 'blue belt test', 'red belt test', 'color belt test', 'belt exam', 'grading', 'promotion test', 'test for the next belt', 'what to know for a belt test', 'how to prepare for a belt test'],
  'theory.html': ['theory quiz', 'exam questions', 'theory test', 'theory questions', 'itf theory', 'belt test questions', 'grading questions', 'belt test theory', 'grading theory', 'printable questions', 'question sheet', 'questions with answers', 'all theory questions', 'theory answers'],
  'belt-test.html#bt-styles': ['black belt test', 'poom test', 'dan test'],
  'belt-test.html#bt-wt': ['first dan requirements', '1st dan requirements', 'black belt requirements', 'requirements for black belt', 'forms for the black belt test', 'kukkiwon test'],
  'belt-test.html#bt-itf-theory': ['itf theory', 'theory test', 'tenets', 'student oath', 'oath', 'taekwondo oath'],
  'belt-test.html#bt-itf-colors': ['what belt colors mean', 'meaning of belt colors', 'belt color meaning', 'color belt meaning', 'belt meaning', 'what belts mean', 'belt colors meaning', 'what color belts mean', ...['white', 'yellow', 'green', 'blue', 'red', 'black'].map((color) => `${color} belt meaning`)],
  'belt-test.html#bt-parents-again': ['fail a belt test', 'failed belt test'],
  'belt-test.html#bt-parents-see': ['take photos', 'take pictures', 'film', 'filming', 'can parents watch a belt test'],
  'belt-test.html#bt-parents-help': ['how to help at home', 'help my child practice', 'help my child', 'how can I help my child', 'help my kid practice', 'help child with taekwondo'],
  'belt-test.html#bt-parents-often': ['how often should I practice', 'how often to practice', 'how long should I practice', 'how much should I practice', 'how many times a week', 'practice every day', 'practice schedule', 'practice at home', 'practicing at home', 'taekwondo at home', 'home practice'],
  'belt-test.html#bt-parents-what': ['white belt practice', 'what to practice', 'what should I practice', 'beginner practice', 'practice at home', 'practicing at home', 'home practice'],
  'first-class.html': ['start taekwondo', 'how to start taekwondo', 'how do i start taekwondo', 'starting taekwondo', 'begin taekwondo', 'join a class', 'first class', 'first lesson', 'first day', 'trial class', 'beginner class', 'what to expect in taekwondo class'],
  'first-class.html#fc-late': ['my knee hurts', 'too old', 'senior', 'seniors', 'bad knees', 'am i too old', 'am i too old to start', 'too late to start', 'what age', 'adult beginner', 'taekwondo for adults', 'martial arts for adults'],
  'first-class.html#fc-find': ['find a school', 'find a club', 'taekwondo near me'],
  'first-class.html#fc-school': ['how to choose a taekwondo school', 'choose a dojang', 'best taekwondo school', 'is my school legit', 'mcdojo', 'questions to ask a taekwondo school'],
  'first-class.html#fc-certificate': ['is my black belt real', 'verify a black belt', 'check a kukkiwon certificate', 'fake black belt'],
  'first-class.html#fc-children': ['child safety', 'safesport', 'background check', 'can parents watch'],
  'first-class.html#fc-size': ['what age can kids start', 'what age can a child start', 'how old do you have to be to start taekwondo', 'minimum age'],
  'first-class.html#fc-cost': ['taekwondo cost', 'how much is a belt test', 'how much is a belt', 'how much is a uniform', 'how much does taekwondo cost', 'monthly fee', 'price of classes'],
  'first-class.html#fc-contract': ['taekwondo contract', 'cancel a contract', 'cancel membership'],
  'first-class.html#fc-wear': ['uniform', 'what to wear', 'what to wear to taekwondo', 'taekwondo without a uniform'],
  'first-class.html#fc-uniform': ['put on a dobok', 'how to wear a dobok'],
  'first-class.html#fc-wash': ['how to wash a dobok', 'wash dobok', 'wash uniform', 'wash a uniform', 'wash belt', 'wash my belt', 'wash a taekwondo belt', 'can you wash a belt', 'can you wash a taekwondo belt', 'how to clean a dobok', 'laundry'],
  'first-class.html#fc-call': ['kwanjangnim', 'kwanjang', 'gwanjangnim', 'gwanjang', 'what to call the instructor', 'what do I call my teacher'],
  'first-class.html#fc-women': ['taekwondo for girls', 'taekwondo for women', 'can girls do taekwondo', 'girls', 'women', 'is taekwondo good for girls', 'female', 'ladies'],
  'first-class.html#fc-belt': ['how to tie a taekwondo belt', 'how to tie', 'tie a belt', 'tie my belt', 'tie a black belt', 'belt knot', 'tying a belt'],
  'first-tournament.html': ['tournament guide', 'competition guide', 'how to compete', 'tournament checklist', 'print tournament', 'tournament checklist print', 'print a tournament checklist'],
  'first-tournament.html#ft-parents-ring': ['beside the mat', 'next to the mat', 'beside the ring', 'coach from the side', 'shout from the side', 'cheer', 'coach chair', 'who can sit in the coach chair', 'can i coach my child', 'can parents sit at the ring', 'film', 'filming', 'record a video', 'video review', 'video replay', 'who can ask for a video review', 'protest'],
  'first-tournament.html#ft-levels-local': ['local tournament', 'small tournament', 'local tournament rules', 'in-house tournament'],
  'coming-back.html': ['coming back', 'back after a break', 'back after 20 years', 'starting again', 'start again after years', 'coming back to taekwondo', 'what changed since the 1980s', 'what has changed'],
  'coming-back.html#cb-belt': ['old belt', 'does my old belt count', 'lost certificate'],
  'coming-back.html#cb-forms': ['palgwe', 'old forms'],
  'coming-back.html#cb-sparring': ['old rules', 'old sparring rules'],
  'first-tournament.html#ft-ring': ['in the ring', 'enter the ring', 'what do i say to the judges', 'what happens in the ring', 'what happens when they call me', 'what if i forget my form', 'forget my form', 'forgot my form at a tournament'],
  'first-tournament.html#ft-judged': ['poomsae scoring', 'forms scoring', 'poomsae rules', 'poomsae judging', 'what do judges look for', 'what do judges look at', 'what do examiners look for', 'poomsae deductions', 'deductions',
    'mistakes', 'common mistakes', 'typical mistakes', 'common mistakes in poomsae', 'poomsae mistakes', 'form mistakes', 'how to score higher in poomsae', 'how to improve my poomsae'],
  'first-tournament.html#ft-judged-itf': ['itf scoring', 'itf judging', 'itf pattern scoring', 'how are itf patterns judged', 'tul mistakes'],
  'first-tournament.html#ft-parents-cost': ['cost', 'costs', 'price', 'fees', 'entry fee', 'tournament cost', 'how much does it cost', 'how much does a tournament cost'],
  'first-tournament.html#ft-parents-bring': ['what to bring', 'what to bring to a tournament'],
  'first-tournament.html#ft-parents-safe': ['safe', 'is it safe', 'is taekwondo safe', 'is sparring safe', 'is it safe for kids', 'is it safe for children', 'safe for kids', 'safe for children', 'dangerous', 'is it dangerous', 'is taekwondo dangerous', 'safety', 'hurt', 'injury', 'injuries', 'kicked in the head', 'kick to the head', 'head contact', 'head kick allowed', 'am i allowed to kick to the head'],
  'first-tournament.html#ft-parents-concussion': ['concussion', 'signs of a concussion', 'head injury', 'hit in the head'],
  'first-tournament.html#ft-parents-day': ['how long does a tournament take', 'how long is a tournament', 'weigh in', 'weigh-in', 'tournament schedule'],
  'first-tournament.html#ft-parents-beginner': ['beginner tournament', 'white belt tournament', 'tournament for beginners', 'can a beginner compete', 'can a white belt compete'],
  'first-tournament.html#ft-s2': ['membership'],
  'first-tournament.html#ft-s4': ['packing list', 'what to pack', 'gear', 'equipment', 'uniform'],
  'first-tournament.html#ft-s5': ['competition day', 'tournament day', 'day of the tournament'],
  'first-tournament.html#ft-s4-gear': ['sparring gear', 'cup', 'groin cup', 'athletic cup'],
  'first-tournament.html#ft-match': ['sparring', 'first sparring match', 'my first match'],
  'first-tournament.html#ft-match-olympic-win': ['how long does a match last', 'how long is a match', 'match length', 'length of a match', 'how long is a sparring match', 'how long does a sparring match last', 'how many rounds', 'number of rounds', 'how many minutes', 'who wins', 'who wins a match'],
  'first-tournament.html#ft-match-nervous': ['nervous', 'scared', 'afraid', 'fear', 'anxious', 'scared of sparring', 'afraid of sparring', 'nervous before a match', 'nervous before a tournament', 'my child is scared', 'my child is afraid', 'my child is nervous', 'stop a match'],
  'referee-guide.html': ['referee', 'rules', 'sparring rules', 'judge'],
  'referee-guide.html#rg-scoring': ['score', 'points', 'how to score points in sparring', 'electronic scoring', 'electronic protector', 'electronic protectors', 'electronic hogu', 'sensors', 'pss', 'protector and scoring system', 'how are points counted'],
  'referee-guide.html#rg-winning-best': ['tie', 'tied round', 'tie decided', 'tie broken', 'break a tie', 'win a tie', 'what happens in a tie'],
  'referee-guide.html#rg-winning-total': ['tie', 'tied match', 'golden round', 'tie decided', 'tie broken', 'break a tie', 'win a tie', 'what happens in a tie'],
  'referee-guide.html#rg-commands': ['korean commands', 'referee commands', 'referee calls', 'referee words', 'what does the referee say', 'what does the referee shout', 'what does the referee call'],
  'referee-guide.html#rg-training': ['how to become a referee', 'become a referee', 'become a judge', 'referee course', 'referee certification', 'referee license'],
  'referee.html': ['referee training', 'referee game', 'referee quiz'],
  'scoreboard.html': ['timer', 'round timer', 'interval timer', 'stopwatch', 'clock', 'score', 'scoreboard', 'score keeper'],
  'scoreboard.html#sb-rules': ['how long is a round', 'round length', 'round times', 'how long is a round for kids', 'how long does a match last', 'how long is a match', 'match length', 'how many rounds', 'official rounds'],
  'learning.html': ['saved forms', 'bookmarks', 'favorites', 'my progress', 'new phone', 'other phone', 'tablet', 'transfer', 'move my data', 'backup'],
  'lesson-faq.html': ['faq', 'questions', 'answers'],
  'lesson-help.html': ['ask a question'],
  'community.html': ['forum', 'discussions', 'chat'],
  'auth.html': ['account', 'log in', 'login', 'sign up', 'register', 'join', 'create an account', 'password', 'forgot password', 'reset password'],
  'profile.html': ['account', 'change password', 'change my name', 'log out', 'logout', 'settings'],
  'about.html': ['about', 'about us', 'about TKDflow', 'sources behind TKDflow'],
  'about.html#age-policy': ['ages', 'age limit', 'how old', 'children'],
  'about.html#delete-account': ['delete my account', 'close my account', 'remove my account', 'delete account', 'delete my data'],
  'about.html#privacy': ['privacy', 'privacy policy', 'cookies', 'my data'],
  'about.html#contact': ['contact', 'email', 'support', 'report a problem'],
  'founder.html': ['who made TKDflow', 'founder', 'Meghna', 'founder of TKDflow', 'who made this site', 'who made this website', 'who created this website', 'who created TKDflow', 'who runs this site'],
};

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
  if (e[0] === '#') return String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  if (!(e in ENTITIES)) throw new Error(`unknown entity ${all}`);
  return ENTITIES[e];
});
// An address in the file would be one more place for collectors of addresses; the page itself has it.
const tidy = (s) => decode(s).replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 'the support address').replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();

const VOID = new Set(['br', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr', 'col']);
const INLINE = new Set(['a', 'abbr', 'b', 'cite', 'code', 'em', 'i', 'kbd', 'span', 'strong', 'small', 'sub', 'sup', 'time', 'q', 'dd', 'td', 'th']);
/** Controls and what is hidden until a script shows it are no text of the page. The lists of words and techniques are searched as such (below). */
const SKIPPED = new Set(['script', 'style', 'svg', 'form', 'button', 'select', 'noscript', 'template', 'nav', 'figure', 'canvas', 'dialog']);

/** The parts of a page: its own first (the text before the first heading below the title), then one for each heading that has text. */
export function partsOf(html, file) {
  const main = /<main\b[^>]*>([\s\S]*)<\/main>/.exec(html.replace(/<!--[\s\S]*?-->/g, ''));
  if (!main) throw new Error(`${file}: no <main>`);
  const newPart = (level, at, above = '') => ({ level, at, above, title: '', lines: [''] });
  const parts = [newPart(1, '')], stack = [];
  let part = parts[0], heading = false, skip = 0, near = '', opens = false, bare = false, own = '';
  const line = () => { if (!heading && part.lines.at(-1).trim()) part.lines.push(''); };
  const add = (text) => {
    // The first paragraph under a heading without an id may have one. An empty paragraph is only the place for a message.
    if (own && !heading && text.trim()) { part.at = near = own; part.above = own = ''; }
    if (heading) part.title += text; else part.lines[part.lines.length - 1] += text;
  };
  for (const [, close, open, attrs, text] of main[1].matchAll(/<\/([a-z][\w-]*)\s*>|<([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)/gi)) {
    if (open) {
      const tag = open.toLowerCase(), id = / id="([^"]+)"/.exec(attrs)?.[1] || '';
      const out = SKIPPED.has(tag) || / hidden(?=[\s=]|$)/.test(attrs) || / aria-hidden="true"/.test(attrs) || / id="tf-groups"| class="(?:gl-list|wp-sheet)\b/.test(attrs) || / class="[^"]*\bsr-only\b/.test(attrs);
      if (!VOID.has(tag) && !attrs.endsWith('/')) { stack.push({ tag, out }); if (out) skip += 1; }
      if (skip) continue;
      if (/^h[2-4]$/.test(tag)) {
        // It leads to the section it opens, which is made to land below the header; else to its own id. Without one it leads to the last id before
        // it, as near as it gets, and is named together with the heading above it: that is what the visitor sees first. So is one whose id says that
        // it belongs to that heading (“rg-winning-best” in “rg-winning”): “Best of three” alone says too little.
        const level = Number(tag[1]);
        bare = !id && !opens;
        if (id && !opens) near = id;
        const above = parts.slice(1).reverse().find((p) => p.level < level && (bare || (!opens && id.startsWith(`${p.at}-`))));
        part = newPart(level, near, above?.title || ''); parts.push(part);
        heading = true; opens = false;
        continue;
      }
      if (id && tag === 'section') { near = id; opens = true; }
      else if (tag === 'p') own = bare && !part.lines.join('').trim() ? id : '';
      if (tag === 'br') add(' ');
      else if (!INLINE.has(tag)) line();
    } else if (close) {
      const tag = close.toLowerCase(), i = stack.map((e) => e.tag).lastIndexOf(tag);
      if (i < 0) throw new Error(`${file}: unexpected </${tag}>`);
      for (const e of stack.splice(i)) if (e.out) skip -= 1;
      if (skip) continue;
      if (/^h[2-4]$/.test(tag)) heading = false;
      else if (tag === 'dt') add(': ');             // a word and what it means are one line
      else if (tag === 'td' || tag === 'th') add(' ');   // and so is a row of a table
      else if (!INLINE.has(tag)) line();
    } else if (!skip && !stack.some((e) => e.tag === 'h1')) add(text);
  }
  const waiting = /^(?:Loading|Getting)\b.*…/;   // what a page says until its script has the real words
  return parts.map(({ at, above, title, lines }) => ({ at, above: tidy(above) || undefined, title: tidy(title),
    text: lines.map(tidy).filter((l) => /[\p{L}\p{N}]/u.test(l) && !waiting.test(l)).join('\n') }))
    .filter((p, i) => !i || (p.text && !waiting.test(p.title)))
    // A list of links has every word and answers nothing: the search puts it last, and its name is enough there. Those lists were a twentieth of the file.
    .map((p, i) => (i && SOURCES.test(p.title) ? { ...p, text: '' } : p));
}

/** Every name of a glossary word beside its three main ones, whatever the field is called: a text, a list, or { term, hangul }. The names of
 *  the techniques it explains count too, but not for a part of the hand: “low block” should not find the hand. */
export function namesOf(term) {
  const flat = (v) => (Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? [v.term, v.hangul, v.english] : [v]);
  const fields = ['itf', 'also', 'alias', 'aliases', 'spellings', 'find', 'lesson', ...(term.hand ? [] : ['techniques', 'groups'])];
  const main = [term.term, term.hangul, term.english];
  return [...new Set(fields.flatMap((f) => flat(term[f])).filter((n) => typeof n === 'string' && n && !main.includes(n)))];
}

/** The names of ATA's sheets that are not the name of a group: with the number of a kick, and without it. A plain “punch” is left out: who types
 *  that asks for every punch, and not for these six. */
export function sheetNames(index) {
  const found = new Map(), ata = new Set(index.forms.filter((f) => f.style === 'ata').map((f) => f.id)), groups = new Set(index.groups.map((g) => g.key));
  for (const g of index.groups) for (const f of g.forms) if (ata.has(f.id)) for (const row of f.rows) {
    const name = groupKey(row.name);
    for (const one of new Set([name.replace(/^#\d /, ''), name])) {
      if (groups.has(one) || g.key.endsWith(` ${one}`)) continue;
      const at = found.get(one) || found.set(one, { poses: 0, lessons: new Set(), ours: new Set() }).get(one);
      at.poses++; at.lessons.add(f.id); at.ours.add(g.key);
    }
  }
  return [...found].map(([name, { poses, lessons, ours }]) => [name, poses, index.forms.map((f) => f.id).filter((id) => lessons.has(id)).join(' '), [...ours].sort().reverse().join('” or “')]);
}
/** Where the lessons have a kihap: [number of the movement, name of the pose], or nothing for a form without one. */
function kihapIn(finder) {
  return (id) => {
    const rows = new Map(finder.groups.flatMap((g) => g.forms.filter((f) => f.id === id).flatMap((f) => f.rows)).filter((r) => r.kihap).map((r) => [r.n, r]));
    const at = [...rows.values()].sort((a, b) => a.n - b.n).map((r) => [Number(r.label.match(/^Movement (\d+)/)[1]), r.name]);
    return at.length ? at : undefined;
  };
}

export function buildSearchIndex() {
  const forms = json('data/forms.json'), finder = buildTechniqueIndex(forms), kihap = kihapIn(finder), posts = json('data/community.json').posts, { pages } = json('layout/pages.json');
  const lessons = new Set(forms.map((f) => f.lessonUrl)), used = new Set();
  const also = (address) => { used.add(address); return ALSO_ASKED[address]; };
  const shown = pages.filter((p) => !LEFT_OUT.includes(p.file) && !lessons.has(p.file) && !/^(?:companions|belts)\//.test(p.file));   // the pages of the belts are found by js/lib/belt-search.js
  const index = {
    version: 1,
    forms: forms.map(({ id, name, koreanName, aliases, meaning, organization, category, series, belt, beltLabel, first, moves, difficulty, difficultyLabel, tags, description, lessonUrl }) => (
      { id, name, koreanName, aliases, meaning, organization, category, series, belt, beltLabel, first: first && { title: first.title, belts: first.belts, learned: first.learned }, moves, difficulty, difficultyLabel, tags, description, lessonUrl }))
      .map((form) => ({ ...form, line: floorLine(form) && `${floorLine(form).sign}, ${floorLine(form).text}`, news: newIn(form).map(({ name, pose }) => [name, pose]), parts: PART_STARTS[form.id], kihap: kihap(form.id) })),
    techniques: [...finder.groups.map((g) => [g.key, g.forms.reduce((n, f) => n + f.rows.length, 0), g.forms.map((f) => f.id).join(' ')]), ...sheetNames(finder)],
    stances: [...Object.entries(STANCES).filter(([name]) => Object.values(STANCE_NAMES).some((style) => Object.values(style).some(([ours]) => ours === name))),
      ...Object.values(STANCE_NAMES.ata).flatMap(([ours, ...sheet]) => sheet.map((name) => [name.toLowerCase(), STANCES[name.toLowerCase()], ours]))],
    words: json('data/glossary.json').terms.map((t) => ({ id: t.id, term: t.term, hangul: t.hangul || undefined, english: t.english, org: t.org === 'itf' ? 'ITF' : t.itf ? undefined : 'WT', itf: t.itf?.term !== t.term ? t.itf?.term : undefined, alias: t.alias?.term, names: namesOf(t) })),
    pages: shown.map((page) => {
      const post = posts.find((p) => p.url === page.file), events = places.get(page.file), names = events?.names;
      if (events) return { url: page.path, title: page.title.replace(/ [—|] TKDflow$/, ''), place: names, organization: events.organization, parts: [{ at: '', title: '', text: page.description }] };
      // What a page behind the sign-in shows depends on who looks: only its description counts.
      const [first, ...parts] = page.noindex ? [{ at: '', text: '' }] : partsOf(read(page.file), page.file).slice(0, LISTS.includes(page.file) ? 1 : undefined).filter((p) => !NO_TEXT.includes(`${page.file}#${p.at}`));
      const text = [...new Set([page.description, post?.body, ...first.text.split('\n')])].filter(Boolean).join('\n');
      const seen = new Set();
      return {
        url: page.path,
        title: page.name || page.title.replace(/ [—|] TKDflow$/, ''),   // the title is for the lists of search engines, the name for this one
        account: ['auth', 'profile'].includes(page.key) || undefined,
        parts: [{ at: '', title: '', also: [...(post ? [post.title] : []), ...(also(page.file) || basics.get(page.file) || [])], text },
          // Two headings may share an address (one of them has no id of its own): the words of this list belong to the first.
          ...parts.map((p) => ({ ...p, text: FIRST_LINES.includes(page.file) ? p.text.split('\n')[0] : p.text, also: seen.has(p.at) ? undefined : (seen.add(p.at), also(`${page.file}#${p.at}`)) }))],
      };
    }).concat(PRACTICE_NOW),
    guides: [...json('data/forum.json').topics.filter((t) => t.editorial).map((t) => ({ url: `/community.html?topic=${t.id}`, title: t.title, text: t.body.replace(/\n+/g, '\n') })),
      ...posts.filter((p) => !pages.some((page) => page.file === p.url)).map((p) => ({ url: `/${p.url}`, title: p.title, text: p.body }))],
  };
  const lost = Object.keys(ALSO_ASKED).filter((address) => !used.has(address) || !ALSO_ASKED[address].length);
  const unused = lost.concat(Object.keys(ALSO_ASKED).filter((address) => address.includes('#') && !index.pages.some((p) => p.parts.some((part) => `${p.url.slice(1)}#${part.at}` === address))));
  if (unused.length) throw new Error(`scripts/build-search-index.mjs, ALSO_ASKED: no such place: ${[...new Set(unused)].join(', ')}`);
  return index;
}

export const expected = () => `${JSON.stringify(buildSearchIndex())}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let now = '';
  try { now = read(FILE); } catch { /* not made yet */ }
  const next = expected();
  if (process.argv.includes('--check')) {
    if (now !== next) { console.error(`${FILE} is out of date (run: npm run sync)`); process.exit(1); }
    console.log('Search index is in sync.');
  } else if (now !== next) { writeFileSync(new URL(FILE, ROOT), next); console.log(`Updated: ${FILE}`); }
  else console.log('Nothing to update.');
}
