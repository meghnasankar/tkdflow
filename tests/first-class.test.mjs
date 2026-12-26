/* First class page: the two groups of readers, the belt drawings and their knot, words, sources, paper, the button and the ways to the page. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installDom} from './helpers/mini-dom.mjs';
import {parseInto} from './helpers/mini-html.mjs';
import {lessonPoses,kindOfGroup} from '../scripts/build-technique-index.mjs';
import {prepareSite,searchSite} from '../js/lib/site-search.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('first-class.html'),main=html.slice(html.indexOf('<main'),html.indexOf('</main>')+7),css=read('css/first-class.css');
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),text=plain(main);
const section=id=>{const at=main.indexOf(`<section`,main.lastIndexOf('<section',main.indexOf(`id="${id}"`)));return main.slice(at,main.indexOf('</section>',at));};

test('the first box says which part is for whom, and every link in it leads to a part of the page',()=>{
 const who=main.slice(main.indexOf('<nav class="fc-who"'),main.indexOf('</nav>'));
 assert.match(who,/Looking for a school\?[^]*For parents and adults[^]*First class this week\?[^]*For new students/);
 const to=[...who.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);assert.ok(to.length>=6);
 for(const id of to)assert.ok(main.includes(` id="${id}"`),id);
 assert.ok(main.indexOf('id="fc-school"')<main.indexOf('id="fc-before"')&&main.indexOf('id="fc-before"')<main.indexOf('id="fc-class"')&&main.indexOf('id="fc-class"')<main.indexOf('id="fc-belt"'));
 for(const m of main.matchAll(/<h[23] id="(?!fc-sources)[^"]+"[^>]*>([^<]+)</g))assert.match(m[1],/\?$/,`a heading is a question: ${m[1]}`);
});

test('choosing a school: 8 to 12 numbered questions, no school recommended, and who to tell when something is wrong',()=>{
 const part=section('fc-school'),numbers=[...part.matchAll(/<h3 id="[^"]+">(\d+)\. /g)].map(m=>Number(m[1]));
 assert.ok(numbers.length>=8&&numbers.length<=12);assert.deepEqual(numbers,numbers.map((_,i)=>i+1));
 assert.ok(plain(part).includes('Take these ten questions'));assert.equal(numbers.length,10,'the page says ten');
 assert.match(text,/TKDflow does not check or recommend schools\./);assert.match(part,/911[^]*local authorities first[^]*833-587-7233/);
 assert.doesNotMatch(text,/\bbest\b|\bguarantee|!/i);
});

test('the ten words are written and translated as in the glossary, and lead to it and to the practice',()=>{
 const terms=new Map(JSON.parse(read('data/glossary.json')).terms.map(t=>[t.id,t])),list=main.slice(main.indexOf('fc-words">'),main.indexOf('</dl>',main.indexOf('fc-words">')));
 const words=[...list.matchAll(/<a href="\/glossary\.html#([^"]+)">([^<]+)<\/a> <span lang="ko">([^<]+)<\/span><\/dt><dd>([^<]+)</g)];assert.equal(words.length,10);
 for(const [,id,term,hangul,meaning] of words){const t=terms.get(id);assert.ok(t,id);assert.deepEqual([term,hangul],[t.term,t.hangul]);assert.ok(meaning.startsWith(t.english.split(/[;,(]/)[0].trim()),`${id}: ${meaning}`);}
 for(const group of ['commands','counting'])assert.ok(main.includes(`/words.html?group=${group}"`),group);
});

/* The drawings: what lies on top is drawn last. So the order of the wide lines says which end goes over which, and a wrong order would show another knot. */
const NAVY='#0D1B2A',ribbons=n=>[...read(`assets/belt/${n}.svg`).matchAll(/<path d="([^"]+)" stroke="(#[0-9A-F]{6})" stroke-width="(20|25)"\/>/g)].map(m=>({d:m[1],kind:m[3]==='20'?(m[2]==='#FFFFFF'?'light':'middle'):'edge',color:m[2]}));
/* A navy line is the edge of a lighter one when that one follows on the same path; else it is the dark end. */
const layers=n=>{const r=ribbons(n);return r.map((x,i)=>x.kind!=='edge'?x.kind:x.color===NAVY&&r[i+1]?.d===x.d?null:'dark').filter(Boolean);};

test('belt drawings: dark goes over light, then behind everything, then over light again, and light comes over dark into the loop',()=>{
 assert.deepEqual(layers('step-3'),['middle','light','dark'],'crossed in front, dark on top');
 assert.deepEqual(layers('step-4'),['dark','middle','light','dark'],'the raised part of the dark end is behind all other layers');
 assert.deepEqual(layers('step-5'),['dark','middle','light','dark','dark'],'folded down, dark lies over light: the same end on top both times makes the flat knot');
 assert.deepEqual(layers('step-6'),['dark','middle','light','light','dark','dark','light'],'light: under dark, over it, and out behind the loop');
});

/* The order alone is the same in a granny knot. So the crossings are counted as in knot theory: +1 or -1, by the directions of the upper and the lower line.
   A flat (square) knot has a second half that turns against the first; with the same sign in both halves it is a granny knot. */
const curve=d=>{const out=[];for(const [,c,rest] of d.matchAll(/([MLHVQ])([^MLHVQ]*)/g)){const n=(rest.match(/-?[\d.]+/g)||[]).map(Number),[x,y]=out[out.length-1]||[];
 if(c==='H')out.push([n[0],y]);else if(c==='V')out.push([x,n[0]]);else if(c!=='Q')out.push(n);
 else for(let i=0,p=[x,y];i<n.length;p=[n[i+2],n[i+3]],i+=4)for(let k=1;k<=24;k++){const t=k/24,u=1-t;out.push([0,1].map(j=>u*u*p[j]+2*u*t*n[i+j]+t*t*n[i+2+j]));}}
 return out;};
const belt=n=>{const r=ribbons(n);return r.map((x,i)=>({end:x.kind!=='edge'?x.kind:x.color===NAVY&&r[i+1]?.d!==x.d?'dark':'',line:curve(x.d)})).filter(x=>x.end==='dark'||x.end==='light');};
const signs=n=>{const parts=belt(n),found=[],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],minus=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 parts.forEach((over,i)=>parts.slice(0,i).filter(under=>under.end!==over.end).forEach(under=>{
  for(let a=1;a<over.line.length;a++)for(let b=1;b<under.line.length;b++){
   const o=minus(over.line[a],over.line[a-1]),u=minus(under.line[b],under.line[b-1]),gap=minus(under.line[b-1],over.line[a-1]),z=cross(o,u);if(!z)continue;
   const s=cross(gap,u)/z,t=cross(gap,o)/z;if(s>=0&&s<1&&t>=0&&t<1)found.push(Math.sign(z));}}));
 return found.sort((a,b)=>b-a);};

