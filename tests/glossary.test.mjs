/* Taekwondo words explained: data true to its sources, short explanations,
   example links that really lead to matching poses, a page generated from the
   data (no drift), and search on the real page. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {installDom,settle} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {expected,renderGlossary} from '../scripts/build-glossary.mjs';
import {buildTechniqueIndex,renderMeaning} from '../scripts/build-technique-index.mjs';
import {selectView} from '../js/lib/technique-finder.js';
import {normalize} from '../js/lib/catalog.js';
import {STANCES,TECHNIQUES} from '../js/lib/technique-names.js';
import {groupWords,inStyle} from '../js/lib/word-practice.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=JSON.parse(read('data/glossary.json'));

test('entries use the sources’ spellings and Hangul, each with a page or an entry one can open',()=>{
 // Hangul as the named sources print it: the Kukkiwon’s terminology book (2011), World Taekwondo’s rules, the learners’ dictionary (_ is a space).
 // ITF: the lists of the Czech federation and of the ITF association of Japan.
 const HANGUL=Object.fromEntries(`hana:하나 dul:둘 set:셋 net:넷 daseot:다섯 yeoseot:여섯 ilgop:일곱 yeodeol:여덟 ahop:아홉 yeol:열 il:일 i:이 sam:삼 sa:사 o:오 yuk:육 chil:칠 pal:팔 gu:구 sip:십 taegeuk:태극 jang:장 taegeuk-il:태극_1장 taegeuk-yi:태극_2장 taegeuk-sam:태극_3장 taegeuk-sa:태극_4장 taegeuk-oh:태극_5장 taegeuk-yuk:태극_6장 taegeuk-chil:태극_7장 taegeuk-pal:태극_8장
  charyeot:차렷
  kyeong-rye:경례 joon-bi:준비 shi-jak:시작 ba-ro:바로 she-uh:쉬어 dwiro-dora:뒤로돌아 kal-yeo:갈려 kye-sok:계속 keu-man:그만 chung:청 hong:홍 gam-jeom:감점 dojang:도장 dobok:도복 tti:띠 sabeom:사범
  kihap:기합 geup:급 dan:단 poom:품 jjireugi:찌르기 moa-seogi:모아서기 narani-seogi:나란히서기 ap-seogi:앞서기 apgubi:앞굽이 dwitgubi:뒷굽이 juchum-seogi:주춤서기 beom-seogi:범서기
  naeryeo-makgi:내려막기 an-makgi:안막기 bakkat-makgi:바깥막기 ollyeo-makgi:올려막기 sonnal-bakkat-makgi:손날_바깥막기 hecheo-makgi:헤쳐막기 jumeok:주먹 deungjumeok:등주먹 sonnal:손날
  batangson:바탕손 palgup:팔굽 yeop-jireugi:옆지르기 sonnal-an-chigi:손날_안치기 dwi-chagi:뒤차기 naeryeo-chagi:내려차기 an-chagi:안차기 bakkat-chagi:바깥차기 eolgul:얼굴 momtong:몸통
  arae:아래 oreun:오른 wen:왼 poomsae:품새 gyeorugi:겨루기 gyeokpa:격파 junbi-jase:준비자세 seogi:서기 makgi:막기 jireugi:지르기 chigi:치기 chagi:차기 ap-chagi:앞차기
  dollyeo-chagi:돌려차기 yeop-chagi:옆차기 dubaldangseong-chagi:두발당성차기
  hecheo-santeul-makgi:헤쳐_산틀막기 jageun-doljjeogwi:작은_돌쩌귀 keun-doljjeogwi:큰_돌쩌귀 bojumeok-junbi:보주먹준비 bawi-milgi:바위밀기 tong-milgi:통밀기 hwangso-makgi:황소막기
  santeul-makgi:산틀막기 oesanteul-makgi:외산틀막기 geumgang-makgi:금강막기 geumgang-bakkat-makgi:금강_바깥막기 geumgang-ap-jireugi:금강_앞지르기 gawi-makgi:가위막기 eotgeoreo-makgi:엇걸어막기
  geodeureo-makgi:거들어막기 kkeureo-olligi:끌어올리기 pyojeok-jireugi:표적지르기 danggyeo-jireugi:당겨지르기 jeocheo-jireugi:젖혀지르기 chetdari-jireugi:쳇다리지르기 jebipum-chigi:제비품치기
  meonge-chigi:멍에치기 ageumson-ap-chigi:아금손_앞치기 mureup-nulleo-kkeokgi:무릎_눌러꺾기 ppaegi:빼기 sonnaldeung:손날등 pyeonsonkkeut:편손끝
  hae-san:해산 tul:틀 matsogi:맞서기 taerigi:때리기 tulgi:뚫기 charyot-sogi:차렷서기 gunnun-sogi:걷는서기 niunja-sogi:ㄴ자서기 annun-sogi:앉는서기 guburyo-sogi:구부려서기 gojung-sogi:고정서기 kyocha-sogi:교차서기
  nachuo-sogi:낮춰서기 dwitbal-sogi:뒷발서기 soojik-sogi:수직서기 najunde-makgi:낮은데_막기 chukyo-makgi:추켜막기 yop-makgi:옆막기 daebi-makgi:대비막기 sang-palmok-makgi:쌍팔목_막기 sang-sonkal-makgi:쌍손칼_막기
  doo-palmok-makgi:두팔목_막기 dollimyo-makgi:돌리며막기 golcho-makgi:걸쳐막기 nullo-makgi:눌러막기 digutja-makgi:ㄷ자막기 bandae-jirugi:반대_찌르기 sewo-jirugi:세워찌르기 dwijibo-jirugi:뒤집어찌르기 kiokja-jirugi:ㄱ자찌르기
  sonkal-taerigi:손칼_때리기 ap-palkup-taerigi:앞팔굽_때리기 wi-palkup-taerigi:윗팔굽_때리기 sun-sonkut-tulgi:선손끝_뚫기 ap-joomuk:앞주먹 sonkal:손칼 sonkal-dung:손칼등 sonbadak:손바닥 sun-sonkut:선손끝 palmok:팔목
  an-palmok:안팔목 bakat-palmok:바깥팔목 ap-kumchi:앞꿈치 balkal:발칼 dwichook:뒷축 moorup:무릎 apcha-olligi:앞차올리기 apcha-busigi:앞차부시기 yopcha-olligi:옆차올리기 yopcha-jirugi:옆차찌르기 dwitcha-jirugi:뒷차찌르기
  bandal-chagi:반달차기 bandae-dollyo-chagi:반대돌려차기 bituro-chagi:비틀어차기 sambo-matsogi:3보맞서기 ibo-matsogi:2보맞서기 ilbo-matsogi:1보맞서기 jayu-matsogi:자유맞서기 saju-jirugi:사주찌르기 saju-makgi:사주막기
  hosin-sul:호신술 nopunde:높은데 kaunde:가운데 najunde:낮은데 bandae:반대 anuro:안으로 bakuro:밖으로
  hogu:호구 meori-bohodae:머리_보호대 pal-bohodae:팔_보호대 jeonggangi-bohodae:정강이보호대 sat-bohodae:샅_보호대 janggap:장갑 mauseu-gadeu:마우스가드 jeonja-gameung-yangmal:전자감응양말 ye-ui:예의 yom-chi:염치 in-nae:인내 guk-gi:극기 baekjul-boolgool:백절불굴 junbi-sogi:준비서기 baro-jirugi:바로_찌르기`.split(/\s+/).map(x=>x.replaceAll('_',' ').split(':')));
 assert.equal(new Set(data.terms.map(t=>t.id)).size,data.terms.length);
 for(const t of data.terms){
  assert.match(t.id,/^[a-z]+(?:-[a-z]+)*$/);
  assert.equal(t.hangul??null,HANGUL[t.id]??null,`${t.id}: Hangul only where a source gives it`);
  assert.ok(t.pages.every(p=>Number.isInteger(p)&&p>=1&&p<=data.source.pdfPages),t.id);
  assert.ok(t.pages.length||t.refs?.length,`${t.id}: a source`);
  for(const r of t.refs||[]){
   assert.ok(data.sources[r.source],`${t.id}: ${r.source} is a named source`);
   if(r.source==='krdict')assert.ok(Number.isInteger(r.entry)&&r.entry>0,`${t.id}: a dictionary entry`);
   if(/^(wt|wt-poomsae|usatkd|usatkd-sparring)$/.test(r.source))assert.ok(Number.isInteger(r.page)&&r.page>0,`${t.id}: a page`);
  }
  // The spelling in English letters and the Hangul name the same kind of technique.
  for(const [end,ko] of Object.entries({chagi:'차기',makgi:'막기',seogi:'서기',jireugi:'지르기',chigi:'치기',sogi:'서기',jirugi:'찌르기',taerigi:'때리기',tulgi:'뚫기',matsogi:'맞서기'}))if(t.id.endsWith(`-${end}`))assert.ok(t.hangul.endsWith(ko),t.id);
 }
 assert.deepEqual(data.terms.filter(t=>t.alias).map(t=>[t.id,t.alias.term,t.alias.hangul,t.alias.english]),[['naeryeo-makgi','Arae-makgi','아래막기','low block'],['an-makgi','Momtong-makgi','몸통막기','trunk block'],['ollyeo-makgi','Eolgul-makgi','얼굴막기','face block'],['ageumson-ap-chigi','Kaljaebi','칼재비',undefined]],'the other names the source gives');
 // `lessons`: the lessons have this name and not the entry's own (data/names-wt.json).
 const inLessons=new Set(Object.values(JSON.parse(read('data/names-wt.json')).poses).flatMap(poses=>Object.values(poses)).flatMap(([ko])=>ko.split(' · ').map(name=>name.replace(/^(?:왼|오른) /,''))));
 for(const t of data.terms.filter(x=>x.alias))assert.equal(t.alias.lessons===true,inLessons.has(t.alias.hangul)&&!inLessons.has(t.hangul),`${t.id}: ${t.alias.term} in the lessons`);
 assert.match(data.source.edition,/2011/);assert.doesNotMatch(JSON.stringify(data.source),/latest/i,'labelled by its vintage');
 assert.equal(new URL(data.source.url).hostname,'research.kukkiwon.or.kr');
 for(const s of Object.values(data.sources))assert.equal(new URL(s.url).protocol,'https:');
});

test('one glossary: no word stands there twice, each is in one group, and each field has one meaning',()=>{
 // The same Hangul or the same spelling under two ids would be the same word twice.
 // In each style: 찌르기 is a thrust in WT schools and a punch in ITF schools.
 for(const org of ['wt','itf'])for(const names of [t=>[t.hangul,t.alias?.hangul],t=>[t.term,t.alias?.term]]){
  const seen=new Map();
  for(const t of data.terms.map(x=>inStyle(x,org)).filter(Boolean))for(const name of names(t).filter(Boolean).map(normalize)){assert.ok(!seen.has(name),`${t.id} and ${seen.get(name)} are the same word`);seen.set(name,t.id);}
 }
 // Two entries for one technique of the lessons: only where the lessons have one name for two techniques.
 const owners=new Map();for(const t of data.terms.filter(x=>!x.hand))for(const key of t.techniques||[])owners.set(key,[...(owners.get(key)||[]),t.id]);
 assert.deepEqual([...owners].filter(([,ids])=>ids.length>1),[['mountain block',['santeul-makgi','hecheo-santeul-makgi','oesanteul-makgi']]]);
 // Every word in one group, in the order of the page; no group too long to practice.
 assert.deepEqual(data.groups.flatMap(g=>g.words),data.terms.map(t=>t.id));
 for(const g of data.groups)assert.ok(g.title&&g.short,g.id);
 for(const org of ['wt','itf'])for(const g of groupWords(data,org))assert.ok(g.terms.length>=5&&g.terms.length<=15,`${org}, ${g.id}: ${g.terms.length} words`);
 // “also” was the lessons' name in one version and a list of spellings in the other, and “groups” of a word were the technique finder's.
 const text=x=>typeof x==='string'&&x.trim()===x&&x!=='',list=x=>Array.isArray(x)&&x.length>0&&x.every(text)&&new Set(x).size===x.length,ids=new Set(data.terms.map(t=>t.id));
 const other=x=>Object.entries(x).every(([name,value])=>/^(?:term|hangul|english|refs)$/.test(name)?FIELDS[name](value):name==='lesson'||name==='plain'||name==='example'?value===null||FIELDS[name](value):false);
 const FIELDS={org:x=>x==='itf',itf:x=>other(x)&&x.refs.length>0,elsewhere:x=>text(x.text)&&ids.has(x.word),id:text,term:text,hangul:text,english:text,lesson:text,means:text,plain:x=>x===null||text(x),pages:Array.isArray,refs:Array.isArray,note:x=>text(x.text)&&!!data.sources[x.source]&&x.page>0,alias:x=>text(x.term)&&text(x.hangul)&&(x.english===undefined||text(x.english))&&(x.lessons===undefined||x.lessons===true),
  spellings:list,find:list,near:x=>list(x)&&x.every(id=>ids.has(id)),hand:x=>x===true,techniques:list,example:x=>x===null||(text(x.href)&&text(x.label))};
 const guide=read('scripts/build-glossary.mjs').split('*/').find(part=>part.includes('The fields of data/glossary.json'));
 for(const name of Object.keys(FIELDS))if(name!=='id')assert.ok(guide.includes(`  ${name}  `)||guide.includes('`'+name+'`'),`${name} is described`);
 for(const t of data.terms)for(const [name,value] of Object.entries(t)){assert.ok(FIELDS[name],`${t.id}: unknown field ${name}`);assert.ok(FIELDS[name](value),`${t.id}: ${name}`);}
 // What the lessons call it is not hidden among the spellings, and nothing is said twice.
 for(const t of data.terms){const all=[t.term,t.lesson,...(t.spellings||[]),...(t.find||[])].filter(Boolean).map(normalize);assert.equal(new Set(all).size,all.length,`${t.id}: a name twice`);}
});

