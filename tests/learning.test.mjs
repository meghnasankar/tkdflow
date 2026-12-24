import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FORM_IDS,GUEST_KEY,learningRecord,validPatch,mergePatch,applyLearningPatch,resumePose,learningUrl,createBrowserLearningStore,studiedDate,isEarlierDay,daysAgo,sortLearning,formToRevisit} from '../js/lib/learning-model.js';
import {LearningState,learningMessage,watchDay} from '../js/lib/learning-service.js';
const NOW='2026-11-17T12:00:00Z',id='taegeuk-1';
const row=(over={})=>({form_id:id,saved:true,last_pose:5,pose_count:20,practised:false,studied_at:NOW,updated_at:NOW,...over});
const ok=data=>({data,error:null}),tick=()=>new Promise(r=>setTimeout(r,0));
const storage=()=>{const map=new Map();return {map,getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};};
const stateFor=store=>new LearningState({browserStore:createBrowserLearningStore(store),now:()=>NOW,ms:30});
test('learning IDs cover all 23 published lessons',()=>assert.deepEqual(FORM_IDS,JSON.parse(readFileSync(new URL('../data/forms.json',import.meta.url))).map(f=>f.id)));
test('untrusted saved records and patches cannot introduce routes, identity fields or invalid positions',()=>{
 for(const bad of [row({form_id:'../auth'}),row({last_pose:-1}),row({last_pose:20}),row({pose_count:0}),row({saved:'yes'}),row({last_pose:1.2})])assert.equal(learningRecord(bad),null);
 assert.deepEqual(validPatch({saved:true,user_id:'other',email:'ignored'}),{saved:true});
 for(const bad of [{last_pose:1},{pose_count:20},{last_pose:21,pose_count:20},{saved:'true'}])assert.equal(validPatch(bad),null);
 assert.equal(learningUrl('../auth',row()),'/forms.html');assert.equal(learningUrl(id,row()),'/taegeuk-1.html?resume=1#player');
 assert.equal(resumePose(row({last_pose:19}),12),11);assert.equal(resumePose(null,20),null);
});
test('My learning shows the forms right under its heading; where they are kept, the filters and the rest stand below, and what went wrong above',()=>{
 const html=readFileSync(new URL('../learning.html',import.meta.url),'utf8'),page=html.slice(html.indexOf('<div class="container learning-main">')),css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 const order=['id="learning-cards"','id="learning-plan"','id="learning-next"','id="learning-summary"','id="learning-tabs"','id="learning-order"','id="learning-status"','id="learning-retry"','id="learning-import"'].map(s=>page.indexOf(s));
 assert.ok(order.every(at=>at>0));assert.deepEqual(order,[...order].sort((a,b)=>a-b));
 assert.match(css,/\.learning-main\.has-problem \{ display:flex; flex-direction:column; \}\n\.has-problem > \.learning-state \{ order:-1; \}/);
 assert.match(page,/<div class="learning-state">\s*<p id="learning-status"[^]*?id="learning-retry"[^]*?<\/div>\s*<\/div>/);
});
test('bookmark changes preserve progress, and reset preserves the bookmark and can coalesce a later pose',()=>{
 const unsaved=applyLearningPatch(row(),id,{saved:false},NOW);assert.equal(unsaved.last_pose,5);
 const reset=applyLearningPatch(row({practised:true}),id,{reset:true},NOW);assert.equal(reset.saved,true);assert.equal(reset.last_pose,null);assert.equal(reset.practised,false);
 const patch=mergePatch({reset:true,saved:true},{last_pose:3,pose_count:20});assert.equal(patch.reset,true);
 const next=applyLearningPatch(row({practised:true}),id,patch,NOW);assert.equal(next.last_pose,3);assert.equal(next.practised,false);
 assert.equal(applyLearningPatch(row({saved:false}),id,{reset:true},NOW),null);
});
test('browser saves survive reload, discard malformed records and fail safely when storage is blocked',()=>{
 const s=storage(),first=createBrowserLearningStore(s);first.write([row()]);assert.equal(createBrowserLearningStore(s).read()[0].last_pose,5);
 s.map.set(GUEST_KEY,JSON.stringify({version:1,records:[row(),row({form_id:'unknown'})]}));assert.equal(createBrowserLearningStore(s).read().length,1);
 const blocked=createBrowserLearningStore(()=>{throw Error('blocked');});assert.deepEqual(blocked.read(),[]);assert.equal(blocked.write([row()]),false);assert.equal(blocked.read().length,1);
 assert.doesNotMatch(s.map.get(GUEST_KEY),/user_id|email|full_name/);
});
test('visitors save only in browser storage and receive accurate persistence wording',async()=>{
 const s=storage(),state=stateFor(s);await state.connect(null,null);state.update(id,{last_pose:4,pose_count:20,saved:true});
 assert.equal(state.get(id).last_pose,4);assert.equal(createBrowserLearningStore(s).read()[0].saved,true);assert.equal(learningMessage(state.snapshot()),'Your saved forms are kept on this device only. Sign in to see them on other devices too.');
});
test('account learning uses owner-bound RPCs and is never cached into visitor storage',async()=>{
 const s=storage(),state=stateFor(s),calls=[];
 const client={rpc:async(name,args)=>{calls.push([name,args]);return ok(name==='my_learning'?{version:1,records:[]}:{version:1,record:row({last_pose:3})});}};
 await state.connect(client,'account-a');state.update(id,{saved:true,last_pose:3,pose_count:20});await tick();
 assert.equal(calls[1][1].account_id,'account-a');assert.equal(calls[1][1].lesson_id,id);assert.equal(s.map.size,0);assert.equal(state.snapshot().pending,0);
 assert.match(learningMessage(state.snapshot()),/privately to your account/);
});
test('a failed account write remains visibly unsynced and retries without losing the intended change',async()=>{
 const state=stateFor(storage());let failed=true;
 const client={rpc:async name=>name==='my_learning'?ok({version:1,records:[row()]}):failed?{error:{code:'network'},data:null}:ok({version:1,record:row({saved:false})})};
 await state.connect(client,'a');state.update(id,{saved:false});await tick();assert.equal(state.get(id).saved,false);assert.equal(state.snapshot().pending,1);assert.match(state.snapshot().error,/not synced/);
 failed=false;await state.retry();assert.equal(state.snapshot().pending,0);assert.equal(state.snapshot().error,'');
});
test('an old in-flight response cannot expose another account’s learning after switching or signing out',async()=>{
 const s=storage(),state=stateFor(s);let release;
 const client={rpc:async(name,args)=>name==='my_learning'?ok({version:1,records:args.account_id==='a'?[row()]:[]}):new Promise(resolve=>{release=()=>resolve(ok({version:1,record:row({last_pose:8})}));})};
 await state.connect(client,'a');state.update(id,{last_pose:8,pose_count:20});await state.connect(client,'b');assert.equal(state.get(id),null);
 release();await tick();assert.equal(state.get(id),null);await state.connect(client,null);assert.equal(state.get(id),null);assert.equal(s.map.size,0);
});
test('newer queued bookmark choices survive an older progress response',async()=>{
 const state=stateFor(storage()),resolvers=[];
 const client={rpc:async name=>name==='my_learning'?ok({version:1,records:[row({saved:false})]}):new Promise(resolve=>resolvers.push(resolve))};
 await state.connect(client,'a');state.update(id,{last_pose:6,pose_count:20});state.update(id,{saved:true});
 resolvers.shift()(ok({version:1,record:row({saved:false,last_pose:6})}));await tick();assert.equal(state.get(id).saved,true);
 resolvers.shift()(ok({version:1,record:row({saved:true,last_pose:6})}));await tick();assert.equal(state.snapshot().pending,0);
});
test('a hanging read is bounded and never silently turns signed-in account state into browser state',async()=>{
 const state=stateFor(storage());await state.connect({rpc:()=>new Promise(()=>{})},'a');assert.equal(state.mode,'unavailable');assert.equal(state.update(id,{saved:true}),false);
});
test('browser import is explicit and preserves existing account study position',async()=>{
 const s=storage();createBrowserLearningStore(s).write([row({last_pose:8})]);const state=stateFor(s);let sent;
 const client={rpc:async(name,args)=>{if(name==='my_learning')return ok({version:1,records:[row({saved:false,last_pose:2})]});sent=args;return ok({version:1,record:row({last_pose:2})});}};
 await state.connect(client,'a');assert.equal(state.get(id).saved,false);state.importBrowser();await tick();assert.equal(sent.save_form,true);assert.equal(sent.pose_index,null);assert.equal(state.get(id).last_pose,2);
});
test('shared pose links override auto-resume and the player never marks practice automatically',()=>{
 const player=readFileSync(new URL('../js/pages/lesson-player.js',import.meta.url),'utf8'),ui=readFileSync(new URL('../js/lib/learning-ui.js',import.meta.url),'utf8');
 assert.match(player,/mountLessonLearning/);assert.match(ui,/!explicitPose&&!interacted/);assert.match(ui,/player.select\(resume,'resume'\)/);
 assert.doesNotMatch(ui,/practised:\s*true/);assert.match(ui,/Mark as practiced/);
});


