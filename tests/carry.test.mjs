/* "Take this to another phone or computer" (js/lib/carry.js): what one browser keeps goes into a link and is added to what another one keeps.
   Two browsers are two stores here. Links are written by hand too: nothing in one may break the page, delete something or bring in words as code. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FILE_NAME,LEFT,PREFIX,TAKEN,addAll,carryFile,carryLink,codeFor,collect,contents,lettersOf,mergePlans,mergeRecord,needs,pack,readCarryFile,readCarryHash,resultLines,tidy,unpack} from '../js/lib/carry.js';
import {createPlanStore} from '../js/lib/practice-plan.js';
import {createPlannerStore} from '../js/lib/school-planner.js';
import {createSavedStore} from '../js/lib/saved-events.js';
import {checksum,toLetters} from '../js/lib/school-link.js';
import {SCENARIOS} from '../js/referee/scenarios.js';

const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const forms=json('data/forms.json'),events=json('data/competitions.json').events,words=json('data/glossary.json').terms.map(t=>t.id),scenes=SCENARIOS.map(s=>s.id),lists={events,words,scenes};
const NOW=new Date('2026-12-24T12:00:00Z'),ORIGIN='https://tkdflow.com';

/** One browser: what stands under its names, and how to read and write it. */
function browser(kept={}){
 const map=new Map(Object.entries(kept).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]));
 const storage={getItem:k=>map.has(k)?map.get(k):null,setItem(k,v){map.set(k,String(v));},removeItem(k){map.delete(k);}};
 return {source:()=>storage,map,get:k=>JSON.parse(map.get(k)??'null'),now:()=>Object.fromEntries([...map].sort())};
}
const row=(form_id,over={})=>({form_id,saved:true,last_pose:4,pose_count:20,practised:false,studied_at:'2026-12-20T10:00:00.000Z',updated_at:'2026-12-20T10:00:00.000Z',...over});
const learning=(...records)=>({version:1,records});
const plan=(over={},choice={})=>({choice:{forms:{'taegeuk-1':'known','taegeuk-2':'new'},aim:'test',date:'2027-02-06',days:[1,3,5],minutes:20,from:'2026-12-14',...choice},start:'2026-12-14',kept:[],done:['2026-12-14','2026-12-16'],code:'abc123',...over});
const planned=(first,...more)=>({'tkdflow.practicePlan.v1':{version:1,id:1,...first},...(more.length&&{'tkdflow.practicePlan.more.v1':{version:1,more:more.map((p,i)=>({id:i+2,...p}))}})});
const [one,two]=events.filter(ev=>ev.start&&ev.end);
const full=()=>browser({
 'tkdflow.learning.browser.v1':learning(row('taegeuk-1',{practised:true}),row('koryo',{last_pose:null,pose_count:null,studied_at:null}),row('chon-ji',{saved:false})),
 'tkdflow.formDays.v1':{koryo:[1,2]},
 ...planned(plan({marks:{'taegeuk-2':[3,7]}},{name:'Ben'}),plan({code:'zzz',kept:[{d:'2026-12-15',t:[{k:'learn',f:['koryo'],m:5,p:1},{k:'words',f:[],m:3,w:'wt:Stances'}]}]},{forms:{koryo:'gaps'}})),
 'tkdflow.savedEvents.v1':{version:1,events:[one,two].map(ev=>({id:ev.id,name:ev.name,year:null,start:ev.start,end:ev.end,location:'',url:null}))},
 'tkdflow.wordPractice.v1':['hana','dul'],
 'tkdflow.refereePractice.v1':{[scenes[0]]:true,[scenes[1]]:false},
 'tkdflow.beltTestPlan.v1':{version:1,contexts:{any:['ask-form'],'tournament:koryo':['watch','stop']}},
 'tkdflow.tournamentChecklist.v1':{version:1,contexts:{'all:both':['bring-water']}},
 'tkdflow.schoolForms.v1':{version:1,rev:3,levels:[{id:'a',label:'White belt',forms:[{id:'b',lesson:'taegeuk-1'},{id:'c',name:'Our own form'}]}]},
 'tkdflow.myBelt.v1':{belt:'wt-green-blue',form:'taegeuk-3'},
 'tkdflow.player.v1':{speed:0.5},'tkdflow.wordStyle.v1':'itf','sb-xyz-auth-token':{access_token:'SECRET'},
});
const hashOf=link=>link.slice(link.indexOf('#'));
/** What a link from one browser says to another. */
const sent=from=>{const {data}=readCarryHash(PREFIX+lettersOf(collect(from.source)),NOW);return data;};