test('every entry stays short: a meaning of a few words, at most two plain sentences, and at most 35 words with its names',()=>{
 const count=x=>x.split(/\s+/).length;
 for(const t of data.terms.flatMap(x=>[x,x.itf&&inStyle(x,'itf')].filter(Boolean))){
  assert.ok(count(t.english)<=5,`${t.id}: ${t.english}`);
  const all=count([t.term,t.hangul,t.english,t.plain].filter(Boolean).join(' '));assert.ok(all<=35,`${t.id}: ${all} words`);
  for(const s of [t.plain,t.note?.text].flatMap(x=>(x||'').split(/\. /)))assert.ok(count(s)<=20,`${t.id}: ${s}`);
  if(t.plain){assert.ok(count(t.plain)<=18,`${t.id}: ${t.plain}`);assert.ok(t.plain.split(/[.:]\s/).length<=3,t.id);assert.doesNotMatch(t.plain,/!/,t.id);}
 }
});

test('the technique names in the lessons that a student would not find elsewhere are explained, and the technique finder links to the entry',()=>{
 const groups=new Map(buildTechniqueIndex().groups.map(g=>[g.key,g])),finder=read('techniques.html');
 for(const key of ['small hinge','large hinge','grasp chamber','covered ready','rock pushing','tongmilgi','bull block','mountain block','diamond block','diamond middle block','diamond front punch','scissor block','opening block','cross low block',
  'crescent kick','front kick','side kick','roundhouse kick','side punch','assisted block','lifting block','target punch','pulling uppercut','double uppercut','fork punch','swallow strike','double side elbow','arc hand strike','knee break','wrist release','ridgehand guard','spearhand'])assert.ok(data.terms.some(t=>t.techniques?.includes(key)),key);
 const sentence=s=>s[0].toUpperCase()+s.slice(1);
 for(const t of data.terms.filter(t=>t.techniques)){
  for(const key of t.techniques){
   assert.ok(groups.has(key),`${t.id}: “${key}” is a technique of the lessons`);
   const at=finder.indexOf(`<span class="tf-name">${sentence(key)}</span>`),part=finder.slice(at,finder.indexOf('</details>',at));
   assert.ok(at>0&&part.includes(`href="/glossary.html#${t.id}"`),`${key} links to ${t.id}`);
  }
  // The lessons' own name is shown where it is another one, and a search for it finds the entry.
  const own=t.hand?sentence(t.techniques[0].split(' ')[0]):sentence(t.techniques[0]);
  if([t.english,t.term].every(name=>normalize(name)!==normalize(own)))assert.equal(t.lesson,own,t.id);else assert.equal(t.lesson,undefined,`${t.id}: the entry has this name already`);
 }
 // The lessons call inward, outward and sideways strikes “Knifehand strike”, and ITF's guarding blocks “Knifehand block”: no single word of the Kukkiwon's explains the group.
 for(const key of ['knifehand strike','knifehand block'])assert.deepEqual(data.terms.filter(t=>t.techniques?.includes(key)&&!t.hand).map(t=>t.id),[],key);
 const page=read('glossary.html'),noted=data.terms.filter(t=>t.note);assert.ok(noted.length);
 for(const t of noted){const src=data.sources[t.note.source];assert.ok(page.includes(`${t.note.text} <span class="gl-note-source">Source: ${src.name} <a href="${src.url}#page=${t.note.page}" rel="noopener">`),`${t.id}: the note names its source`);}
});

