/* “About this form”: what the name, the sign and the line on the floor mean, what comes for the first time, and the folded sources. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {newIn,newByKind} from '../scripts/form-news.mjs';
import {lessonPoses} from '../scripts/build-technique-index.mjs';
import {followLinkedPart,holdLinkedPlace,openLinkedPart} from '../js/lib/linked-place.js';
import {prepareSite,searchSite} from '../js/lib/site-search.js';
import {applyState,DEFAULT_STATE,SIGN_NAMES,signName} from '../js/lib/catalog.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const forms=json('data/forms.json'),notes=json('data/form-notes.json').forms,glossary=json('data/glossary.json').terms;
const plain=html=>html.replace(/<[^>]*>/g,'').replaceAll('&quot;','"').replaceAll('&amp;','&').replace(/\s+/g,' '),esc=s=>s.replaceAll('&','&amp;');
const about=f=>read(f.lessonUrl).match(/<!-- layout:lesson-about -->([^]*?)<!-- \/layout:lesson-about -->/)[1];
const sentences=text=>text.split(/(?<=[.!?]”?)\s+/);
const by=id=>forms.find(f=>f.id===id);

test('every form says what its name means, in short sentences, and names where that is from',()=>{
 assert.deepEqual(Object.keys(notes).sort(),forms.map(f=>f.id).sort());
 for(const f of forms){
  const note=notes[f.id],text=`${f.description} ${note.text}`,page=read(f.lessonUrl);
  if(f.category!=='itf'){assert.ok(sentences(text).length>=3&&sentences(text).length<=6,f.id);for(const s of [...sentences(text),...sentences(note.line?.text||'')])assert.ok(s.split(' ').length<=25,`${f.id}: ${s}`);}
  assert.doesNotMatch(text,/!/);
  assert.equal(plain(about(f)).split(text).length,2,`${f.id}: once`);assert.ok(plain(read(`companions/${f.id}.html`)).includes(text),f.id);
  assert.ok(note.sources.length>=2,f.id);for(const s of note.sources){assert.match(s.url,/^https:\/\//);assert.ok(page.includes(`href="${esc(s.url)}"`),`${f.id}: ${s.url}`);}
  if(f.category==='wt'){assert.match(note.sources[0].url,/^https:\/\/www\.kukkiwon\.or\.kr\//,'Kukkiwon first');assert.ok(note.line.sign&&plain(about(f)).includes(`Line on the floor: ${note.line.sign}, ${note.line.text}`),f.id);}
 }
});

test('the sign of a Taegeuk form is the same in the lesson, the word list and the picture',()=>{
 const LINES={'☰':'111','☱':'011','☲':'101','☳':'001','☴':'110','☵':'010','☶':'100','☷':'000'},pictures=json('data/form-thumbnails.json').files;
 for(let n=1;n<=8;n++){
  const f=by(`taegeuk-${n}`),[sign,name]=notes[f.id].sign.split(' '),term=glossary.find(t=>t.term===f.name);
  assert.equal(LINES[sign],pictures.find(p=>p.id===f.id).trigram,f.id);
  const [,called,means]=term.plain.match(/Its sign, (\w+)(?: \([^)]*\))?, stands for ([^.]+)\./);assert.equal(called,name,f.id);
  const said=f.description.match(/Its sign, (\w+), stands for ([^.]+)\./);assert.equal(said[1],name);assert.ok(said[2].includes(means.replace(/ with .*/,'')),`${f.id}: ${said[2]} / ${means}`);
 }
});

test('the eight Taegeuk forms say what the word itself means, as the word list has it',()=>{
 const word=glossary.find(t=>t.id==='taegeuk'),says=`Taegeuk means “${word.english.toLowerCase()}.”`;
 for(const f of forms){
  const eight=/^taegeuk-\d$/.test(f.id);assert.equal(plain(about(f)).includes(says),eight,f.id);assert.equal(plain(read(`companions/${f.id}.html`)).includes(says),eight,f.id);
  assert.equal(about(f).includes('<a href="/glossary.html#taegeuk">Taegeuk</a>'),eight,f.id);
 }
});