test('belt drawings: the second half of the knot turns against the first, so it is a flat knot and no granny knot',()=>{
 assert.deepEqual(signs('step-3'),[1]);assert.deepEqual(signs('step-4'),[1,1],'first half');
 assert.deepEqual(signs('step-5'),[1,1,-1],'dark is folded back to the side it came from');
 assert.deepEqual(signs('step-6'),[1,1,-1,-1,-1],'second half');
});

test('belt drawings: each end stays on its side from one picture to the next, and the words say to which side dark is folded',()=>{
 const x=(n,end,at)=>{const lines=belt(n).filter(p=>p.end===end).map(p=>p.line);return at==='from'?lines[0][0][0]:lines[lines.length-1].slice(-1)[0][0];};
 const side=v=>v<160?'left':'right',ends=(n,at='to')=>[side(x(n,'dark',at)),side(x(n,'light',at))];
 // Left is the wearer's left in all pictures, also in the one of the back. Around the back both ends change sides.
 assert.deepEqual(ends('step-1'),['right','left']);assert.deepEqual(ends('step-2','from'),['right','left']);
 assert.deepEqual(ends('step-2'),['left','right']);assert.deepEqual(ends('step-3','from'),['left','right']);
 assert.deepEqual(ends('step-6'),['left','right']);assert.deepEqual(ends('done'),['left','right']);
 const five=/<li><img src="\/assets\/belt\/step-5[^>]*alt="([^"]+)"><p>([^]*?)<\/p>/.exec(main),help=/id="fc-right">[^]*?<p>([^]*?)<\/p>/.exec(main);
 for(const words of [five[1],five[2],help[1]])assert.match(words,/back to the side it came from in step 3/);
});

test('belt drawings: in step 6 the light end goes behind the loop cleanly, no upper part of it reaches into the loop',()=>{
 const parts=belt('step-6'),light=parts[parts.length-1].line,[x,y]=light[light.length-1],loop=parts.filter(p=>p.end==='dark').pop().line;
 // Half of the light end and half of the dark one with its white edge: 12.5 + 15.
 assert.ok(Math.min(...loop.map(p=>Math.hypot(p[0]-x,p[1]-y)))>=27.5);
});

test('belt steps: six, each with its drawing, its size, words for those who do not see it, and a text of its own',()=>{
 const list=main.slice(main.indexOf('<ol class="fc-knot">'),main.indexOf('</ol>',main.indexOf('<ol class="fc-knot">')));
 const steps=[...list.matchAll(/<li><img src="\/assets\/belt\/step-(\d)\.svg" width="(\d+)" height="(\d+)" alt="([^"]{40,})"><p><strong>[^<]+<\/strong> [^<]{20,}<\/p><\/li>/g)];
 assert.deepEqual(steps.map(s=>s[1]),['1','2','3','4','5','6']);
 for(const [,n,w,h] of steps){const svg=read(`assets/belt/step-${n}.svg`);assert.ok(svg.includes(`viewBox="0 0 ${w} ${h}"`),n);assert.doesNotMatch(svg,/<text|<style|https?:\/\/(?!www\.w3\.org)/);}
 assert.match(main,/<img src="\/assets\/belt\/done\.svg" width="320" height="290" alt="[^"]{40,}">/);
 assert.match(text,/We found no instructions for tying the belt from the Kukkiwon/,'where the steps come from is said');
});

test('checking a black belt: the lookup of the one ITF is linked with its limits, and "no page found" is said only of the other two',()=>{
 const part=main.slice(main.indexOf('id="fc-certificate"'),main.indexOf('id="fc-children"')),itf=/<li><strong>ITF:[^]*?<\/li>/.exec(part)[0];
 for(const path of ['members/search.asp','members/iic/'])assert.ok(itf.includes(`href="https://www.itf-administration.com/${path}"`),path);
 assert.match(plain(itf),/only that one ITF\.[^]*expired/);
 const none=plain(part).split(/(?<=\.) /).filter(s=>/we found no/i.test(s));
 assert.equal(none.length,1);assert.match(none[0],/Kukkiwon and ATA/);assert.doesNotMatch(none[0],/ITF/);
});

test('sources: every outside address in the text is also in the list, with the day of the check; no outside file is loaded',()=>{
 const list=section('fc-sources'),day=/Sources were checked on ([A-Z][a-z]+ \d+, \d{4})\./.exec(text);assert.ok(day);
 const outside=s=>new Set([...s.matchAll(/href="(https:[^"]+)"/g)].map(m=>m[1])),used=outside(main.replace(list,'')),listed=outside(list);
 // These three show the same knot and stand beside the drawings; the last is the way to a visitor's own state.
 const beside=/jhc-tkd|icenitaekwondo|sportsedtv|usa\.gov/;
 for(const href of used)assert.ok(listed.has(href)||beside.test(href),href);assert.ok(listed.size>=14);
 assert.match(plain(list),/None of these organizations has checked this page\./);
 assert.doesNotMatch(main,/ style=|<img[^>]+src="https?:|<iframe|<video/);
});

test('the print button is not shown without JavaScript, and prints with it',async()=>{
 assert.match(main,/<p class="fc-print" id="fc-print" hidden><button type="button"/);
 const env=installDom({url:'https://tkdflow.com/first-class.html'});let printed=0;env.win.print=()=>{printed+=1;};
 try{
  parseInto(env.doc,env.doc.body,main);await import('../js/pages/first-class.js?run=1');
  const line=env.doc.getElementById('fc-print');assert.equal(line.hidden,false);line.querySelector('button').click();assert.equal(printed,1);
 }finally{env.restore();}
});

test('on paper: the class with the belt begins the second sheet, and the address stands where the links are gone',()=>{
 const print=css.slice(css.indexOf('@media print'));
 assert.match(print,/#fc-class \{ break-before: page; \}/);assert.match(print,/\.fc-address \{ display: block/);assert.match(css.slice(0,css.indexOf('@media print')),/\.fc-address \{ display: none; \}/);
 assert.match(print,/#fc-sources[^{]*\{ display: none !important; \}/);assert.ok(text.includes('tkdflow.com/first-class.html'));
});

test('the ways to the page: Start here, belt test, sitemap and the site’s search',()=>{
 const page=JSON.parse(read('layout/pages.json')).pages.find(p=>p.file==='first-class.html');
 assert.ok(page.sitemap&&page.title.length>=30&&page.title.length<=60&&page.title.includes('TKDflow')&&page.description.length>=120&&page.description.length<=155);
 assert.match(read('sitemap.xml'),/\/first-class\.html</);
 const student=read('start-here.html').split('id="sh-path-student"')[1].split('</ol>')[0];assert.match(student,/href="\/first-class\.html"/);
 assert.match(read('belt-test.html').split('id="bt-day"')[1].split('</section>')[0],/href="\/first-class\.html#fc-belt"/);
 const site=prepareSite(JSON.parse(read('data/search-index.json')));
 for(const [q,want] of [['first class',''],['how to tie a taekwondo belt','#fc-belt'],['what to wear','#fc-wear'],['how to choose a taekwondo school','#fc-school'],['taekwondo cost','#fc-cost'],['is my school legit','#fc-school'],['cancel a contract','#fc-contract'],['background check','#fc-children']])
  assert.equal(searchSite(site,q).groups[0]?.items[0].href,`/first-class.html${want}`,q);
});

test('adults: "Is it too late to start?" is one tap away, and when to ask a doctor stands open with two health services as sources',()=>{
 const part=section('fc-late'),open=part.replace(/<details[^]*<\/details>/,'');
 assert.ok(main.slice(main.indexOf('<nav class="fc-who"'),main.indexOf('</nav>')).includes('href="#fc-late"'));
 assert.match(plain(open),/Ask a doctor first[^]*heart disease/);
 assert.match(plain(open),/counts martial arts as hard exercise/);
 // A parent who searches for an age may land here.
 assert.ok(open.includes('href="#fc-size"'));assert.match(plain(main.slice(main.indexOf('id="fc-size"'),main.indexOf('id="fc-sparring"'))),/from which age children can start/);
 for(const host of ['www.cdc.gov','www.nhs.uk'])assert.ok(open.includes(`href="https://${host}/`),host);
 for(const to of ['/belts.html"','/belts.html#bo-time"','#fc-sparring"'])assert.ok(part.includes(`href="${to}`),to);
});

test('prices are examples of four kinds, each with its place, a source, and the day of the page or that it has none',()=>{
 const fold=/<details class="ft-fold fc-fold"><summary>Four examples of prices<\/summary>([^]*?)<\/details>/.exec(section('fc-school'))[1],rows=[...fold.matchAll(/<li>([^]*?)<\/li>/g)].map(m=>m[1]);
 assert.equal(rows.length,4);assert.match(plain(fold),/no average[^]*December 24, 2026/);
 for(const row of rows){assert.match(plain(row),/^[^,]+, [A-Z][\w. ]+, [A-Z][a-z]+: [^]*\$\d+/);assert.match(row,/href="https:/);assert.match(plain(row),/20\d\d\)|page without a date/);}
 assert.match(plain(rows[3]),/Adults, college students and families get a discount/);
});

test('question 2 says what the three names are, and what is new for the screen stays off the two sheets of paper',()=>{
 const two=main.slice(main.indexOf('id="fc-style"'),main.indexOf('id="fc-teacher"'));
 assert.match(plain(two),/WT \/ Kukkiwon:[^]*Olympic[^]*ITF:[^]*several organizations use this name[^]*ATA:[^]*Songahm/);assert.ok(two.includes('href="/start-here.html#sh-styles"'));
 const hidden=/([^}]*)\{ display: none !important; \}/.exec(css.slice(css.indexOf('@media print')))[1];for(const s of ['.fc-styles','#fc-late','.fc-fold'])assert.ok(hidden.includes(s),s);
});

test('searches of adults and about the three styles lead to the answer',()=>{
 const site=prepareSite(JSON.parse(read('data/search-index.json')));
 for(const [q,want] of [['too old','/first-class.html#fc-late'],['am I too old','/first-class.html#fc-late'],['am i too old to start','/first-class.html#fc-late'],['what age','/first-class.html#fc-late'],['adult beginner','/first-class.html#fc-late'],['taekwondo for adults','/first-class.html#fc-late'],['difference between WT ITF ATA','/start-here.html#sh-styles'],['which style is right for me','/start-here.html#sh-styles'],['martial arts for adults','/first-class.html#fc-late'],['how long to black belt','/belts.html#bo-time']])
  assert.equal(searchSite(site,q).groups[0]?.items[0].href,want,q);
});

test('an adult’s age in the question changes nothing, whatever the number is; a question about children leads to question 8',()=>{
 const site=prepareSite(JSON.parse(read('data/search-index.json'))),first=q=>searchSite(site,q).groups[0]?.items[0].href;
 for(const q of ['am i too old at 42','is 42 too old','too old at 50','start at 40','start taekwondo at 50','starting at 50','beginning at age 35','too late at 61','i am 45 can i start taekwondo','I’m 38, can I begin?','can a 60 year old start taekwondo','can a 55-year-old learn taekwondo'])assert.equal(first(q),'/first-class.html#fc-late',q);
 for(const q of ['what age can kids start','how old do you have to be','how old do you have to be to start taekwondo','minimum age'])assert.equal(first(q),'/first-class.html#fc-size',q);
 assert.match(searchSite(site,'too old').groups[0].items[0].excerpt.map(p=>p.text).join(''),/people of 66 and older/,'the sentence shown is part of the answer, not “old injuries”');
 assert.equal(searchSite(site,'is 42 too old').asked.text,'is 42 too old','the page and the calendar go on with what was typed');
 for(const q of ['events starting February 27','start at move 22','taegeuk 8'])assert.notEqual(first(q),'/first-class.html#fc-late',q);
});

test('when to ask a doctor has an address of its own, clear of the header; who trained before does not read that everybody begins with a white belt',()=>{
 const late=section('fc-late');assert.match(late,/<p id="fc-doctor"><strong>Ask a doctor first<\/strong> if you have/);assert.ok(Number(/#fc-doctor \{ scroll-margin-top: (\d+)px; \}/.exec(css)[1])>69);
 assert.match(plain(late),/If you are new, you start with a white belt and the first form\. Did you train years ago\? Then your new school decides which belt you wear: read what is new, and if your belt still counts ?\./);
 assert.match(read('coming-back.html'),/href="\/first-class\.html#fc-doctor">Who should ask a doctor</);
});

test('where to look for a school: official lists only, with what each one shows, and nobody has checked the schools',()=>{
 const part=section('fc-find'),links=[...part.matchAll(/href="https:\/\/([^/"]+)/g)].map(m=>m[1]);
 assert.deepEqual(links,['usataekwondo.sport80.com','atamartialarts.com','itftkd.sport','www.itf-administration.com','www.britishtaekwondo.org.uk','austkd.com.au']);
 assert.match(plain(part),/TKDflow has not checked these schools\./);assert.match(plain(part),/community center/);
 assert.ok(main.slice(main.indexOf('<nav class="fc-who"'),main.indexOf('</nav>')).includes('href="#fc-find"'));assert.match(css.slice(css.indexOf('@media print')),/#fc-find[^{]*\{ display: none/,'the two sheets stay two');
 const site=prepareSite(JSON.parse(read('data/search-index.json')));for(const q of ['find a school','school near me','taekwondo near me'])assert.equal(searchSite(site,q).groups[0]?.items[0].href,'/first-class.html#fc-find',q);
});

test('careful knees: what is said about kicks, jumps and stances is what the lessons have',()=>{
 const part=main.slice(main.indexOf('id="fc-knees"'),main.indexOf('</details>',main.indexOf('id="fc-knees"'))),row=word=>[...part.match(new RegExp(`<li><strong>${word}[^]*?</li>`))[0].matchAll(/href="\/([a-z0-9-]+)\.html"/g)].map(m=>m[1]).sort();
 const forms=JSON.parse(read('data/forms.json')).filter(f=>f.lessonUrl),poses=new Map(forms.map(f=>[f.id,lessonPoses(f).slice(1,-1)]));
 const kicks=new Map([...poses].map(([id,list])=>[id,list.flatMap(p=>p.techniques.filter(t=>kindOfGroup(t)==='kicks'))])),having=n=>[...kicks].filter(([,k])=>k.length===n).map(([id])=>id).sort();
 assert.ok(plain(part).includes(`our ${forms.length} lessons`));assert.deepEqual(row('No kick'),having(0));assert.deepEqual(row('Two kicks'),having(2));
 for(const id of having(2))assert.ok(kicks.get(id).every(k=>k==='front kick'),id);
 assert.deepEqual([...kicks.get('songahm-1')].sort(),['front kick','front kick','side kick','side kick']);
 const jumps=forms.filter(f=>/\bjump/i.test(JSON.stringify(f.id==='taegeuk-1'?poses.get(f.id).map(p=>p.pose.desc):JSON.parse(read(`data/lessons/${f.id}.json`))))).map(f=>f.id).sort();assert.deepEqual(row('Jump kicks'),jumps);
 const stands=(id,s)=>poses.get(id).filter(p=>p.stance===s).length;
 assert.ok(stands('keumgang','horse')>=10&&stands('keumgang','crane')>0);assert.ok(stands('taegeuk-1','walking')>poses.get('taegeuk-1').length/2,'mostly walking stance');
 assert.match(plain(part),/not from a source/);
});