test('every name under which the site keeps something is taken along or left out for a reason',()=>{
 const told=[...readFileSync(new URL('./browser-storage.test.mjs',import.meta.url),'utf8').matchAll(/^ '(tkdflow[^']+)':/gm)].map(m=>m[1]);
 assert.ok(told.length>20);
 assert.deepEqual([...TAKEN,...Object.keys(LEFT)].sort(),told.sort(),'a new name: decide in js/lib/carry.js whether it goes along to another phone');
});

test('everything of one browser arrives in an empty one, and nothing of the account or of the settings',()=>{
 const from=full(),to=browser(),link=carryLink(collect(from.source),ORIGIN);
 assert.ok(link.startsWith('https://tkdflow.com/learning.html#take=1.'));assert.match(link.slice(link.indexOf('=')+1),/^[\w.-]+$/,'only letters that every app leaves alone');
 const {data}=readCarryHash(hashOf(link),NOW),results=addAll(data,lists,to.source);
 assert.ok(results.every(r=>!r.failed&&!r.gone&&!r.full&&!r.same),JSON.stringify(results));
 assert.deepEqual([...to.map.keys()].sort(),[...TAKEN].sort());
 assert.deepEqual(to.get('tkdflow.learning.browser.v1'),from.get('tkdflow.learning.browser.v1'));
 for(const key of ['tkdflow.formDays.v1','tkdflow.wordPractice.v1','tkdflow.refereePractice.v1','tkdflow.beltTestPlan.v1','tkdflow.tournamentChecklist.v1','tkdflow.myBelt.v1'])assert.deepEqual(to.get(key),from.get(key),key);
 assert.deepEqual(createPlanStore(to.source).all(),createPlanStore(from.source).all());
 const names=b=>createPlannerStore(b.source).load().list.levels.map(l=>[l.label,l.forms.map(f=>f.lesson||f.name)]);assert.deepEqual(names(to),names(from));
 const saved=[...createSavedStore(to.source).read().values()];assert.deepEqual(saved.map(e=>[e.id,e.name,e.start]),[one,two].map(e=>[e.id,e.name,e.start]));
 assert.ok(!Buffer.from(link.split('.')[2],'base64url').toString('latin1').includes('SECRET'));
 // Once more: nothing changes, and nothing is there twice.
 const before=to.now(),again=addAll(data,lists,to.source);
 assert.ok(again.every(r=>r.same&&!r.added&&!r.updated),JSON.stringify(again));assert.deepEqual(to.now(),before);
});

test('what the link holds is said part by part, and a browser with nothing has no part',()=>{
 assert.deepEqual(contents(sent(full()),forms).map(c=>c.text),['3 forms: Taegeuk 1, Koryo, Chon-Ji','Days checked off under “Learn it part by part” in 1 lesson','2 practice plans: “Ben”; Koryo, with gaps','2 saved events','2 Korean words to practice','Referee practice: 2 answers','Belt test checklist: 3 checkmarks','First tournament checklists: 1 checkmark','My school’s forms: 1 level, 2 forms','Belt: green with a blue stripe (WT), with Taegeuk 3']);
 assert.deepEqual(collect(browser().source),{});
 assert.deepEqual(collect(()=>{throw new Error('SecurityError');}),{});
});