test('the line in the technique finder: a part of the hand goes with the technique, two techniques are a choice, and other styles are not told what Kukkiwon’s name means',()=>{
 const line=(key,...styles)=>renderMeaning({key,forms:styles.map(id=>({id}))},data.terms,id=>id).replace(/<[^>]+>/g,'').trim();
 assert.equal(line('ridgehand opening block','wt'),'What it means: Hecheo-makgi (Scattered block) with Sonnaldeung (Reverse knife hand)');
 assert.equal(line('knifehand cross low block','wt'),'What it means: Eotgeoreo-makgi (Cross block) with Sonnal (Knife hand)');
 assert.equal(line('mountain block','wt'),'What it means: Santeul-makgi (Mountain block), Hecheo-santeul-makgi (Scattered mountain block) or Oesanteul-makgi (Single mountain block)');
 assert.equal(line('assisted block','wt','itf'),'Kukkiwon’s name: Geodeureo-makgi (Supporting block)');
 assert.equal(line('assisted block','ata'),'Kukkiwon’s name: Geodeureo-makgi (Supporting block)');
 assert.equal(line('spearhand','wt','itf'),'Kukkiwon’s word for the hand: Pyeonsonkkeut (Spear hand)','a part of the hand is not the name of the technique');
 assert.equal(line('low side block','wt'),'');
 // On the page: no group with a lesson of another style says what the name “means”.
 for(const group of read('techniques.html').split('<details class="tf-group"').slice(1))if(/<span>(?:ITF|ATA)<\/span>/.test(group))assert.doesNotMatch(group,/What it means/);
});

