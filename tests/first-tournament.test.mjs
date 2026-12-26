/* First-tournament guide: context URLs, scoped content, browser-only ticks,
   storage failures, print, sources, no-JS usefulness and no account use. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {ORGS,DISCIPLINES,DEFAULT_CONTEXT,STORAGE_KEY,parseContext,contextQuery,contextKey,contextLabel,parseScope,applies,eventsHref,progressText,createChecklistStore,storageMessage,eventChecklist} from '../js/lib/tournament-guide.js';
import {PROFILES} from '../js/referee/rules.js';
import {validateCommunity} from '../js/lib/validators.js';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('first-tournament.html');
const main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const items=[...main.matchAll(/<li data-item="([^"]+)"([^>]*)>([\s\S]*?)<\/li>/g)].map(([,id,attrs,body])=>({
 id,orgs:parseScope(attrs.match(/data-org="([^"]*)"/)?.[1]),disciplines:parseScope(attrs.match(/data-discipline="([^"]*)"/)?.[1]),body}));
const CONTEXTS=Object.keys(ORGS).flatMap(org=>Object.keys(DISCIPLINES).map(discipline=>({org,discipline})));
const OFFICIAL=/^https:\/\/(www\.usatkd\.org|aausports\.org|application\.aausports\.org|drive\.google\.com\/file\/d\/1POLryUPZUwdIX03Texak8eYgY9vKfxx2\/|assets\.contentstack\.io\/v3\/assets\/blteb7d012fc7ebef7f\/|atamartialarts\.com\/events\/|atamartialarts\.com\/media\/|www\.ataezsignup\.com\/|www\.aautkdaz\.com|americantaekwondounited\.com|www\.joinatu\.com|joinatu\.online|storage\.googleapis\.com\/mailerlite-uploads-prod\/1358458\/|image\.aausports\.org\/dnn\/tkd\/|www\.cdc\.gov\/heads-up\/|www\.worldtaekwondo\.org\/att_file\/|www\.koreataekwondo\.co\.kr\/ebook\/|www\.dtu\.de\/fileadmin\/|itftkd\.sport\/wp-content\/|itf-tkd\.org\/wp-content\/)/;   // the rule books behind “what judges look at”, the flyers of AAU and ATA events, and the CDC for the signs of a concussion

function memoryStorage(initial=null){
 const data=new Map(initial===null?[]:[[STORAGE_KEY,initial]]);
 return {data,getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{data.set(k,String(v));},removeItem:k=>data.delete(k)};
}

test('context comes from shareable query parameters, with safe defaults',()=>{
 assert.deepEqual(parseContext(''),DEFAULT_CONTEXT);
 assert.deepEqual(parseContext('?org=aau&discipline=sparring'),{org:'aau',discipline:'sparring'});
 assert.deepEqual(parseContext('?org=ATA&discipline=poomsae'),DEFAULT_CONTEXT,'unknown values fall back');
 assert.deepEqual(parseContext('?org=__proto__&discipline=constructor'),DEFAULT_CONTEXT);
 for(const ctx of CONTEXTS)assert.deepEqual(parseContext(contextQuery(ctx)),ctx,`round trip ${contextKey(ctx)}`);
 assert.equal(contextQuery(DEFAULT_CONTEXT),'','defaults keep a clean URL');
 assert.equal(contextQuery({org:'atu',discipline:'forms'}),'?org=atu&discipline=forms');
 assert.equal(contextKey({org:'usatkd',discipline:'sparring'}),'usatkd:sparring');
 assert.equal(contextLabel({org:'atu',discipline:'both'}),'American Taekwondo United · Forms and sparring');
 assert.equal(eventsHref('usatkd'),'/competitions.html?organization=USATKD&status=all');
 assert.equal(eventsHref('all'),'/competitions.html');
 assert.deepEqual(parseContext('?org=ata&discipline=forms'),{org:'ata',discipline:'forms'});
 assert.equal(eventsHref('ata'),'/competitions.html?organization=ATA&status=all');
});

test('a shared link keeps its choices in older Safari, where URLSearchParams has no size',()=>{
 const size=Object.getOwnPropertyDescriptor(URLSearchParams.prototype,'size');
 delete URLSearchParams.prototype.size;
 try{
  assert.equal(new URLSearchParams('a=1').size,undefined,'the older browser');
  assert.equal(contextQuery({org:'aau',discipline:'sparring'}),'?org=aau&discipline=sparring');
  assert.equal(contextQuery(DEFAULT_CONTEXT),'');
 }finally{if(size)Object.defineProperty(URLSearchParams.prototype,'size',size);}
});

test('scope matching shows general items everywhere and specific items only in their context',()=>{
 assert.equal(applies({},{org:'aau',discipline:'forms'}),true);
 assert.equal(applies({orgs:['usatkd']},{org:'aau',discipline:'both'}),false);
 assert.equal(applies({orgs:['usatkd']},{org:'all',discipline:'both'}),true,'"all organizations" shows every organization');
 assert.equal(applies({disciplines:['sparring']},{org:'all',discipline:'forms'}),false);
 assert.equal(applies({orgs:['atu'],disciplines:['sparring']},{org:'atu',discipline:'sparring'}),true);
 assert.deepEqual(parseScope(' usatkd  aau '),['usatkd','aau']);
});

test('ticks are kept separately for each organization and discipline view',()=>{
 const storage=memoryStorage(),known=new Set(items.map(i=>i.id));
 const store=createChecklistStore(storage,{known});
 assert.equal(store.set('usatkd:sparring',['pay-equipment','choose-packet']),true);
 assert.equal(store.set('aau:forms',['pay-forms']),true);
 const again=createChecklistStore(storage,{known});
 assert.deepEqual([...again.get('usatkd:sparring')].sort(),['choose-packet','pay-equipment']);
 assert.deepEqual([...again.get('aau:forms')],['pay-forms']);
 assert.equal(again.get('atu:both').size,0,'other views are unaffected');
 again.set('usatkd:sparring',[]);
 assert.equal(createChecklistStore(storage,{known}).get('usatkd:sparring').size,0);
 assert.deepEqual(Object.keys(JSON.parse(storage.data.get(STORAGE_KEY)).contexts),['aau:forms'],'empty views are removed');
 assert.equal(store.set('nope:forms',['pay-forms']),false,'unknown contexts are refused');
 const filtered=createChecklistStore(memoryStorage(),{known});
 filtered.set('all:both',['pay-forms','not-an-item','<img>','pay-forms']);
 assert.deepEqual([...filtered.get('all:both')],['pay-forms'],'unknown, unsafe and duplicate IDs are dropped');
 assert.doesNotMatch(storage.data.get(STORAGE_KEY),/@|name|email|age|weight|birth/i,'only item IDs are stored');
});

test('blocked, failing and corrupt storage are reported honestly and never crash',()=>{
 const blocked=createChecklistStore(()=>{throw new DOMException('denied','SecurityError');});
 assert.equal(blocked.state,'unavailable');
 assert.equal(blocked.set('all:both',['choose-packet']),false,'kept in memory only');
 assert.deepEqual([...blocked.get('all:both')],['choose-packet'],'the checklist still works this visit');
 assert.match(storageMessage(blocked.state),/latest checkmarks are kept only on this page/);assert.match(storageMessage(blocked.state),/saved here earlier may come back/);
 const quota=memoryStorage();quota.setItem=()=>{throw new DOMException('full','QuotaExceededError');};
 const full=createChecklistStore(quota);
 assert.equal(full.set('all:both',['choose-packet']),false);assert.equal(full.state,'write-failed','a failed write is not blocked storage');assert.equal(full.unsaved,true);
 for(const bad of ['{not json','{"version":2,"contexts":{}}','{"version":1,"contexts":[]}','null','"text"'])
  {const s=createChecklistStore(memoryStorage(bad));assert.equal(s.state,'corrupt',bad);assert.equal(s.get('all:both').size,0);}
 const corruptStorage=memoryStorage('{not json'),corrupt=createChecklistStore(corruptStorage);
 assert.equal(corrupt.state,'corrupt');assert.equal(corruptStorage.data.get(STORAGE_KEY),'{not json','unreadable data is not overwritten until a tick changes');
 assert.match(storageMessage('corrupt'),/could not be read/);
 corrupt.set('all:both',['choose-packet']);assert.equal(corrupt.state,'ok');assert.equal(JSON.parse(corruptStorage.data.get(STORAGE_KEY)).version,1);
 const mixed=createChecklistStore(memoryStorage(JSON.stringify({version:1,contexts:{'all:both':['choose-packet',5,null],'evil:key':['x'],'aau:sparring':'nope'}})));
 assert.equal(mixed.state,'ok');assert.deepEqual([...mixed.get('all:both')],['choose-packet']);assert.equal(mixed.get('aau:sparring').size,0);
 const none=createChecklistStore(()=>null);assert.equal(none.state,'unavailable');
});

test('progress is a concise count, and the reminder note appears once beside it',()=>{
 assert.equal(progressText(3,24,{org:'aau',discipline:'sparring'}),'3 of 24 items checked · AAU Taekwondo · Sparring');
 assert.equal(progressText(1,1,DEFAULT_CONTEXT),'1 of 1 item checked · All four organizations · Forms and sparring');
 for(const n of [0,5,24])assert.doesNotMatch(progressText(n,24,DEFAULT_CONTEXT),/ready|eligib|complete|all set|qualified|confirm/i);
 const tools=main.slice(main.indexOf('id="ft-tools"'),main.indexOf('<section class="ft-stage"'));
 assert.match(tools,/id="ft-progress"/);
 assert.equal((main.match(/do not confirm eligibility, registration or readiness/g)||[]).length,1,'the explanation is shown once');
 assert.match(tools,/do not confirm eligibility, registration or readiness/,'next to the count');
 assert.doesNotMatch(read('js/pages/first-tournament.js'),/eligib|readiness/,'the controller does not add a second copy');
});

test('checklist items are unique, correctly scoped and non-empty in every view',()=>{
 assert.ok(items.length>=40);
 assert.equal(new Set(items.map(i=>i.id)).size,items.length,'unique item IDs');
 for(const i of items){
  assert.match(i.id,/^[a-z0-9][a-z0-9-]{1,59}$/);
  for(const o of i.orgs)assert.ok(o!=='all'&&Object.hasOwn(ORGS,o),`${i.id}: org ${o}`);
  for(const d of i.disciplines)assert.ok(d!=='both'&&Object.hasOwn(DISCIPLINES,d),`${i.id}: discipline ${d}`);
  // Structure: checkbox, then ONE block label (inline badge + text), then an optional source link.
  const expected=new RegExp(`^<input type="checkbox" id="ft-i-${i.id}"><label for="ft-i-${i.id}" class="ft-item-label">([\\s\\S]*?)<\\/label>( <a class="ft-source" href="[^"]+">[^<]+<\\/a>)?$`);
  const parts=i.body.match(expected);
  assert.ok(parts,`${i.id}: checkbox + label + optional source, in that order`);
  const label=parts[1];
  assert.doesNotMatch(label,/<(input|a|div|p|ul|label)\b/,`${i.id}: the label holds only inline text and an optional badge`);
  // The day in order has a short lead at each point, and a few words for one organization. Every other label is plain text.
  const bare=label.replace(/<span class="badge badge-navy">Organizer rule<\/span> /,'');
  assert.match(i.id.startsWith('day-')?bare.replace(/^<strong>[A-Z][^<]+\.<\/strong> /,'').replace(/<\/?span(?: data-chosen="\w+"(?: hidden)?)?>/g,''):bare,/^[^<]{12,}$/,`${i.id}: the label's text is plain and readable`);
  if(/Organizer rule/.test(label))assert.match(label,/^<span class="badge badge-navy">Organizer rule<\/span> \S/,`${i.id}: the badge is inline at the start of the label`);
 }
 const stages=[...main.matchAll(/<section class="ft-stage"[\s\S]*?<\/section>/g)].map(m=>m[0]);
 assert.equal(stages.length,5);
 for(const ctx of CONTEXTS)for(const [n,stage] of stages.entries()){
  const ids=[...stage.matchAll(/data-item="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(items.filter(i=>ids.includes(i.id)).some(i=>applies(i,ctx)),`stage ${n+1} has items for ${contextKey(ctx)}`);
 }
 for(const org of ['usatkd','aau','atu','ata'])assert.ok(items.some(i=>i.orgs.includes(org)),`${org} has specific items`);
 for(const d of ['forms','sparring'])assert.ok(items.some(i=>i.disciplines.includes(d)),`${d} has specific items`);
});

test('organizer-rule badges and external links point to dated official sources',()=>{
 const RULES={usatkd:/<a class="ft-source" href="https:\/\/(?:www\.usatkd\.org\/|assets\.contentstack\.io\/v3\/assets\/blteb7d012fc7ebef7f\/[^"]*USATKD_)/,aau:/<a class="ft-source" href="https:\/\/drive\.google\.com\/file\/d\/1POLryUPZUwdIX03Texak8eYgY9vKfxx2\//,ata:/<a class="ft-source" href="https:\/\/atamartialarts\.com\/events\/tournament-rules\//,atu:/<a class="ft-source" href="https:\/\/storage\.googleapis\.com\/mailerlite-uploads-prod\/1358458\//};
 for(const i of items.filter(i=>/Organizer rule/.test(i.body))){assert.equal(i.orgs.length,1,i.id);assert.match(i.body,RULES[i.orgs[0]],`${i.id} cites its own organization's rules`);}
 for(const i of items.filter(i=>/ft-source/.test(i.body))){const href=i.body.match(/href="([^"]+)"/)[1];assert.match(href,OFFICIAL,`${i.id}: ${href}`);}
 const external=[...main.matchAll(/href="(https?:[^"]+)"/g)].map(m=>m[1].replace(/#page=\d+$/,''));   // a link may open the page that is meant
 for(const href of external){assert.match(href,/^https:/,href);assert.match(href,OFFICIAL,`only official organizer sources: ${href}`);}
 const sources=main.slice(main.indexOf('id="ft-sources"'));
 for(const href of new Set(external))assert.ok(sources.includes(`href="${href}"`),`listed in Sources: ${href}`);
 assert.match(sources,/last checked on December 23, 2026\. AAU’s own website could not be opened that day, so the three AAU web pages below were last read on November 17, 2026/);
 assert.equal((sources.match(/href="https:\/\/(application\.)?aausports\.org\//g)||[]).length,3,'the three pages the note means');
 assert.match(sources,/The part for parents, with the flyers, packets and CDC pages, was read on December 24, 2026/);
 assert.match(sources,/historical 2026 example/);
});

test('content keeps organizations distinct and avoids unsupported or universal claims',()=>{
 const text=main.replace(/<[^>]+>/g,' ');
 assert.match(text,/not\s+the ATA/);assert.match(text,/not\s+the Asian Taekwondo Union/);
 assert.match(text,/do not carry over to another organization’s events/);
 assert.match(text,/a spectator ticket is not an athlete entry or a coach pass/);
 assert.match(text,/current online coach certification and an event coaching pass/);
 assert.match(text,/Ask your instructor whether a local or open event suits your first tournament\./);
 assert.doesNotMatch(text,/Most students start|most welcoming/);
 assert.doesNotMatch(text,/\b(Adidas|Daedo|KP&P|KPNP|Mooto|Century|Macho|Hayabusa|Proforce)\b/i,'no brand claims');
 // Prices stand only in the part for parents, as examples of one event each; the signs of a concussion only there too, from the CDC.
 const elsewhere=[main.slice(0,main.indexOf('id="ft-parents"')),main.slice(main.indexOf('id="ft-checklist"'))].join(' ').replace(/<ul class="ft-sources">[\s\S]*?<\/ul>/,'').replace(/<[^>]+>/g,' ');
 assert.doesNotMatch(elsewhere,/\$\s?\d|USD\s?\d|\b\d+\s?dollars/i,'no fees');
 assert.doesNotMatch(elsewhere.replace('the signs of a concussion are the CDC’s','').replaceAll('Signs of a concussion',''),/diagnos|concussion|treatment/i,'no medical advice');
 assert.doesNotMatch(text,/weight[- ]cut|dehydrat|diagnos|treatment/i,'no medical or weight-cutting advice');
 assert.doesNotMatch(text,/you (are|will be) (eligible|qualified|ready)/i);
 assert.equal((text.match(/current packet|event’s official packet/g)||[]).length<=3,true,'one clear packet note, not repeated cautions');
 assert.match(text,/Exact 2027 dates were still to be announced on November 17, 2026/);
 assert.match(text,/ATU announced May 28–29, 2027, for Nationals at the Gas South Convention Center in Duluth, Georgia/);
});

const part=(from,to)=>{const start=main.indexOf(from);assert.ok(start>=0,from);return main.slice(start,main.indexOf(to,start));};
const plain=x=>x.replace(/<[^>]+>/g,'').replace(/\s+/g,' ');

test('AAU statements come from the handbook in force since November 1, 2026, the one the referee pages use',()=>{
 const url='https://drive.google.com/file/d/1POLryUPZUwdIX03Texak8eYgY9vKfxx2/view?usp=sharing',card=part('id="ft-org-aau"','</article>');
 assert.ok(card.includes(`<a href="${url}">AAU Taekwondo handbook</a>`));assert.ok(read('referee-guide.html').includes(url));
 assert.doesNotMatch(html,/25-26-AAUTKDHandbook|2025–26 handbook/,'the edition it replaced');
 for(const fact of [/in effect since November 1, 2026/,/combined forms \(forms of different styles in one division\), sport poomsae, point and continuous-point sparring, and Olympic-style sparring/,/first has to compete at a district or regional qualifier/,/age on December 31/,/Every coach at an AAU event must have a current certification/])assert.match(plain(card),fact);
});

test('ATA has a card, a choice and checklist points of its own, and is kept apart from ATU',()=>{
 assert.match(main,/<option value="atu">American Taekwondo United \(ATU\)<\/option>\s*<option value="ata">ATA Martial Arts<\/option>/);
 const card=part('id="ft-org-ata"','</article>'),text=plain(card);
 assert.match(text,/It is not ATU \(American Taekwondo United\)/);assert.match(plain(part('id="ft-org-atu"','</article>')),/It is not the ATA \(American Taekwondo Association/);
 for(const fact of [/current ATA membership, you train regularly at an ATA-licensed school or club, and your instructor agrees/,/Class C is an in-school tournament, only for students of the school owner or owners who hold it\. Classes A and B are regional/,/needs an account at ATAezsignup/,/sign up by 8:00 a\.m\. Central Time on the Wednesday before\. After that you can still sign up at the event, at a higher price/,/traditional forms, traditional weapons, combat weapons sparring, point sparring or one-steps/,/white belts do not need the patch/,/do not give the schedule or the fee of each event\. The school or host decides/])assert.match(text,fact);
 for(const href of ['https://atamartialarts.com/events/tournament-rules/ata-tournament-rules-for-2026-2027/','https://atamartialarts.com/events/tournament-faqs/','https://www.ataezsignup.com/','/competitions.html?organization=ATA&amp;status=all'])assert.ok(card.includes(`href="${href}"`),href);
 assert.deepEqual(items.filter(i=>i.orgs.includes('ata')).map(i=>i.id),['ata-class','ata-registration','ata-hand-pads','ata-foot-pads','ata-chest','ata-sparring-gear']);
 assert.equal(items.filter(i=>i.orgs.includes('ata')&&i.orgs.includes('atu')).length,0);
 // The rules name a closing date for regional tournaments, so nothing on the page may deny it.
 assert.doesNotMatch(text,/no closing date/);assert.match(plain(items.find(i=>i.id==='ata-registration').body),/regional tournament, do it by 8:00 a\.m\. Central Time on the Wednesday before/);
});

test('ATA: who may do one-steps and creative events, and what coaching from the side can cost',()=>{
 const text=plain(part('id="ft-org-ata"','</article>'));
 assert.match(text,/One-steps are for white, orange and yellow belts, who may do point sparring too/);
 assert.match(text,/For a creative or Xtreme event you must also enter the traditional event that goes with it/);
 assert.match(text,/must leave the ring area\. If that person stays, the competitor is disqualified/);
});

test('the sparring card names whose rules its link explains, because ATA families see it too',()=>{
 assert.match(part('<div class="pair-card" data-discipline="sparring">','</div>'),/#rg-winning">[^<]*\(World Taekwondo and AAU\)<\/a>/);
});

test('how forms are judged: points, deductions, time limit and restart, each with its rule book, article and page',()=>{
 const usat=part('aria-labelledby="ft-judged-usatkd"','</section>'),text=plain(usat);
 assert.match(text,/in effect from January 1, 2027\. Each judge gives up to 10 points/);assert.match(text,/Accuracy, 4 points/);assert.match(text,/Presentation, 6 points: speed and power \(2\), rhythm and tempo \(2\), and expression of energy \(2\)/);
 const costs=[...usat.slice(0,usat.indexOf('</table>')).matchAll(/<tr><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)].map(m=>[m[1].split(/[:,]/)[0],m[2]]);
 assert.deepEqual(costs,[['A small mistake','0.1 each time'],['A big mistake','0.3 each time'],['Starting the form again','0.6'],['Finishing after the time limit','0.3'],['Crossing the boundary line with both feet','0.3']]);
 assert.match(text,/time limit, which is 90 seconds/);
 for(const cite of ['Art. 15, p. 27','Art. 16.1.2, p. 29','Art. 16.1.4, p. 31','Art. 10, p. 20','Art. 18, p. 35','Traditional Poomsae rules, Art. 4.1.3, p. 5; Art. 5, p. 9; Art. 7, p. 11; Art. 8, p. 12; Art. 16, p. 21'])assert.ok(text.includes(cite),cite);
 // The other organizations judge differently, and only what was read is stated.
 const aau=plain(part('aria-labelledby="ft-judged-aau"','</section>')),atu=plain(part('aria-labelledby="ft-judged-atu"','</section>')),ata=plain(part('aria-labelledby="ft-judged-ata"','</section>'));
 assert.match(aau,/technique \(up to 5\), power \(4\), focus \(3\), rhythm \(2\) and grace \(1\), then raises a flag/);assert.match(aau,/Ch\. 7, Art\. II, pp\. 115–116/);assert.match(aau,/Sport poomsae:[\s\S]*You may start again once, which costs 0\.6\.[\s\S]*Art\. 7\.5, p\. 99/);
 assert.match(aau,/a form from the list for their rank or a lower rank[\s\S]*With a form that is not allowed for your rank, you can be disqualified\. Ch\. 7, Art\. IV, pp\. 117–118; Art\. V\.B\.5, p\. 119/);
 assert.match(plain(part('id="ft-judged-practice"','</ul>')),/In USA Taekwondo poomsae and AAU sport poomsae, a small slip costs 0\.1 and a new start costs 0\.6/);
 assert.match(atu,/found no page where ATU explains how forms are scored, so ask the organizer/);assert.match(atu,/packet, p\. 6/);
 assert.match(ata,/Each judge gives 1 to 9 points by comparing you with the others in your ring/);assert.match(ata,/You get one try/);assert.match(ata,/four or more moves in a row/);
 // The rules of two ITF organizations were read on December 24, 2026; which of them an event uses, only its organizer knows.
 const itf=plain(part('aria-labelledby="ft-judged-itf"','</section>'));
 assert.match(itf,/There is more than one ITF, and each has its own rules\. These points are from the tournament rules of two of them: the ITF at itftkd\.sport \(2026\) and the ITF at itf-tkd\.org \(2026\)\. The words are ours\. Ask the organizer whose rules your event uses/);assert.match(itf,/Version 2026-1, page 66/);assert.match(itf,/ITF Tournament Rules \(2026\), pages 36, 37, 38, 39/);
});

test('the forms for each belt are USA Taekwondo’s list, and every number opens that lesson',()=>{
 const belts=part('aria-labelledby="ft-belt-forms"','</section>');
 const rows=[...belts.matchAll(/class="belt belt-(\w+)">[\s\S]*?<\/span>(\w+)<\/span> <span class="ft-geup">([^<]+)<\/span><\/th><td>([\s\S]*?)<\/td>/g)].map(([,color,name,geup,cell])=>[color,name,geup,[...cell.matchAll(/<a href="\/taegeuk-(\d)\.html"><span class="sr-only">Taegeuk <\/span>(\d)<\/a>/g)].map(m=>{assert.equal(m[1],m[2]);return Number(m[1]);})]);
 assert.deepEqual(rows,[['yellow','Yellow','8th and 7th geup',[1,2]],['green','Green','6th and 5th geup',[1,2,3,4]],['blue','Blue','4th and 3rd geup',[3,4,5,6]],['red','Red','2nd and 1st geup',[4,5,6,7,8]]]);
 const ages=[...belts.slice(belts.indexOf('ft-ages')).matchAll(/<th scope="row">([^<]+)<\/th><td>([\s\S]*?)<\/td>/g)].map(m=>[m[1],plain(m[2])]);
 assert.deepEqual(ages.slice(0,3),[['6–11','Taegeuk 4 to 8, Koryo, Keumgang'],['12–14','Taegeuk 4 to 8, Koryo, Keumgang, Taebaek'],['15–17','Taegeuk 5 to 8, Koryo, Keumgang, Taebaek, Pyongwon']]);
 for(const [,file] of part('id="ft-judged"','id="ft-checklist"').matchAll(/href="\/([a-z0-9-]+\.html)"/g))assert.ok(existsSync(new URL('../'+file,import.meta.url)),file);
 assert.match(plain(belts),/Art\. 7, pp\. 12–15; Art\. 8, pp\. 16–17\. AAU handbook, Ch\. 6, Art\. 3\.3, p\. 95; Art\. 4, p\. 96/);
 assert.match(plain(belts),/The list has no line for white belts/);
 const css=read('css/tournament.css');assert.match(css,/\.ft-chips a \{[^}]*min-width: 44px; min-height: 44px/,'a finger hits one number');
 // With letters at 200% on a 320 px phone, long words break instead of being cut off.
 assert.match(css,/@media \(max-width: 480px\) \{[^@]*\.ft-ages td \{ overflow-wrap: anywhere; \}/);assert.match(css,/@media \(max-width: 480px\) \{[^@]*\.ft-traditional \{ table-layout: fixed; \}[^@]*\.ft-traditional th, \.ft-traditional td \{ overflow-wrap: anywhere; \}/);
 assert.match(css,/\.page-hero \.section-label, \.ft-main \.section-label \{ overflow-wrap: anywhere; \}/);
});

test('traditional poomsae has its own list, and the belt table says that it is not that list',()=>{
 const start=main.indexOf('id="ft-traditional"'),trad=main.slice(start,main.indexOf('</section>',start)),text=plain(trad);
 const rows=[...trad.matchAll(/<tr><th scope="row">([^<]+)<\/th><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><\/tr>/g)].map(m=>[m[1],plain(m[2]).replace(/&nbsp;/g,' '),plain(m[3])]);
 assert.deepEqual(rows,[
  ['Yellow','Taegeuk 1, 2; Palgwe 1, 2','Chon-Ji, Dan-Gun'],['Green','Taegeuk 1, 2; Palgwe 3, 4','Do-San, Won-Hyo'],['Blue','Taegeuk 5, 6; Palgwe 5, 6','Yul-Gok, Joong-Gun'],
  ['Red','Taegeuk 7, 8; Palgwe 7, 8','Toi-Gye, Hwa-Rang, Choong-Moo'],['Black, 1st dan','Koryo','Kwang-Gae, Po-Eun, Ge-Baek']]);
 assert.match(text,/With any other form you are disqualified/);assert.match(text,/There are three divisions/);
 assert.match(text,/30\.0 or higher\), black belts may enter traditional poomsae or the poomsae with points described above, but not both/);assert.match(text,/Art\. 4\.1\.3, p\. 5/);
 const belts=part('aria-labelledby="ft-belt-forms"','</section>'),before=belts.slice(0,belts.indexOf('<table'));
 assert.match(before,/<strong>This list is only for those two events\.<\/strong>/);
 assert.match(before,/<span data-org="usatkd">Traditional poomsae[^<]*<a href="#ft-traditional">/);assert.match(before,/<span data-org="aau">AAU combined forms has a list of its own/);
});

test('page: choosing an organization or a discipline shows only its judging, with the belt list for both that use it',async()=>{
 const mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),itf=[];   // itf: whether the part about ITF events shows, and the link to it
 const shown=async query=>{
  const env=installDom({url:`https://tkdflow.com/first-tournament.html${query}`});
  try{
   parseInto(env.doc,env.doc.body,mainHtml);
   // The test DOM has no :not(), which the page uses to leave the checklist rows out.
   const find=env.doc.querySelectorAll.bind(env.doc);
   env.doc.querySelectorAll=query=>query.split(',').flatMap(one=>{const [want,not]=one.split(':not(');return find(want).filter(el=>!not||!el.matches(not.slice(0,-1)));});
   await import(`../js/pages/first-tournament.js?run=judged-${encodeURIComponent(query)}`);await settle(4);
   const visible=el=>{for(let e=el;e;e=e.parentNode)if(e.hidden)return false;return true;};
   const shownText=el=>el.hidden?'':el.childNodes.map(n=>n.childNodes?.length?shownText(n):n.textContent).join('');
   const drawn=/You do not choose the form in these two events\. One or two forms are drawn/;
   const ids=['ft-org-ata','ft-org-atu','ft-judged-usatkd','ft-judged-aau','ft-judged-atu','ft-judged-ata','ft-belt-forms','ft-judged-practice'].filter(id=>visible(env.doc.getElementById(id)));
   itf.push([env.doc.getElementById('ft-judged-itf'),env.doc.querySelector('a[href="#ft-judged-itf"]')].map(visible));
   return {ids,ages:visible(env.doc.querySelector('.ft-ages')),drawn:drawn.test(shownText(env.doc.getElementById('ft-belt-forms').parentNode)),toc:visible(env.doc.querySelector('.ft-toc a[href="#ft-judged"]')),label:env.doc.getElementById('ft-print-context').textContent};
  }finally{env.restore();}
 };
 assert.deepEqual(await shown('?org=ata'),{ids:['ft-org-ata','ft-judged-ata','ft-judged-practice'],ages:false,drawn:false,toc:true,label:'Showing guidance for ATA Martial Arts · Forms and sparring.'});
 assert.deepEqual(await shown('?org=aau&discipline=forms'),{ids:['ft-judged-aau','ft-belt-forms','ft-judged-practice'],ages:false,drawn:true,toc:true,label:'Showing guidance for AAU Taekwondo · Forms.'});
 const sparring=await shown('?org=usatkd&discipline=sparring');assert.deepEqual([sparring.ids,sparring.toc],[[],false]);
 // None of the four organizations is an ITF: whoever has chosen one does not read about ITF events; without a choice, or with “my school”, the part is there.
 assert.deepEqual(itf.splice(0),[[false,false],[false,false],[false,false]]);
 for(const query of ['','?org=school'])await shown(query);assert.deepEqual(itf,[[true,true],[true,true]]);
});

test('the page is useful without JavaScript and filters/print are enhancements',()=>{
 // The choice is there from the start, so that nothing moves when the script comes; without JavaScript a style sheet of its own hides it.
 assert.match(html,/<form class="ft-context" id="ft-context" action="\/first-tournament\.html" method="get" aria-labelledby="ft-context-title">/);
 assert.match(html.slice(0,html.indexOf('</head>')),/<noscript><link rel="stylesheet" href="\/css\/tournament-noscript\.css"><\/noscript>/);assert.match(read('css/tournament-noscript.css'),/^\.ft-context \{ display: none; \}$/m);
 assert.match(html,/<div class="ft-tools" id="ft-tools" hidden>/);
 assert.match(html,/<noscript><p class="field-help">All organizations and both disciplines are shown\./);
 for(const id of ['ft-levels','ft-organizations','ft-disciplines','ft-judged','ft-checklist','ft-questions','ft-glossary','ft-sources'])assert.match(main,new RegExp(`id="${id}"`));
 assert.equal((main.match(/<dt>/g)||[]).length>=13+3,true,'glossary and event levels are static content');
 assert.deepEqual([...main.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),[...Object.keys(ORGS),...Object.keys(DISCIPLINES)]);
 assert.match(main,/<label for="ft-org">Organization<\/label>/);assert.match(main,/<label for="ft-discipline">What will you or your child enter\?<\/label>/);
 const css=read('css/tournament.css'),print=css.slice(css.indexOf('@media print'));
 for(const hiddenPart of ['header','footer','.page-hero','.ft-context','.ft-actions','#ft-glossary'])assert.ok(print.includes(hiddenPart),`print hides ${hiddenPart}`);
 assert.match(print,/\[hidden\] \{ display: none !important; \}/,'print shows only the chosen context');
 assert.match(main,/id="ft-print-context">Showing guidance for all four organizations, forms and sparring\./);
});

test('the guide uses no account, personal data, network or cloud service',()=>{
 const page=read('js/pages/first-tournament.js'),lib=read('js/lib/tournament-guide.js');
 for(const src of [page,lib]){
  assert.doesNotMatch(src,/account-service|getAccountService|supabase|fetch\(|XMLHttpRequest|sendBeacon|auth\.|sessionStorage/);
  assert.doesNotMatch(src,/innerHTML|insertAdjacentHTML|eval\(/);
 }
 assert.deepEqual([...page.matchAll(/from '([^']+)'/g)].map(m=>m[1]),['../lib/tournament-guide.js']);
 assert.match(page,/history\.replaceState\(null,'',`\$\{location\.pathname\}\$\{contextQuery\(ctx\)\}\$\{location\.hash\}`\)/,'shareable URL without reloading');
 assert.match(page,/window\.addEventListener\('popstate'/);
 assert.match(page,/addEventListener\('storage'/,'other tabs stay in sync');
 assert.match(page,/\$\('ft-print'\)\.addEventListener\('click',\(\)=>\{printsDay\(false\);window\.print\(\);\}\)/);
 assert.match(page,/checkmarks are not shared/,'copied links share the view, not personal ticks');
 assert.doesNotMatch(html,/<input(?![^>]*type="checkbox")[^>]*>/,'no text fields: no personal data is collected');
});

test('the guide is discoverable from Events, Community resources and the footer',()=>{
 const pages=JSON.parse(read('layout/pages.json')).pages,page=pages.find(p=>p.file==='first-tournament.html');
 assert.equal(page.sitemap,true);assert.equal(page.key,'events');assert.ok(!page.noindex);
 assert.match(read('sitemap.xml'),/first-tournament\.html/);
 const events=read('competitions.html');
 assert.match(events,/<p class="events-guide-link">First tournament\? <a href="\/first-tournament\.html">Use our checklists<\/a><\/p>/);
 assert.ok(events.indexOf('class="events-guide-link"')<events.indexOf('id="event-filters"'),'before the search box, where someone new to tournaments sees it');
 assert.match(events,/<p>Checklists for USA Taekwondo, AAU, ATU and ATA events are in the <a href="\/first-tournament\.html">first-tournament guide<\/a>\./,'and again below the list');
 assert.match(read('competitions.html'),/<p id="events-overview">/,'the events summary element is unchanged');
 const community=JSON.parse(read('data/community.json'));
 assert.equal(validateCommunity(community),null);
 const entry=community.posts.find(p=>p.id==='first-tournament');
 assert.equal(entry.url,'first-tournament.html');assert.equal(entry.kind,'Competition guide');
 assert.match(read('js/pages/community.js'),/'Competition guide':'trophy'/);
 assert.match(read('layout/footer.html'),/href="\/first-tournament\.html">First tournament guide</);
});

test('checklist rows lay out as checkbox column + label column, so badges never wrap letter by letter',()=>{
 const css=read('css/tournament.css');
 const rule=sel=>css.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')} \\{([^}]*)\\}`))?.[1]||'';
 assert.match(rule('.ft-items li'),/display: grid; grid-template-columns: 20px minmax\(0, 1fr\)/);
 assert.match(rule('.ft-items input'),/grid-column: 1/);
 assert.match(rule('.ft-item-label'),/grid-column: 2; display: block; min-width: 0/);
 assert.match(rule('.ft-item-label .badge'),/display: inline-block; white-space: nowrap/);
 assert.match(rule('.ft-source'),/grid-column: 2/);
 assert.doesNotMatch(css,/\.ft-items label \{[^}]*display: flex/,'no flex label that would squeeze the badge');
 const sourced=items.filter(i=>/Organizer rule/.test(i.body));
 assert.ok(sourced.some(i=>i.id==='usat-sport80')&&sourced.some(i=>i.id==='usat-safesport'),'the items seen in QA are covered');
});

/* ── recovery, other tabs and unreadable data (item 45) ─────────────── */
function faulty(init){const s=memoryStorage(init),f={write:0,read:0};const set=s.setItem.bind(s),get=s.getItem.bind(s);
 s.setItem=(k,v)=>{if(f.write>0){f.write--;throw new DOMException('full','QuotaExceededError');}set(k,v);};
 s.getItem=k=>{if(f.read>0){f.read--;throw new DOMException('read','SecurityError');}return get(k);};return {s,f};}
