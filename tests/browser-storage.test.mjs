/* What the site keeps in a visitor's browser is written in the privacy text on About. A new name to keep something under fails here until About tells it. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const about=read('about.html'),privacy=about.slice(about.indexOf('id="privacy"'),about.indexOf('</section>',about.indexOf('id="privacy"'))).replace(/<[^>]*>/g,'').replace(/&amp;/g,'&');
/** Each name, and the words in the privacy text that tell what stands under it. */
const TOLD={
 'tkdflow.learning.browser.v1':/keeps form IDs, the last studied animation pose, the day and time you last studied the form and optional practiced marks in this browser/,
 'tkdflow.refereePractice.v1':/Referee practice keeps only your scenario answer results/,
 'tkdflow.wordPractice.v1':/Word practice keeps the list of words you did not know/,
 'tkdflow.wordStyle.v1':/If you choose WT \/ Kukkiwon or ITF on the two word pages, this browser remembers it/,
 'tkdflow.myBelt.v1':/If you choose your belt on this site, this browser remembers it, and the form if your school uses another one for it/,
 'tkdflow.savedEvents.v1':/Events that you save on the events page stay in this browser/,
 'tkdflow.beltTestPlan.v1':/Checkmarks in the belt test checklist and in the first tournament checklists stay in this browser/,
 'tkdflow.tournamentChecklist.v1':/Checkmarks in the belt test checklist and in the first tournament checklists stay in this browser/,
 'tkdflow.practicePlan.v1':/The practice plan keeps your forms, how well you know them, the date, your practice days and what you checked off in this browser/,
 'tkdflow.today.v1':/Practice now keeps the steps of your practice in this browser until the end of the day: the form, the minutes and which steps are done\. .* What you chose stays for your next practice: the minutes, the form, how much of it, and whether you practice without kicks\./,
 'tkdflow.warmUp.v1':/The warm-up page keeps in this browser whether you chose the long or the short version/,
 'tkdflow.practicePlan.more.v1':/The browser can keep six plans/,
 'tkdflow.schoolForms.v1':/My school’s forms keeps your list in this browser/,
 'tkdflow.player.v1':/The lesson player keeps your speed, whether the voice, the effects and “One move at a time” are on, the pause after each move, whether it counts 3-2-1 first, and the side you look from in this browser/,
 'tkdflow.drill.v1':/Call the moves keeps what you chose there in this browser: the moves, the language, the times, the sides and how the screen looks/,
 'tkdflow.formDays.v1':/Days that you check off under “Learn it part by part” in a lesson stay in this browser/,
 'tkdflow.scoreboard.v1':/the scoreboard keeps the match and any names you type, in this browser tab until you close it/,
 'tkdflow.test-yourself.':/“Test yourself” on a form’s text version keeps your place and the poses you were not sure about/,
 'tkdflow.move-quiz.v1':/“Which move is this\?”, “What comes next\?” and “Find the mistake” keep your round, .*in this browser tab until you close it/,
 'tkdflow.next-move.v1':/“What comes next\?” and “Find the mistake” keep your round, .*in this browser tab until you close it/,
 'tkdflow.find-the-mistake.v1':/“Find the mistake” keep your round, .*in this browser tab until you close it/,
 'tkdflow.ageScreen.v1':/a tab-only eligibility result for the age screen/,
 'tkdflow.returnTo.v1':/this tab also keeps the address of that page/,
};
/** Names of files, events and channels: nothing is kept under them. */
const OTHER=new Set(['tkdflow-','tkdflow-avatar-v2','tkdflow-my-learning.txt','tkdflow-practice-plan.ics','tkdflow-saved-events.ics','tkdflow-school-forms','tkdflow-school-forms.json','tkdflow.returnTo','tkdflow:session']);

test('everything the site keeps in the browser is told in the privacy text on About',()=>{
 const files=readdirSync(new URL('../js/',import.meta.url),{recursive:true}).filter(f=>String(f).endsWith('.js')),found=new Set();
 for(const file of files)for(const [,name] of read(`js/${file}`).matchAll(/['"`](tkdflow[.:_-][\w.:-]*)/g))if(!OTHER.has(name))found.add(name);
 assert.deepEqual([...found].filter(name=>!TOLD[name]),[],'a new name: tell in about.html#privacy-services what is kept, and add it here');
 for(const [name,words] of Object.entries(TOLD)){assert.ok(found.has(name),`${name} is still used`);assert.match(privacy,words,name);}
});

test('what somebody collects here over weeks comes with a word about Safari, which forgets it after a week without a visit',()=>{
 for(const page of ['learning.html','belt-test.html','first-tournament.html','school-forms.html','js/pages/events.js','koryo.html','js/pages/practice-plan.js'])assert.match(read(page),/only in this browser|in this browser only/,page);
 for(const page of ['learning.html','belt-test.html','first-tournament.html','school-forms.html','js/pages/events.js','koryo.html','js/pages/practice-plan.js'])assert.match(read(page),/Safari may delete (?:them|it) if you do not visit TKDflow for a week/,page);
});

test('the privacy text tells what a link to another phone holds, and that nobody gets it but the one who has the link',()=>{
 assert.match(privacy,/My learning can put what this browser keeps into a link or a file.*your practice plans with their names, dates and checkmarks.*nothing from an account.*after the “#”.*everyone who has the link or the file can read it.*keeps nothing from it until you press “Add to this device”/);
});

test('the privacy text tells that a lesson asks the account service, also for somebody without an account',()=>{
 assert.match(read('js/lib/learning-service.js')+read('js/pages/form-lesson.js')+readdirSync(new URL('../js/',import.meta.url),{recursive:true}).filter(f=>String(f).endsWith('.js')).map(f=>read(`js/${f}`)).join(''),/public_lesson_faq/);
 assert.match(privacy.slice(privacy.indexOf('Learning without an account'),privacy.indexOf('Age and account rules')),/lessons, lesson answers and the community pages also ask Supabase, the account service, for what is published there, so it receives the same connection information and which lesson was opened/);
});

test('the privacy text says truthfully who can see what is searched for',()=>{
 // The words stand in the address, and with this policy the browser names that address to the site itself with each file and page.
 const policy=JSON.parse(read('vercel.json')).headers.flatMap(h=>h.headers).find(h=>h.key==='Referrer-Policy').value;
 assert.equal(policy,'strict-origin-when-cross-origin');
 assert.match(privacy,/The words you search for, and a style or a list of forms that you choose on some pages, become part of the page’s address, so the hosting provider can receive them: when the page loads another file, when you open the next page, when you reload the page, or when you open such a link\./);
});
