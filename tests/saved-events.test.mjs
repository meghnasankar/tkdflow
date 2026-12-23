/* What is kept of a saved event, where, and how a change is told (js/lib/saved-events.js). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SAVED_KEY,savedRecord,createSavedStore,changeSince,datesInWords} from '../js/lib/saved-events.js';
import {eventFiltersFromParams,eventFiltersToParams} from '../js/lib/events.js';

const ev={id:'a',name:'Cup',year:2027,start:'2027-03-05',end:'2027-03-07',location:'Tulsa',eventUrl:'https://example.org/a',notes:'x',organization:'AAU'};
const storage=(fail={})=>{const m=new Map();return {fail,getItem(k){if(fail.get)throw new Error('no');return m.get(k)??null;},setItem(k,v){if(fail.set)throw new Error('full');m.set(k,v);}};};

test('two open tabs do not undo each other’s saves',()=>{
 const shared=storage(),one=createSavedStore(()=>shared),two=createSavedStore(()=>shared);
 assert.equal(one.save(ev),true);assert.equal(two.save({...ev,id:'b'}),true);one.remove(['a']);
 assert.deepEqual([...two.read().keys()],['b']);assert.deepEqual([...one.read().keys()],['b']);
});
test('a full or refused storage keeps the events in this page’s memory and says so; a later save that works keeps them all',()=>{
 const target=storage({set:true}),store=createSavedStore(()=>target);
 assert.equal(store.save(ev),false);assert.equal(store.persistent,false);assert.ok(store.read().has('a'));
 target.fail.set=false;assert.equal(store.save({...ev,id:'b'}),true);assert.deepEqual([...createSavedStore(()=>target).read().keys()],['a','b']);
 const refused=createSavedStore(()=>{throw new Error('refused');});assert.equal(refused.read().size,0);assert.equal(refused.save(ev),false);assert.equal(refused.read().size,1);
});
test('after a write that failed, the next good one keeps what another tab saved meanwhile, and not what was removed here',()=>{
 const shared=storage(),one=createSavedStore(()=>shared),two=createSavedStore(()=>shared);
 one.save(ev);two.save({...ev,id:'b'});shared.fail.set=true;assert.equal(one.save({...ev,id:'c'}),false);one.remove(['b']);
 shared.fail.set=false;two.save({...ev,id:'d'});assert.deepEqual([...one.read().keys()].sort(),['a','c','d'],'this page shows both');
 assert.equal(one.save({...ev,id:'e'}),true);assert.deepEqual([...two.read().keys()].sort(),['a','c','d','e']);
 two.save({...ev,id:'b'});assert.ok(one.read().has('b'),'saved again later');
});
test('stored data that is not ours is left out piece by piece',()=>{
 const target=storage();target.setItem(SAVED_KEY,JSON.stringify({version:1,events:[ev,null,7,{id:'x'},{...ev,id:'c',start:'soon',url:'http://example.org'}]}));
 const read=createSavedStore(()=>target).read();assert.deepEqual([...read.keys()],['a','c']);assert.equal(read.get('c').start,null);
 // A day or a year that no calendar has would stop the whole list.
 for(const [start,end] of [['9999-12-31','9999-12-31'],['2027-02-31','2027-03-02'],['1027-03-05','1027-03-06']])assert.equal(savedRecord({...ev,start,end}).start,null,start);
 for(const year of [1e300,99999,-1,'2027'])assert.equal(savedRecord({...ev,year}).year,null,String(year));assert.equal(savedRecord({...ev,start:'2028-02-29',end:'2028-03-01'}).start,'2028-02-29');
 for(const raw of ['[]','{','null','{"version":2,"events":[]}']){target.setItem(SAVED_KEY,raw);assert.equal(createSavedStore(()=>target).read().size,0,raw);}
});
test('a change of days or place is told, also from and to a date that is not announced; anything else is not',()=>{
 const record=savedRecord(ev),say=over=>changeSince(record,{...ev,...over},'en-US'),plain=text=>text?.replace(/\s/g,' ').replace(/ – /g,'–');
 assert.equal(say({}),null);assert.equal(say({notes:'new',name:'Big Cup'}),null);
 assert.equal(plain(say({start:'2027-03-12',end:'2027-03-14'}).text),'The date changed since you saved it: March 12–14, 2027 instead of March 5–7, 2027.');
 assert.equal(plain(say({start:null,end:null,location:'Dallas'}).text),'The date changed since you saved it: 2027, dates to be announced instead of March 5–7, 2027. The place changed too: Dallas instead of Tulsa.');
 assert.ok(changeSince(savedRecord({...ev,start:null,end:null}),ev,'en-US').dates);
 assert.equal(datesInWords({start:'2027-03-05',end:'2027-03-05'},'en-US'),'March 5, 2027');
});
test('canceled, postponed and planned again are changes; a word that is not one of them is not kept',()=>{
 const off={...ev,status:'cancelled'},late={...ev,status:'postponed'},say=(before,now)=>changeSince(savedRecord(before),now,'en-US')?.text;
 assert.equal(say(ev,off),'This event was canceled.');assert.equal(say(ev,late),'This event was postponed.');assert.equal(say(late,off),'This event was canceled.');
 assert.equal(say(off,off),undefined,'saved when it was canceled already');assert.equal(say({...ev,status:'scheduled'},ev),undefined);
 assert.match(say(late,{...ev,status:'scheduled',start:'2027-06-05',end:'2027-06-05'}),/^This event is no longer postponed\. The date changed since you saved it: June 5, 2027 instead of March 5/);
 assert.ok(!('status' in savedRecord({...ev,status:'scheduled'})));assert.ok(!('status' in savedRecord({...ev,status:'toString'})));
});
test('the saved view has an address, and the privacy notice names what is kept',()=>{
 assert.equal(eventFiltersFromParams('?status=saved',[]).status,'saved');assert.equal(String(eventFiltersToParams({status:'saved'})),'status=saved');
 assert.match(readFileSync(new URL('../about.html',import.meta.url),'utf8'),/<section id="privacy"[^]*Events that you save on the events page stay in this browser[^]*<\/section>/);
});