const stored=s=>JSON.parse(s.data.get(STORAGE_KEY)).contexts;
test('a failed save is retried on the next tick and then stores every unsaved view',()=>{
 const known=new Set(items.map(i=>i.id)),{s,f}=faulty(),store=createChecklistStore(s,{known});
 store.set('all:both',['choose-packet']);
 f.write=1;assert.equal(store.set('aau:forms',['pay-forms']),false);
 assert.equal(store.state,'write-failed');assert.equal(store.unsaved,true);
 assert.deepEqual(stored(s),{'all:both':['choose-packet']},'the older saved ticks are untouched');
 assert.match(storageMessage('write-failed'),/latest checkmarks couldn’t be saved/);assert.match(storageMessage('write-failed'),/tries again when you check/);assert.match(storageMessage('write-failed'),/checkmarks last saved here come back/);
 assert.equal(store.set('usatkd:sparring',['pay-equipment']),true);
 assert.deepEqual(stored(s),{'all:both':['choose-packet'],'aau:forms':['pay-forms'],'usatkd:sparring':['pay-equipment']},'the retry stores the earlier unsaved view too');
 assert.equal(store.state,'ok');assert.equal(store.unsaved,false);
 // A read that fails while saving keeps the tick on the page and tries again next time.
 f.read=1;assert.equal(store.set('atu:both',['choose-packet']),false);assert.equal(store.state,'unavailable');assert.equal(store.unsaved,true);
 assert.equal(store.set('atu:both',['choose-packet','pay-forms']),true);assert.deepEqual(stored(s)['atu:both'],['choose-packet','pay-forms']);
});