test('every example leads to real matching poses; terms without a supported example have none',async()=>{
 const index=buildTechniqueIndex(),model={forms:index.forms,groups:index.groups.map(g=>({key:g.key,forms:g.forms.map(f=>({id:f.id,rows:f.rows}))}))};
 for(const t of data.terms.filter(x=>x.example)){
  const u=new URL(t.example.href,'https://tkdflow.com');
  if(t.org==='itf')assert.match(u.pathname,/^\/(?:chon-ji|dan-gun|do-san|won-hyo|yul-gok|joong-gun)\.html$/,`${t.id}: a pose of an ITF lesson`);
  assert.ok(existsSync(new URL('..'+u.pathname,import.meta.url)),`${t.id}: ${u.pathname} exists`);
  if(u.pathname==='/techniques.html'){
   const q=u.searchParams.get('q'),view=selectView(model,{q,style:'',form:''}),words=q.split(/\s+/).map(normalize);
   assert.ok(view.poses>0,`${t.id}: "${q}" returns poses`);
   // Every pose the link shows really is one: its group, its own name or the ITF's name for it contains the words.
   for(const g of view.groups)for(const f of g.forms)for(const r of f.rows)
    assert.ok(words.every(w=>normalize(`${g.key} ${r.name} ${r.itf}`).includes(w)),`${t.id}: ${f.id} pose ${r.n} "${r.name}" matches "${q}"`);
  }else if(u.searchParams.has('pose')){
   const id=u.pathname.replace(/^\/|\.html$/g,''),n=u.searchParams.get('pose');
   const name=read(`companions/${id}.html`).match(new RegExp(`<li id="pose-${n}">[^]*?<span class="cp-name"[^>]*>([^<]+)`))?.[1];
   assert.ok(name,`${t.id}: ${id} has pose ${n}`);
   assert.ok(t.example.label.endsWith(`pose ${n}: ${name.trim()}`),`${t.id}: the label names the real pose (${name})`);
  }
 }
 // No example where the lessons have none: a kick or block without one is not in the technique index either, under any of its names.
 // (“Naeryo” alone is the first word of a block too, so a part of a name is looked for in the English names, and the whole Korean name in the Korean ones.)
 const english={...model,groups:model.groups.map(g=>({...g,forms:g.forms.map(f=>({...f,rows:f.rows.map(r=>({...r,roman:''}))}))}))};
 const none=new Set(data.terms.filter(t=>!t.example).map(t=>t.id));
 for(const id of ['gyeokpa','gyeorugi','seogi'])assert.ok(none.has(id),id);
 for(const g of data.groups.filter(x=>/blocks$|^kicks$/.test(x.id)))for(const t of data.terms.filter(x=>g.words.includes(x.id)&&!x.example))
  for(const q of [t.term,t.english,t.lesson,...(t.spellings||[]),...(t.find||[])].filter(Boolean))assert.equal(selectView(q.includes(t.term)?model:english,{q,style:t.org==='itf'?'itf':'',form:''}).poses,0,`${t.id}: the lessons have “${q}”, so it needs its example`);
 // “In the lessons: …” names a real technique or stance of the lessons, or a pose that the entry leads to.
 const named=data.terms.filter(t=>t.lesson);assert.ok(named.length>20);
 for(const t of named){
  const name=t.lesson.toLowerCase(),hand=t.hand&&Object.keys(TECHNIQUES).some(key=>key.startsWith(`${name} `));
  assert.ok(TECHNIQUES[name]||STANCES[name]||hand||t.example?.label.endsWith(t.lesson),`${t.id}: ${t.lesson}`);
  assert.ok(STANCES[name]||t.example,`${t.id}: a technique of the lessons has its example`);
 }
});

test('“Where the lessons use another name, you see both”: every word whose example is one technique of the lessons shows its name there',()=>{
 const keys=new Set(buildTechniqueIndex().groups.map(g=>g.key)),checked=[];
 for(const t of data.terms.filter(x=>x.example&&!x.hand)){   // a part of the hand is checked with the technique finder
  const u=new URL(t.example.href,'https://tkdflow.com'),shown=u.searchParams.has('pose')?t.example.label.split(': ').pop().replace(/^(?:Left|Right) /,''):u.searchParams.get('q')||'',key=shown.toLowerCase();
  if(!keys.has(key)||t.id==='chigi')continue;   // Chigi is every kind of strike; its pose is one of them
  checked.push(t.id);
  assert.ok([t.term,t.english,t.lesson].filter(Boolean).some(name=>normalize(name)===normalize(key)),`${t.id}: the lessons call it “${shown}”`);
 }
 for(const id of ['sonnal-bakkat-makgi','sonnal-an-chigi','jjireugi','an-chagi','yeop-jireugi','ap-chagi'])assert.ok(checked.includes(id),id);
 // An inward strike does not lead to outward ones: the search “knifehand strike” has both.
 assert.deepEqual(['sonnal-an-chigi','sonnal-bakkat-makgi'].map(id=>data.terms.find(t=>t.id===id).example.href),['/taegeuk-3.html?pose=10','/taegeuk-3.html?pose=12']);
});