test('the belt goes along: alone it is enough for a link, another belt here stays, and nonsense is no belt',()=>{
 const BELT='tkdflow.myBelt.v1',told=(belt)=>browser({[BELT]:belt}),lines=(from,to)=>resultLines(addAll(sent(from),lists,to.source)).map(l=>[l.name,l.href,l.text]);
 const green=told({belt:'wt-green'});assert.deepEqual(collect(green.source),{wears:['wt-green']});assert.deepEqual(contents(sent(green),forms),[{part:'wears',text:'Belt: green (WT)'}]);
 let to=browser();assert.deepEqual(lines(green,to),[['Belt',undefined,'remembered here now']]);assert.deepEqual(to.get(BELT),{belt:'wt-green'});assert.deepEqual(lines(green,to),[['Belt',undefined,'the same one is here already']]);
 to=told({belt:'itf-blue'});assert.deepEqual(lines(green,to),[['Belt',undefined,'not changed, because this browser has another one']]);assert.deepEqual(to.get(BELT),{belt:'itf-blue'});
 to=told({belt:'wt-green',form:'taegeuk-4'});lines(green,to);assert.deepEqual(to.get(BELT),{belt:'wt-green',form:'taegeuk-4'},'the form of this school stays');
 // The school's own form goes along to the same belt, but it does not take the place of another own form.
 const own=told({belt:'wt-green',form:'taegeuk-4'});assert.deepEqual(contents(sent(own),forms),[{part:'wears',text:'Belt: green (WT), with Taegeuk 4'}]);
 for(const [here,text,after] of [[null,'remembered here now','taegeuk-4'],[{belt:'wt-green'},'the form that your school uses for it is remembered here now','taegeuk-4'],[{belt:'wt-green',form:'taegeuk-4'},'the same one is here already','taegeuk-4'],
  [{belt:'wt-green',form:'taegeuk-2'},'not changed, because this browser has another one','taegeuk-2'],[{belt:'wt-blue'},'not changed, because this browser has another one',undefined]]){
  to=here?told(here):browser();assert.deepEqual(lines(own,to),[['Belt',undefined,text]],JSON.stringify(here));assert.equal(to.get(BELT).form,after);
 }
 const camo=told({belt:'ata-camo'});assert.deepEqual(contents(sent(camo),forms).map(c=>c.text),['Belt: camo (ATA)'],'a belt without a lesson too');
 for(const wears of [['wt-gold'],['__proto__'],'wt-green',7,[],[['wt-green']],{0:'wt-gold'}])assert.equal(tidy({wears}).wears,null,JSON.stringify(wears));assert.equal(tidy({wears:['wt-green','chon-ji']}).wears.form,'taegeuk-3');
 const shut={source:()=>({getItem:()=>null,setItem(){throw new Error('full');},removeItem(){}})};assert.deepEqual(resultLines(addAll(sent(green),lists,shut.source)).map(l=>l.text),['this browser did not keep it']);
});

test('two different states: the later place and date win, marks and saved forms stay, and nothing here is lost',()=>{
 const older=row('koryo',{last_pose:2,practised:true,studied_at:'2026-12-10T10:00:00.000Z',updated_at:'2026-12-10T10:00:00.000Z'}),newer=row('koryo',{saved:false,last_pose:9,studied_at:'2026-12-22T10:00:00.000Z',updated_at:'2026-12-22T10:00:00.000Z'});
 for(const [a,b] of [[older,newer],[newer,older]]){const r=mergeRecord(a,b);assert.deepEqual([r.saved,r.practised,r.last_pose,r.studied_at],[true,true,9,newer.studied_at]);}
 // The later one was only marked as practiced: the place of the other one stays.
 assert.equal(mergeRecord(older,row('koryo',{last_pose:null,pose_count:null,practised:true})).last_pose,2);
 const to=browser({'tkdflow.learning.browser.v1':learning(row('taegeuk-1',{last_pose:15,studied_at:'2026-12-23T10:00:00.000Z'}),row('do-san')),'tkdflow.formDays.v1':{koryo:[2,3],'do-san':[1]},'tkdflow.wordPractice.v1':['set'],
  'tkdflow.refereePractice.v1':{[scenes[1]]:true},'tkdflow.beltTestPlan.v1':{version:1,contexts:{any:['stop'],koryo:['parts']}},'tkdflow.schoolForms.v1':{version:1,rev:1,levels:[{id:'q',label:'White belt',forms:[{id:'r',lesson:'koryo'}]},{id:'s',label:'Blue belt',forms:[]}]}});
 addAll(sent(full()),lists,to.source);
 const by=Object.fromEntries(to.get('tkdflow.learning.browser.v1').records.map(r=>[r.form_id,r]));
 assert.deepEqual(Object.keys(by).sort(),['chon-ji','do-san','koryo','taegeuk-1']);assert.deepEqual([by['taegeuk-1'].last_pose,by['taegeuk-1'].practised],[15,true]);
 assert.deepEqual(to.get('tkdflow.formDays.v1'),{koryo:[1,2,3],'do-san':[1]});
 assert.deepEqual(to.get('tkdflow.wordPractice.v1').sort(),['dul','hana','set']);
 assert.equal(to.get('tkdflow.refereePractice.v1')[scenes[1]],true,'an answer that is here stays');
 const belt=to.get('tkdflow.beltTestPlan.v1').contexts;assert.deepEqual(belt.any.sort(),['ask-form','stop']);assert.equal(Object.keys(belt).at(-1),'koryo','the list that was used last here still opens first');
 assert.deepEqual(createPlannerStore(to.source).load().list.levels.map(l=>[l.label,l.forms.map(f=>f.lesson||f.name)]),[['White belt',['koryo','taegeuk-1','Our own form']],['Blue belt',[]]]);
});