test('saving keeps another tab’s ticks for other views; for the same view the latest save wins',()=>{
 const known=new Set(items.map(i=>i.id)),s=memoryStorage(),a=createChecklistStore(s,{known}),b=createChecklistStore(s,{known});
 a.get('all:both');b.get('all:both');                         // both tabs loaded before either ticked
 a.set('aau:forms',['pay-forms']);
 b.set('usatkd:sparring',['pay-equipment']);                   // b's memory never saw a's tick
 assert.deepEqual(stored(s),{'aau:forms':['pay-forms'],'usatkd:sparring':['pay-equipment']},'b did not erase a’s view');
 a.set('usatkd:sparring',['choose-packet']);
 assert.deepEqual(stored(s)['usatkd:sparring'],['choose-packet'],'same view: the latest save wins');
});

test('another tab’s update is adopted, except for this tab’s unsaved views; unreadable updates are ignored',()=>{
 const known=new Set(items.map(i=>i.id)),{s,f}=faulty(),a=createChecklistStore(s,{known});
 a.set('all:both',['choose-packet']);
 f.write=1;a.set('aau:forms',['pay-forms']);                   // unsaved here
 const other=JSON.stringify({version:1,contexts:{'all:both':['pay-equipment'],'aau:forms':['pay-equipment']}});
 assert.equal(a.external(other),true);
 assert.deepEqual([...a.get('all:both')],['pay-equipment'],'a saved view follows the other tab');
 assert.deepEqual([...a.get('aau:forms')],['pay-forms'],'an unsaved view here is kept');
 assert.equal(a.external('{not json'),false);assert.deepEqual([...a.get('all:both')],['pay-equipment'],'unreadable updates change nothing');
});

test('data that became unreadable after the page loaded is not overwritten without saying so first',()=>{
 const known=new Set(items.map(i=>i.id)),s=memoryStorage(),a=createChecklistStore(s,{known});
 a.set('all:both',['choose-packet']);
 s.data.set(STORAGE_KEY,'{damaged');                           // something else wrote unreadable data
 assert.equal(a.set('aau:forms',['pay-forms']),false);
 assert.equal(s.data.get(STORAGE_KEY),'{damaged','left as it is');assert.equal(a.state,'damaged');assert.equal(a.unsaved,true);
 assert.match(storageMessage(a.state),/became unreadable/);assert.match(storageMessage(a.state),/checkmarks are still shown here/);
 assert.doesNotMatch(storageMessage(a.state),/started empty/,'not the message for data that was unreadable from the start');
 assert.equal(a.set('aau:forms',['pay-forms','choose-packet']),true,'the next tick, after the notice, replaces it');
 assert.deepEqual(stored(s),{'all:both':['choose-packet'],'aau:forms':['pay-forms','choose-packet']});
});

test('page: back without the link, the guide leads to the view that has checkmarks',async()=>{
 const html=read('first-tournament.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 const env=installDom({url:'https://tkdflow.com/first-tournament.html'}),$=id=>env.doc.getElementById(id);
 try{
  const item=/<li data-item="(choose-instructor)">/.exec(mainHtml)[1];
  localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,contexts:{'usatkd:both':[item],'aau:forms':[item]}}));
  parseInto(env.doc,env.doc.body,mainHtml);await import(`../js/pages/first-tournament.js?run=${Date.now()}b`);await settle(4);
  assert.equal($('ft-elsewhere-text').textContent,'You have checkmarks for AAU Taekwondo · Forms.');assert.ok(!$('ft-elsewhere').hidden);
  $('ft-elsewhere-open').click();
  assert.match($('ft-progress').textContent,/^1 of .*AAU Taekwondo · Forms$/);assert.ok($('ft-elsewhere').hidden);assert.equal(location.search,'?org=aau&discipline=forms');
  assert.ok(env.doc.activeElement===$('ft-progress'),'the reader stays at the checklists: the choice stands at the top of the page');
 }finally{env.restore();}
});

