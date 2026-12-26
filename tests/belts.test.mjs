/* Taekwondo belts in order: the three lists, one source for forms and color meanings, the choice of a style, paper, and the ways to the page. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {installDom} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {expected,parts,beltName,beltDrawing} from '../scripts/build-belts.mjs';
import {prepareSite,searchSite} from '../js/lib/site-search.js';
import {BELTS} from '../js/lib/belt-list.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('belts.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),css=read('css/belts.css');
const data=JSON.parse(read('data/belts.json')),forms=JSON.parse(read('data/forms.json'));
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').replace(/ ([.,:;)])/g,'$1').trim();
const section=id=>{const at=main.indexOf(`id="${id}"`);assert.ok(at>0,id);return main.slice(at,main.indexOf('</section>',at));};
const rows=org=>[...section(`bo-${org}`).split('<ol class="bo-list')[1].split('</ol>')[0].matchAll(/<li id="belt-[a-z-]+">(.*?)<\/li>/g)].map(m=>m[1]);
const short=org=>rows(org).map(row=>[plain(row.match(/<strong>(.*?)<\/strong>/)[1]),plain(row.match(/bo-grade">(.*?)<\/span>/)[1])].join(', '));

// Typed a second time from the papers of the organizations, not from data/belts.json.
const COMMON=['White','White with a yellow stripe','Yellow','Yellow with a green stripe','Green','Green with a blue stripe','Blue','Blue with a red stripe','Red','Red with a black stripe'];
const nth=n=>`${n}${n===1?'st':n===2?'nd':n===3?'rd':'th'}`;

test('each style has its belts from white to black, with the grade beside the name',()=>{
 assert.deepEqual(short('wt').slice(0,10),COMMON.map((name,i)=>`${name}, ${nth(10-i)} geup`));
 assert.deepEqual(short('wt').slice(10),['Red and black, 1st to 4th poom, for children and teens','Black, 1st to 9th dan']);
 assert.deepEqual(short('itf'),[...COMMON.map((name,i)=>`${name}, ${nth(10-i)} gup`),'Black, 1st to 9th degree']);
 assert.deepEqual(short('ata'),[...['White','Orange','Yellow','Camo','Green','Purple','Blue','Brown','Red'].map((name,i)=>`${name}, ${nth(9-i)} grade`),'Red and black, 1st degree recommended','Black, 1st to 9th degree']);
});

test('the form of each belt: the lessons that exist are linked, the others are named and marked',()=>{
 const learned=org=>rows(org).map(row=>plain(row.match(/bo-form">(.*?)<\/p>/)[1]));
 assert.deepEqual(learned('itf').slice(1,10),['Chon-Ji','Dan-Gun','Do-San','Won-Hyo','Yul-Gok','Joong-Gun',...['Toi-Gye','Hwa-Rang','Choong-Moo'].map(f=>`${f} (no lesson here yet: ITF’s table, PDF)`)].map(f=>`Pattern: ${f}`));
 assert.deepEqual(learned('ata').slice(0,9),['Songahm 1','Songahm 2','Songahm 3',...['Songahm 4','Songahm 5','In Wha 1','In Wha 2','Choong Jung 1','Choong Jung 2'].map(f=>`${f} (no lesson here yet: ATA’s sheet, PDF)`)].map(f=>`Form: ${f}`));
 rows('wt').slice(2,10).forEach((row,i)=>assert.match(row,new RegExp(`href="/taegeuk-${i+1}\\.html">Taegeuk ${i+1} \\(`)));
 for(const name of data.styles.flatMap(s=>s.belts).flatMap(b=>b.later||[]))assert.ok(!forms.some(f=>f.name===name),`${name} has a lesson now: move it from “later” to “forms” in data/belts.json`);
});

test('a belt without a form says what to do: the row of the white ITF belt names the pattern that comes next and leads to the first class',()=>{
 const white=rows('itf')[0];assert.equal(plain(white.match(/bo-form">(.*?)<\/p>/)[1]),'No pattern yet: punches and blocks in four directions. The first pattern, Chon-Ji, comes with the next belt. Begin with your first class.');
 assert.deepEqual([...white.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['/chon-ji.html','/first-class.html']);
 // On paper only the first sentence stays, so that the list still fits on one sheet: the row below names the pattern.
 assert.match(white,/four directions\.<span class="bo-none"> The first pattern, [^]*first class<\/a>\.<\/span><\/p>/);assert.match(css.slice(css.indexOf('@media print')),/\.bo-none \{ display: none; \}/);
 for(const org of ['wt','itf','ata'])for(const row of rows(org))if(row!==white)assert.doesNotMatch(row,/comes with the next belt/,org);
});

test('belts and forms agree with the library: every form stands beside the color that its card names',()=>{
 for(const form of forms){
  const {belts}=data.styles.find(s=>s.id===form.category),at=belts.filter(b=>b.forms?.includes(form.id));
  assert.ok(at.length,`${form.id} is on no belt`);
  if(form.belt==='black'){assert.ok(at.some(b=>b.color==='black'),form.id);continue;}
  const colors=form.first?.belts||[form.belt];
  assert.deepEqual([...new Set(at.map(b=>b.color))],colors,form.id);
 }
 assert.deepEqual(data.styles[0].belts.filter(b=>b.forms.includes('taegeuk-1')).map(beltName),['white','white with a yellow stripe','yellow'],'Taegeuk 1 is under White and Yellow');
});

/** The label of a form, made from the list of the belts: “Yellow Belt, Green Stripe (7th Geup)”; “White or Yellow Belt (10th to 8th Geup)” for a form of
    several belts; and for a black belt its place in the list, as “3rd Dan+”. */