test('the page is generated from the data, complete without JavaScript',()=>{
 assert.equal(read('glossary.html'),expected(),'glossary.html is in sync (npm run sync)');
 const html=renderGlossary(data);
 // Search results and shared links show the description: it names no number of words, which would soon be wrong.
 assert.doesNotMatch(JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='glossary.html').description,/\d/);
 assert.match(html,/Also called: Arae-makgi <span lang="ko">아래막기<\/span> \(low block\), the name in the lessons<\/p>/);assert.match(html,/Also called: Kaljaebi <span lang="ko">칼재비<\/span>, the name in the lessons<\/p>/);
 assert.match(read('css/glossary.css'),/\.gl-ko \{[^}]*word-break: keep-all;/,'a Korean word is not split at the end of a line');
 for(const t of data.terms){
  assert.match(html,new RegExp(`<article class="gl-entry" id="${t.id}"`));
  for(const p of t.pages)assert.ok(html.includes(`${data.source.url}#page=${p}`),`${t.id} p.${p}`);
 }
 for(const g of data.groups)assert.ok(html.includes(`<a href="#g-${g.id}">`)&&html.includes(`<section class="gl-group" id="g-${g.id}">`),`${g.id}: a heading one can jump to`);
 assert.match(read('glossary.html'),/<p class="gl-intro">[^<]*Other schools use other words or spellings: learn the ones your instructor uses\.<\/p>/);
 assert.match(read('glossary.html'),/<form class="toolbar gl-search" id="gl-search" role="search" hidden>/,'search appears only with JavaScript');
});