test('page: a failed tick is shown honestly and saved by the next tick; another tab’s update keeps this tab’s unsaved tick',async()=>{
 const html=read('first-tournament.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 const env=installDom({url:'https://tkdflow.com/first-tournament.html'});
 const real=globalThis.localStorage,f={write:0};
 const proxy={getItem:k=>real.getItem(k),removeItem:k=>real.removeItem(k),setItem:(k,v)=>{if(f.write>0){f.write--;throw new DOMException('full','QuotaExceededError');}real.setItem(k,v);}};
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>proxy});
 try{
  parseInto(env.doc,env.doc.body,mainHtml);
  await import(`../js/pages/first-tournament.js?run=${Date.now()}`);await settle(4);
  const boxes=()=>env.doc.querySelectorAll('#ft-checklist li[data-item]').filter(li=>!li.hidden).map(li=>li.querySelector('input'));
  const tick=i=>{const b=boxes()[i];b.checked=true;b.dispatchEvent(env.event('change',{bubbles:true}));};
  const status=()=>env.doc.getElementById('ft-storage').textContent;
  f.write=1;tick(0);
  assert.equal(status(),storageMessage('write-failed'));assert.equal(real.getItem(STORAGE_KEY),null,'nothing stored yet');
  tick(1);
  assert.equal(status(),storageMessage('ok'));
  const view=contextKey(DEFAULT_CONTEXT),first=boxes()[0].closest('li').dataset.item,second=boxes()[1].closest('li').dataset.item;
  assert.deepEqual(JSON.parse(real.getItem(STORAGE_KEY)).contexts[view],[first,second],'the retry stored both ticks');
  // A failed tick, then another tab saves this view without it: the tick stays checked here.
  f.write=1;tick(2);
  const third=boxes()[2].closest('li').dataset.item;
  const other=JSON.stringify({version:1,contexts:{[view]:[first]}});
  env.win.dispatchEvent(env.event('storage',{key:STORAGE_KEY,newValue:other}));
  assert.equal(boxes()[2].checked,true,'this tab’s unsaved tick is kept');
  assert.equal(boxes()[1].checked,true,'and so is the rest of this unsaved view (the latest save here will win)');
  tick(3);
  assert.ok(JSON.parse(real.getItem(STORAGE_KEY)).contexts[view].includes(third));
 }finally{env.restore();}
});

test('readable data coming back clears the warning, or says honestly that some ticks here are still unsaved',()=>{
 const known=new Set(items.map(i=>i.id)),valid=JSON.stringify({version:1,contexts:{'aau:forms':['pay-forms']}});
 // Clean: started with unreadable data, no ticks here yet.
 const clean=createChecklistStore(memoryStorage('{not json'),{known});
 assert.equal(clean.state,'corrupt');assert.equal(clean.external(valid),true);
 assert.equal(clean.state,'ok');assert.deepEqual([...clean.get('aau:forms')],['pay-forms']);
 // Dirty: data damaged after load with a tick here unsaved, then another tab saves a readable list.
 const s=memoryStorage(),a=createChecklistStore(s,{known});a.set('all:both',['choose-packet']);
 s.data.set(STORAGE_KEY,'{damaged');a.set('usatkd:sparring',['pay-equipment']);
 assert.equal(a.state,'damaged');
 s.data.set(STORAGE_KEY,valid);assert.equal(a.external(valid),true);
 assert.equal(a.state,'unsaved');assert.equal(a.unsaved,true);
 assert.match(storageMessage('unsaved'),/aren’t saved in this browser yet/);assert.doesNotMatch(storageMessage('unsaved'),/space/,'no guessed cause');
 assert.deepEqual([...a.get('usatkd:sparring')],['pay-equipment'],'the unsaved view is kept');assert.deepEqual([...a.get('aau:forms')],['pay-forms']);
 a.set('atu:both',['choose-packet']);
 assert.equal(a.state,'ok');assert.deepEqual(Object.keys(stored(s)).sort(),['aau:forms','atu:both','usatkd:sparring']);
});