function labelOf(style,id){
 const at=style.belts.filter(b=>b.forms?.includes(id)),black=at.find(b=>b.color==='black'),capital=s=>s[0].toUpperCase()+s.slice(1);
 if(black)return `${nth(black.forms.indexOf(id)+1)} Dan+`;
 const colors=[...new Set(at.map(b=>capital(b.color)))].join(' or '),stripe=at.length===1&&at[0].stripe,[[from,unit],[to]]=[at[0],at.at(-1)].map(b=>b.grade.split(' '));
 return `${colors} Belt${stripe?`, ${capital(stripe)} Stripe`:''} (${from}${to===from?'':` to ${to}`} ${capital(unit)})`;
}
test('“which belt has which form” has one answer: the label of every form, which the lesson, its sheets, the library and the lists show, is what the list of the belts says',()=>{
 for(const style of data.styles)for(const form of forms.filter(f=>f.category===style.id)){
  const label=labelOf(style,form.id);   // ATA counts grades too, but its labels have the color only
  assert.equal(form.beltLabel,style.id==='ata'?label.replace(/ \(.*/,''):label,form.id);
 }
 assert.deepEqual(['taegeuk-1','taegeuk-2','taegeuk-8','jitae'].map(id=>labelOf(data.styles[0],id)),['White or Yellow Belt (10th to 8th Geup)','Yellow Belt, Green Stripe (7th Geup)','Red Belt, Black Stripe (1st Geup)','6th Dan+']);
 // And each lesson leads from these words to the page of the same belt.
 for(const style of data.styles)for(const form of forms.filter(f=>f.category===style.id&&!f.first&&f.belt!=='black')){
  const belt=style.belts.find(b=>b.forms?.includes(form.id)),[,page,words]=/<strong>Typical belt:<\/strong> <a href="([^"]+)">([^<]+)<\/a>/.exec(read(form.lessonUrl));
  assert.equal(page,`/belts/${[style.id,belt.color,belt.stripe].filter(Boolean).join('-')}.html`,form.id);assert.equal(words.replace(/ \(.*/,''),beltName(belt),form.id);
 }
});