test('plans: the same one is there once, one that went on is brought up to date, two ways of going on are both kept, and a seventh has no room',()=>{
 const merged=(mine,...theirs)=>{const m=mergePlans(mine.map((p,i)=>({id:i+1,plan:p})),theirs);return [m.plans.map(p=>p.plan),m.count];};
 let [plans,count]=merged([plan()],plan({done:['2026-12-18']}));
 assert.equal(plans.length,1);assert.deepEqual(plans[0].done,['2026-12-14','2026-12-16','2026-12-18'],'the same days: the checkmarks of both');assert.equal(count.updated,1);
 // Spread again on the other phone after a missed day: the later state of the same plan.
 const later=plan({start:'2026-12-20',kept:[{d:'2026-12-14',t:[{k:'whole',f:['taegeuk-1'],m:3}]},{d:'2026-12-16',t:[{k:'whole',f:['taegeuk-1'],m:3}]}],done:['2026-12-21']});
 [plans,count]=merged([plan()],later);assert.equal(plans.length,1);assert.equal(plans[0].start,'2026-12-20');assert.equal(count.updated,1);
 [plans,count]=merged([later],plan());assert.equal(plans.length,1);assert.equal(plans[0].start,'2026-12-20');assert.equal(count.same,1);
 // Spread again without a day more: the later start tells which state is the later one, whichever way it is taken.
 const again=plan({start:'2026-12-20',kept:later.kept,done:[]});
 [plans,count]=merged([plan()],again);assert.equal(plans.length,1,'and not the same plan twice under one name');assert.equal(plans[0].start,'2026-12-20');assert.equal(count.updated,1);
 [plans,count]=merged([again],plan());assert.equal(plans.length,1);assert.equal(plans[0].start,'2026-12-20');assert.equal(count.same,1);
 // Spread again here, one more day done there: both went on, so both are kept.
 [plans,count]=merged([again],plan({done:['2026-12-14','2026-12-16','2026-12-18']}));assert.equal(plans.length,2);assert.equal(count.added,1);
 // Only the name is another one: the same plan, under the name that is brought. No name takes none away.
 [plans,count]=merged([plan({},{name:'Ben'})],plan({},{name:'Benny'}));assert.equal(plans.length,1);assert.equal(plans[0].choice.name,'Benny');assert.equal(count.updated,1);
 [plans,count]=merged([plan({},{name:'Ben'})],plan());assert.equal(plans.length,1);assert.equal(plans[0].choice.name,'Ben');assert.equal(count.same,1);
 // Marked movements that were practiced already come with the day on which that was. Marks that are others here keep what they had.
 const marked=(numbers,looked)=>plan({marks:{'taegeuk-1':numbers},...(looked&&{looked:{'taegeuk-1':looked}})});
 [plans,count]=merged([marked([4,5])],marked([4,5],'2026-12-16'));assert.deepEqual(plans[0].looked,{'taegeuk-1':'2026-12-16'});assert.equal(count.updated,1);
 [plans,count]=merged([marked([4,5],'2026-12-16')],marked([4,5]));assert.deepEqual(plans[0].looked,{'taegeuk-1':'2026-12-16'});assert.equal(count.same,1);
 [plans]=merged([marked([7])],marked([4,5],'2026-12-16'));assert.deepEqual([plans[0].marks,plans[0].looked],[{'taegeuk-1':[7]},undefined],'movement 7 has not been practiced');
 // Another date in one, more days done in neither: nobody can say which one counts.
 const moved=plan({},{date:'2027-03-06'});
 [plans,count]=merged([plan()],moved);assert.equal(plans.length,2);assert.notEqual(plans[0].code,plans[1].code);
 [plans,count]=merged(plans,moved,plan());assert.equal(plans.length,2,'and the same link again adds nothing');assert.equal(count.same,2);
 const six=Array.from({length:6},(_,i)=>plan({code:`c${i}`},{name:`Child ${i}`}));
 [plans,count]=merged(six,plan({code:'other'},{name:'Seventh'}));assert.equal(plans.length,6);assert.equal(count.full,1);
 // The plan that is open here stays the open one.
 const to=browser(planned(plan({code:'mine'},{name:'Mia'})));addAll(sent(browser(planned(plan({},{name:'Ben'})))),lists,to.source);
 assert.deepEqual(createPlanStore(to.source).all().map(p=>p.plan.choice.name),['Mia','Ben']);
});

