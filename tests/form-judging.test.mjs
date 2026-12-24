/* “What judges look at”: every point has a pose, a text behind it and short words, and does not say something else than the figure shows. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {judgedPoints,judgedSources,renderCompanionJudged,renderGuideJudged,renderLessonJudged} from '../scripts/form-judging.mjs';
import {motions} from './helpers/detailed-avatar.mjs';
import {MARKS,FIST} from './helpers/sourced-measures.mjs';
import {prepareSite,searchSite} from '../js/lib/site-search.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const data=json('data/form-judging.json'),forms=json('data/forms.json').filter(f=>f.lessonUrl),wt=forms.filter(f=>f.category==='wt');
const every=[...Object.values(data.forms).flatMap(f=>f.points),...Object.values(data.common).flat()];
const at=(form,text)=>data.forms[form].points.find(p=>p.do.includes(text));

test('each of the 14 WT forms has 4 to 8 points in the order of the form, and ITF and ATA have a common part',()=>{
 assert.deepEqual(Object.keys(data.forms),wt.map(f=>f.id));assert.equal(wt.length,14);
 for(const [id,{points}] of Object.entries(data.forms)){
  assert.ok(points.length>=4&&points.length<=8,`${id}: ${points.length}`);
  const order=points.map(p=>p.poses[0]);assert.deepEqual(order,[...order].sort((a,b)=>a-b),id);
 }
 for(const style of ['wt','itf','ata'])assert.ok(data.common[style].length>=4,style);
 for(const form of forms)assert.ok(judgedPoints(form).length>=4,form.id);
 assert.deepEqual(Object.keys(data.forms).filter(id=>data.forms[id].general),['taegeuk-1','taegeuk-2'],'the rule books have no page for these two');
});

test('every point has a pose that exists, and a text with its page',()=>{
 for(const [id,{points}] of Object.entries(data.forms))for(const p of points){
  assert.ok(p.poses.length,id);for(const n of p.poses)assert.ok(Number.isInteger(n)&&n>=1&&n<motions[id].POSES.length,`${id} pose ${n}`);
 }
 for(const p of every){
  const sources=judgedSources(p.from);assert.ok(sources.length,p.do);
  for(const [id,pages] of sources){assert.ok(data.sources[id],id);assert.ok(pages.every(n=>n>0&&n<100));assert.ok(pages.length||data.sources[id].chapter,`${p.do}: no page`);}
 }
 // A form's own page: from page 46 on in the Korean rules, from page 7 on in the German cards.
 for(const [id,{points,general}] of Object.entries(data.forms))if(!general)for(const p of points)
  assert.ok(judgedSources(p.from).some(([s,pages])=>pages.some(n=>s==='kta'?n>=38:n>=7)),`${id}: ${p.do}`);
 for(const s of Object.values(data.sources))assert.match(s.url,/^https:\/\//);
});

test('a point stays with its move: when a pose is added to a lesson or taken out, the numbers have to follow',()=>{
 for(const [id,{points}] of Object.entries(data.forms))for(const p of points)assert.deepEqual(p.names,p.poses.map(n=>motions[id].POSES[n-1].name),`${id} ${p.poses}: “${p.do}” belongs to these moves. Look where they are now, then correct "poses" (or "names", if only the name is new)`);
});

test('the sentences are short, and nothing is promised or approved',()=>{
 const parts=[...every.flatMap(p=>[p.do,p.miss||'']),...forms.map(f=>renderLessonJudged(f).replace(/<ul[\s\S]*?<\/ul>/g,' ').replace(/<\/h2>/,'. ').replace(/<\/?a\b[^>]*>/g,'').replace(/<[^>]+>/g,' '))];
 for(const text of parts)for(const sentence of text.split(/(?<=[.:?])\s+/))assert.ok(sentence.trim().split(/\s+/).length<=25,sentence);
 const all=parts.join(' ');assert.doesNotMatch(all,/!|\bwin\b|medal|guarantee|approved|certified|\bAI\b/i);
 for(const p of every){assert.match(p.do,/^[A-Z].*\.$/);if(p.miss)assert.match(p.miss,/^[A-Z].*\.$/);}
});

test('the points agree with what our figure shows',()=>{
 const near=(name,value,wanted,off)=>assert.ok(Math.abs(value-wanted)<=off,`${name}: ${value.toFixed(2)}, not ${wanted}`);
 const pose=(form,n)=>motions[form].poseAtIndex(n-1);
 const fist=(form,n,side)=>{const p=pose(form,n),a=p.arms[side],l=Math.hypot(...a.wrist.map((v,i)=>v-a.elbow[i]));return a.wrist[1]+(a.wrist[1]-a.elbow[1])/l*FIST-p.pelvis[1];};
 const wrist=(form,n,side)=>pose(form,n).arms[side].wrist[1]-pose(form,n).pelvis[1];
 const stance=(form,n)=>motions[form].referencePlans[n-1].after.stance;
 const all=(form,text,check)=>{const p=at(form,text);assert.ok(p,`${form}: ${text}`);p.poses.forEach((n,i)=>check(n,i));};
 for(const form of ['taegeuk-1','taegeuk-2'])all(form,'In the front stance',n=>assert.equal(stance(form,n),'front',`${form} ${n}`));
 all('taegeuk-1','walking stance',n=>assert.equal(stance('taegeuk-1',n),'walking'));
 all('taegeuk-7','tiger stance',n=>assert.equal(stance('taegeuk-7',n),'cat'));all('taegeuk-8','tiger stance',n=>assert.equal(stance('taegeuk-8',n),'cat'));
 all('koryo','clear walking stance',n=>assert.equal(stance('koryo',n),'walking'));assert.equal(stance('jitae',9),'back');
 all('taegeuk-5','height of your shoulder',(n,i)=>near(`T5 ${n}`,fist('taegeuk-5',n,i?'right':'left'),MARKS.shoulder,.06));
 near('T4 20',fist('taegeuk-4',20,'right'),MARKS.philtrum,.06);
 for(const form of ['taegeuk-7','taegeuk-8'])all(form,'upper lip',n=>{if(form==='taegeuk-7'&&n===14)return;near(`${form} ${n}`,Math.max(fist(form,n,'left'),fist(form,n,'right')),MARKS.philtrum,.06);});
 for(const form of ['keumgang','pyongwon','sipjin'])for(const p of data.forms[form].points.filter(p=>/wrists end as high as the upper lip/.test(p.do)))
  for(const n of p.poses)for(const side of ['left','right'])near(`${form} ${n}`,wrist(form,n,side),MARKS.philtrum,.06);
 all('sipjin','end at the same height',n=>near(`Sipjin ${n}`,fist('sipjin',n,'left'),fist('sipjin',n,'right'),.05));
 // Koryo, the knee break: both hands are open, the lower one is under the other arm's elbow. A fist is only the measure of the gap.
 all('koryo','below the elbow',(n,i)=>{const p=pose('koryo',n),push=i?'right':'left',low=i?'left':'right';assert.equal(p.arms[push].open,1);assert.equal(p.arms[low].open,1);near(`Koryo ${n}`,p.arms[push].elbow[1]-p.arms[low].wrist[1],FIST,.06);});
 assert.match(at('koryo','below the elbow').do,/The other hand is open too, below the elbow of the pushing arm, with a gap as wide as a fist/);assert.doesNotMatch(at('koryo','below the elbow').do,/hand is a fist/);
 // Koryo, the two side kicks: only the mistakes that the Korean rules name (p. 55). The two heights are what to do.
 {const kicks=at('koryo','as high as the knee');assert.deepEqual(kicks.poses,[3,4,9,10]);assert.match(kicks.do,/first side kick is as high as the knee.*second one is at face height/);assert.match(kicks.miss,/looks like a roundhouse kick, or it is below the knee/);assert.doesNotMatch(kicks.miss,/same height/);}
 // Sipjin, the lifting block: one fist lifts, the other goes to the hip.
 near('Sipjin 31 left',fist('sipjin',31,'left'),MARKS.solar,.06);near('Sipjin 31 right',wrist('sipjin',31,'right'),MARKS.belt,.06);
 const lift=data.forms.sipjin.points.find(p=>p.poses[0]===31);assert.match(lift.do,/^The left fist comes up/);assert.doesNotMatch(lift.do+lift.miss,/fists/i);
 // The lesson says “above your head”: the point says what that means, and the figure does both.
 for(const form of ['taegeuk-1','taegeuk-2'])all(form,'higher than your eyes',(n,i)=>{const side=i?'right':'left';assert.ok(wrist(form,n,side)>MARKS.eyes,`${form} ${n}`);assert.match(at(form,'higher than your eyes').do,/in front of the forehead, not over the top of the head/);});
 // The slow moves: “about five seconds”, “about eight seconds”.
 const lasts=(form,n)=>{const c=motions[form].CHAPTERS[n-1];return c.at-c.start;};
 near('T6 18',lasts('taegeuk-6',18),5,1);near('T7 14',lasts('taegeuk-7',14),5,1);for(const n of [11,13])near('T8',lasts('taegeuk-8',n),8,1);near('Pyongwon 2, 3',lasts('pyongwon',2)+lasts('pyongwon',3),8,1);near('Sipjin 2',lasts('sipjin',2),5,1);
 // Where the lesson does not show the time of the rule, the point says so.
 assert.equal(lasts('koryo',1),0);assert.match(at('koryo','push slowly forward').do,/Our lesson starts after this move\.$/);
 assert.match(at('koryo','little by little').do,new RegExp(`In our lesson it takes ${Math.round(lasts('koryo',44))} seconds\\.$`));
});

test('the last step of an ITF pattern: no foot is named for all of them, because it is not the same one',()=>{
 // The foot that the printed patterns bring back at the end (itkdc.com).
 const LAST={'chon-ji':'left','dan-gun':'left','do-san':'right','won-hyo':'right','yul-gok':'left','joong-gun':'left'};
 assert.deepEqual(Object.keys(LAST),forms.filter(f=>f.category==='itf').map(f=>f.id));
 for(const [id,foot] of Object.entries(LAST)){
  const m=motions[id],n=m.POSES.length,[a,b]=[m.poseAtIndex(n-2),m.poseAtIndex(n-1)],way=s=>Math.hypot(a.legs[s].ankle[0]-b.legs[s].ankle[0],a.legs[s].ankle[2]-b.legs[s].ankle[2]);
  assert.ok(way(foot)>.3&&way(foot==='left'?'right':'left')<.2,`${id}: the ${foot} foot comes back`);
 }
 for(const p of data.common.itf)assert.doesNotMatch(`${p.do} ${p.miss||''}`,/\b(?:right|left|wrong) foot\b/);
 assert.match(data.common.itf.find(p=>/spot where you began/.test(p.do)).miss,/In one of the two books, moving the other foot gives 0 points\.$/);
});

test('every lesson has the part as one closed line, with links to its poses, and says whose rules they are',()=>{
 for(const form of forms){
  const html=read(form.lessonUrl),part=renderLessonJudged(form);
  assert.ok(html.includes(part),`${form.id}: run npm run sync`);
  assert.ok(html.indexOf('id="judged"')>html.indexOf('id="about-form"'),form.id);assert.equal(html.split('id="judged"').length,2);
  assert.match(part,/^<details class="lesson-judged" id="judged"><summary><h2>Common mistakes, and what judges look at<\/h2><\/summary>/);
  assert.match(part,/<b>Mistake:<\/b>/,`${form.id}: the heading promises mistakes`);
  const ways=html.match(/<p class="lesson-test-ways">[^]*?<\/p>/)[0];assert.ok(ways.includes('<a href="#judged">common mistakes</a>'),`${form.id}: and the line for the belt test leads there`);
  for(const p of data.forms[form.id]?.points||[])for(const n of p.poses)assert.ok(part.includes(`href="/${form.lessonUrl}?pose=${n}#player"`),`${form.id} ${n}`);
  // Whose rules, by name and with a link, before the first point.
  const top=part.slice(0,part.indexOf('<ul')),used=new Set(judgedPoints(form).flatMap(p=>judgedSources(p.from).map(([id])=>id)));
  for(const [id,s] of Object.entries(data.sources))assert.equal(top.includes(`<a href="${s.url}">${s.short}</a>`),used.has(id),`${form.id}: ${id}`);
  assert.match(part,/Another organization or your school may look at other things\. A belt test is not a tournament/);
  assert.match(part,/href="https:[^"]+(?:#page=\d+)?"/);assert.match(part,new RegExp(`href="/first-tournament\\.html#ft-judged-${form.category}"`));
 }
 for(const id of ['taegeuk-1','taegeuk-2'])assert.match(renderLessonJudged(forms.find(f=>f.id===id)),/Neither has a page for this form, so we took the points from the general pages/);
});

test('the text version has the same points, each with a way to its pose on that page',()=>{
 for(const form of forms){
  const html=read(`companions/${form.id}.html`),part=renderCompanionJudged(form);
  assert.ok(html.includes(part),`${form.id}: run npm run sync`);assert.ok(html.indexOf('id="judged"')>html.lastIndexOf('<li id="pose-'),form.id);
  for(const [,n] of part.matchAll(/href="#pose-(\d+)"/g))assert.ok(html.includes(`id="pose-${n}"`),`${form.id} ${n}`);
 }
 assert.match(read('css/companion.css'),/\.is-test \.cp-judged \{ display: none; \}/,'the test hides the names of the poses');
 assert.match(read('css/companion.css'),/@media print \{ \.cp-judged \{ display: none; \} \}/,'on paper it would need one more sheet');
});

test('the tournament guide has the common part and leads to every lesson that has points, and back',()=>{
 const html=read('first-tournament.html');assert.ok(html.includes(renderGuideJudged(forms)),'run: npm run sync');
 for(const form of forms.filter(f=>f.category!=='ata'))assert.ok(html.includes(`href="/${form.lessonUrl}#judged"`),form.id);
 for(const id of ['ft-judged-wt','ft-judged-itf','ft-judged-ata'])assert.ok(html.includes(`id="${id}"`),id);
 // Whose rules, above each list; and whoever asked “what do examiners look for” learns that a belt test is something else.
 for(const [id,style] of [['ft-judged-wt','wt'],['ft-judged-itf','itf']]){const at=html.indexOf(`<h3 id="${id}"`),top=html.slice(at,html.indexOf('<details',at));for(const [source] of data.common[style].flatMap(p=>judgedSources(p.from)))assert.ok(top.includes(data.sources[source].short),`${id}: ${source}`);}
 const start=html.indexOf('id="ft-judged"'),intro=html.slice(start,html.indexOf('<ul',start));assert.match(intro,/These are rules for tournaments\. A belt test is something else: ask your instructor what the examiners look at\./);assert.match(intro,/href="\/belt-test\.html"/);
});

test('a pose number leaves no gap before the colon, and a finger still has 24 px',()=>{
 for(const file of ['css/lesson.css','css/companion.css']){
  const css=read(file),[,number]=css.match(/ul\.judged-points a \+ a, ul\.judged-books a \{([^}]*)\}/),[,area]=css.match(/ul\.judged-points a \+ a::after, ul\.judged-books a::after \{([^}]*)\}/);
  assert.doesNotMatch(number,/width|margin|padding/,file);assert.match(area,/position: absolute/);assert.match(area,/width: max\(100%, 24px\); height: max\(100%, 24px\)/,file);
 }
});

test('a link to the closed part opens it',()=>{
 const site=read('js/site.js');assert.match(site,/part\?\.matches\?\.\('\.lesson-judged, \.lesson-days'\)\) part\.open = true/);assert.match(site,/addEventListener\('hashchange', openLinkedPart\)/);
});

test('questions about mistakes and judges find the part of the form, or how forms are judged',()=>{
 const site=prepareSite(json('data/search-index.json')),first=q=>searchSite(site,q).groups[0]?.items[0].href;
 for(const [q,href] of [['koryo mistakes','/koryo.html#judged'],['common mistakes in koryo','/koryo.html#judged'],['taegeuk 4 mistakes','/taegeuk-4.html#judged'],['koryo examiner','/koryo.html#judged'],['koryo differences','/koryo.html#judged'],
  ['what do judges look for in keumgang?','/keumgang.html#judged'],['what do judges look for','/first-tournament.html#ft-judged'],['what do examiners look for','/first-tournament.html#ft-judged'],['poomsae deductions','/first-tournament.html#ft-judged'],['how to score higher in poomsae','/first-tournament.html#ft-judged'],['itf scoring','/first-tournament.html#ft-judged-itf'],['common mistakes','/first-tournament.html#ft-judged'],['mistakes','/first-tournament.html#ft-judged'],['typical mistakes','/first-tournament.html#ft-judged']])assert.equal(first(q),href,q);
 const pages=q=>searchSite(site,q).groups.find(g=>g.id==='pages').items.map(i=>i.href);
 assert.equal(pages('common mistakes').filter(h=>/^\/techniques\//.test(h)).length,json('layout/basics.json').techniques.length,'the technique pages follow');assert.match(pages('common mistakes back stance')[0],/^\/techniques\/back-stance\.html#bt-mistakes/);
 assert.equal(first('koryo'),'/koryo.html');assert.equal(first('difference between WT and ITF'),'/start-here.html#sh-styles');
 for(const f of forms)assert.ok(existsSync(new URL('../'+f.lessonUrl,import.meta.url)));
});