test('a question about the floor line is answered with what the character means, as the lesson says it',()=>{
 const theory=json('data/theory.json').forms;
 for(const f of forms.filter(f=>notes[f.id].asked?.line)){
  const {is,why}=theory.find(t=>t.id===f.id).line,[,means]=is.match(/^The (?:character for|Korean vowel) (.+)$/)||[];assert.ok(means,`${f.id}: ${is}`);
  const bare=s=>s.replace(/[“”.,]/g,'');assert.ok(bare(notes[f.id].line.text).includes(` ${bare(means)}`),`${f.id}: ${is}`);assert.ok(why.includes(notes[f.id].line.sign));
 }
 assert.equal(theory.find(t=>t.id==='taebaek').line.is,'The character for a craftsman');
});

test('the character on the floor says its language, in the lesson and in the text version',()=>{
 for(const f of forms.filter(f=>notes[f.id].line)){
  const {sign}=notes[f.id].line,marked=`<span lang="${sign==='ㅗ'?'ko':'zh-Hant'}">${sign}</span>`;
  assert.ok(about(f).includes(marked),f.id);assert.ok(read(`companions/${f.id}.html`).match(/<p class="cp-about[^]*?<\/p>/)[0].includes(`Line on the floor: ${marked}, `),f.id);
 }
});

test('what is new is worked out from the lessons: nothing twice in a style, and the page shows exactly that',()=>{
 for(const style of ['wt','itf','ata']){
  const keys=forms.filter(f=>f.category===style).flatMap(f=>newIn(f).map(i=>i.key)),names=forms.filter(f=>f.category===style).flatMap(f=>newIn(f).map(i=>i.name));
  assert.equal(new Set(keys).size,keys.length,style);assert.equal(new Set(names).size,names.length,`${style}: ${names.filter((n,i)=>names.indexOf(n)!==i)}`);
 }
 for(const f of forms){
  const html=about(f),items=newIn(f),poses=lessonPoses(f);assert.ok(items.length,f.id);
  assert.ok(html.includes(`<h3 id="new-in-form">${f.first?'The techniques of this form':'New in this form'}</h3>`),f.id);
  assert.deepEqual([...html.matchAll(/<li><a href="([^"]+)">([^<]+)<\/a>/g)].map(m=>[m[1],m[2]]),newByKind(f).flatMap(([,list])=>list.map(i=>[i.href,i.name])),f.id);
  const text=plain(read(`companions/${f.id}.html`)).toLowerCase();
  for(const i of items){assert.equal(i.href,`/${f.lessonUrl}?pose=${i.pose}#player`);assert.ok(i.pose>=1&&i.pose<poses.length,i.name);assert.ok(text.includes(i.name.toLowerCase()),`${f.id}: ${i.name}`);assert.doesNotMatch(i.name,/^(?:left|right) (?!stance)/i,'left and right are one');}
 }
 const names=id=>newIn(by(id)).map(i=>i.name);
 assert.deepEqual(names('taegeuk-2'),['High punch']);
 assert.deepEqual(names('taegeuk-3'),['Inward knifehand strike','Back stance','Knifehand block'],'a high block there is no new one');
 assert.ok(!forms.filter(f=>f.id>'taegeuk-4'&&f.id<'taegeuk-9').some(f=>names(f.id).includes('Double knifehand block')),'also not in another stance');
});

test('ATA’s own sheets name the same new blocks, strikes, kicks and stances',()=>{
 // The sheets of 2024: “New blocks”, “New strike”, “New kicks”, “New stance”, in the words of their tables. The stances have our names (ATA's middle stance is our horse stance).
 const SHEETS={'songahm-1':['High block','Low block','Inner forearm block','Reverse punch','Punch','Knifehand strike','Front kick','Side kick','Front stance','Horse stance','Parallel stance'],
  'songahm-2':['Double outer forearm block','Twin low block','Outer forearm block','Backfist strike','Round kick','Back stance'],'songahm-3':['Double knifehand block','Knifehand low block','Knifehand high block','Vertical spearhand strike','Jump front kick']};
 for(const [id,list] of Object.entries(SHEETS))assert.deepEqual(newIn(by(id)).map(i=>i.name).sort(),list.sort(),id);
 // A known kick with another number is a new kick on the sheets too: the page and the text version say so. And ATA's word stands beside our name of the stance.
 for(const [id,kick] of [['songahm-1',''],['songahm-2','#3 front kick'],['songahm-3','#4 front kick']]){
  const said=about(by(id)).match(/<p class="form-news-also">([^]*?)<\/p>/)?.[1]||'',text=plain(read(`companions/${id}.html`));
  assert.equal(plain(said).trim(),kick&&`ATA’s sheet also counts the ${kick} as new.`,id);assert.equal(text.includes('ATA’s sheet also counts'),Boolean(kick),id);
  if(kick){const pose=Number(said.match(/\?pose=(\d+)#player/)[1]);assert.ok(lessonPoses(by(id))[pose-1].pose.name.endsWith(kick),id);}
 }
 assert.match(about(by('songahm-1')),/>Horse stance<\/a> <span>\(ATA: middle stance\)<\/span>/);assert.match(read('companions/songahm-1.html'),/horse stance \(ATA: middle stance\)/);
 for(const f of forms.filter(f=>f.category!=='ata'))assert.ok(!about(f).includes('form-news-also'),f.id);
});

test('every link beside a technique leads to a page or a word that is there',()=>{
 let pages=0,words=0;
 // Where the page has another name for the move than the lesson, the link says it, so that nobody thinks it is another move.
 const other={'Inside block':'middle inward block','Outside block':'middle outward block','Cat stance':'tiger stance','Crescent kick':'target kick','One-leg stance':'crane stance'},said=new Set();
 for(const f of forms)for(const i of newIn(f)){
  if(!i.more)continue;
  const [file,id]=i.more.href.slice(1).split('#');assert.ok(existsSync(new URL('../'+file,import.meta.url)),i.more.href);
  if(id){words+=1;const t=glossary.find(t=>t.id===id);assert.ok(t&&read(file).includes(`id="${id}"`),i.more.href);assert.equal(t.org==='itf',f.category==='itf',`${f.id}: ${id} is a word of its style`);}
  else{pages+=1;assert.equal(f.category,'wt','the step-by-step pages show the WT way');}
  const text=i.more.text+(!id&&other[i.name]?` (${other[i.name]})`:'');if(text!==i.more.text)said.add(i.name);
  assert.ok(about(f).includes(`<a class="form-news-more" href="${i.more.href}" aria-label="${i.name}: ${text}">${text}</a>`),i.name);
  if(!id)assert.equal(other[i.name]||i.name.toLowerCase(),read(file).match(/<h1[^>]*>([^<(]+)/)[1].trim().toLowerCase().replace(/^spearhand thrust$/,'spearhand').replace(/^knifehand strike$/,'inward knifehand strike'),`${i.name}: the name on its page`);
 }
 assert.deepEqual([...said].sort(),Object.keys(other).sort());
 assert.ok(pages>=8&&words>=30,`${pages} pages, ${words} words`);
});

test('the sources are folded into one line, each part with an address of its own',()=>{
 for(const f of forms){
  const html=read(f.lessonUrl),part=html.match(/<details class="lesson-all-sources" id="lesson-sources">([^]*?)<\/details>/);assert.ok(part,f.id);
  assert.match(part[1],/^\s*<summary>Sources for this lesson<\/summary>/);
  for(const id of ['movement-references','name-sources','move-names-sources']){assert.ok(part[1].includes(`<h3 id="${id}">`),`${f.id}: ${id}`);assert.equal(html.split(`id="${id}"`).length,2);}
  assert.ok(!html.replace(part[0],'').includes('Reference edition'),f.id);
 }
});

/** A folded part and a heading in it, as linked-place.js asks for them. */
function folded(hash='#name-sources'){
 const outer={open:false,parentElement:{closest:()=>null}},heading={closest:()=>outer,scrolls:0,scrollIntoView(){this.scrolls+=1;}};
 return {outer,heading,win:{location:{hash},document:{getElementById:id=>id==='name-sources'?heading:null}}};
}
test('a link into the folded sources opens them, on arrival and on the page',()=>{
 const a=folded();assert.equal(openLinkedPart(a.win),true);assert.equal(a.outer.open,true);assert.equal(openLinkedPart(a.win),false,'open already');
 const b=folded();holdLinkedPlace(b.win);assert.equal(b.outer.open,true,'when the page is opened with the link');
 const c=folded();followLinkedPart(c.win);assert.ok(c.outer.open);assert.equal(c.heading.scrolls,1);followLinkedPart(c.win);assert.equal(c.heading.scrolls,1,'nothing moves when it was open');
 for(const hash of ['','#none','#%'])assert.equal(openLinkedPart(folded(hash).win),false);
 assert.match(read('js/site.js'),/addEventListener\('hashchange', [^\n]*m\.followLinkedPart\(\)/);
});

test('the printed words and the picture chart leave out what would need one more sheet',()=>{
 const css=read('css/companion.css'),print=css.slice(css.indexOf('@media print'));
 assert.match(print,/\n  \.cp-news, \.cp-screen \{ display: none; \}/);
 for(const f of forms){const html=read(`companions/${f.id}.html`);assert.match(html,/<p class="cp-news">/);assert.equal(/<p class="cp-about cp-screen">/.test(html)&&/<section class="cp-sources cp-screen"[ >]/.test(html),f.category!=='itf',`${f.id}: the ITF text was on paper before`);}
});

test('questions about a form lead to its part of the lesson',()=>{
 const site=prepareSite(json('data/search-index.json')),first=q=>searchSite(site,q).groups[0]?.items[0]?.href;
 for(const [q,href] of [['what does koryo mean','/koryo.html#about-form'],['meaning of taegeuk 4','/taegeuk-4.html#about-form'],['koryo floor line','/koryo.html#about-form'],['what is new in taegeuk 5','/taegeuk-5.html#new-in-form'],
  ['new techniques in do-san','/do-san.html#new-in-form'],['who is yul-gok named after','/yul-gok.html#about-form'],['which form has the first knifehand block','/taegeuk-3.html?pose=12#player']])assert.equal(first(q),href,q);
 // How to learn it: the plan of the lesson, whatever the time is that somebody has. The name alone, or “how to do” it, is the lesson.
 for(const [q,href] of [['how to learn koryo','/koryo.html#learn-days'],['how to memorize taegeuk 5','/taegeuk-5.html#learn-days'],['learn taegeuk 1 in 20 days','/taegeuk-1.html#learn-days'],['a 20 minute plan to learn taegeuk 1','/taegeuk-1.html#learn-days'],
  ['how long does it take to learn do-san','/do-san.html#learn-days'],['koryo part 2','/koryo.html?part=2#player'],['how to do taegeuk 1','/taegeuk-1.html'],['taegeuk 3','/taegeuk-3.html']])assert.equal(first(q),href,q);
 for(const f of forms)assert.ok(read(f.lessonUrl).includes('id="learn-days"'),f.id);
 assert.equal(first('how to block'),'/techniques.html#basics');
 const answers=searchSite(site,'which form has the first knifehand block');assert.equal(answers.note,null);
 assert.deepEqual(answers.groups[0].items.map(i=>i.form.category),['wt','itf','ata'],'one form of each style');
 assert.equal(first('koryo'),'/koryo.html','the name alone is the lesson');assert.equal(first('first form'),'/taegeuk-1.html');
 const eight=searchSite(site,'taegeuk meaning').groups;assert.equal(eight[0].items[0].href,'/glossary.html#taegeuk','the word has an entry of its own');
 assert.ok(eight.find(g=>g.id==='lessons').items.every(i=>i.kind==='lesson'),'eight forms: no single answer');
});

test('“trigram” and “gwae” find the eight Taegeuk forms in both searches, and with the name of a sign its form',()=>{
 const site=prepareSite(json('data/search-index.json')),library=q=>applyState(forms,{...DEFAULT_STATE,q}).map(f=>f.id),lessons=q=>searchSite(site,q).groups.find(g=>g.id==='lessons')?.items||[];
 const eight=forms.filter(f=>/^taegeuk-\d$/.test(f.id));assert.deepEqual(eight.map(signName),[...SIGN_NAMES],'the names stand in the texts');assert.deepEqual(forms.filter(signName),eight);
 for(const q of ['trigram','trigrams','gwae','what is a trigram','taegeuk trigrams','the 8 trigrams','eight trigrams']){
  assert.deepEqual(library(q).sort(),eight.map(f=>f.id),q);assert.deepEqual(lessons(q).map(i=>i.form.id).sort(),eight.map(f=>f.id),q);
 }
 for(const [i,name] of SIGN_NAMES.entries())for(const q of [`${name} trigram`,`gwae ${name}`,`what is the ${name} trigram`]){
  assert.deepEqual(library(q),[eight[i].id],q);assert.equal(lessons(q)[0]?.href,`/${eight[i].lessonUrl}#about-form`,q);assert.ok(lessons(q).every(l=>l.form.id===eight[i].id),q);
 }
 assert.deepEqual(library('thunder trigram'),['taegeuk-4']);assert.deepEqual(library('taegeuk 8 trigram'),['taegeuk-8']);assert.deepEqual(library('koryo trigram'),[]);
 assert.ok(library('which form does my son need for yellow belt').length>1,'a son is no sign there');assert.equal(searchSite(site,'sign in').groups[0].id,'pages');
});
