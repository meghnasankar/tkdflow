/* “My belt”: the list of the belts for the browser, and what is remembered of the one that somebody has chosen. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BELTS} from '../js/lib/belt-list.js';
import {BELT_KEY,beltForm,beltOf,beltStyle,createBeltStore,followBelt} from '../js/lib/my-belt.js';
import {otherForm} from '../js/lib/belt-choice.js';
import {beltList,listFile} from '../scripts/build-belts.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),forms=JSON.parse(read('data/forms.json')),data=JSON.parse(read('data/belts.json'));
const memory=(start={})=>{const kept=new Map(Object.entries(start));return {getItem:k=>kept.has(k)?kept.get(k):null,setItem:(k,v)=>{kept.set(k,String(v));},removeItem:k=>{kept.delete(k);},kept};};
const refused={getItem(){throw new Error('refused');},setItem(){throw new Error('refused');},removeItem(){throw new Error('refused');}};

test('the list for the browser is the one of data/belts.json, and each belt has a name of its own in addresses',()=>{
 assert.equal(read('js/lib/belt-list.js'),listFile());assert.deepEqual([...BELTS],beltList());
 assert.equal(BELTS.length,data.styles.flatMap(s=>s.belts).length);assert.equal(new Set(BELTS.map(b=>b.id)).size,BELTS.length);
 for(const {id} of BELTS)assert.match(id,/^(?:wt|itf|ata)(?:-[a-z]+)+$/);
 // Links and browsers keep these names: a new one may come, none of these may go.
 assert.deepEqual(BELTS.map(b=>b.id),['wt-white','wt-white-yellow','wt-yellow','wt-yellow-green','wt-green','wt-green-blue','wt-blue','wt-blue-red','wt-red','wt-red-black','wt-poom','wt-black',
  'itf-white','itf-white-yellow','itf-yellow','itf-yellow-green','itf-green','itf-green-blue','itf-blue','itf-blue-red','itf-red','itf-red-black','itf-black',
  'ata-white','ata-orange','ata-yellow','ata-camo','ata-green','ata-purple','ata-blue','ata-brown','ata-red','ata-red-and-black','ata-black']);
});
test('a belt has a page only if one of its forms has a lesson',()=>{
 for(const belt of BELTS){assert.equal(belt.page,belt.forms.length?`/belts/${belt.id}.html`:'',belt.id);for(const id of belt.forms)assert.equal(forms.find(f=>f.id===id)?.category,belt.org,`${belt.id} ${id}`);}
 for(const form of forms)assert.ok(BELTS.some(b=>b.forms.includes(form.id)),`${form.id} is on no belt`);
});
test('a chosen belt comes back with its usual form, and another form of the school only if it is one of that style',()=>{
 const box=memory(),store=createBeltStore(()=>box);
 assert.equal(store.read(),null);assert.equal(beltForm(undefined,store),'');assert.equal(beltStyle(store),'');
 assert.equal(store.keep('wt-green'),true);assert.deepEqual(JSON.parse(box.kept.get(BELT_KEY)),{belt:'wt-green'});
 assert.deepEqual([store.read().name,store.read().form,beltStyle(store)],['Green','taegeuk-3','wt']);
 store.keep('wt-green','taegeuk-3');assert.deepEqual(JSON.parse(box.kept.get(BELT_KEY)),{belt:'wt-green'},'the usual form is not written down');
 store.keep('wt-green','taegeuk-4');assert.equal(store.read().form,'taegeuk-4');assert.equal(beltForm(undefined,store),'taegeuk-4');
 store.keep('wt-green','chon-ji');assert.equal(store.read().form,'taegeuk-3','a pattern of another style is no form for this belt');
 store.keep('itf-red');assert.equal(store.read().name,'Red');assert.equal(store.read().form,'','no lesson for Hwa-Rang yet');assert.equal(beltForm(undefined,store),'joong-gun','so the pages begin with the last one before it that has a lesson');
 store.forget();assert.equal(store.read(),null);assert.equal(box.kept.size,0);
});
test('a belt without a lesson: the pages begin with the last form before it that has one, in the same style',()=>{
 for(const b of BELTS){
  const {form,begin}=createBeltStore(()=>memory({[BELT_KEY]:JSON.stringify({belt:b.id})})).read(),style=BELTS.filter(x=>x.org===b.org),at=style.indexOf(b),earlier=style.slice(0,at).flatMap(x=>x.forms);
  assert.equal(form,b.forms[0]||'',b.id);assert.equal(begin,form||earlier.at(-1)||style.flatMap(x=>x.forms)[0],b.id);
 }
});
test('a page takes the form only if it has it',()=>{
 const store=createBeltStore(()=>memory({[BELT_KEY]:'{"belt":"wt-blue"}'}));
 assert.equal(beltForm(id=>id==='taegeuk-5',store),'taegeuk-5');assert.equal(beltForm(id=>id==='koryo',store),'');
});
test('only for a belt whose form has no lesson a page says why it begins with another one',()=>{
 const say=id=>otherForm(createBeltStore(()=>memory({[BELT_KEY]:JSON.stringify({belt:id})})).read());
 assert.equal(otherForm(null),'');for(const b of BELTS)assert.equal(say(b.id)!=='',!b.forms.length&&b.later.length>0,b.id);
 assert.equal(say('ata-camo'),'Songahm 4 has no lesson here yet. The last ATA form with a lesson is Songahm 3.');assert.equal(say('itf-red'),'Hwa-Rang has no lesson here yet. The last ITF form with a lesson is Joong-Gun.');
 for(const b of BELTS.filter(b=>!b.forms.length&&b.later.length>1))assert.match(say(b.id),/ and [^.]+ have no lesson here yet\. The last (?:WT|ITF|ATA) form with a lesson is [^.]+\.$/,b.id);
});
test('Back to a page with the belt from before: it is loaded again, but not when somebody has chosen or pressed something on it',()=>{
 const target=inMain=>({closest:selector=>selector==='main'?inMain:selector==='button, summary'?{}:null}),link={closest:selector=>selector==='main'?{}:null};
 for(const [what,uses,change,want] of [['the same belt',[],false,0],['another belt',[],true,1],['another belt, after a choice',[['change',target({})]],true,0],['after a press',[['click',target({})]],true,0],['after a link',[['click',link]],true,1],['after the menu above the page',[['click',target(null)]],true,1]]){
  const box=memory({[BELT_KEY]:'{"belt":"wt-green"}'}),on={},show=[];let loads=0;
  followBelt(createBeltStore(()=>box),{document:{addEventListener:(type,f)=>{on[type]=f;}},addEventListener:(type,f)=>{assert.equal(type,'pageshow');show.push(f);},location:{reload(){loads++;}}});
  for(const [type,el] of uses)on[type]({target:el});if(change)box.setItem(BELT_KEY,'{"belt":"wt-blue"}');
  show[0]({persisted:false});assert.equal(loads,0,what);show[0]({persisted:true});assert.equal(loads,want,what);
 }
});
test('nonsense and a browser that keeps nothing are no belt and no error',()=>{
 for(const text of ['','{','null','7','"wt-green"','{"belt":7}','{"belt":"wt-gold"}','{"belt":"__proto__"}','[]'])assert.equal(createBeltStore(()=>memory({[BELT_KEY]:text})).read(),null,text);
 for(const form of ['7','{}','null','"../x"','"toString"'])assert.equal(createBeltStore(()=>memory({[BELT_KEY]:`{"belt":"wt-red","form":${form}}`})).read().form,'taegeuk-7',form);
 for(const source of [()=>refused,()=>{throw new Error('no storage');},()=>undefined]){const store=createBeltStore(source);assert.equal(store.read(),null);assert.equal(store.keep('wt-green'),false);store.forget();assert.equal(beltForm(undefined,store),'');}
 const box=memory();assert.equal(createBeltStore(()=>box).keep('wt-gold'),false);assert.equal(box.kept.size,0);assert.equal(beltOf('wt-gold'),null);
});