test('page: unreadable data, then another tab’s readable save, shows the right notice each time',async()=>{
 const html=read('first-tournament.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 const env=installDom({url:'https://tkdflow.com/first-tournament.html'});
 try{
  globalThis.localStorage.setItem(STORAGE_KEY,'{not json');
  parseInto(env.doc,env.doc.body,mainHtml);
  await import(`../js/pages/first-tournament.js?run=${Date.now()}-c`);await settle(4);
  const status=()=>env.doc.getElementById('ft-storage').textContent;
  assert.equal(status(),storageMessage('corrupt'));
  const view=contextKey(DEFAULT_CONTEXT);
  const boxes=()=>env.doc.querySelectorAll('#ft-checklist li[data-item]').filter(li=>!li.hidden);
  const id=boxes()[0].dataset.item,valid=JSON.stringify({version:1,contexts:{[view]:[id]}});
  globalThis.localStorage.setItem(STORAGE_KEY,valid);
  env.win.dispatchEvent(env.event('storage',{key:STORAGE_KEY,newValue:valid}));
  assert.equal(status(),storageMessage('ok'),'the warning clears');
  assert.equal(boxes()[0].querySelector('input').checked,true,'the other tab’s tick is shown');
 }finally{env.restore();}
});

test('page: a tick writes only the count, not the unchanged line about storage again',async()=>{
 const html=read('first-tournament.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 const env=installDom({url:'https://tkdflow.com/first-tournament.html'});
 try{
  parseInto(env.doc,env.doc.body,mainHtml);
  await import(`../js/pages/first-tournament.js?run=${Date.now()}-e`);await settle(4);
  const line=env.doc.getElementById('ft-storage'),was=line.firstChild,box=env.doc.querySelector('#ft-checklist li[data-item]').querySelector('input');
  box.checked=true;box.dispatchEvent(env.event('change',{bubbles:true}));
  assert.match(env.doc.getElementById('ft-progress').textContent,/^1 of /);assert.ok(line.firstChild===was,'the same text is still there');
 }finally{env.restore();}
});

test('page: a tick refused because the data was damaged, then another tab’s readable save, keeps the tick and says it is unsaved',async()=>{
 const html=read('first-tournament.html'),mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 const env=installDom({url:'https://tkdflow.com/first-tournament.html'});
 try{
  parseInto(env.doc,env.doc.body,mainHtml);
  await import(`../js/pages/first-tournament.js?run=${Date.now()}-d`);await settle(4);
  const status=()=>env.doc.getElementById('ft-storage').textContent;
  const boxes=()=>env.doc.querySelectorAll('#ft-checklist li[data-item]').filter(li=>!li.hidden).map(li=>li.querySelector('input'));
  const tick=i=>{const b=boxes()[i];b.checked=true;b.dispatchEvent(env.event('change',{bubbles:true}));};
  tick(0);assert.equal(status(),storageMessage('ok'));
  globalThis.localStorage.setItem(STORAGE_KEY,'{damaged');
  tick(1);assert.equal(status(),storageMessage('damaged'));assert.equal(globalThis.localStorage.getItem(STORAGE_KEY),'{damaged');
  const valid=JSON.stringify({version:1,contexts:{'aau:forms':['pay-forms']}});
  globalThis.localStorage.setItem(STORAGE_KEY,valid);env.win.dispatchEvent(env.event('storage',{key:STORAGE_KEY,newValue:valid}));
  assert.equal(status(),storageMessage('unsaved'));assert.equal(boxes()[1].checked,true,'the unsaved tick is still shown');
  tick(2);assert.equal(status(),storageMessage('ok'),'the next tick stores everything');
 }finally{env.restore();}
});

/* ── the part for parents, and the choice beside the checklists ─────── */
test('for parents: six answers at the top, each with its chip; the examples have a source, a date and the day they were read',()=>{
 const parents=part('id="ft-parents"','  </section>'),text=plain(parents);
 assert.ok(main.indexOf('id="ft-parents"')<main.indexOf('id="ft-checklist"')&&main.indexOf('id="ft-checklist"')<main.indexOf('id="ft-levels"'),'the answers, then the checklists, then the rest');
 const chips=[...parents.matchAll(/<li><a href="#([^"]+)">([^<]+)<\/a><\/li>/g)].map(m=>[m[1],m[2]]);
 assert.deepEqual(chips,[...parents.matchAll(/<h3 id="([^"]+)">([^<]+)<\/h3>/g)].map(m=>[m[1],m[2]]),'chips and headings have the same names, in the same order');assert.equal(chips.length,6);
 const prices=parents.slice(parents.indexOf('id="ft-parents-prices"'),parents.indexOf('id="ft-parents-bring"'));
 assert.match(prices,/We read them on December 24, 2026/);
 const events=[...prices.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m=>m[1]);assert.equal(events.length,5);
 for(const e of events){assert.match(e,/<a href="https:/);assert.match(plain(e),/202[67]/);assert.match(e,/\$\d/);}
 assert.match(text,/five examples below, read in December 2026, one entry costs \$55 to \$225, and a ticket for an adult \$10 to \$25/);assert.match(text,/start at yellow belt, so ask about white belts\. Florida packet, p\. 6; head contact rules, p\. 10; traditional poomsae rules, p\. 12/,'the pages where the lists stand');
 assert.match(plain(prices),/The two USA Taekwondo events and the ATU Nationals give no refunds/);assert.match(text,/AAU Georgia:[^:]*8:45 a\.m\./,'the day starts with its first part');
 assert.doesNotMatch(text,/you (?:are|will be) safe|completely safe|perfectly safe|!/i);
 assert.match(text,/Forms have no contact/);assert.match(text,/ATA: only for ATA members who train at an ATA school and whose instructor agrees/);
 // The signs and the day off are the CDC's, and it is linked beside them.
 const signs=parents.slice(parents.indexOf('class="ft-signs"'),parents.indexOf('</div>',parents.indexOf('class="ft-signs"')));
 assert.match(plain(signs),/stops for the day/);assert.match(plain(signs),/Only a healthcare provider can say/);assert.match(plain(signs),/Call 911/);assert.match(plain(signs),/hours or days later/);
 for(const sign of ['seizure','passes out','stay awake','throwing up','headache that gets worse','slurs','weak','numb','cannot move as well','confused','restless','behaves unusually','know people or places','sees double','pupil'])assert.ok(plain(signs).split('Call 911')[1].includes(sign),`the CDC names it as a danger sign: ${sign}`);assert.equal((signs.match(/href="https:\/\/www\.cdc\.gov\/heads-up\//g)||[]).length,2);
});

test('beside the ring: who sits in the coach’s chair and who asks for a review, each from the rules of its organization',()=>{
 const ring=main.slice(main.indexOf('id="ft-parents-ring"'),main.indexOf('id="ft-parents-beginner"')),rows=[...ring.matchAll(/<li data-(?:org|chosen)[^]*?<\/li>/g)].map(m=>m[0]);assert.equal(rows.length,6);
 for(const [i,words] of [[0,/one coach goes to the ring[^]*Only the coach can ask the referee to look at a video[^]*Arts\. 10 and 21, pp\. 29 and 63–64/],[1,/16 or older[^]*does not say anything about parents/],[2,/without a coach, but then nobody can protest[^]*pp\. 14 and 20/],[3,/nobody may coach from the side[^]*includes parents/],[4,/quiet words or hand signs[^]*Only coaches can ask for a video review[^]*Arts\. 5\.2 and 13\.2/],[5,/18 or older[^]*Only the coach may file a protest[^]*T14 and T52/]])assert.match(plain(rows[i]),words);
 for(const i of [1,2,4,5])assert.match(rows[i],/href="https:\/\/(?:www\.usatkd\.org|drive\.google\.com|itf-tkd\.org|itftkd\.sport)\//,`row ${i}`);
 assert.match(plain(ring),/At a small tournament the organizer decides/);
});
test('a small local tournament: the invitation decides, and there are questions to ask instead of rules nobody can know',()=>{
 const local=main.slice(main.indexOf('id="ft-levels-local"'),main.indexOf('</ul>',main.indexOf('id="ft-levels-local"')));
 assert.match(plain(local),/The invitation decides/);const asks=[...local.matchAll(/<li>([^<]+)<\/li>/g)].map(m=>m[1]);assert.ok(asks.length>=6);for(const ask of asks)assert.match(ask,/\?$/);
});

test('for parents: what AAU allows to the head is what the referee practice uses, and the referee guide explains it',()=>{
 const table=part('id="ft-parents-head"','</table>'),rows=Object.fromEntries([...table.matchAll(/<tr data-org="\w+"><th scope="row">([^<]+)<\/th>([\s\S]*?)<\/tr>/g)].map(m=>[m[1],[...m[2].matchAll(/<td[^>]*>([^<]*)</g)].map(c=>c[1])]));
 const said={light:'Light only',none:'Not allowed'};
 assert.match(rows['AAU point sparring'][0],/headgear covers the head, light only, with hands and feet/,'a kind of sparring where the hands score at the head too');assert.match(plain(part('id="ft-parents-safe"','id="ft-parents-day"')),/the kind of sparring, the age and the belt[\s\S]*continuous point sparring, anywhere on the head[\s\S]*full head contact starts at 12 for some black belts, and at 17 for color belts who enter the Senior division/);
 assert.match(PROFILES['aau-youth'].name,/all belts 5–11, color belts 12–17/,'the ages of the two columns');
 assert.deepEqual(rows['AAU Olympic-style'],Array(2).fill(said[PROFILES['aau-youth'].headContact]));assert.deepEqual(rows['AAU Grassroot, divisions without head contact'],Array(2).fill(said[PROFILES['aau-grassroot'].headContact]));
 assert.deepEqual([rows['USA Taekwondo'],rows['ATU Nationals 2026']],[['Not allowed','Light only'],['Not allowed','Light only']]);
 assert.match(part('id="ft-parents-head"','id="ft-parents-day"'),/href="\/referee-guide\.html#rg-aau"/);assert.match(read('referee-guide.html'),/id="rg-aau"/);
});

async function opened(address,then){
 const mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),env=installDom({url:`https://tkdflow.com/first-tournament.html${address}`});
 const find=env.doc.querySelectorAll.bind(env.doc);   // the test DOM has no :not()
 env.doc.querySelectorAll=query=>query.split(',').flatMap(one=>{const [want,not]=one.split(':not(');return find(want).filter(el=>!not||!el.matches(not.slice(0,-1)));});
 try{parseInto(env.doc,env.doc.body,mainHtml);await import(`../js/pages/first-tournament.js?run=${encodeURIComponent(address)}-${Date.now()}`);await settle(4);return await then(env,id=>env.doc.getElementById(id));}finally{env.restore();}
}
test('page: the choice stands under the yellow note, above the list of parts that it filters; it takes the address of an event card, and the organizations below say what is shown',async()=>{
 const at=['class="notice notice-warn ft-notice"','id="ft-context"','class="ft-toc"','id="ft-parents"','id="ft-checklist"','id="ft-tools"','id="ft-print"','class="ft-stage"'].map(x=>main.indexOf(x));
 assert.ok(at.every((x,i)=>x>(at[i-1]??0)),'the note, the choice, the list of parts; progress and print stay at the checklists');assert.equal(main.split('id="ft-org"').length,2,'one choice, not two');
 assert.deepEqual([...main.matchAll(/<a href="([^"]+)">Change the choice<\/a>/g)].map(m=>m[1]),Array(3).fill('#ft-context'),'for parents, at the checklists, at the organizations');
 assert.match(read('css/tournament.css').split('@media print')[1].split('{ display: none')[0],/\.ft-context,[^]*\.ft-to-parents,/,'neither the choice nor the way to it is on paper');
 const check=main.slice(main.indexOf('id="ft-checklist"'));
 // Who comes from an event card lands here, below the answers for parents.
 const way=check.slice(0,check.indexOf('id="ft-tools"'));for(const id of ['ft-parents-cost','ft-parents-safe','ft-parents-day'])assert.ok(way.includes(`href="#${id}"`),id);
 for(const [code,org] of [['AAU','aau'],['USATKD','usatkd'],['ATU','atu'],['ATA','ata']])assert.equal(eventChecklist({organization:code}).href,`/first-tournament.html?org=${org}#ft-checklist`);
 assert.equal(eventChecklist({organization:'WT'}),null);assert.equal(eventChecklist({}),null);assert.equal(eventChecklist({organization:'USATKD',kind:'Selection'}),null,'team trials are not a first tournament');
 await opened('?org=aau#ft-checklist',(env,$)=>{
  assert.equal($('ft-org').value,'aau');assert.match($('ft-progress').textContent,/AAU Taekwondo/);
  assert.ok(!$('ft-choice').hidden);assert.equal($('ft-choice-text').textContent,'Shown: AAU Taekwondo · Forms and sparring.');
 });
 await opened('',(env,$)=>assert.equal($('ft-choice').hidden,true,'nothing is left out, so nothing is said'));
 // One line of help at a time: the box is as high for a school's tournament as before, and nothing below it moves.
 for(const org of Object.keys(ORGS))await opened(`?org=${org}`,(env,$)=>assert.equal($('ft-context').querySelectorAll('.field-help').filter(p=>!p.hidden).length,1,org));
});

test('page: a link to a folded part opens it',async()=>{
 const folds=main.match(/<details class="ft-fold"/g);assert.ok(folds.length>=8);assert.doesNotMatch(main,/<details class="ft-fold"[^>]* open/);
 const open=env=>env.doc.querySelectorAll('.ft-fold').filter(f=>f.open).length;
 await opened('',env=>{
  assert.equal(open(env),0);
 });
 for(const address of ['#ft-traditional','#ft-org-atu-title','#ft-judged-ata','#ft-glossary','#ft-sources','#ft-parents-prices'])await opened(address,env=>{assert.equal(open(env),1,address);assert.equal(env.doc.scrolls.length,1,`${address}: the page has grown`);});
 await opened('#ft-parents',env=>assert.equal(open(env),0));await opened('#%E0%A4%A',env=>assert.equal(open(env),0,'a broken address does no harm'));
});

test('all checklists on paper: the rows of the day touch and every one is closed, nothing stands twice, and no rule leaves half a sheet empty',()=>{
 const css=read('css/tournament.css'),print=css.slice(css.indexOf('@media print')),rule=s=>{const at=print.indexOf(`  ${s} {`);assert.ok(at>0,s);return print.slice(at,print.indexOf('}',at));};
 // On the screen a row has no upper line, because the one above it draws it. A sheet can begin with any of them.
 assert.match(css.slice(0,css.indexOf('@media print')),/\.ft-day li \{[^}]*border-top-width: 0;/);assert.match(rule('.ft-day li'),/margin: -1px 0 0;[^}]*border-top-width: 1px;/);
 assert.ok(print.indexOf('  .ft-items li { margin-bottom')<print.indexOf('  .ft-day li {')&&print.indexOf('  .ft-day li {')<print.indexOf('  .prints-day .ft-items li {'),'and one sheet with the bag and the day keeps its own rules');
 assert.match(rule('.ft-gear .ft-items'),/orphans: 1; widows: 1;/,'one row of gear may end a sheet');assert.match(rule('.ft-gear .field-help'),/break-inside: avoid;/);
 const gone=print.slice(0,print.indexOf('{ display: none'));assert.ok(gone.includes('#ft-tools,'),'the choice is named once');assert.ok(!/[\s,]\.ft-tools,/.test(gone),'the belt test keeps its count, which has the same class');
 assert.match(print,/\[aria-labelledby="ft-s5"\] > p a, \.ft-gear \.field-help a, \.ft-checklist-section > \.section-label \{ display: none; \}/);
 const day=part('aria-labelledby="ft-s5"','<ol');assert.match(day,/With a child, the parent asks\. <a [^>]*>[^<]*<\/a><\/p>/,'without its link the line is still whole');
});

test('the printed parts have no fold that could stay closed on paper; the table about the head scrolls in a frame instead of breaking its words',()=>{
 const css=read('css/tournament.css'),print=css.slice(css.indexOf('@media print'));
 assert.doesNotMatch(part('id="ft-checklist"','  </section>\n\n'),/<details/);assert.ok(print.includes('#ft-checklist'));
 assert.match(main,/<div class="table-frame"><table class="ft-table" id="ft-parents-head">/);assert.doesNotMatch(css,/\.ft-parents \.ft-table \{[^}]*overflow-wrap/);
});

test('start-here names all four organizations that the guide has checklists for',()=>{
 const sentence=read('start-here.html').match(/The first tournament guide has step-by-step checklists for [^.]*\./)[0];
 for(const name of ['USA Taekwondo','AAU Taekwondo','American Taekwondo United','ATA'])assert.ok(sentence.includes(name),name);
});

/* ── with an organization chosen, its facts come first ──────────────── */
const words=el=>el.hidden?'':el.childNodes.map(n=>n.childNodes?.length?words(n):n.textContent||'').join('').replace(/\s+/g,' ');
/** What a reader sees of the part from one heading to the next, without the text in closed folds. */
function seen(env,id){
 const out=[];for(let el=env.doc.getElementById(id).nextElementSibling;el&&el.tagName!=='H3';el=el.nextElementSibling)if(el.tagName!=='DETAILS')out.push(words(el));
 return out.join(' ');
}
test('page: costs, the day, the bag and the first tip begin with the chosen organization, and no number of another one stands before the folds',async()=>{
 const FIRST={
  ata:{cost:/At ATA, the school or host of each tournament sets the price\..*\$55 for traditional forms and sparring together/,day:/At the four ATA regional tournaments/,tip:/Go on after a slip\. ATA gives you one try, and in a Champion division the center judge gives 0 if you stop and do not go on\./,not:/USA Taekwondo|AAU|American Open|Florida|Georgia|\bATU\b/},
  usatkd:{cost:/At USA Taekwondo, one division costs \$160/,day:/the American Open posts the final times the night before/,tip:/a new start costs 0\.6/,not:/\bATA\b|AAU|\bATU\b/},
  aau:{cost:/At AAU, one event costs \$109 to \$149/,day:/At the two AAU events below/,tip:/a new start costs 0\.6/,not:/\bATA\b|USA Taekwondo|Florida|American Open|\bATU\b/},
  atu:{cost:/At the ATU Nationals in May 2026, forms or sparring cost \$120/,day:/At the ATU Nationals in 2026/,tip:/Go on after a slip\.\s*$/,not:/\bATA\b|AAU|USA Taekwondo|Florida|American Open/},
 };
 for(const [org,want] of Object.entries(FIRST))await opened(`?org=${org}`,(env,$)=>{
  const cost=seen(env,'ft-parents-cost'),day=seen(env,'ft-parents-day'),bring=seen(env,'ft-parents-bring'),safe=words($('ft-parents-head')),may=seen(env,'ft-parents-beginner');
  assert.match(cost,want.cost,org);assert.match(day,want.day,org);
  for(const [name,text] of Object.entries({cost,day,bring,may}))assert.doesNotMatch(text,want.not,`${org}: ${name}`);
  assert.equal($('ft-parents-head').querySelectorAll('tbody tr').filter(r=>!r.hidden).length,org==='aau'?3:1,safe);
  const tip=words(env.doc.querySelector('.ft-tips').querySelector('li'));assert.match(tip,org==='atu'?/Go on after a slip\./:want.tip,org);if(org==='ata')assert.doesNotMatch(tip,/0\.[16]/);
  assert.ok(!$('ft-parents-choice').hidden);assert.equal($('ft-parents-choice-text').textContent,`Here the facts about ${ORGS[org].label} come first.`);
 });
 // Without a choice the part speaks of all, and none of the words for one of them is there.
 await opened('',(env,$)=>{
  assert.match(seen(env,'ft-parents-cost'),/In the five examples below/);assert.doesNotMatch(seen(env,'ft-parents-cost'),/At ATA,|At AAU,|At the ATU/);assert.ok($('ft-parents-choice').hidden);
  $('ft-org').value='ata';$('ft-org').dispatchEvent(env.event('change',{bubbles:true}));assert.match(seen(env,'ft-parents-cost'),/^\s*At ATA,/,'at once, when somebody chooses');
 });
});

test('without a script the words for one organization stay away, and the folds have the same facts',()=>{
 const chosen=[...main.matchAll(/<(\w+)[^>]* data-chosen="([^"]+)"( hidden)?>/g)];assert.ok(chosen.length>=12);
 for(const [all,,org,hidden] of chosen){assert.ok(Object.hasOwn(ORGS,org),all);assert.equal(Boolean(hidden),org!=='all',all);}
 const prices=plain(part('id="ft-parents-prices"','</details>'));assert.match(prices,/ATA The Forge 9, a regional tournament in Tennessee, February 2026, already over: \$55/);
 assert.match(plain(part('<summary>Five real plans','</details>')),/ATA Kentucky, January 23, 2027:[^]*8 and under first[^]*staging/);
 assert.doesNotMatch(main,/We found no prices for ATA/,'one price list is public');
});

/* ── what a child does in the ring ──────────────────────────────────── */
test('in the ring: numbered steps for ATA, USA Taekwondo, AAU and ITF, each with its rule and what happens when the form is forgotten',()=>{
 const ring=part('id="ft-ring"','  </section>'),folds=[...ring.matchAll(/<details class="ft-fold" id="([^"]+)"[^>]*>([\s\S]*?)<\/details>/g)];
 assert.deepEqual(folds.map(f=>f[1]),['ft-ring-ata','ft-ring-usatkd','ft-ring-aau','ft-ring-itf'],'ATA first');
 for(const [,id,body] of folds){assert.match(body,/<ol class="ft-steps">/,id);assert.ok((body.match(/<ol class="ft-steps">[\s\S]*?<\/ol>/)[0].match(/<li>/g)).length>=7,id);assert.match(body,/If you forget a move/,id);assert.match(body,/<p class="ft-ref"><a href="https:/,id);}
 assert.match(plain(ring),/Before and after your form: if you are not sure what to do, stand still and wait for the judge\. During your form: do not stop\. Go on with the next move you know\./,'waiting is right around the form, and costs points in it');
 const [ata,usat,aau,itf]=folds.map(f=>plain(f[2]));
 const order=(text,...steps)=>{let at=-1;for(const step of steps){const next=text.indexOf(step,at+1);assert.ok(next>at,step);at=next;}};
 order(ata,'Your whole group bows to the judges','Listen for your name','“Yes, sir” or “Yes, ma’am”','Stand at attention and wait','Begin when the judge gives the command','Hold the last move','Stay until the judge lets you go','If only two or three compete, there are no scores: each judge points','You may be called again. With four or more in the ring','Do the same form as before','all bow');
 assert.match(ata,/The rules do not say whether you bow again here or say the name of your form/,'what the rules leave open is said');
 assert.match(ata,/Leaving out one or two moves or turning the wrong way does not make the form unfinished/);assert.match(ata,/the center judge may help you with words or show you the moves/);assert.match(ata,/In a Recreational division an unfinished form costs nothing\. In a Champion division the center judge gives 0 if you leave out four or more moves in a row, stop and do not go on, or needed help/);
 order(usat,'“Chool-jeon” (enter)','“Cha-ryeot” (attention)','“Kyeong-rye” (bow)','“Joon-bi” (ready)','“Shi-jak” (start)','“Bah-roh”','“Shi-ah”','“Pyo-chul”','“Tuae-jahng” (exit)');
 for(const cite of ['Art. 13, pp. 23–25','Art. 16.1.2, p. 29','Art. 11, pp. 14–15','Art. 13, pp. 20–21'])assert.ok(usat.includes(cite),cite);
 assert.match(usat,/ATU: we found no page where ATU describes these steps/);
 order(aau,'Combined forms, two at a time','bow to each other','Bow to each other again','one at a time','Say your name and the name of your form, but not your school or your instructor','Sport poomsae');assert.match(aau,/pp\. 6, 32, 46–47 and 76–78/);
 assert.match(itf,/More than one organization is called ITF\./);assert.match(itf,/for its World Championships and World Cups/);assert.match(itf,/Say the name of your pattern/);assert.match(itf,/p\. 25; p\. 66; glossary, p\. 134/);
 assert.match(part('id="ft-questions-coach"','</ul>'),/<li>How do I go in, bow, begin and finish\?<\/li>/);
 assert.ok(part('class="ft-to-parents"','</p>').includes('href="#ft-ring"'),'whoever comes from an event card finds the way');
});

test('page: the steps of the chosen organization are open, one list and not five; without a choice all are folded; a fold that was closed stays closed',async()=>{
 const state=env=>Object.fromEntries(env.doc.querySelectorAll('#ft-ring details').filter(f=>!f.hidden).map(f=>[f.id.slice(8),Boolean(f.open)]));
 await opened('',env=>assert.deepEqual(state(env),{ata:false,usatkd:false,aau:false,itf:false}));
 await opened('?org=atu',env=>assert.deepEqual(state(env),{usatkd:true},'ATU reads the steps of USA Taekwondo, with a word before them'));
 await opened('?org=ata&discipline=sparring',(env,$)=>assert.ok($('ft-ring').hidden,'it is about forms'));
 await opened('?org=ata',(env,$)=>{
  assert.deepEqual(state(env),{ata:true});
  $('ft-ring-ata').open=false;$('ft-discipline').value='forms';$('ft-discipline').dispatchEvent(env.event('change',{bubbles:true}));assert.deepEqual(state(env),{ata:false});
  $('ft-org').value='all';$('ft-org').dispatchEvent(env.event('change',{bubbles:true}));assert.deepEqual(state(env),{ata:false,usatkd:false,aau:false,itf:false});
 });
 assert.match(read('css/tournament.css').split('@media print')[1],/#ft-ring/,'the printed checklist does not grow');
});

test('the guide leads to the plan for the weeks before, and says what the classes of ATA tournaments are',()=>{
 for(const [from,to] of [['class="ft-to-parents"','</p>'],['id="ft-ring"','  </section>'],['id="ft-judged-practice"','</p>']])assert.ok(part(from,to).includes('href="/belt-test.html?for=tournament#bt-plan"'),from);
 assert.match(plain(part('id="ft-org-ata"','</article>')),/Classes A and B are regional tournaments, which ATA schools hold around the country\. A Class A event is usually larger and gives more points\./);
});

test('the day at ATA: beginners can be called before the ceremony, and nobody reads 9:30 as the earliest time for a color belt',async()=>{
 await opened('?org=ata',env=>{
  const day=seen(env,'ft-parents-day');
  assert.match(day,/Beginners can be first: in Tennessee, white, orange and yellow belts from age 8 were called at 8:00 a\.m\., before the ceremony\. ATA Tigers, the youngest, were called between 8:00 and 9:45\./);
  assert.ok(day.indexOf('8:00 a.m.')<day.indexOf('9:30 a.m.'));assert.match(day,/The other color belts up to age 12 had times between 9:30 a\.m\. and 1:30 p\.m\./);
 });
 assert.match(plain(part('<summary>Five real plans','</details>')),/ATA Kentucky[^]*At 8:00 black belts up to age 17 and ATA Tigers are called to their rings/);
});

test('page: “Show them” at the checklists changes the view and keeps the place on the screen, although the parts above grow or shrink',async()=>{
 await opened('?org=ata',(env,$)=>{
  const moves=[],scroll=env.win.scrollBy;let y=0;
  // Above the checklists stands as much as the chosen organization has to say. The page scrolls as in Safari: nothing follows by itself.
  const above={all:900,ata:300,usatkd:500,aau:480,atu:100};
  $('ft-progress').getBoundingClientRect=()=>({top:above[new URLSearchParams(env.location.search).get('org')||'all']-y});
  env.win.scrollBy=o=>{moves.push(o);y+=o.top;};
  try{
   $('ft-i-choose-instructor').checked=true;$('ft-i-choose-instructor').dispatchEvent(env.event('change',{bubbles:true}));
   $('ft-org').value='usatkd';$('ft-org').dispatchEvent(env.event('change',{bubbles:true}));assert.equal(moves.length,0,'nothing above the choice changes');
   y=200;const top=$('ft-progress').getBoundingClientRect().top;$('ft-elsewhere-open').click();
   assert.equal(env.location.search,'?org=ata');assert.equal($('ft-progress').getBoundingClientRect().top,top);assert.deepEqual(moves,[{top:-200,behavior:'instant'}]);
  }finally{env.win.scrollBy=scroll;}
 });
});

test('page: with ATA chosen the ways to the plan say so, and without it they are the general ones',async()=>{
 await opened('?org=ata',(env,$)=>{
  const plans=()=>env.doc.querySelectorAll('#main a').map(a=>a.getAttribute('href')).filter(href=>/^\/belt-test\.html\?for=/.test(href));
  assert.deepEqual(plans(),Array(3).fill('/belt-test.html?for=tournament&org=ata#bt-plan'));
  $('ft-org').value='aau';$('ft-org').dispatchEvent(env.event('change',{bubbles:true}));assert.deepEqual(plans(),Array(3).fill('/belt-test.html?for=tournament#bt-plan'),'an AAU event has forms of every style');
 });
});

/* ── the first sparring match, the gear one by one, and a school's own tournament ─────────── */
test('the first sparring match: the steps in their order with the referee’s words, points, penalties and what to do when something hurts, for Olympic-style and for ATA',()=>{
 const match=part('id="ft-match"','  </section>');
 assert.ok(main.indexOf('id="ft-ring"')<main.indexOf('id="ft-match"')&&main.indexOf('id="ft-match"')<main.indexOf('id="ft-levels"'),'beside the part about forms');
 assert.match(match,/^id="ft-match"[^>]* data-discipline="sparring">/);
 const order=(text,...steps)=>{let at=-1;for(const step of steps){const next=text.indexOf(step,at+1);assert.ok(next>at,step);at=next;}};
 const olympic=match.slice(0,match.indexOf('<details')),ata=match.slice(match.indexOf('<details'),match.indexOf('</details>'));
 order(plain(olympic),'USA Taekwondo’s rules for 2027','Your gear is checked','“Chung” (blue), “Hong” (red)','head protector under your left arm','“Cha-ryeot” (attention), “Kyeong-rye” (bow)','Then put on your head protector','“Joon-bi” (ready), “Shi-jak” (start)','“Kal-yeo” (break)','“Kye-sok” (continue)','“Keu-man” (stop)','Rest with your coach','“Chung seung” means that blue wins','“Hong seung” that red wins','What gives points','What costs points','“Gam-jeom”','If something hurts','Stop, and tell the referee, your coach or the event’s doctor','“Kye-shi” (injury time-out)');
 assert.ok(plain(olympic).includes('Arts. 4.5, 5, 7, 10–12, 14, 16 and 19, pp. 9–47'));
 // The points are those of the referee guide's table.
 const points=[...read('referee-guide.html').split('<caption>Valid points')[1].split('</table>')[0].matchAll(/<tr><td>([^<]+)<\/td><td>(\d)/g)].map(m=>[m[1],m[2]]);
 assert.deepEqual(points.slice(0,4),[['Punch to the chest protector','1'],['Kick to the chest protector','2'],['Kick to the head','3'],['Turning kick to the chest protector','4']]);
 assert.match(plain(olympic),/Punch to the chest protector \(hogu\)1 Kick to the chest protector2 Turning kick to the chest protector, such as a back kick4 Kick to the head, where it is allowed3/);
 assert.match(olympic,/<\/table>\s*<p><strong>Under 12, or a teen with a color belt\?<\/strong> Contact to the head is light only, or not allowed\. It depends on the event: <a href="#ft-parents-head">see the table<\/a>\.<\/p>\s*<p>With light contact, a turning kick to the head gives 3 too\. From age 33 on, contact to the head is light only at USA Taekwondo and some other events\./,'beside the points of the kick');
 // Art. 3.1 of USA Taekwondo's head contact rules names two more groups than the table for children and teens; the ATU packet (p. 7) has the older one too.
 assert.match(main,/<p data-org="usatkd">At USA Taekwondo, full head contact starts at 12[^<]*In the Grass Roots divisions, black belts aged 12 to 14 have light contact only\. So does everybody from age 33 on\.<\/p>/);
 assert.match(main,/<p data-org="atu">At the ATU Nationals 2026, everybody from age 33 on had light contact only, and so did color belts aged 18 to 32\.<\/p>/);
 for(const id of ['ft-match-olympic-hurt','ft-match-ata-hurt'])assert.match(main.split(`id="${id}"`)[1].split('</p>')[0],/Were you hit on the head, and now you feel dizzy, sick or confused, or your head hurts\? Say so at once, and don’t go on\. <a href="#ft-parents-concussion">Signs of a concussion<\/a>$/,`${id}: one minute of first aid is not for a hit to the head`);
 assert.match(plain(olympic),/What costs points “Gam-jeom”.*A kick to the head costs a point too if it is too hard or not allowed\. If something hurts/,'the penalty that a young beginner meets first');
 assert.match(olympic,/<p class="ft-ref">[^]*Modified_Head_Contact_Rules_11302026\.pdf">head contact rules<\/a>, Arts\. 2–3, pp\. 2–6</);
 // Each link to the referee guide leads to the part that it names.
 const guide=read('referee-guide.html'),aau=match.match(/<span data-chosen="aau" hidden>([^]*?)<\/span>/)[1];
 assert.deepEqual([...aau.matchAll(/#([\w-]+)">([^<]+)</g)].map(m=>[m[2],guide.match(new RegExp(`<h[23] id="${m[1]}(?:-title)?">([^<]+)<`))[1]]),[['the rounds and ties','What AAU does differently'],['contact to the head','AAU youth and Grassroot divisions']]);
 order(plain(ata),'a judge checks that you are wearing all the gear','Yes, ma’am','“Break”','five points','two minutes','more points win','next point wins','jumping kick 2','2 points, jumping 3','A hand to the head','second time, you are out','The medical team');
 for(const style of [olympic,ata])assert.match(style,/<p class="ft-ref"><a href="https:/);
 for(const s of plain(match.replace(/<table[^]*?<\/table>/g,'')).split(/(?<=[.:?])\s/))assert.ok(s.split(' ').length<=26,`short sentences: ${s}`);
 assert.doesNotMatch(plain(match),/!/);
 for(const [from,to] of [['class="ft-toc"','</nav>'],['class="ft-to-parents"','</p>']])assert.match(part(from,to),/data-discipline="sparring">[^]*?href="#ft-match"/);
});

test('page: a link to the first match opens the ATA rules only for somebody who has chosen ATA or asks for them',async()=>{
 for(const [address,open] of [['#ft-match',false],['?org=school#ft-match',false],['?org=ata#ft-match',true],['#ft-match-ata',true],['#ft-match-ata-points',true]])await opened(address,(env,$)=>assert.equal(Boolean($('ft-match-ata').open),open,address));
 await opened('?org=ata#ft-match',(env,$)=>{$('ft-match-ata').open=false;env.win.dispatchEvent(env.event('hashchange'));assert.equal($('ft-match-ata').open,true,'closed, and asked for again');});
});

test('page: the sparring part goes with forms alone; with ATA chosen its fold is open and stands alone; the printed checklist does not have it',async()=>{
 const shown=(env,$)=>[$('ft-match').hidden,$('ft-match-olympic').hidden,$('ft-match-ata').hidden,Boolean($('ft-match-ata').open)].map(Boolean);
 await opened('',(env,$)=>assert.deepEqual(shown(env,$),[false,false,false,false]));
 await opened('?discipline=forms',(env,$)=>assert.equal($('ft-match').hidden,true));
 await opened('?org=ata',(env,$)=>assert.deepEqual(shown(env,$),[false,true,false,true]));
 await opened('?org=aau',(env,$)=>assert.deepEqual(shown(env,$),[false,false,true,false]));
 assert.match(read('css/tournament.css').split('@media print')[1],/#ft-match,[^{]*\{ display: none/);
});

test('the bag: one checkbox for each piece of sparring gear, under a heading of its own; an old checkmark keeps its item and its meaning',async()=>{
 const gear=part('class="ft-gear"','</div>'),ids=[...gear.matchAll(/data-item="([^"]+)"/g)].map(m=>m[1]);
 assert.match(gear,/^class="ft-gear" data-discipline="sparring">\s*<h4 id="ft-s4-gear">For sparring<\/h4>/);
 assert.deepEqual(ids,['pack-chest','pack-head','pack-mouthguard','pack-groin','pack-forearm','pack-shin','pack-gloves','pack-socks','ata-hand-pads','ata-foot-pads','ata-chest','ata-sparring-gear','aau-point-gear','usat-id','pack-hard-things','usat-glasses','aau-glasses','atu-glasses','pack-equipment']);
 const said=Object.fromEntries(ids.map(id=>[id,plain(items.find(i=>i.id===id).body)]));
 for(const [id,word] of Object.entries({'pack-chest':/^Chest protector \(hogu\)/,'pack-head':/^Head protector/,'pack-mouthguard':/^Mouthguard/,'pack-groin':/^Groin guard/,'pack-forearm':/^Forearm guards/,'pack-shin':/^Shin guards, and instep/,'pack-gloves':/^Gloves, if/,'pack-socks':/^Sensing socks, only if/}))assert.match(said[id],word);
 for(const piece of [/hand pads/,/foot pads/,/mouth/i])assert.doesNotMatch(said['ata-sparring-gear'],piece,'no piece stands in the bag twice');
 for(const own of [/face shield/,/Boys and men must wear a groin guard/])assert.match(said['ata-sparring-gear'],own);
 // AAU handbook of November 1, 2026: point sparring, Art. I (p. 71), and continuous point sparring (p. 79). Olympic-style: Art. 7.1 (p. 38); USA Taekwondo sparring rules, Art. 4, 6.1 and 7.1 (p. 10).
 assert.match(said['ata-chest'],/black, with the ATA logo, worn over the uniform top/);
 assert.match(said['aau-point-gear'],/full hand protectors and full foot protectors\. A hogu as in Olympic-style sparring is not allowed there\. Continuous point sparring asks for a clear face shield too/);
 assert.match(said['pack-hard-things'],/^No jewelry, watch or hair clips in the ring\. Nails cut short, and long hair inside the headgear\./);
 assert.match(said['usat-glasses'],/USA Taekwondo allows none in sparring, not even sport glasses\. Ask your coach early\./);
 assert.match(said['aau-glasses'],/AAU allows none in Olympic-style sparring, not even sport glasses\. In point sparring you may wear sport glasses\./);
 assert.match(said['pack-equipment'],/^All the protective equipment that the organizer and your coach list, labeled with your name\.$/,'what it stood for before the pieces had their own');
 for(const [from,to] of [['class="ft-toc"','</nav>'],['class="ft-to-parents"','</p>']])assert.match(part(from,to),/href="#ft-s4">[Ww]hat to pack</);
 const env=installDom({url:'https://tkdflow.com/first-tournament.html?discipline=sparring'}),$=id=>env.doc.getElementById(id);
 try{
  localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,contexts:{'all:sparring':['pack-water','pack-equipment']}}));
  parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));await import(`../js/pages/first-tournament.js?run=${Date.now()}gear`);await settle(4);
  const ticked=()=>env.doc.querySelectorAll('#ft-checklist input').filter(i=>i.checked).map(i=>i.id.slice(5));
  assert.deepEqual(ticked(),['pack-water','pack-equipment']);
  $('ft-i-pack-head').checked=true;$('ft-i-pack-head').dispatchEvent(env.event('change',{bubbles:true}));
  assert.deepEqual(JSON.parse(localStorage.getItem(STORAGE_KEY)).contexts['all:sparring'],['pack-water','pack-head','pack-equipment']);
 }finally{env.restore();}
 await opened('?org=ata&discipline=sparring',env=>assert.deepEqual(env.doc.querySelectorAll('.ft-gear li').filter(li=>!li.hidden).map(li=>li.dataset.item),['pack-head','pack-mouthguard','pack-groin','ata-hand-pads','ata-foot-pads','ata-chest','ata-sparring-gear','pack-hard-things','pack-equipment'],'ATA has pads for hands and feet, a chest protector of its own, and asks for no forearm guards'));
 await opened('?org=aau&discipline=sparring',env=>{const shown=env.doc.querySelectorAll('.ft-gear li').filter(li=>!li.hidden).map(li=>li.dataset.item);assert.ok(shown.includes('aau-point-gear')&&shown.includes('pack-chest')&&shown.includes('aau-glasses')&&!shown.includes('usat-glasses')&&!shown.includes('ata-chest'));});
 await opened('?discipline=forms',env=>assert.equal(env.doc.querySelector('.ft-gear').hidden,true));
});

test('a school’s own tournament, or not known yet: a choice that keeps its address and its checkmarks and leaves out what one organization asks for',async()=>{
 assert.match(main,/<option value="school">A school’s own tournament, or I don’t know yet<\/option>/);
 assert.deepEqual(parseContext('?org=school&discipline=sparring'),{org:'school',discipline:'sparring'});assert.equal(contextQuery({org:'school',discipline:'both'}),'?org=school');
 assert.equal(eventsHref('school'),'/competitions.html');
 const store=createChecklistStore(memoryStorage());assert.equal(store.set('school:both',['pack-water']),true);
 await opened('?org=school',(env,$)=>{
  const shown=new Set(env.doc.querySelectorAll('#ft-checklist li[data-item]').filter(li=>!li.hidden).map(li=>li.dataset.item));
  for(const i of items)assert.equal(shown.has(i.id),i.orgs.length!==1,i.id);
  assert.ok(!shown.has('usat-sport80')&&!shown.has('ata-sparring-gear')&&shown.has('pay-forms')&&shown.has('pack-shin'));
  assert.equal($('ft-org').value,'school');assert.match($('ft-progress').textContent,/School tournament, or not known yet/);
  // The rest of the page has the examples of all four, and says so.
  assert.equal($('ft-parents-head').querySelectorAll('tbody tr').filter(r=>!r.hidden).length,6);for(const id of ['ft-org-ata','ft-org-aau','ft-match-ata','ft-ring-itf'])assert.ok(!$(id).hidden,id);
  assert.match(seen(env,'ft-parents-cost'),/In the five examples below/);assert.equal($('ft-parents-choice-text').textContent,'Your school or the organizer sets the rules. These are examples from four organizations.');
  assert.match(words($('ft-context')),/Ask the school whose rules it uses/);assert.doesNotMatch(words($('ft-context')),/shows only what fits/);
  $('ft-org').value='aau';$('ft-org').dispatchEvent(env.event('change',{bubbles:true}));assert.equal(env.location.search,'?org=aau');assert.doesNotMatch(words($('ft-context')),/Ask the school/);
 });
});

/* ── before a first match: what two readers did not find ────────────── */
test('page: how long a match is and who wins, in at most five sentences, with the words of the chosen organization and no other',async()=>{
 const said=async org=>{let out;await opened(org?`?org=${org}`:'',(env,$)=>{out=seen(env,'ft-match-olympic-win').trim();});return out;};
 const [all,usatkd,aau,atu]=[await said(''),await said('usatkd'),await said('aau'),await said('atu')];
 // USA Taekwondo's sparring rules, Art. 7 (p. 20), 12.4 (p. 28), 14.7.1 (p. 32) and 16 (p. 40); who is in the Aspiring divisions: Art. 5.
 for(const text of [all,usatkd]){assert.match(text,/^At USA Taekwondo, there are usually three rounds\. A round is 1 minute in the Aspiring divisions, which include color belts and children under 12\. For World Class black belts, it is 1½ minutes at ages 12 to 14, and 2 minutes from 15 on\./);
  assert.match(text,/Whoever wins two rounds wins the match \(“best of three”\), or the points of all rounds are added up\. In best of three, a lead of 15 points or five “Gam-jeom” \(penalties\) can end a round early\./);assert.doesNotMatch(text,/At AAU,|At the ATU/);}
 // The same times and numbers stand on the page of the round timer.
 const timer=plain(read('scoreboard.html').split('id="sb-rules"')[1].split('</section>')[0]).replaceAll('&nbsp;',' ');for(const fact of [/Aspiring divisions\s?3 × 1:00/,/cadets \(12–14\)\s?3 × 1:30/,/juniors \(15–17\) and seniors \(17 and older\)\s?3 × 2:00/,/a lead of 15 points ends the round/,/the fifth in one round loses the round/])assert.match(timer,fact);
 // AAU handbook, Art. 6 (p. 40), 11.8 (p. 44) and 13 (p. 49); ATU packet of 2026, p. 8.
 assert.match(aau,/^At AAU, whoever wins two rounds wins the match[^.]*\. A round is 1 minute for all color belts and most black belts\. In World Class, black belts aged 12 to 32 have 1½ or 2 minutes\..* An event may choose other times\. Handbook, pp\. 40, 44 and 49/);
 assert.match(atu,/^At the ATU Nationals 2026, the points of all three rounds were added up\. The packet does not say how long a round is, so ask\. Packet, p\. 8/);
 for(const text of [aau,atu])assert.doesNotMatch(text,/USA Taekwondo|Aspiring|official rounds/);
 const own=part('id="ft-match-olympic-win"','id="ft-match-olympic-points"');
 for(const p of own.match(/<p[^]*?<\/p>/g)){const lines=plain(p.replace(/<span class="ft-ref">[^]*?<\/span>/,'')).trim().split(/(?<=\.)\s+/);assert.ok(lines.length<=5,p);for(const l of lines)assert.ok(l.split(' ').length<=20,l);}
 assert.deepEqual([...own.matchAll(/href="(\/[^"]+)"/g)].map(m=>m[1]),['/scoreboard.html#sb-rules','/referee-guide.html#rg-winning','/referee-guide.html#rg-winning-aau']);
 assert.ok(main.indexOf('Hong seung')<main.indexOf('id="ft-match-olympic-win"'),'after the steps');
});

test('page: what light contact means stands open under the table, once, and only for those whose rules say it',async()=>{
 assert.match(part('id="ft-parents-head"','id="ft-parents-no-head"'),/<\/table><\/div>\s*<p id="ft-parents-light" data-org="usatkd aau">/,'directly under the table');
 const text='light means from a touch to a tap. If a kick is harder, the referee stops the match and gives a penalty.';assert.equal(plain(main).split('from a touch to a tap').length,2,'not a second time in the fold');
 for(const [org,start] of [['all','In Olympic-style sparring at USA Taekwondo and AAU, '],['usatkd','In Olympic-style sparring, '],['aau','In Olympic-style sparring, ']])await opened(`?org=${org}`,(env,$)=>{assert.ok(!$('ft-parents-light').hidden,org);assert.equal(words($('ft-parents-light')).trim(),start+text,org);});
 for(const org of ['atu','ata'])await opened(`?org=${org}`,(env,$)=>assert.ok($('ft-parents-light').hidden,org));
 // The breaks stay folded, each under its own organization.
 const fold=part('<summary>What follows a hard hit to the head','</details>');assert.match(plain(fold),/AAU sets a break of 50 days up to age 14, and 40 days at ages 15 to 17\./);assert.match(plain(fold),/USA Taekwondo sets a break of 50 days up to age 14, and 40 days at ages 15 to 17, unless the medical staff fully clears the child\./);assert.match(plain(fold),/A medical clearance is needed/);
 await opened('?org=ata',env=>{const f=env.doc.querySelectorAll('#ft-parents .ft-fold').find(x=>/hard hit/.test(x.textContent));assert.ok(!f.hidden);assert.doesNotMatch(words(f),/USA Taekwondo|AAU/);assert.match(words(f),/At ATA, a child with a concussion may not compete again that day/);});
});

test('page: AAU’s divisions without head contact are named as such, and whoever does not want it knows what to ask',async()=>{
 assert.match(part('id="ft-parents-no-head"','</p>'),/^id="ft-parents-no-head" data-org="aau">Do you not want contact to the head\? Ask whether the <span data-chosen="all">AAU <\/span>event has Grassroot divisions\./);
 // USA Taekwondo’s “Grass Roots” divisions have light contact to the head: beside its rules the question names AAU.
 for(const [org,event] of [['all','the AAU event'],['school','the AAU event'],['aau','the event']])await opened(`?org=${org}`,(env,$)=>assert.equal(words($('ft-parents-no-head')).trim(),`Do you not want contact to the head? Ask whether ${event} has Grassroot divisions.`,org));
 assert.match(part('id="ft-parents-no-head"','id="ft-parents-concussion"'),/AAU handbook<\/a>, pp\. 59–61/);
 for(const [org,shown] of [['aau',true],['all',true],['usatkd',false],['atu',false],['ata',false]])await opened(`?org=${org}`,(env,$)=>assert.equal(!$('ft-parents-no-head').hidden,shown,org));
});

test('page: nervous or afraid: four sentences for both kinds of sparring, with the rule for stopping of the chosen organization',async()=>{
 const own=part('id="ft-match-nervous"','</section>'),text=plain(own.slice(own.indexOf('<p>'),own.indexOf('</p>'))).trim();
 assert.equal(text,'Most people are nervous before a first match. Tell your coach. Before the day, ask to try light sparring in all your gear. You may stop a match at any time: tell the referee, the judge or your coach.');
 const rule=async org=>{let out;await opened(`?org=${org}`,(env,$)=>{assert.ok(!$('ft-match-nervous').hidden,org);out=seen(env,'ft-match-nervous').slice(text.length).trim();});return out;};
 // Win by withdrawal: USA Taekwondo, Art. 16, Explanation 1, 4 (p. 40); AAU, Art. 13, 1.3 (p. 49).
 assert.match(await rule('usatkd'),/^In USA Taekwondo’s rules this is a withdrawal, and the other side wins the match \(Art\. 16, p\. 40\)\.$/);assert.match(await rule('aau'),/^At AAU, your coach asks for it\. The handbook names only an injury as the reason \(Art\. 13, p\. 49\), so talk to your coach before the day\.$/);
 assert.equal(await rule('ata'),'ATA’s rules do not describe it, so ask your instructor before the day.');assert.equal(await rule('atu'),'');
 await opened('?discipline=forms',(env,$)=>assert.ok($('ft-match').hidden));
});

test('the first match leads to the 3D practice, and the bag begins with “ask before you buy” and the names of the pieces',async()=>{
 assert.match(part('id="ft-match-olympic-points"','id="ft-match-olympic-penalties"'),/<p><a href="\/referee\.html">See kicks and their points in 3D<\/a><\/p>/);
 const gear=part('id="ft-s4-gear"','</div>'),first=gear.slice(gear.indexOf('<p'),gear.indexOf('</p>'));
 assert.match(plain(first),/^Ask your coach before you buy anything\. Your school may lend you some of it\./);assert.equal(plain(gear).split('before you buy').length,2,'once in the bag');
 assert.match(first,/<a href="\/glossary\.html\?org=wt#g-gear">What each piece is, and where you wear it<\/a>/);assert.match(read('glossary.html'),/id="g-gear">\s*<h2>What you wear for sparring</);
 for(const [org,shown] of [['all',true],['atu',true],['ata',false]])await opened(`?org=${org}`,env=>assert.equal(/What each piece is/.test(words(env.doc.querySelector('.ft-gear').querySelector('.field-help'))),shown,`${org}: ATA has pads that the word list does not name`));
});

test('page: what was chosen before the script had come stays chosen, also against the address',async()=>{
 const mainHtml=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 for(const [address,org,discipline,search] of [['','ata','both','?org=ata'],['?org=aau','atu','sparring','?org=atu&discipline=sparring'],['?org=aau','all','both','?org=aau']]){
  const env=installDom({url:`https://tkdflow.com/first-tournament.html${address}`}),$=id=>env.doc.getElementById(id);
  try{
   parseInto(env.doc,env.doc.body,mainHtml);$('ft-org').value=org;$('ft-discipline').value=discipline;   // the form stands there before the script
   await import(`../js/pages/first-tournament.js?early=${encodeURIComponent(address+org)}-${Date.now()}`);await settle(4);
   const want=new URLSearchParams(search);assert.equal(env.location.search,search);assert.equal($('ft-org').value,want.get('org'));assert.equal($('ft-discipline').value,want.get('discipline')||'both');
   assert.match($('ft-progress').textContent,{ata:/ATA Martial Arts/,atu:/American Taekwondo United · Sparring/,aau:/AAU Taekwondo/}[want.get('org')]);
  }finally{env.restore();}
 }
});

/* ── the day, the paper, the ring (release 13) ── */
test('the day itself: a way from the top of the page and from “How the day goes” to the list for the day',()=>{
 assert.match(main,/<h3 id="ft-s5">[^<]*<span class="ft-step">5<\/span> The day in order<\/h3>/);
 assert.match(part('class="ft-toc"','</nav>'),/<li><a href="#ft-s5">On the day<\/a><\/li>/);
 assert.match(part('id="ft-parents-day"','</p>'),/<a href="#ft-s5">checklist for the day<\/a>/);
});

test('page: how early to be there, in the words of the chosen organization, and beside the ring what a parent has to know without opening anything',async()=>{
 await opened('',env=>assert.match(seen(env,'ft-parents-day'),/the invitation or the plan has the time[^]*30 to 45 minutes[^]*AAU wants everybody in sport poomsae to check in at least 30 minutes/));
 await opened('?org=aau',env=>{const day=seen(env,'ft-parents-day');assert.match(day,/AAU’s rule is at least 30 minutes/);assert.doesNotMatch(day,/\bATA\b/);});
 for(const [org,ata] of [['',true],['?org=ata',true],['?org=usatkd',false]])await opened(org,env=>{
  const ring=seen(env,'ft-parents-ring');assert.match(ring,/do not call out what your child should do/);assert.match(ring,/May you film\? The rules and packets that we read from all four organizations do not say\. Ask the organizer\./);
  assert.equal(/At ATA events[^]*except in team sparring[^]*the opponent gets a point, and the person who coached must leave the ring area\. Cheering is welcome\./.test(ring),ata,org);
 });
});

test('page: “Print bag and day” leaves steps 4 and 5 on the paper, and whatever the reader does next brings all five back',async()=>{
 await opened('',(env,$)=>{
  const printed=[];globalThis.window.print=()=>printed.push(env.doc.body.classList.contains('prints-day'));
  $('ft-print-day').click();assert.ok(env.doc.body.classList.contains('prints-day'),'a phone may draw the sheet later');
  env.win.dispatchEvent(env.event('afterprint'));assert.ok(env.doc.body.classList.contains('prints-day'));
  $('ft-print').click();$('ft-print-day').click();assert.deepEqual(printed,[true,false,true]);
  env.doc.dispatchEvent(env.event('keydown'));assert.ok(!env.doc.body.classList.contains('prints-day'),'Ctrl and P print all of them');
 });
 const print=read('css/tournament.css').split('@media print')[1];
 for(const id of ['#ft-sources','#ft-organizations','.ft-notice','.ft-source'])assert.ok(print.split('{ display: none')[0].includes(id),`${id} is not on paper`);
 assert.match(print,/\.prints-day #ft-checklist > [^{]*:not\(\[aria-labelledby="ft-s4"\]\):not\(\[aria-labelledby="ft-s5"\]\) \{ display: none; \}/);
 assert.match(main,/<\/section>\s*<p class="ft-paper">Every source, with its link: https:\/\/tkdflow\.com\/first-tournament\.html#ft-sources<\/p>/,'one line at the end');
 assert.match(read('css/tournament.css'),/@media screen \{ \.ft-print-context, \.ft-paper \{ display: none; \} \}/);
});

/* ── the day in order, one page for the bag and the day (release 14) ── */
test('the day in order: one list from the door to the medals, with the checkmarks of before; the part for parents leads there and has no second order',()=>{
 const list=part('<ol class="ft-items ft-day">','</ol>'),rows=[...list.matchAll(/<li data-item="([^"]+)"([^>]*)>[^]*?<strong>([^<]+)<\/strong>/g)];
 assert.deepEqual(rows.map(r=>r[3]),['Arrive.','Check in.','Find the ring and the time.','Find the coach.','Warm up for forms.','Warm up for sparring.','Wait near the ring.','Compete.','Wait for the result.','Medals, then home.']);
 // A checkmark is kept by its ID in the browser: the nine that were there stay, and only the last point is new.
 assert.deepEqual(rows.map(r=>r[1]).sort(),['day-arrive','day-calls','day-coach','day-conduct','day-forms-ready','day-gear-ready','day-guardian','day-home','day-results','day-staff']);
 for(const other of ['forms','sparring'])assert.equal(rows.filter(r=>!r[2].includes(`data-discipline="${other}"`)).length,9,'about eight points for one discipline');
 assert.match(plain(part('id="ft-s5"','<ol')),/About the same at all four organizations\. With a child, the parent asks\./);assert.match(plain(list),/Parents cheer from their places\./);
 const day=part('id="ft-parents-day"','<h3 id="ft-parents-ring"');assert.match(day,/^[^>]*>How the day goes<\/h3>\s*<p>Step by step: the <a href="#ft-s5">checklist for the day<\/a>\.<\/p>/,'the way to the list comes first');assert.doesNotMatch(day,/<ol/);
 assert.match(read('css/tournament.css'),/\.ft-day li \{[^}]*counter-increment: day;/,'the points are counted, and a hidden one does not count');
});

test('page: the day in order says what is different at the chosen organization, and each of these facts stands in a fold too',async()=>{
 const day=async org=>{let text;await opened(org?`?org=${org}`:'',env=>{text=words(env.doc.querySelector('.ft-day'));});return text;};
 const own={ata:[/ATA may call you to “staging” first, a waiting area\./,/Stay until the awards\./,/The first three get a medal, everybody a pin\./,/Black belt, 14 or older\? Ask about the black belt meeting, often at 7:30 a\.m\. You may have to sign in there to compete\./],usatkd:[/In Florida, you are checked in for sparring at the weigh-in, and for forms when you get your virtual credential\./,/Usually the first four get a medal\./],
  aau:[/Have the AAU membership card ready\./,/Usually the first four get a medal\./],atu:[/In 2026 the first three places got awards\./]};
 for(const [org,facts] of Object.entries(own)){
  const text=await day(org);for(const fact of facts)assert.match(text,fact,org);
  for(const [other,theirs] of Object.entries(own))if(other!==org)assert.doesNotMatch(text,theirs[0],`${org} reads nothing about ${other}`);
 }
 for(const org of ['','school']){const text=await day(org);assert.match(text,/Usually the first three or four get a medal\./);for(const facts of Object.values(own))assert.doesNotMatch(text,facts[0],org||'no choice');}
 const plans=plain(part('<summary>Five real plans','</details>'));
 for(const fact of [/AAU Ohio:[^]*Bring the AAU membership card to the check-in\./,/USA Taekwondo Florida: the weigh-in[^]*it is the check-in too\. For forms you are checked in with your virtual credential\.[^]*The first four get a medal\.[^]*AAU Georgia/,
  /AAU Georgia:[^]*The first four get a medal\./,/ATU Nationals 2026: forms at 9:00 a\.m\. \(be there at 8:30\), Grassroots sparring at 11:00 \(be there at 10:45; the weigh-in was the evening before, or from 7:30 to 8:30 a\.m\.\)[^]*Awards: first, second and third place, and in sparring two third places/,/ATA Kentucky[^]*Black belts aged 18 and older have a meeting at 7:30\. Whoever misses it may not get to compete\.[^]*first called to staging/])assert.match(plans,fact);
 assert.match(plain(part('id="ft-ring-ata"','</details>')),/You get a pin, and third, second and first place get medals/);
});

test('the bag names what somebody would be sent home for: the ID for the weigh-in in Florida, and glasses at each organization that allows none',()=>{
 const of=id=>items.find(i=>i.id===id),text=id=>plain(part(`data-item="${id}"`,'</li>'));
 for(const [id,org,said,source] of [['usat-id','usatkd',/An ID for the weigh-in\. In Florida, nobody is weighed without one\. For a child, a copy of the birth certificate is enough\./,/FL_Info_Packet\.pdf">Source, p\. 6</],
  ['usat-glasses','usatkd',/USA Taekwondo allows none in sparring/,/Source, Art\. 4/],['aau-glasses','aau',/AAU allows none in Olympic-style sparring/,/Source, pp\. 38 and 72/],['atu-glasses','atu',/ATU allowed none in sparring at its 2026 Nationals\. Ask your coach early\./,/Source, p\. 6/]]){
  assert.deepEqual([...of(id).orgs],[org],id);assert.match(text(id),said,id);assert.match(part(`data-item="${id}"`,'</li>'),source,id);assert.match(part(`data-item="${id}"`,'>'),/data-discipline="sparring"/,id);
 }
});

test('page: “Print one page: bag and day” stands where the reader is, and without an organization the paper has only what every event wants, and says so',async()=>{
 const button='<button type="button"[^>]* data-print="day">Print one page: bag and day<\\/button>';assert.equal(main.match(new RegExp(button,'g')).length,4);
 for(const [from,to] of [['class="ft-toc"','</nav>'],['id="ft-tools"','</div>'],['id="ft-s4"','<ul'],['id="ft-s5"','<ol']])assert.match(part(from,to),new RegExp(button),from);
 for(const [address,any] of [['',true],['?org=school',true],['?org=ata',false],['?org=usatkd',false],['?org=aau&discipline=forms',false],['?org=atu',false]])await opened(address,(env,$)=>{
  const printed=[],has=name=>env.doc.body.classList.contains(name);globalThis.window.print=()=>printed.push([has('prints-day'),has('prints-any')]);
  for(const one of env.doc.querySelectorAll('[data-print="day"]'))one.click();
  assert.deepEqual(printed,Array(4).fill([true,any]),address||'no choice');
  $('ft-print').click();assert.deepEqual(printed.pop(),[false,false],'all checklists, as they stand on the page');
  // At the bag the question leads to the choice, as long as there is none.
  const question=words(env.doc.querySelector('.ft-print-one'));assert.equal(/For any event\. Which event is it\?/.test(question),any,address||'no choice');
 });
 assert.match(part('id="ft-s4"','<ul'),/<a href="#ft-context">Which event is it\?<\/a>/);
 const css=read('css/tournament.css'),print=css.split('@media print')[1];
 assert.match(print,/\.prints-day\.prints-any \.ft-items li\[data-org\] \{ display: none; \}/);assert.match(print,/\.prints-day\.prints-any \.ft-main \.ft-paper-any \{ display: block;/);
 assert.match(print.split('{ display: none')[0],/\.ft-print-one,/,'no button on paper');
 // Every piece that is left out is named in one line, to ask the coach about.
 const says=part('Ask your coach which of these your event wants:','</p>'),left=items.filter(i=>/^(?:pack|ata)-/.test(i.id)&&i.orgs.length&&main.indexOf(`data-item="${i.id}"`)>main.indexOf('id="ft-s4-gear"'));
 const piece={'pack-chest':/chest protector/,'pack-forearm':/forearm guards/,'pack-shin':/shin and instep guards/,'pack-gloves':/gloves/,'pack-socks':/sensing socks/,'ata-hand-pads':/hand and foot pads/,'ata-foot-pads':/hand and foot pads/,'ata-chest':/chest protector/};
 for(const [id,word] of Object.entries(piece)){assert.ok(left.some(i=>i.id===id),id);assert.match(says,word,id);}
 assert.match(says,/If you wear glasses, ask about them too\./,'the rules differ, so no rule stands there');
 const lines=[...main.matchAll(/<p class="ft-paper ft-paper-day" aria-hidden="true">([^]*?)<\/p>/g)].map(m=>plain(m[1]));assert.equal(lines.length,2);assert.match(lines[0],/Be there at:.*Ring:.*Meeting point:/);assert.match(lines[1],/Coach:.*Coach’s phone:/);
 assert.match(read('css/tournament-noscript.css'),/^\.ft-toc-print, \.ft-print-one \{ display: none; \}$/m,'without a script they would do nothing');
});

test('page: whoever watches a first match finds what scores, the referee’s words and who wins, for the chosen organization',async()=>{
 const guide=read('referee-guide.html'),wt=['/referee-guide.html#rg-scoring','/referee-guide.html#rg-commands','/referee-guide.html#rg-winning'],ata='#ft-match-ata-points';
 for(const href of wt)assert.ok(guide.includes(`id="${href.split('#')[1]}"`),href);assert.ok(main.includes(`id="${ata.slice(1)}"`));
 const shown=el=>{for(let at=el;at;at=at.parentNode)if(at.hidden)return false;return true;};
 for(const [address,want] of [['',[...wt,ata]],['?org=school',[...wt,ata]],['?org=aau',wt],['?org=usatkd',wt],['?org=atu',wt],['?org=ata',[ata]],['?discipline=forms',[]]])
  await opened(address,env=>assert.deepEqual(env.doc.querySelector('.ft-watch').querySelectorAll('a').filter(shown).map(a=>a.getAttribute('href')),want,address||'no choice'));
});

test('the start page gives a parent three lines, one for each goal, and each opens the right place',()=>{
 const start=read('start-here.html'),path=start.slice(start.indexOf('id="sh-path-parent"'),start.indexOf('id="sh-path-teacher"')),first=path.slice(path.indexOf('<li>'),path.indexOf('</ul>'));
 assert.deepEqual([...first.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a><\/li>/g)].map(m=>[m[2],m[1]]),[['A tournament is coming','/first-tournament.html'],['A belt test is coming','/belt-test.html#bt-parents'],['Help at home','/belt-test.html#bt-parents-help']]);
 for(const id of ['bt-parents','bt-parents-help'])assert.ok(read('belt-test.html').includes(`id="${id}"`),id);
});