test('page: search by Korean, romanized or English words, shared in the address',async()=>{
 // The WT words alone: what the two styles do together has its own test below.
 const WT=data.terms.filter(t=>t.org!=='itf'),rest=n=>n?` The other style has ${n} ${n===1?'word':'words'} more.`:'';
 const html=read('glossary.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7);
 let run=0;
 async function page(search=''){
  const env=installDom({url:`https://tkdflow.com/glossary.html${search}`});parseInto(env.doc,env.doc.body,main);
  await import(`../js/pages/glossary.js?run=${++run}`);await settle(2);
  const $=id=>env.doc.getElementById(id),shown=()=>env.doc.querySelectorAll('.gl-entry').filter(e=>!e.hidden).map(e=>e.id);
  const type=v=>{$('gl-q').value=v;$('gl-q').dispatchEvent(env.event('input',{bubbles:true}));};
  const groups=()=>env.doc.querySelectorAll('.gl-group').filter(g=>!g.hidden).map(g=>g.id);
  const links=()=>env.doc.querySelectorAll('#gl-groups li').filter(l=>!l.hidden).map(l=>l.querySelector('a').getAttribute('href'));
  return {...env,$,shown,type,groups,links,searching:()=>env.doc.documentElement.classList.contains('searching')};
 }
 const p=await page('?org=wt'),GROUPS=data.groups.filter(g=>g.words.some(id=>WT.some(t=>t.id===id))).length;
 try{
  assert.equal(p.$('gl-search').hidden,false);assert.equal(p.searching(),false);assert.equal(p.$('gl-summary').textContent,`${WT.length} WT / Kukkiwon words.`);
  for(const q of ['앞차기','ap chagi'])
   {p.type(q);assert.deepEqual(p.shown(),['ap-chagi'],q);}
  for(const q of ['front kick','KICK FRONT'])   // the lessons call the two kicks in one jump front kicks too
   {p.type(q);assert.deepEqual(p.shown(),['ap-chagi','dubaldangseong-chagi'],q);}
  p.type('kick');assert.deepEqual(p.shown(),['chagi',...data.groups.find(g=>g.id==='kicks').words.filter(id=>WT.some(t=>t.id===id))]);
  assert.deepEqual(p.groups(),['g-training','g-kicks'],'groups without a match go');
  assert.deepEqual(p.links(),['#g-training','#g-kicks'],'and so do the links to them');assert.equal(p.searching(),true,'the introduction steps aside');
  assert.equal(p.location.search,'?q=kick&org=wt');assert.equal(p.$('gl-summary').textContent,`9 of ${WT.length} WT / Kukkiwon words match “kick”.${rest(8)}`);
  for(const [q,id] of [['grasp chamber','jageun-doljjeogwi'],['Large hinge','keun-doljjeogwi'],['large hinge','keun-doljjeogwi'],['돌쩌귀 큰','keun-doljjeogwi'],['knee break','mureup-nulleo-kkeokgi']]){p.type(q);assert.deepEqual(p.shown(),[id],q);}
  // A name comes before an explanation, and an English word is matched from its start: “low” is not in “swallow”.
  for(const [q,...ids] of [['low block','naeryeo-makgi','hecheo-makgi','eotgeoreo-makgi'],['high block','ollyeo-makgi','geodeureo-makgi'],['outside block','bakkat-makgi'],['아래막기','naeryeo-makgi'],['eolgul makgi','ollyeo-makgi'],
   ['opening mountain block','hecheo-santeul-makgi'],['low','naeryeo-makgi','hecheo-makgi','eotgeoreo-makgi','pyeonsonkkeut','arae'],['temples','geumgang-makgi']]){p.type(q);assert.deepEqual(p.shown(),ids,q);}
  p.type('knifehand block');assert.equal(p.shown()[0],'sonnal-bakkat-makgi');assert.ok(p.shown().includes('sonnal'));
  // Written in one word or in two.
  for(const q of ['knife hand','knifehand']){p.type(q);assert.deepEqual(p.shown(),['sonnal-bakkat-makgi','hecheo-makgi','eotgeoreo-makgi','sonnal','sonnaldeung','sonnal-an-chigi'],q);}
  for(const q of ['ridge hand','ridgehand']){p.type(q);assert.ok(p.shown().includes('sonnaldeung'),q);}
  for(const q of ['spear hand','spearhand']){p.type(q);assert.deepEqual(p.shown(),['jjireugi','pyeonsonkkeut'],q);}
  p.type('upper cut');assert.deepEqual(p.shown(),['danggyeo-jireugi','jeocheo-jireugi']);
  // The general words are found by their plain English word, although the source says “Striking” and “Thrusting”.
  for(const [q,id] of [['strike','chigi'],['punch','jireugi'],['kick','chagi'],['block','makgi'],['stance','seogi'],['thrust','jjireugi'],['breaking','gyeokpa']]){p.type(q);assert.ok(p.shown().includes(id),`${q} finds ${id}`);}
  for(const q of ['spear hand thrust','spearhand thrust']){p.type(q);assert.deepEqual(p.shown(),['jjireugi'],q);}
  p.type('dollyeochagi');assert.deepEqual(p.shown(),['dollyeo-chagi']);
  p.type('low  opening block');assert.deepEqual(p.shown(),['hecheo-makgi'],'a name of the lessons');
  // Spellings that other schools and books use find the word too, but a match never runs from one spelling into the next.
  for(const [q,id] of [['joonbi','joon-bi'],['junbi','joon-bi'],['junbi','junbi-jase'],['joonbi jase','junbi-jase'],['low block','naeryeo-makgi'],['Arae makgi','naeryeo-makgi'],['kyungrye','kyeong-rye'],['shijak','shi-jak'],['sijak','shi-jak'],['gup','geup'],['poomse','poomsae'],['yi','i'],['띠','tti'],
   // The names the lessons use, where the Kukkiwon’s English word is another one.
   ['cat stance','beom-seogi'],['crescent kick','an-chagi'],['spearhand','jjireugi'],['spear hand','jjireugi'],['elbow strike','palgup'],['palm block','batangson'],['ready stance','junbi-jase'],['horse stance','juchum-seogi'],['front stance','apgubi'],['opening block','hecheo-makgi']])
   {p.type(q);assert.ok(p.shown().includes(id),`${q} finds ${id}`);}
  for(const q of ['이two','hanaone','하나one','둘둘','threefour'])
   {p.type(q);assert.deepEqual(p.shown(),[],`${q} is in no single spelling`);}
  p.type('zzzz');assert.equal(p.$('gl-empty').hidden,false);assert.equal(p.$('gl-groups').hidden,true);
  p.$('gl-clear').click();assert.equal(p.shown().length,WT.length);assert.equal(p.groups().length,GROUPS);assert.equal(p.links().length,GROUPS);assert.equal(p.$('gl-groups').hidden,false);assert.equal(p.location.search,'?org=wt');assert.equal(p.searching(),false);assert.equal(p.doc.activeElement,p.$('gl-q'));
 }finally{p.restore();}
 // All blocks, in the order of the page; the lifting block (끌어올리기) has another ending.
 const MAKGI=['makgi',...data.groups.filter(g=>/blocks$/.test(g.id)).flatMap(g=>g.words)].filter(id=>id!=='kkeureo-olligi'&&WT.some(t=>t.id===id));assert.equal(MAKGI.length,16);
 const q=await page('?q=%EB%A7%89%EA%B8%B0&org=wt');   // 막기
 try{assert.deepEqual(q.shown(),MAKGI);assert.equal(q.$('gl-q').value,'막기');assert.equal(q.$('gl-summary').textContent,`${MAKGI.length} of ${WT.length} WT / Kukkiwon words match “막기”.${rest(12)}`);}
 finally{q.restore();}
 // What the box holds by default follows the search: Safari resets the box to that when it shows the page again after Back.
 const b=await page('?q=kick');
 try{
  assert.equal(b.$('gl-q').defaultValue,'kick');b.type('front kick');assert.equal(b.$('gl-q').defaultValue,'front kick');
  b.history.replaceState(null,'','/glossary.html?q=stance');b.win.dispatchEvent(b.event('popstate',{}));assert.deepEqual([b.$('gl-q').value,b.$('gl-q').defaultValue],['stance','stance']);
  b.$('gl-clear').click();assert.deepEqual([b.$('gl-q').value,b.$('gl-q').defaultValue],['','']);
  // A link to a group fires popstate too. The count is a live region: the same words are not written again, or a screen reader would read them again.
  const said=b.$('gl-summary').firstChild;assert.equal(b.$('gl-summary').textContent,`${data.terms.length} words.`);
  b.history.replaceState(null,'','/glossary.html#g-form-blocks');b.win.dispatchEvent(b.event('popstate',{}));assert.equal(b.$('gl-summary').firstChild,said);
 }finally{b.restore();}
});

test('spelled by ear: the commands and the basic words are found, and a word that is not found gets the nearest one',async()=>{
 const html=read('glossary.html'),env=installDom({url:'https://tkdflow.com/glossary.html'});
 try{
  parseInto(env.doc,env.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));await import('../js/pages/glossary.js?run=ear');await settle(2);
  const $=id=>env.doc.getElementById(id),shown=()=>env.doc.querySelectorAll('.gl-entry').filter(e=>!e.hidden).map(e=>e.id),type=v=>{$('gl-q').value=v;$('gl-q').dispatchEvent(env.event('input',{bubbles:true}));};
  for(const [q,id] of [['junbee','joon-bi'],['chariot','charyeot'],['kunyay','kyeong-rye'],['keeyap','kihap'],['dee','tti'],['ap','ap-chagi'],['mumtong','momtong'],['gooman','keu-man'],['chaggy','chagi']]){type(q);assert.ok(shown().includes(id),`${q} finds ${id}`);assert.equal(env.doc.querySelectorAll('.gl-meant').length,0,q);}
  const links=()=>env.doc.querySelectorAll('.gl-meant a').map(a=>a.textContent);
  for(const [q,...names] of [['charriott','Cha-ryeot (Attention)'],['atention','Cha-ryeot (Attention)'],['roundhose kick','Dollyeo-chagi (Roundhouse kick)'],['low blok','Naeryeo-makgi (Downward block)','Najunde Makgi (Low block)']]){type(q);assert.deepEqual(shown(),[],q);assert.deepEqual(links(),names,q);}
  assert.match($('gl-summary').textContent,/match “low blok”\. Did you mean Naeryeo-makgi \(Downward block\) or Najunde Makgi \(Low block\)\?$/,'in the line that a screen reader hears');
  // Nothing near: no guess.
  for(const q of ['zzzz','hook kick','tornado kick','water','xy']){type(q);assert.deepEqual(links(),[],q);}
  // In the ITF's list the word has the ITF's name, and a press makes that search.
  $('gl-org-itf').checked=true;$('gl-org-all').checked=false;$('gl-org-itf').dispatchEvent(env.event('change',{bubbles:true}));type('low blok');assert.deepEqual(links(),['Najunde Makgi (Low block)']);
  type('atention');assert.deepEqual(links(),['Charyot (Attention)']);env.doc.querySelector('.gl-meant a').click();
  assert.equal($('gl-q').value,'Charyot');assert.ok(shown().includes('charyeot'));assert.equal(env.location.search,'?q=Charyot&org=itf');assert.deepEqual(links(),[]);assert.equal(env.doc.activeElement,$('gl-summary'));
 }finally{env.restore();}
});