test('no belt is told by its color alone: each drawing has black edges, is hidden from screen readers, and has its name beside it',()=>{
 for(const org of ['wt','itf','ata'])for(const row of rows(org)){assert.match(row,/^<svg class="bo-belt"[^>]*aria-hidden="true"/);assert.match(row,/class="bo-edge"/);assert.match(row,/<strong>(?:<a [^>]*>)?[A-Z]/);}
 assert.match(css,/\.bo-edge \{[^}]*stroke: #000/);assert.match(css,/\.bo-stripe \{ stroke: #000/);
 for(const color of new Set(data.styles.flatMap(s=>[...s.belts,...(s.others||[]).flatMap(o=>o.belts)]).flatMap(b=>[b.color,b.stripe,b.half].filter(Boolean))))assert.match(css,new RegExp(`\\.bo-${color} \\{ fill: `),color);
 assert.equal((beltDrawing({color:'red',stripe:'black',stripes:3}).match(/bo-stripe/g)||[]).length,3);assert.equal(beltName({color:'red',stripe:'black',stripes:3}),'red with 3 black stripes');
});

test('the generated parts are up to date, and the ITF color meanings are the same words on both pages',()=>{
 for(const page of ['belts.html','belt-test.html'])assert.equal(read(page),expected(page),`${page}: run npm run sync`);
 const words=parts()['meanings-itf'];
 for(const page of ['belts.html','belt-test.html']){assert.ok(read(page).includes(words),page);assert.equal(read(page).split('someone with skill and experience').length,2,`${page} says it once`);}
 assert.equal((words.match(/<li>/g)||[]).length,6);
});

test('least times and ages for black belts are those of the papers',()=>{
 const whole=id=>data.black[id].rows.map(r=>r.join('|')),table=id=>data.black[id].rows.map(r=>r.slice(1).join('|'));
 assert.deepEqual(table('wt-dan'),['none given|15|–','1 year|16|15','2 years|18|15','3 years|21|18','4 years|25|22','5 years|30|30','6 years|36|36','8 years|44|44','9 years|53|53']);
 assert.deepEqual(table('wt-poom'),['none given|under 15','1 year|under 15','2 years|under 15','3 years|under 18']);
 assert.deepEqual(whole('itf'),['2nd|18 months|none given','3rd|2 years|none given','4th|3 years|21','5th|4 years|none given','6th|5 years|none given','7th|6 years|40','8th|7 years|none given','9th|8 years|60']);
 assert.deepEqual(whole('ata'),['2nd, recommended|1 year|see below','3rd|2 years|see below','4th|3 years|18','5th|4 years|22','6th|5 years|27','7th|6 years|33','8th|7 years|40','9th|8 years|48']);
});

test('the time from belt to belt names the year before the black belt, and does not promise four months where a step may be skipped',()=>{
 const text=read('belts.html').split('id="bo-between"')[1].split('<h3')[0].replace(/<[^>]+>/g,'');
 assert.match(text,/six months for the last step between color belts\. From there to the black belt it is at least one more year/);
 assert.match(text,/in the WT rules it takes at least four months to get it\. The ITF rules let a student skip the first step/);
});

test('the small belts of other federations have their names and grades too',()=>{
 const small=id=>{const at=main.indexOf(`id="bo-wt-${id}"`);assert.ok(at>0,id);return [...main.slice(at,main.indexOf('</ul>',at)).matchAll(/<li><svg.*?<\/svg>(.*?)<\/li>/g)].map(m=>plain(m[1]));};
 assert.deepEqual(small('denmark'),['White with a yellow stripe','Yellow','Orange','Green','Blue','Blue with a red stripe','Red','Red with a black stripe','Red with 2 black stripes','Red with 3 black stripes'].map((name,i)=>`${name} ${nth(10-i)} geup`));
 assert.deepEqual(small('germany'),['Blue with a brown stripe 3rd geup','Brown 2nd geup','Brown with a black stripe 1st geup']);
 assert.deepEqual(small('usa'),['Yellow 8th and 7th geup','Green 6th and 5th geup','Blue 4th and 3rd geup','Red 2nd and 1st geup']);
 assert.equal((main.match(/class="bo-belt"/g)||[]).length,(main.match(/<\/svg>(?:<div><p class="bo-name">)?<strong>(?:<a [^>]*>)?[A-Z]/g)||[]).length,'no drawing without a name');
});

/** The text under a question, up to the next one. */
const answer=id=>{const at=main.search(new RegExp(`<h[34] id="${id}"`));assert.ok(at>0,id);return main.slice(at).split(/<\/?h[34]/)[2].slice(1);};

test('what comes next is answered for all three styles, and as the lists have it',()=>{
 const next=(style,color)=>{const {belts}=data.styles.find(s=>s.id===style);return beltName(belts[belts.findIndex(b=>beltName(b)===color)+1]);};
 for(const color of ['white','yellow','green','blue','red']){
  const said=plain(answer(`bo-after-${color}`));
  assert.equal(next('wt',color),next('itf',color));
  assert.ok(said.startsWith(`In ITF and the common WT order: ${next('wt',color)}, then `),said);
  assert.ok(said.endsWith(`In ATA: ${next('ata',color)}.`),said);
 }
});

test('a stripe of any color leaves an ATA belt what it is, and the rule of the next color is only for WT and ITF',()=>{
 const [,rule,ata]=[...answer('bo-stripe').matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m=>plain(m[1]));
 assert.match(rule,/^In ITF and the common WT order, .*marks a grade between two colors/);assert.doesNotMatch(rule,/ATA/);
 assert.match(ata,/^In ATA it does not change the belt: yellow with a green stripe is still a yellow belt, and camo comes next/);
 for(const color of ['black','yellow','blue','red','green'])assert.match(ata,new RegExp(`\\b${color}\\b.* for `),color);
 assert.match(plain(section('bo-ata')),/Short stripes across the end do not change the belt/);
});

test('ATA’s form sheets do not name the belt: the page says that it is in the file name, and it is',()=>{
 assert.match(plain(section('bo-ata')),/the belt stands in the file name of each sheet, not on the sheet/);
 assert.match(plain(section('bo-sources')),/its belt and grade stand only in the file name/);
 data.styles.find(s=>s.id==='ata').belts.slice(0,9).forEach(({color,grade},i)=>assert.ok(data.sources[`ata-${i+1}`].url.includes(`/${grade.replace(' ','-')}-${color}-belt-form-`),grade));
});

test('what is not known or not the same everywhere is said plainly',()=>{
 assert.ok(plain(section('bo-wt')).includes('Every WT school can choose its colors. Ask yours. This is one common order.'));
 assert.match(plain(section('bo-wt')),/We found no meaning in the Kukkiwon’s rules/);
 assert.match(plain(section('bo-ata')),/We found no ATA page, open to everyone, that gives a meaning for each color/);
 assert.match(plain(section('bo-questions')),/Nobody can promise a time/);assert.match(plain(section('bo-questions')),/The new school decides/);
 assert.doesNotMatch(plain(main),/official|!/i);
});

test('every link leads somewhere, and every outside address in the text is in the list of sources',()=>{
 const sources=section('bo-sources');
 for(const [,href] of main.matchAll(/href="([^"]+)"/g)){
  if(href.startsWith('https:')){assert.ok(sources.includes(`href="${href}"`),href);continue;}
  const [file,place]=(href.startsWith('#')?`belts.html${href}`:href.slice(1)).split('#');
  assert.ok(existsSync(new URL('../'+file,import.meta.url)),href);if(place)assert.ok(read(file).includes(`id="${place}"`),href);
 }
 for(const {url} of Object.values(data.sources))assert.ok(sources.includes(url.replace(/&/g,'&amp;')),url);
 for(const style of data.styles)for(const id of [...style.sources,...(style.meanings?.sources||[]),...(style.others||[]).map(o=>o.source)])assert.ok(data.sources[id],id);
});