test('values come back as they were, and bytes that are none are refused',()=>{
 for(const v of [0,127,128,300,2**28,'koryo','2027-02-29','2027-02-28','태권도 “x” <b>','',[],{},{a:[null,true,false,{k:'learn'}]},{name:['2099-12-31']}])assert.deepEqual(unpack(pack(v)),v);
 for(const bytes of [[],[0xe6,5],[0xe5,200,1,65],[0xe7,1,3,4],[0xe6,255,255,255,255,255,255,255,255,255],[0xff],[1,2],Array(50).fill(0).flatMap(()=>[0xe6,1]),[0xe5,1,0xff]])assert.throws(()=>unpack(bytes));
 const proto=unpack(pack(JSON.parse('{"__proto__":{"saved":true}}')));assert.equal(proto.saved,undefined);assert.equal({}.saved,undefined);
});

test('a link that is damaged, cut off, too long or written by hand does no harm',()=>{
 const good=PREFIX+lettersOf(collect(full().source));
 assert.equal(readCarryHash(''),null);assert.equal(readCarryHash('#main'),null);assert.equal(readCarryHash('#list=1.AA.0000'),null);
 for(const bad of [PREFIX,good.slice(0,60),good.slice(0,-1),good.replace(/.\.([0-9a-f]{4})$/,'_.$1').replace('__','A_'),good.replace('take=1.','take=1.A'),PREFIX+'x'.repeat(1e6),PREFIX+'%%%',PREFIX+'1.<script>.0000'])assert.deepEqual(readCarryHash(bad),{problem:'broken'},bad.slice(0,40));
 assert.deepEqual(readCarryHash(PREFIX+'2.AA.0000'),{problem:'newer'});
 assert.ok(readCarryHash(`${good}).`).data,'a bracket and a period after it');assert.ok(readCarryHash(good.replace(/(.{70})/g,'$1%0A')).data,'broken into lines');
 // Anybody can work out the check too.
 const forged=raw=>{const bytes=pack(raw);return readCarryHash(`${PREFIX}1.${toLetters(bytes)}.${checksum(bytes)}`,NOW);};
 assert.deepEqual(forged({}),{problem:'broken'});assert.deepEqual(forged([1,2]),{problem:'broken'});assert.deepEqual(forged({forms:[['../auth',1,1,1],['koryo',0,5,5]]}),{problem:'broken'});
 const {data}=forged({forms:[['koryo',1,2**40,2**40,99,20],['taegeuk-1',3,2**40,1,4,20],7,null],days:{koryo:['x',1.5,3,3,-1,900],evil:[1]},events:[['x'],[5,'2026-13-40','y'],[codeFor(one.id),'<b>','<b>',3000,'<b>']],
  words:['<b>',1],referee:'x',belt:{'__proto__':['a-b'],any:['<img src=x>','ask-form','ask-form']},tournament:{'all:both':'x'},plans:[{choice:{forms:{koryo:'new',evil:'new'},aim:'none',date:'',days:[1,2],minutes:20,from:'2026-12-24',name:'<img src=x onerror=alert(1)>\u202e'+'x'.repeat(500)},start:'2026-12-24',kept:[{d:'x'}],done:['nonsense'],more:'<b>'}],school:[['<b>x</b>','evil']]});
 assert.deepEqual(data.forms.map(f=>[f.form_id,f.studied_at]),[['taegeuk-1',null]],'a place that is not there, and a date far ahead');
 assert.deepEqual(data.days,{koryo:[3]});assert.deepEqual(data.belt,{any:['ask-form']});assert.deepEqual(data.tournament,{});assert.deepEqual(data.words,[1]);assert.deepEqual(data.school.levels,[]);
 assert.deepEqual(Object.keys(data.plans[0].choice.forms),['koryo']);assert.equal(Array.from(data.plans[0].choice.name).length,40);assert.ok(!data.plans[0].choice.name.includes('\u202e'));
 const to=browser(),results=addAll(data,lists,to.source),saved=createSavedStore(to.source).read();
 assert.equal(results.find(r=>r.part==='events').gone,1);assert.equal(results.find(r=>r.part==='words').gone,1);
 assert.deepEqual([...saved.values()].map(e=>[e.id,e.name,e.start]),[[one.id,one.name,null]],'an event has the name and the address that TKDflow has for it');
});