test('the commands of a class come first: the first group, and in it those of a class before those of a match; the practice still begins with the numbers',()=>{
 assert.equal(data.groups[0].id,'commands');assert.deepEqual(data.groups[0].words.slice(0,8),['charyeot','kyeong-rye','joon-bi','shi-jak','keu-man','ba-ro','she-uh','dwiro-dora']);
 const page=read('glossary.html');assert.equal(/<ul>\n<li><a href="([^"]+)"/.exec(page.slice(page.indexOf('id="gl-groups"')))[1],'#g-commands');assert.equal(/<section class="gl-group" id="([^"]+)"/.exec(page)[1],'g-commands');
});

test('the sources stand in the page for everybody; with the script they are folded, shown on request and with a word that a link leads to',async()=>{
 const html=read('glossary.html'),css=read('css/glossary.css');
 // Without the script nothing is hidden: the rule needs the class of js/search-early.js.
 assert.match(css,/\n\.script-on:not\(\.show-sources\) \.gl-entry:not\(:target\) :is\(\.gl-meta, \.gl-note-source\) \{ display: none; \}/);
 assert.match(read('js/search-early.js'),/classList\.add\('script-on'\)/);
 for(const t of data.terms)assert.match(new RegExp(`id="${t.id}"[^]*?</article>`).exec(html)[0],/<p class="gl-meta">Source: /,`${t.id}: its source is in the page`);
 // The way to a lesson or to a page that shows the move is not a source: it stays.
 for(const m of html.matchAll(/<p class="gl-meta">([^]*?)<\/p>/g))assert.doesNotMatch(m[1],/href="\//,m[1]);
 assert.match(html,/<p class="gl-see"><a href="\/techniques\.html[^"]*">/);
 const p=installDom({url:'https://tkdflow.com/glossary.html'}),$=id=>p.doc.getElementById(id);
 try{
  parseInto(p.doc,p.doc.body,html.slice(html.indexOf('<main'),html.indexOf('</main>')+7));await import('../js/pages/glossary.js?run=sources');await settle(2);
  const box=$('gl-show-sources'),root=p.doc.documentElement;assert.equal($('gl-from').hidden,false);
  assert.equal(root.classList.contains('show-sources'),false);
  box.checked=true;box.dispatchEvent(p.event('change',{bubbles:true}));assert.equal(root.classList.contains('show-sources'),true);
  box.checked=false;box.dispatchEvent(p.event('change',{bubbles:true}));assert.equal(root.classList.contains('show-sources'),false);
 }finally{p.restore();}
});

test('a page opened with a search does not draw the whole list first, and shows it if the script does not come',async()=>{
 const html=read('glossary.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),css=read('css/glossary.css'),early=read('js/search-early.js');
 const env=installDom({url:'https://tkdflow.com/glossary.html?q=kick'});
 try{
  new Function('document','location',early)(env.doc,env.location);parseInto(env.doc,env.doc.body,main);
  const root=env.doc.documentElement.classList;assert.deepEqual([root.contains('searching'),root.contains('gl-ready')],[true,false]);
  await import('../js/pages/glossary.js?run=early');await settle(2);
  assert.deepEqual([root.contains('searching'),root.contains('gl-ready')],[true,true],'the list is seen once it holds only the words found');
 }finally{env.restore();}
 assert.match(css,/\.searching:not\(\.gl-ready\) \.gl-groups, \.searching:not\(\.gl-ready\) \.gl-group \{ visibility: hidden; animation: gl-show 0s 4s forwards; \}\n@keyframes gl-show \{ to \{ visibility: visible; \} \}/);
 assert.match(css,/^\.searching #gl-about, \.searching \.gl-note \{ display: none; \}/m,'the words found follow the count');
 assert.match(css,/\.script-on \.gl-search\[hidden\] \{ display: block !important; visibility: hidden; \}/);
});

test('a link to a word or a group goes there at once and lands below the header, also with large letters',()=>{
 const css=read('css/glossary.css');
 assert.match(css,/^html \{ scroll-behavior: auto; \}/m,'no long ride down the list');
 // The header is 69 px high and grows with the letters, so a part of the margin does too.
 for(const what of ['.gl-entry, .gl-groups','.gl-group']){
  const rule=css.split('\n').find(line=>line.startsWith(`${what} {`)),[,px,rem]=rule?.match(/scroll-margin-top: calc\((\d+)px \+ ([\d.]+)rem\)/)||[];
  const inner=what==='.gl-group'?28:0;   // the group's own space above its heading
  assert.ok(Number(px)+Number(rem)*16+inner>=69+8,`${what} lands below the header`);assert.ok(Number(rem)>=1.5,what);
 }
 assert.match(css,/^\.gl-group \{ padding-top: 28px;/m);
});

test('typing brings a count that is out of sight onto the screen, and moves nothing when it is in sight',async()=>{
 const html=read('glossary.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),rect=(top,tall)=>({top,bottom:top+tall});
 for(const [top,scrolled] of [[900,['gl-search']],[-200,['gl-search']],[300,[]]]){
  const env=installDom({url:'https://tkdflow.com/glossary.html'}),kept=Object.getOwnPropertyDescriptor(globalThis,'innerHeight');
  Object.defineProperty(globalThis,'innerHeight',{value:664,configurable:true,writable:true});
  try{
   parseInto(env.doc,env.doc.body,main);const $=id=>env.doc.getElementById(id);$('gl-search').rect=rect(top-90,80);$('gl-summary').rect=rect(top,25);
   await import(`../js/pages/glossary.js?run=follow${top}`);await settle(2);
   $('gl-q').value='kick';$('gl-q').dispatchEvent(env.event('input',{bubbles:true}));
   assert.deepEqual(env.doc.scrolls.map(s=>s.element.id),scrolled,`count at ${top}`);
  }finally{if(kept)Object.defineProperty(globalThis,'innerHeight',kept);else delete globalThis.innerHeight;env.restore();}
 }
 assert.match(read('css/glossary.css'),/^\.gl-search \{ scroll-margin-top: 80px; \}/m);
});

test('a command that is no word of WT or Kukkiwon alone says so',()=>{
 assert.match(data.terms.find(t=>t.id==='dwiro-dora').plain,/general Korean command/);
});

test('the page and the Community card say where the spellings and words really come from',()=>{
 const kukkiwonOrWt=t=>t.pages.length||t.refs.some(r=>/^(wt|wt-poomsae)$/.test(r.source)),wt=data.terms.filter(t=>t.org!=='itf'),others=wt.filter(t=>!kukkiwonOrWt(t));
 assert.ok(others.length&&others.length<wt.length/2,'most, but not all, have one of the two as a source');
 const page=read('glossary.html'),intro=page.match(/<p class="gl-intro">([^]*?)<\/p>/)[1],from=page.slice(page.indexOf('<section class="gl-source">'));
 assert.ok(intro.split(/\s+/).length<=50,'on a phone the words come soon: where they are from stands with the sources');
 assert.match(from,/There is more than one ITF federation/);assert.match(from,/Most WT spellings come from the Kukkiwon and World Taekwondo\./);assert.match(from,/The numbers and a few everyday words follow Korea’s official spelling rules\./);
 assert.doesNotMatch(JSON.parse(read('data/community.json')).posts.find(p=>p.id==='glossary').body,/Kukkiwon/,'not every word has a page there');
 // The Kukkiwon’s regulations, article 3: poom is for people under 15, but 4th poom for people under 18.
 const poom=data.terms.find(t=>t.id==='poom');assert.match(poom.plain,/under 15, or under 18 for 4th poom/);assert.ok(poom.refs.some(r=>r.source==='kukkiwon-tests'));
});

test('the glossary is reachable from Start here and Community, not the header',()=>{
 assert.match(read('start-here.html'),/<a href="\/glossary\.html">Taekwondo words explained<\/a>/);
 assert.equal(JSON.parse(read('data/community.json')).posts.find(p=>p.id==='glossary').url,'glossary.html');
 assert.doesNotMatch(read('layout/header.html'),/glossary/);
 assert.equal(JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='glossary.html').sitemap,true);
});

test('a link to a source has a finger’s 24 px: its lines are that far apart, and it fills its line',()=>{
 const css=read('css/glossary.css');
 assert.match(css,/\n\.gl-see, \.gl-meta, \.gl-note-source, \.gl-source \{ line-height: max\(24px, 1\.7em\); \}/);
 const pad=/\n\.gl-see a, \.gl-meta a, \.gl-note-source a, \.gl-source a \{ padding-block: (\.\d+)em; \}/.exec(css);assert.ok(pad);
 // The letters of the page's font are 17 px high at .88rem (14.08 px).
 assert.ok(17+2*Number(pad[1])*.88*16>=24);
});

test('each of the eight Taegeuk forms has its name explained, with its number, its lesson and Kukkiwon’s page about it',()=>{
 const group=data.groups.find(g=>g.id==='taegeuk-forms'),wt=JSON.parse(read('data/forms.json')).filter(f=>/^taegeuk-/.test(f.id)),pages=new Set();
 for(const [i,f] of wt.entries()){
  const t=data.terms.find(x=>x.term===f.name);assert.ok(t&&group.words.includes(t.id),f.name);
  assert.equal(t.hangul,f.koreanName);assert.ok(t.english.startsWith(`Taegeuk ${i+1}: `),t.english);assert.equal(t.example.href,`/${f.lessonUrl}`);
  // The number word is said the same way here and in its own entry.
  const number=data.terms.find(x=>x.hangul==='일이삼사오육칠팔'[i]),sound=/“([^”]+)”/;assert.equal(sound.exec(t.plain)[1],sound.exec(number.plain)[1],t.id);
  assert.equal(t.refs[0].source,'kukkiwon-forms');pages.add(t.refs[0].entry);
 }
 assert.equal(pages.size,8,'a page for each');
 // Who comes from a lesson finds its spelling of the sign here too.
 let signs=0;
 for(const f of wt){const sign=/Its sign, (\w+), stands for/.exec(read(f.lessonUrl));if(sign){signs++;assert.match(data.terms.find(x=>x.term===f.name).plain,new RegExp(`\\b${sign[1]}\\b`),f.name);}}
 assert.equal(signs,8);
});

test('the sparring gear has its own words, found by every name that people use, and it is no question of a belt test',()=>{
 const group=data.groups.find(g=>g.id==='gear'),terms=group.words.map(id=>data.terms.find(t=>t.id===id));
 assert.deepEqual(terms.map(t=>t.english),['Chest protector','Head protector','Forearm guard','Shin guard','Groin guard','Gloves','Mouthguard','Sensing socks']);
 // World Taekwondo prints the Korean word of every piece: page 16 has the Korean text of its rule about gear.
 for(const t of terms){assert.ok(t.refs.some(r=>r.source==='wt'&&r.page===16),t.id);assert.ok(t.find.includes('sparring gear'),t.id);assert.equal(t.org,undefined);}
 for(const name of ['trunk protector','body protector'])assert.ok(terms[0].find.includes(name));assert.ok(terms[1].find.includes('headgear'));
 const {words}=JSON.parse(read('data/theory.json'));for(const id of group.words)assert.equal(words.wt[id],undefined,id);
});