/** Runs the page's script as the browser does: once in the head, before there is a page, and again when the page is read. */
function open(address='',belt=''){
 const env=installDom({url:`https://tkdflow.com/belts.html${address}`}),root=env.doc.documentElement,heard={},win={addEventListener:(type,fn)=>{heard[type]=fn;},print:()=>{win.printed=(win.printed||0)+1;}};
 const doc=Object.create(env.doc,{addEventListener:{value:(type,fn)=>{heard[type]=fn;}}});
 root.dataset||={};if(belt)globalThis.localStorage.setItem('tkdflow.myBelt.v1',JSON.stringify({belt}));
 const moved=[],history={replaceState:(_s,_t,to)=>moved.push(to)};
 new Function('document','location','history','window',read('js/pages/belts.js'))(doc,env.location,history,win);
 const early=root.dataset.belts;
 parseInto(env.doc,env.doc.body,main);heard.DOMContentLoaded();
 const tabs=env.doc.querySelectorAll('#bo-tabs a'),$=id=>env.doc.getElementById(id);
 return {env,early,heard,moved,win,$,shown:()=>root.dataset.belts,current:()=>tabs.filter(t=>t.getAttribute('aria-current')==='true').map(t=>t.dataset.style),
  tap:(style,more={})=>{const e=env.event('click',{bubbles:true,...more});tabs.find(t=>t.dataset.style===style).dispatchEvent(e);return e;},done:()=>{delete root.dataset.belts;env.restore();}};
}