test('what does not fit in a link goes into a file, and the file is read like a link',()=>{
 const big=browser({'tkdflow.schoolForms.v1':{version:1,rev:1,levels:Array.from({length:30},(_,i)=>({id:`l${i}`,label:`${i} ${'띠'.repeat(57)}`,forms:Array.from({length:12},(_,j)=>({id:`f${i}x${j}`,name:`${j} ${'𝕏'.repeat(57)}`}))}))}});
 const all=collect(big.source);assert.equal(carryLink(all,ORIGIN),'');
 const {data}=readCarryFile(carryFile(all));assert.equal(data.school.levels.length,30);assert.equal(data.school.levels[29].forms.length,12);
 for(const text of ['','hello',`${PREFIX}1.AA.0000`,'x'.repeat(5e6)+PREFIX])assert.deepEqual(readCarryFile(text),{problem:'broken'});
 assert.match(FILE_NAME,/\.txt$/);
});

test('a browser that keeps nothing says so for each part, and what is refused is not called added',()=>{
 const refused=()=>{throw new Error('SecurityError');},data=sent(full()),results=addAll(data,lists,refused);
 assert.equal(results.length,10);assert.ok(results.every(r=>r.failed),JSON.stringify(results.filter(r=>!r.failed)));
 assert.ok(resultLines(results).every(l=>l.text===`this browser did not keep ${l.name==='Belt'?'it':'them'}`));
 assert.deepEqual(resultLines([{part:'plans',added:1,updated:0,same:2,full:1,gone:0,failed:false}])[0].text,'1 added, 2 here already, 1 not added: a browser keeps 6 plans. Delete one, then take them along again');
});

test('no two events, words or referee scenes have the same code',()=>{
 for(const ids of [events.map(e=>e.id),words,scenes])assert.equal(new Set(ids.map(codeFor)).size,ids.length);
 assert.deepEqual(needs(tidy({words:[1]})),{events:false,words:true,scenes:false});
});

test('a link that was made on December 24, 2026 still opens',()=>{
 const {data}=readCarryHash('#take=1.5wmA5gPmBsAD4_irBOP4qwQEFOYEyAEA4_irBOYGzgDj-KsE4_irBAQUgecByOYCAQKC5gLnBonnB4DnAsCewZyKn4vkJqqB5gMBAwWMFI3kJnSO5QNCZW6P5CZ0kOYAkeYC5CZ05CZ2kuUGYWJjMTIzk-cBweYCAwfnBYnnBoDnAcidip-L5CaqgeYDAQMFjBSN5CZ0j-QmdJDmAecCmuQmdZvmAecElaGW5gHIlwWYAZHmAuQmdOQmdpLlA3p6eoPmAuYE49DNgnTkJSnkJSng5gTjwY-iUeQlLeQlLeCE5gLj4d_9dePurfxUheYC5gHj5Oy8dOYB44KilwSG5wKv5gHlCGFzay1mb3Jt5RB0b3VybmFtZW50Omtvcnlv5gLlBXdhdGNo5QRzdG9wh-cBsOYB5QticmluZy13YXRlcojmAeYD5QpXaGl0ZSBiZWx0wOYB5QxPdXIgb3duIGZvcm0.b954',NOW);
 assert.deepEqual(contents(data,forms).map(c=>c.text),['3 forms: Taegeuk 1, Koryo, Chon-Ji','Days checked off under “Learn it part by part” in 1 lesson','2 practice plans: “Ben”; Koryo, with gaps','2 saved events','2 Korean words to practice','Referee practice: 2 answers','Belt test checklist: 3 checkmarks','First tournament checklists: 1 checkmark','My school’s forms: 1 level, 2 forms']);
 assert.deepEqual(data.plans[0].marks,{'taegeuk-2':[3,7]});assert.equal(data.forms[0].studied_at,'2026-12-20T10:00:00.000Z');
});