test('quota failure keeps the latest in-memory change instead of rereading an older disk snapshot',()=>{
 const s=storage();s.setItem(GUEST_KEY,JSON.stringify({version:1,records:[row({last_pose:2})]}));
 const store=createBrowserLearningStore(s);store.read();s.setItem=()=>{throw Error('quota');};
 store.write([row({last_pose:9})]);assert.equal(store.read()[0].last_pose,9);assert.equal(store.persistent,false);
});
test('clearing visitor data in another tab empties the next browser-store read',()=>{
 const s=storage(),store=createBrowserLearningStore(s);store.write([row()]);s.map.clear();assert.deepEqual(store.read(),[]);
});


test('the first browser-ready notification already includes stored progress for auto-resume',async()=>{
 const s=storage();createBrowserLearningStore(s).write([row()]);const state=stateFor(s),seen=[];
 state.subscribe(snapshot=>{if(snapshot.mode==='browser')seen.push(snapshot.records);});await state.connect(null,null);
 assert.equal(seen[0][0].last_pose,5);
});


test('known under-age visitors are not invited to sign in, and blocked storage is still described accurately',()=>{
 assert.doesNotMatch(learningMessage({mode:'browser',persistent:true,allowAccount:false}),/sign in/i);
 assert.match(learningMessage({mode:'browser',persistent:false,allowAccount:false}),/page stays open/);
});