test('the address chooses the style before the page is drawn; a part of a style opens that style; anything else is WT',()=>{
 for(const [address,style] of [['','wt'],['?org=itf','itf'],['?org=ATA','ata'],['?org=constructor','wt'],['?org=','wt'],['#bo-itf-colors','itf'],['?org=ata#bo-wt-black','wt'],['?org=ata#bo-questions','ata'],['#bo-water','wt']]){
  const page=open(address);try{assert.equal(page.early,style,address);assert.deepEqual(page.current(),[style],address);assert.equal(page.$('bo-said').textContent,'','nothing is announced on arrival');}finally{page.done();}
 }
});

test('every belt has a row of its own that a link can lead to; without a style in the address the list of the told belt comes first',()=>{
 const html=read('belts.html');for(const belt of BELTS)assert.equal(html.split(`<li id="belt-${belt.id}">`).length,2,belt.id);
 for(const [address,belt,style] of [['','itf-red','itf'],['','ata-camo','ata'],['','wt-green','wt'],['?org=wt','itf-red','wt'],['#bo-questions','itf-red','itf'],['#belt-ata-camo','itf-red','ata'],['?org=itf#belt-itf-red','','itf'],['','constructor','wt'],['','wt','wt']]){
  const page=open(address,belt);try{assert.equal(page.early,style,`${address} ${belt}`);assert.deepEqual(page.current(),[style]);assert.deepEqual(page.moved,address.includes('#belt-')?[`/belts.html?org=${style}${address.slice(address.indexOf('#'))}`]:[],'the address says nothing about the told belt');}finally{page.done();}
 }
 assert.match(css,/@media screen \{ \.bo-list li:target \{/,'the row that a link leads to is marked');
});

test('a style that came from a place in the address stays when a link on the page names another place',()=>{
 const go=(page,address)=>{const {search,hash}=new URL(address,'https://tkdflow.com');Object.assign(page.env.location,{search,hash});page.heard.popstate();page.heard.hashchange();};
 for(const [from,style] of [['#bo-itf','itf'],['#bo-ata-tigers','ata'],['?org=wt#bo-itf-colors','itf']]){
  const page=open(from);
  try{
   assert.deepEqual(page.moved,[`/belts.html?org=${style}${from.slice(from.indexOf('#'))}`],from);
   // The skip link and “Questions people ask”: the browser changes only the place, and tells it as a step back or on.
   for(const place of ['#bo-questions','#main']){go(page,page.moved.at(-1).split('#')[0]+place);assert.equal(page.shown(),style,`${from}, then ${place}`);}
  }finally{page.done();}
 }
 const page=open('?org=itf');try{assert.deepEqual(page.moved,[],'an address that names the style stays as it is');go(page,'/belts.html?org=itf#bo-ata-tigers');assert.equal(page.shown(),'ata');assert.deepEqual(page.moved,['/belts.html?org=ata#bo-ata-tigers']);}finally{page.done();}
});

test('a tap changes the list, the address and one spoken sentence; a tap for a new tab is left to the browser',()=>{
 const page=open();
 try{
  assert.equal(page.tap('itf').defaultPrevented,true);assert.equal(page.shown(),'itf');assert.deepEqual(page.current(),['itf']);
  assert.deepEqual(page.moved,['/belts.html?org=itf']);assert.equal(page.$('bo-said').textContent,'ITF belts are shown.');
  assert.equal(page.tap('ata',{metaKey:true}).defaultPrevented,false);assert.equal(page.shown(),'itf');
  for(const button of page.env.doc.querySelectorAll('.bo-print button'))button.dispatchEvent(page.env.event('click',{bubbles:true}));
  assert.equal(page.win.printed,3);
 }finally{page.done();}
 assert.doesNotMatch(read('js/pages/belts.js'),/setItem|removeItem|sessionStorage/,'nothing is stored');
});

test('without the script all three lists are there, and nothing is offered that needs it',()=>{
 assert.doesNotMatch(main,/\shidden[\s>]/);assert.match(css,/^\.bo-print \{ display: none; \}$/m);
 for(const org of ['wt','itf','ata']){assert.ok(main.includes(`<a href="#bo-${org}" data-style="${org}">`));assert.match(css,new RegExp(`\\[data-belts="${org}"\\] \\.bo-style:not\\(#bo-${org}\\)`));}
 assert.match(html.split('</head>')[0],/<script src="\/js\/pages\/belts\.js"><\/script>/,'not a module: it has to run before the page is drawn');
});

test('on paper: title, list and address of a style, and a new sheet for each',()=>{
 const print=css.slice(css.indexOf('@media print'));
 assert.match(print,/\.bo-style > :not\(\.bo-paper\)/);assert.match(print,/\.bo-style \+ \.bo-style \{ break-before: page/);
 for(const org of ['wt','itf','ata']){const part=section(`bo-${org}`);assert.match(part,new RegExp(`<h2 class="bo-paper"`));assert.match(part,/<ol class="bo-list bo-paper"/);assert.match(part,new RegExp(`bo-address bo-paper">https://tkdflow\\.com/belts\\.html\\?org=${org}<`));}
});

test('a finger opens the page of a belt anywhere in its row, and the name of the form its lesson',()=>{
 const css=read('css/belts.css'),row=/<li id="belt-[a-z-]+">(?:(?!<\/li>).)*bo-name(?:(?!<\/li>).)*<\/li>/s.exec(read('belts.html'))[0];
 assert.match(css,/\.bo-list li \{ position: relative; scroll-margin-top: 90px; \}[^]*?\n\.bo-name a::after \{ content: ""; position: absolute; inset: 0; \}\n\.bo-form a \{ position: relative; z-index: 1;/);
 assert.ok((row.match(/<a /g)||[]).length<=2,'two links in a row at most: the belt and the form');
});

test('the ways to the page: Start here, first class, belt test, library, footer, sitemap and search',()=>{
 for(const page of ['start-here.html','first-class.html','belt-test.html','forms.html']){const body=read(page);assert.match(body.slice(body.indexOf('<main'),body.indexOf('</main>')),/href="\/belts\.html"/,page);}
 assert.match(read('layout/footer.html'),/<li><a href="\/belts\.html">Belts in order<\/a><\/li>/);assert.match(read('sitemap.xml'),/belts\.html/);
 const site=prepareSite(JSON.parse(read('data/search-index.json')));
 for(const [q,want] of [['belt order',''],['belts in order',''],['belt ranks',''],['what comes after green belt','#bo-after-green'],['what comes after white belt','#bo-after-white'],['what comes after yellow belt','#bo-after-yellow'],['what comes after blue belt','#bo-after-blue'],['what is after red belt','#bo-after-red'],['next belt after yellow','#bo-after-yellow'],['next belt after orange','#bo-ata'],['what comes after camo belt','#bo-ata'],['yellow belt with green stripe','#bo-stripe'],['yellow belt green stripe','#bo-stripe'],['camo belt','#bo-camo'],['purple belt','#bo-purple'],['brown belt','#bo-purple'],['gup','#bo-words'],['how long does it take to get a black belt','#bo-time']]){
  const pages=searchSite(site,q).groups.find(g=>g.id==='pages');assert.equal(pages?.items[0].href,`/belts.html${want}`,q);
 }
});