/* When a form was last studied. Local times, so that the results hold in every time zone the tests run in. */
const at=(y,m,d,hour=12,minute=0)=>new Date(y,m-1,d,hour,minute),dated=(form_id,date,over={})=>row({form_id,studied_at:date.toISOString(),updated_at:date.toISOString(),...over});
test('a page that still holds an old list changes only the form it saves, and never brings back what another page removed',async()=>{
 const s=storage(),lesson=stateFor(s),kept=stateFor(s),stored=()=>Object.fromEntries(createBrowserLearningStore(s).read().map(r=>[r.form_id,r]));
 await lesson.connect(null,null);lesson.update('koryo',{saved:true});lesson.update('do-san',{saved:true});await kept.connect(null,null);
 lesson.update('koryo',{last_pose:12,pose_count:52});lesson.update('koryo',{practised:true});
 kept.update('chon-ji',{saved:true});
 assert.equal(stored().koryo.last_pose,12,'the pose saved on the other page is still there');assert.equal(stored().koryo.practised,true);assert.equal(stored()['chon-ji'].saved,true);
 assert.equal(kept.get('koryo').last_pose,12,'and is shown from now on');
 lesson.update('do-san',{saved:false});assert.equal(stored()['do-san'],undefined);
 kept.update('koryo',{saved:false});assert.equal(stored()['do-san'],undefined,'a form removed on the other page does not come back');assert.equal(stored().koryo.last_pose,12);
});
test('reading an account’s list again shows the old one until the answer is there, and gives way to a newer save',async()=>{
 const answers=[],client={rpc:name=>name==='my_learning'?new Promise(done=>answers.push(done)):Promise.resolve(ok({version:1,record:row({saved:false})}))};
 const state=stateFor(storage()),list=(...records)=>answers.shift()(ok({version:1,records})),first=state.connect(client,'one');list(row());await first;
 const modes=[];state.subscribe(x=>modes.push(x.mode));
 let again=state.reread();assert.equal(state.get(id).last_pose,5);list(row({last_pose:9}));await again;assert.equal(state.get(id).last_pose,9);
 again=state.reread();state.update(id,{saved:false});await tick();list(row({last_pose:9}));await again;assert.equal(state.get(id).saved,false,'an answer from before the save does not undo it');
 again=state.reread();answers.shift()({data:null,error:{message:'offline'}});await again;assert.equal(state.get(id).saved,false);assert.equal(state.error,'');
 assert.ok(modes.every(mode=>mode==='account'),'the page is never emptied meanwhile');
});
test('the day of study is counted in calendar days of the visitor’s clock',()=>{
 const words=(then,now)=>daysAgo(studiedDate(dated(id,then),now),now),now=at(2026,12,23,1);
 assert.equal(words(at(2026,12,23,0,5),now),'today');
 assert.equal(words(at(2026,12,22,23,50),now),'yesterday','an hour ago, but before midnight');
 assert.equal(words(at(2026,12,21,0,5),at(2026,12,23,23,55)),'2 days ago','almost three times 24 hours');
 for(const [days,text] of [[3,'3 days ago'],[13,'13 days ago'],[14,'2 weeks ago'],[20,'2 weeks ago'],[21,'3 weeks ago'],[27,'3 weeks ago'],[28,'on November 25']])assert.equal(words(at(2026,12,23-days),now),text);
 assert.equal(words(at(2026,12,30),at(2027,3,1)),'on December 30, 2026','another year is named');
});
test('days with a clock change count as one day',()=>{
 const zone=process.env.TZ;
 try{process.env.TZ='America/New_York';for(const [y,m,d] of [[2027,3,13],[2027,3,14],[2027,11,6],[2027,11,7]])for(const h of [0,23])assert.equal(daysAgo(at(y,m,d,h),at(y,m,d+1,23-h)),'yesterday',`${y}-${m}-${d} ${h}:00`);}
 finally{if(zone===undefined)delete process.env.TZ;else process.env.TZ=zone;}
});
test('a missing date or a wrong clock gives no date rather than nonsense',()=>{
 const now=at(2026,12,23,23,58);
 for(const bad of [null,undefined,'','soon','1970-01-01T00:00:00Z','2001-05-05T10:00:00Z',at(2026,12,25).toISOString(),'2031-01-01T00:00:00Z'])assert.equal(studiedDate(row({studied_at:bad}),now),null,String(bad));
 assert.equal(studiedDate(dated(id,at(2026,12,20)),at(2019,1,1)),null,'a clock that runs years behind');
 const near=studiedDate(dated(id,at(2026,12,24,0,2)),now);assert.equal(daysAgo(near,now),'today','two clocks a few minutes apart around midnight');assert.ok(near<=now);
 assert.equal(studiedDate(null),null);assert.equal(isEarlierDay(null),false);
 assert.equal(studiedDate(row({last_pose:null,pose_count:null,studied_at:at(2026,12,20).toISOString()}),now),null,'only saved: a date left by a removed mark is not a study date');
});
test('both orders use the day of study, then the day of saving, and put forms without a usable date last',()=>{
 const now=at(2026,12,23),saved={last_pose:null,pose_count:null,studied_at:null};
 const rows=[dated('koryo',at(2026,12,20)),row({form_id:'do-san',studied_at:null,updated_at:null}),dated('taegeuk-1',at(2026,12,1)),dated('chon-ji',at(2026,12,10),saved),dated('dan-gun',at(2031,1,1))],ids=list=>list.map(r=>r.form_id);
 assert.deepEqual(ids(sortLearning(rows,false,now)),['koryo','chon-ji','taegeuk-1','do-san','dan-gun']);
 assert.deepEqual(ids(sortLearning(rows,true,now)),['taegeuk-1','chon-ji','koryo','do-san','dan-gun']);
 assert.equal(rows[0].form_id,'koryo','the given list is not changed');
});
test('the form to go back to is the saved or practiced one left longest, with two dated forms and never one studied today',()=>{
 const now=at(2026,12,23),old=dated('taegeuk-1',at(2026,12,1),{saved:false}),koryo=dated('koryo',at(2026,12,10)),done=dated('do-san',at(2026,12,5),{saved:false,practised:true}),today=dated('dan-gun',now);
 assert.equal(formToRevisit([old,koryo,done,today],now).form_id,'do-san');assert.equal(formToRevisit([old,koryo],now).form_id,'koryo');
 assert.equal(formToRevisit([koryo],now),null);assert.equal(formToRevisit([koryo,row({form_id:'chon-ji',last_pose:null,pose_count:null})],now),null,'a form that was only saved has no study date');
 assert.equal(formToRevisit([today,dated('koryo',now)],now),null);assert.equal(formToRevisit([],now),null);
});
test('a page left open is drawn again on the next day, and only then',()=>{
 let now=at(2026,12,23,22),draws=0,back;const doc={visibilityState:'visible',addEventListener:(type,fn)=>{assert.equal(type,'visibilitychange');back=fn;}};
 watchDay({emit:()=>draws++},doc,()=>now);
 back();assert.equal(draws,0);now=at(2026,12,24,7);doc.visibilityState='hidden';back();assert.equal(draws,0);
 doc.visibilityState='visible';back();back();assert.equal(draws,1);
});
test('taking the practiced mark away is not studying: the date stays, and marking moves it',()=>{
 const before='2026-11-05T09:00:00Z',marked=row({practised:true,studied_at:before});
 const removed=applyLearningPatch(marked,id,{practised:false},NOW);
 assert.equal(removed.practised,false);assert.equal(removed.studied_at,before);assert.equal(removed.updated_at,NOW);
 assert.equal(applyLearningPatch(removed,id,{practised:true},NOW).studied_at,NOW);
 assert.equal(applyLearningPatch(marked,id,{practised:false,last_pose:6,pose_count:20},NOW).studied_at,NOW,'the player was used as well');
});
