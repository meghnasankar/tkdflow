/* How the forms library reads a search (js/lib/catalog.js) and what it says when the words are in no form's name
   (js/lib/did-you-mean.js): the form that was probably meant, a form that is not in the library, or the technique finder. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyState,DEFAULT_STATE,exactNameMatches,matchesQuery,normalize,readQuery,matchRank} from '../js/lib/catalog.js';
import {answerFor,wording,techniqueIn,techniqueFor,finderFor,letterDistance,soundKey,NOT_HERE} from '../js/lib/did-you-mean.js';
import {titleOf} from '../js/lib/form-name.js';
import {buildTechniqueIndex,renderNames,NAMES} from '../scripts/build-technique-index.mjs';
import {selectView,findView,parseFinderState,prepareCues} from '../js/lib/technique-finder.js';
import {TECHNIQUES,KOREAN_NAMES,STANCES,OTHER_NAMES} from '../js/lib/technique-names.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json'));
const find=q=>applyState(forms,{...DEFAULT_STATE,q}).map(f=>f.id);
const TECHNIQUE_NAMES=Object.keys(TECHNIQUES),STANCE_NAMES=Object.keys(STANCES);
const parts=q=>{const told=answerFor(forms,q);return told?wording(told):[];};
const said=q=>parts(q).map(p=>p.text||p).join('');

test('a form is found by its number, in figures or words, in English or Korean',()=>{
 const WORDS=['one','two','three','four','five','six','seven','eight'],KOREAN=['Il','Yi','Sam','Sa','Oh','Yuk','Chil','Pal'],HANGUL='일이삼사오육칠팔';
 WORDS.forEach((word,i)=>{for(const q of [`Taegeuk ${word}`,`taeguk ${i+1}`,`Taegeuk #${i+1}`,`tae guk ${KOREAN[i]} Jang`,`태극 ${HANGUL[i]}장`,`태극${HANGUL[i]}장`,`poomsae ${word}`,`poomsay ${i+1}`,`tae kwon do Taegeuk ${word}`])assert.deepEqual(find(q),[`taegeuk-${i+1}`],q);});
 for(const [q,ids] of [['first taegeuk',['taegeuk-1']],['taegeuk 1st',['taegeuk-1']],['3rd Taegeuk form',['taegeuk-3']],['Songahm two',['songahm-2']],['song ahm 3',['songahm-3']],['itf pattern 4',['won-hyo']],['tul no. 2',['dan-gun']],
  ['first form',['taegeuk-1','chon-ji','songahm-1']],['tae kwon do form 1',['taegeuk-1','chon-ji','songahm-1']],['송암 3장',['songahm-3']],['1st degree black belt',['koryo']],['jang 3',['taegeuk-3']]])assert.deepEqual(find(q),ids,q);
 ['first','second','third','fourth','fifth','sixth','seventh','eighth'].forEach((word,i)=>assert.deepEqual(find(`${word} Taegeuk form`),[`taegeuk-${i+1}`],word));
 for(const [q,id] of [['Taegeuk number 3','taegeuk-3'],['tae guk three','taegeuk-3'],['song ahm two','songahm-2'],['Songham two','songahm-2'],['Songham 2','songahm-2'],['Songham 3','songahm-3']])assert.deepEqual(find(q),[id],q);
 // A grade has many spellings too: kup, geup, keup. The library writes “8th gup” and “2nd dan”.
 for(const [q,...ids] of [['8th kup','taegeuk-1','dan-gun'],['8th geup','taegeuk-1','dan-gun'],['eighth gup','taegeuk-1','dan-gun'],['fourth keup','taegeuk-5','joong-gun'],['itf 8th kup','dan-gun'],['fourth keup pattern','joong-gun'],['second dan','keumgang'],['Third degree black belt form','taebaek'],['fourth-dan poomsae','pyongwon']])assert.deepEqual(find(q),ids,q);
 for(const q of ['taekwondo Taegeuk I Jang','Taegeuk I Jang'])assert.deepEqual(find(q),['taegeuk-2'],q);
 assert.deepEqual(find('kup'),find('gup'));assert.deepEqual(find('forms for beginners'),find('beginner form'));assert.deepEqual(find('constructor dan'),[]);
 // Alone, a number word finds what the figure finds; and all of a series is that series.
 WORDS.forEach((word,i)=>assert.deepEqual(find(word),find(String(i+1)),word));assert.deepEqual(find('one leg'),find('leg one'),'but not beside other words');
 for(const q of ['all 8 taegeuk','all the 8 taegeuk','all taegeuk','all the Taegeuk forms','taegeuk all 8','all of the 8 Taegeuk forms','all of the 8 taegeuk','what are all eight taegeuk'])assert.deepEqual(find(q),forms.filter(f=>f.id.startsWith('taegeuk-')).map(f=>f.id),q);
 for(const q of ['all taegeuk 2','taegeuk 2 all'])assert.deepEqual(find(q),['taegeuk-2'],`${q}: here it is a number, not how many there are`);
 // The words must all be understood, or it is an ordinary search.
 assert.equal(exactNameMatches(forms,'first black belt form'),null);assert.equal(exactNameMatches(forms,'form 2026'),null);
 assert.equal(readQuery('sa').n,null,'“sa” is four only beside a series’ name or “jang”');assert.equal(readQuery('taegeuk sa').n,4);
});

test('a style’s name or its word for forms shows that whole style and nothing else',()=>{
 const of=c=>forms.filter(f=>f.category===c).map(f=>f.id);
 for(const [c,words] of [['ata',['ata','ATA forms','ATA poomsae','songahm','song am','American Taekwondo Association','american taekwondo forms']],['itf',['itf','ITF patterns','ITF poomsae','poomsae itf','tul','tuls','틀','Chang Hon','chang hun','Chang Hon tul','International Taekwon-Do Federation']],['wt',['wt','WT patterns','poomsae','poomse','pumsae','poomsaes','poomsee','all poomsae','World Taekwondo','world taekwondo poomsae','world tkd forms','WTF','wtf forms','list of poomsae','태권도 품새','품새','kukkiwon forms','Kukkiwon patterns']]])
  for(const q of words){assert.deepEqual(find(q).sort(),of(c).sort(),q);assert.equal(said(q),'',q);}
 // The style that is named counts, not another style's word for forms. Two styles at once are an ordinary search.
 for(const [q,id] of [['ITF poomsae 2','dan-gun'],['patterns wt 3','taegeuk-3'],['ATA poomsae 1','songahm-1'],['chang hon 3','do-san']])assert.deepEqual(find(q),[id],q);
 for(const q of ['itf wt','wt and itf','poomsae patterns'])assert.equal(exactNameMatches(forms,q),null,q);
 for(const q of ['forms','hyung','all forms','taekwondo forms','tkd forms','tae kwon do forms','taekwondo','TKD','태권도','kata','taekwondo katas','hyong','hyongs','every form','list of forms'])assert.equal(find(q).length,forms.length,q);
 for(const word of ['form','hyung','poomsae','poomse','pumsae','품새'])assert.deepEqual(find(`Koryo ${word}`),['koryo'],word);
 // The sport's name says nothing about which form: without it the search is the same.
 for(const q of ['yellow belt form','green belt','black belt poomsae','white belt','koryo','side kick'])for(const sport of ['taekwondo','tkd','Tae Kwon Do','taekwon-do']){
  assert.ok(find(q).length>0);assert.deepEqual(find(`${sport} ${q}`),find(q),`${sport} ${q}`);assert.deepEqual(find(`${q} ${sport}`),find(q),`${q} ${sport}`);assert.equal(said(`${sport} ${q}`),'',q);
 }
});

test('common spellings find the form itself',()=>{
 for(const [q,id] of [['Tangun','dan-gun'],['Tan-Gun','dan-gun'],['Kumgang','keumgang'],['Keumkang','keumgang'],['Songham 1','songahm-1'],['Chun Ji','chon-ji'],['Taebek','taebaek'],['Pyung Won','pyongwon'],['Shipjin','sipjin'],['To San','do-san'],['Yul Kok','yul-gok'],['Choong Gun','joong-gun'],['안중근','joong-gun']])assert.deepEqual(find(q),[id],q);
});

test('a misspelled name is answered with the form that was meant, as a link that finds it',()=>{
 // c for k, d for t, two wrong letters in a long name, and a number, which leaves Taebaek out.
 for(const [q,answer] of [['con ji','Chon-Ji'],['corio','Koryo'],['gee day','Jitae'],['pyangwan','Pyongwon'],['taegek sam jang','Taegeuk 3 (Sam Jang)']])assert.equal(said(q),`Did you mean ${answer}?`,q);
 for(const [q,answer] of [['korio','Did you mean Koryo?'],['coryo','Did you mean Koryo?'],['고려품새','Did you mean Koryo?'],['taebak','Did you mean Taebaek?'],['sipchin','Did you mean Sipjin?'],['gee tay','Did you mean Jitae?'],['pyongwan','Did you mean Pyongwon?'],
  ['dough san','Did you mean Do-San?'],['do son','Did you mean Do-San?'],['do dan','Did you mean Do-San?'],['do dan form','Did you mean Do-San?'],['wonhio','Did you mean Won-Hyo?'],['yulgock','Did you mean Yul-Gok?'],['jung goon','Did you mean Joong-Gun?'],
  ['tagook','Did you mean Taegeuk 1 to 8?'],['taekook 4','Did you mean Taegeuk 4 (Sa Jang)?'],['tegook sam jang','Did you mean Taegeuk 3 (Sam Jang)?'],['yee jang','Did you mean Taegeuk 2 (Yi Jang)?'],['koryo tutorial','Did you mean Koryo?'],['koryo and keumgang','Did you mean Koryo or Keumgang?']]){
  assert.equal(said(q),answer,q);
  for(const link of parts(q).filter(p=>p.text)){
   const meant=answerFor(forms,q).forms.filter(f=>answerFor(forms,q).series||titleOf(f)===link.text).map(f=>f.id);
   assert.ok(meant.length,q);assert.deepEqual(find(link.q).sort(),meant.sort(),`${q}: its link finds what it says`);assert.equal(said(link.q),'',`${q}: and asks nothing more`);
  }
 }
});

test('one wrong letter anywhere in any form’s name: the form is found or offered, and never another one',()=>{
 const slips=n=>{const out=new Set();for(let i=0;i<n.length;i++){if(!/[a-z]/i.test(n[i]))continue;
  if(i)out.add(n.slice(0,i)+n.slice(i+1));out.add(n.slice(0,i+1)+n[i]+n.slice(i+1));
  if(i+1<n.length&&/[a-z]/i.test(n[i+1]))out.add(n.slice(0,i)+n[i+1]+n[i]+n.slice(i+2));
  if(/[aeiou]/i.test(n[i]))for(const v of 'aeiou')out.add(n.slice(0,i)+v+n.slice(i+1));}out.delete(n);return out;};
 let all=0,right=0;const wrong=[];
 for(const f of forms)for(const name of [f.name,...(f.aliases||[])].filter(n=>/^[A-Za-z' -]+$/.test(n)))for(const q of slips(name)){
  all++;const told=answerFor(forms,q);
  if(told?told.forms?.includes(f):find(q)[0]===f.id)right++;
  else if(told)wrong.push(`${q} (${name}): ${said(q)}`);
 }
 assert.ok(all>1500,`${all} misspellings tried`);assert.deepEqual(wrong,[],'an answer always includes the form that was meant');
 assert.ok(right/all>.95,`${right} of ${all} lead to the form that was meant`);
});

test('a form that is not in the library is named as such, and never answered with one that sounds alike',()=>{
 const here=new Set(forms.flatMap(f=>[f.name,f.koreanName,...(f.aliases||[])]).map(normalize));
 for(const [name,spellings] of Object.entries(NOT_HERE))for(const q of [name,...spellings]){
  assert.ok(!here.has(normalize(q)),`${q} is in the library now: take it out of NOT_HERE`);
  assert.equal(said(q),`${name} is not in the library.`,q);
 }
 for(const [q,name] of [['palgwe il jang','Palgwe'],['Pal Gwe 1','Palgwe'],['Pal Gwe Il Jang','Palgwe'],['Choong Jang tul','Choong-Jang'],['hwa rang tul','Hwa-Rang'],['how to do so san','So-San'],['how many moves in hwa rang','Hwa-Rang'],['kicks in hwa-rang','Hwa-Rang'],['moves of in wha','In Wha'],['songahm in wha','In Wha'],['ui am','Eui-Am'],['go dang','Ko-Dang'],['what is choong jung','Choong Jung'],['how do I learn Choong Jung','Choong Jung'],['hwa rang side kick','Hwa-Rang']])assert.equal(said(q),`${name} is not in the library.`,q);
 // The newer competition poomsae, with a number and in Korean too.
 for(const [q,name] of [['Bee-gak','Bigak'],['Bigak 1','Bigak'],['bigak sam jang','Bigak'],['비각 품새','Bigak'],['himchari poomsae','Himchari'],['새별','Saebyeol'],['Narsha','Nareusya']])assert.equal(said(q),`${name} is not in the library.`,q);
 assert.deepEqual(parts('himchary'),['Did you mean Himchari? It is not in the library.']);
 // Written out: the loop above cannot miss a name that has dropped out of NOT_HERE.
 for(const q of ['Palgwe','Toi-Gye','Hwa-Rang','Choong-Moo','Kwang-Gae','Po-Eun','Ge-Baek','Eui-Am','Choong-Jang','Juche','Ko-Dang','Sam-Il','Yoo-Sin','Choi-Yong','Yon-Gae','Ul-Ji','Moon-Moo','So-San','Se-Jong','Tong-Il','Chonkwon','Hansu','Ilyeo','In Wha','Choong Jung','Cheongwon','Bigak','Himchari','Saebyeol','Nareusya'])
  if(!here.has(normalize(q)))for(const said_ of [q,`taekwondo ${q}`,`${q} TKD`])assert.equal(said(said_),`${q==='Cheongwon'?'Chonkwon':q} is not in the library.`,said_);
 // Misspelled, it is asked about, and still before a form that is here but farther away: "kae bek" is not Taebaek.
 for(const [q,name] of [['toi gey','Toi-Gye'],['hwarnag','Hwa-Rang'],['kae bek','Ge-Baek'],['gay baek','Ge-Baek'],['choong mo','Choong-Moo'],['palgew','Palgwe'],['you shin','Yoo-Sin'],['you sin','Yoo-Sin'],['what is juchee','Juche']]){assert.deepEqual(parts(q),[`Did you mean ${name}? It is not in the library.`],q);}
});

test('a number that a style does not have: the library says how many it has',()=>{
 for(const [q,answer,ids] of [['Taegeuk 9','The library has Taegeuk 1 to 8.',8],['12th taegeuk form','The library has Taegeuk 1 to 8.',8],['taeguk gu jang','The library has Taegeuk 1 to 8.',8],['Songahm 4','The library has Songahm 1 to 3.',3],['ITF pattern 7','The library has the first 6 ITF patterns.',6]]){
  assert.deepEqual(find(q),[],q);assert.equal(said(q),answer,q);assert.equal(find(parts(q).find(p=>p.text).q).length,ids,q);
 }
 // Where no series is named, all forms of the style count, or all forms. Every link finds what it says. The same goes for a belt that a style does not
 // have here, but not where forms are found, or a technique is asked for.
 const wt='Taegeuk 1 to 8 and 6 black belt poomsae';
 for(const [q,answer] of [['itf black belt patterns','the first 6 ITF patterns'],['ATA brown belt form','Songahm 1 to 3'],['ata black belt','Songahm 1 to 3'],['freestyle poomsae',wt]]){assert.deepEqual(find(q),[],q);assert.equal(said(q),`The library has ${answer}.`,q);}
 for(const q of ['itf green belt','wtf yellow belt','patterns with a side kick','black belt','form constructor'])assert.equal(said(q),'',q);
 for(const [q,answer,ids] of [['9th poomsae',`The library has ${wt}.`,[14]],['poomsae 9',`The library has ${wt}.`,[14]],['form 9',`The library has ${wt}, the first 6 ITF patterns and Songahm 1 to 3.`,[14,6,3]],['11th form',`The library has ${wt}, the first 6 ITF patterns and Songahm 1 to 3.`,[14,6,3]]]){
  assert.deepEqual(find(q),[],q);assert.equal(said(q),answer,q);assert.deepEqual(parts(q).filter(p=>p.text).map(p=>find(p.q).length),ids,q);
 }
 // Who asks for all 24 patterns sees the six there are, and reads that there are no more here.
 for(const [q,short,answer] of [['24 ITF patterns','itf patterns','the first 6 ITF patterns'],['what are the 24 patterns','patterns','the first 6 ITF patterns'],['all 9 songahm forms','songahm','Songahm 1 to 3'],['the 17 poomsae','poomsae',wt],['all 24 forms','forms',`${wt}, the first 6 ITF patterns and Songahm 1 to 3`]]){
  assert.ok(find(q).length>0,q);assert.deepEqual(find(q),find(short),q);assert.equal(said(q),`The library has ${answer}.`,q);
 }
 for(const q of ['the 6 itf patterns','all 8 taegeuk','3 songahm forms','all 5 forms','the 8 forms'])assert.equal(said(q),'',q);
});

test('a white belt who is shown the form that is meant is not asked about it; a form that is not shown or not here is still named',()=>{
 for(const [q,id] of [['white belt taegeuk 1','taegeuk-1'],['white belt taegeuk','taegeuk-1'],['white belt wt','taegeuk-1'],['white belt itf pattern 1','chon-ji'],['white belt songahm','songahm-1']]){assert.deepEqual(find(q),[id],q);assert.equal(said(q),'',q);}
 assert.equal(said('white belt koryo'),'Did you mean Koryo?');assert.equal(said('white belt taegeuk 2'),'Did you mean Taegeuk 2 (Yi Jang)?');assert.equal(said('white belt palgwe'),'Palgwe is not in the library.');
});

test('several numbers at once find those forms: a first and a last one, or each that is named',()=>{
 const T=(...n)=>n.map(i=>`taegeuk-${i}`),S=(...n)=>n.map(i=>`songahm-${i}`),ITF=forms.filter(f=>f.category==='itf').map(f=>f.id),eight=T(1,2,3,4,5,6,7,8);
 for(const [q,ids] of [['Taegeuk 1-8',eight],['taegeuk 1 to 8',eight],['taegeuk il jang to pal jang',eight],['Taegeuk one and two',T(1,2)],['taegeuk 2 – 4',T(2,3,4)],['tae-geuk 1 and 3',T(1,3)],['poomsae 6 through 8',T(6,7,8)],['Songahm 1, 2, 3',S(1,2,3)],['songahm 1 to 5',S(1,2,3)],
  ['tul 1-5',ITF.slice(0,5)],['itf patterns 1-24',ITF],['patterns 6-8',[ITF[5]]],['forms 1-2',[...T(1,2),...ITF.slice(0,2),...S(1,2)]],
  ['taegeuk 1-3, 5',T(1,2,3,5)],['taegeuk 1 to 3 and 5 to 7',T(1,2,3,5,6,7)],['taegeuk 4-2',T(2,3,4)],['taegeuk from 1 to 3',T(1,2,3)],['the first and third taegeuk forms',T(1,3)],['2-3 taegeuk forms',T(2,3)],['1st-3rd tul',ITF.slice(0,3)],['태극 1장~3장',T(1,2,3)],
  ['Taegeuk 1 - Taegeuk 8',eight],['taegeuk 1 – taegeuk 8',eight],['Taegeuk 1 through Taegeuk 8',eight],['taegeuk one-three',T(1,2,3)],['taegeuk #1-#3',T(1,2,3)],['taegeuk 1--3',T(1,2,3)],['taegeuk 1 → 3',T(1,2,3)],['pattern 1 - pattern 4',ITF.slice(0,4)],['태극 일장~팔장',eight],
  ['all taegeuk forms 1-8',eight],['all of taegeuk 1-3',T(1,2,3)],['all 1-3 taegeuk',T(1,2,3)],['all 1 to 3 taegeuk',T(1,2,3)],['taegeuk 1 or 2',T(1,2)],['taegeuk 1 v 2',T(1,2)],['Taegeuk 1 vs. 2',T(1,2)],['taegeuk 1 versus taegeuk 3',T(1,3)],['taegeuk 1-jang',T(1)],['taegeuk 1 - il jang',T(1)],['tae-geuk-1',T(1)],['taegeuk 1 of 8',T(1)],['taegeuk v',T(5)],
  ['Taegeuk 1 and Songahm 2',[...T(1),...S(2)]],['songahm 1 and taegeuk 2',[...T(2),...S(1)]],['itf 1 and ata 2',[ITF[0],...S(2)]],['taegeuk 1-2 and songahm 3',[...T(1,2),...S(3)]],['taegeuk 1 to songahm 3',[...T(1),...S(3)]],
  ['the first three taegeuk forms',T(1,2,3)],['first 2 forms',[...T(1,2),...ITF.slice(0,2),...S(1,2)]]]){assert.deepEqual(find(q),ids,q);assert.equal(said(q),'',q);}
 for(const [q,answer] of [['Taegeuk 9 and 10','Taegeuk 1 to 8'],['songahm 4-6','Songahm 1 to 3'],['itf patterns 7 to 9','the first 6 ITF patterns'],['itf form 7','the first 6 ITF patterns'],['itf 19','the first 6 ITF patterns']]){assert.deepEqual(find(q),[],q);assert.equal(said(q),`The library has ${answer}.`,q);}
 // “The 8 Taegeuk forms” are all of them, and not the eighth. The eighth one, with or without its ending, stays one form.
 for(const q of ['8 taegeuk forms','eight taegeuk forms','the 8 taegeuk forms','what are the 8 taegeuk forms','the 8 forms of taegeuk','eight forms of taegeuk'])assert.deepEqual(find(q),eight,q);
 for(const q of ['8th form of taegeuk','form 8 of taegeuk','taegeuk 8 forms'])assert.deepEqual(find(q),T(8),q);
 // Two styles and one number are one form. Where it is not clear which number belongs to which, nothing is guessed.
 for(const [q,ids] of [['itf taegeuk 1',T(1)],['wt songahm 1',S(1)],['songahm 1 taegeuk',S(1)]])assert.deepEqual(find(q),ids,q);
 assert.deepEqual(find('taegeuk and songahm 1-2'),[]);assert.equal(said('taegeuk and songahm 1-2'),'Did you mean Taegeuk 1 to 8?');
 assert.deepEqual(find('6 itf patterns'),ITF);assert.deepEqual(find('3 Songahm forms'),S(1,2,3));
 for(const q of ['taegeuk 8','8 taegeuk','8th taegeuk form','taegeuk forms 8','eighth taegeuk forms','8th taegeuk forms'])assert.deepEqual(find(q),T(8),q);
});

test('a grade or an age is not the number of a form',()=>{
 // With or without its ending, a grade is the one on the card, and not any text with that figure in it.
 for(const [q,ids] of [...['8 gup','8th gup','what is the 8 kup form','8th-gup','8 geup'].map(q=>[q,['taegeuk-1','dan-gun']]),['5 gup',['taegeuk-4','yul-gok']],['4 kup',['taegeuk-5','joong-gun']],['10 gup',['taegeuk-1','chon-ji','songahm-1']],['3 gup',['taegeuk-6']],['itf 3 gup',[]],['what is the form for 1 gup',['taegeuk-8']],['what is the pattern for 1 gup',[]],['11 gup',[]],['1 dan',['koryo']],['1st-dan',['koryo']],['first-dan',['koryo']],['what is the first-dan form',['koryo']],['2 degree black belt',['keumgang']],['8 degree black belt',[]],['5 dan',['sipjin']],['9 dan',[]],
  ['pre-dan',['taegeuk-8']],['pre dan',['taegeuk-8']],['what is the pre dan form',['taegeuk-8']],['Pre-Dan forms',['taegeuk-8']],['bo-dan',[]],['8 dan gun',['dan-gun']],['8th dan gun',['dan-gun']],['8th dan',[]],['9th dan',[]],['ninth dan',[]],['what is the 9th dan form',[]]])assert.deepEqual(find(q),ids,q);
 for(const [q,id] of [['taegeuk 8th gup','taegeuk-1'],['taegeuk gup 8','taegeuk-1'],['taegeuk 1st geup','taegeuk-8'],['taegeuk 5th kup','taegeuk-4'],['Taegeuk 1 – 8th gup','taegeuk-1']]){assert.deepEqual(find(q),[id],q);assert.equal(said(q),'',q);}
 for(const [q,answer] of [['Taegeuk 1st dan','Taegeuk 1 to 8'],['taegeuk 10th dan','Taegeuk 1 to 8'],['taegeuk 2nd poom','Taegeuk 1 to 8'],['taegeuk for my 7 year old','Taegeuk 1 to 8'],['taegeuk for a 7yo','Taegeuk 1 to 8'],['taegeuk for 4-6 year olds','Taegeuk 1 to 8'],['taegeuk for ages 4 to 6','Taegeuk 1 to 8'],['taegeuk ages 7','Taegeuk 1 to 8'],['taegeuk 8-7 gup','Taegeuk 1 to 8'],['taegeuk 8th and 7th gup','Taegeuk 1 to 8'],['taegeuk grades 8 to 1','Taegeuk 1 to 8'],['songahm 1st degree black belt form','Songahm 1 to 3']]){assert.deepEqual(find(q),[],q);assert.equal(said(q),`Did you mean ${answer}?`,q);}
 assert.equal(said('taegeuk 1 dan gun'),'Did you mean Taegeuk 1 (Il Jang) or Dan-Gun?','Dan-Gun is a form');
 assert.equal(said('taegeuk 1 for 7 year olds'),'Did you mean Taegeuk 1 (Il Jang)?','only the second number is an age');assert.equal(said('taegeuk for 4-6 year olds 3'),'Did you mean Taegeuk 3 (Sam Jang)?');
 assert.equal(said('Taegeuk 1 – 4th gup'),'Did you mean Taegeuk 1 (Il Jang)?','the dash stands between a form and a grade');assert.deepEqual(find('taegeuk 1 to 3 for 8 year olds'),[]);assert.equal(said('taegeuk 1 to 3 for 8 year olds'),'Did you mean Taegeuk 1 to 8?');
});

test('a form that is asked for by its number may stand beside another one',()=>{
 for(const [q,answer] of [['koryo and taegeuk 8','Taegeuk 8 (Pal Jang) or Koryo'],['taegeuk and koryo','Taegeuk 1 to 8 or Koryo'],['Koryo, Keumgang and Songahm','Songahm 1 to 3, Koryo or Keumgang'],['taegeuk 1 chon ji','Taegeuk 1 (Il Jang) or Chon-Ji'],['taegeuk 2 tutorial','Taegeuk 2 (Yi Jang)'],['introduction to taegeuk 3','Taegeuk 3 (Sam Jang)']])assert.equal(said(q),`Did you mean ${answer}?`,q);
 assert.equal(said('taegeuk 9 koryo'),'The library has Taegeuk 1 to 8.');
});

test('a whole question finds what its telling words find',()=>{
 // Each question with each thing that can be asked: a belt, a grade, a level, a number, a style, a name, a meaning.
 const QUESTIONS=['X','the X','what is the X','What’s the X?','whats the X','what is the name of the X','which one is the X','show me the X','show me all X','can you show me the X','I need the X','I want to learn the X','i want to see the X','how do I do the X','how do i do X','how to do the X','what do I need to learn for the X',
  'where can I find the X','where is the X','tell me about the X','teach me the X','is there a X','what is the X in taekwondo','What are the X called?','what does the X mean','how many X are there','please help me with the X','list of X','names of the X'];
 for(const [word,...cores] of [['form','yellow belt form','green belt forms','black belt forms','blue belt patterns','8th gup form','2nd dan form','beginner forms','advanced forms','color belt forms'],
  ['form','first form','form 3','forms 1-3','itf patterns','ATA forms','poomsae','songahm','taegeuk forms'],['','taegeuk 4','Taegeuk Sam Jang','tul 2','songahm 2','koryo','Koryo form','won-hyo','dan gun','water form','thunder']])for(const core of cores){
  const ids=find(core);assert.ok(ids.length>0&&ids.length<forms.length,core);
  for(const question of QUESTIONS){const q=question.replace('X',core);assert.deepEqual(find(q),ids,q);assert.equal(said(q),'',q);}
 }
 for(const [q,short] of [['all black belt forms','black belt'],['Which form for green belt?','green belt'],['which form do I need for blue belt','blue belt'],['what form do i do for yellow belt','yellow belt'],['what form do yellow belts do','yellow belt'],['which form do i do as a blue belt','blue belt'],['which form do i learn at green belt','green belt'],['i am a yellow belt which form do i learn','yellow belt'],['im a green belt','green belt'],
  ['forms for yellow belts','yellow belt'],['blackbelt forms','black belt'],['show me all blackbelt forms','black belt'],['who is yul-gok','yul-gok'],['colour belt forms','color belt forms'],['coloured belt forms','color belt forms'],['what’s koryo','koryo'],['what is Koryo’s meaning','koryo'],['learn won-hyo','won-hyo'],['how to do san','do san'],['how to do do san','do san'],['how to do tan gun','dan gun'],['how do you learn dosan','do san'],['which form do i do first','first form'],
  ['what form is about water','water form'],['do you do itf patterns','itf patterns'],['taegeuk forms in order','taegeuk forms'],['what is the taegeuk series','taegeuk forms'],['how many forms are there in taegeuk','taegeuk forms'],['which belt is koryo','koryo']]){const ids=find(short);assert.ok(ids.length>0&&ids.length<forms.length,short);assert.deepEqual(find(q),ids,q);assert.equal(said(q),'',q);}
 for(const q of ['what forms are there','which form','what forms do I need to learn','forms to learn','show me the forms'])assert.equal(find(q).length,forms.length,q);
 // While it is typed, letter by letter, a question finds what its last words find, and nothing disappears for a moment.
 for(let i='what is the y'.length;i<='what is the yellow belt form'.length;i++){const q='what is the yellow belt form'.slice(0,i),short=q.slice('what is the '.length);assert.deepEqual(find(q),find(short),q);assert.ok(find(q).length>0,q);}
 assert.equal(said('what is choong'),'','the beginning of a name');assert.equal(find('taegeuk am jang')[0],'taegeuk-3','before “jang” a small word is a number that lacks a letter');
 // A technique: the forms whose picture shows it, or that have all the words, as in a plain search.
 assert.deepEqual(find('which forms have a side kick'),find('side kick'));assert.deepEqual(find('forms with a low block'),['taegeuk-1','chon-ji'],'and not those that only have “low” in “yellow”');
 for(const q of ['the','what','all'])assert.deepEqual(find(q),forms.filter(f=>matchesQuery(f,q)).map(f=>f.id));assert.deepEqual(find('all'),['pyongwon'],'alone, a small word is an ordinary one');
 // A number word after “form” or “belt” is a number too.
 for(const [q,ids] of [['black belt form one',['koryo']],['black belt one',['koryo']],['yellow belt one',['taegeuk-1']],['yellow belt form one',['taegeuk-1']],['black belt poomsae two',['keumgang']],['yellow belt form number one',['taegeuk-1']],['what is the yellow belt form one',['taegeuk-1']]]){assert.deepEqual(find(q),ids,q);assert.deepEqual(find(q.replace('one','1').replace('two','2')),ids,q);}
 assert.deepEqual(find('ten'),['sipjin'],'ten is a word: only one to eight are numbers of their own');
 // “Hyung” is found from its beginning, and not in the middle: “yu” is the start of Yuk Jang and Yul-Gok.
 assert.deepEqual(find('hyu').length,forms.length);assert.deepEqual(find('hy'),['won-hyo']);assert.deepEqual(find('yu').slice(0,2),['taegeuk-6','yul-gok']);assert.ok(find('yu').length<5&&find('ung').length<forms.length);
});

test('a question about someone, in short spelling, or with a word that is only the start of a form’s word',()=>{
 for(const [q,short] of [['which form does my son need for yellow belt','yellow belt'],['My son’s yellow-belt form','yellow belt'],['what form does he need for yellow belt','yellow belt'],['What form does my daughter need for her green belt?','green belt'],['my kid is a white belt what form does she learn','white belt'],
  ['which form do your students need for red belt','red belt'],['what form does a child need for blue belt','blue belt'],['where can I read about the green belt form','green belt'],['what r the yellow belt forms','yellow belt'],['can u show me the blue belt form','blue belt'],['do u have itf patterns','itf patterns'],
  ['what is the right form for a yellow belt','yellow belt'],['is this the right poomsae for blue belt','blue belt poomsae'],['the green belt one','green belt'],['what form should a yellow belt begin with','yellow belt'],['which form do i start with as a green belt','green belt'],['what form do i begin with','beginner form'],['which is the blue belt one','blue belt'],['show me my red belt one','red belt'],['the one for yellow belt','yellow belt'],['What’s the yellow-belt form?','yellow belt'],['which is the 8th-gup form','8th gup'],['what belt is taegeuk sa jang','taegeuk 4'],
  ['which taegeuks are for blue belt','taegeuk blue belt'],['how many taegeuks are there','taegeuk forms'],['all songahms','songahm'],['what are the black belt poomsaes','black belt poomsae'],['black belt poomsay','black belt poomsae'],['yellow-belt','yellow belt'],
  ['what is taekwondo’s yellow belt form','yellow belt'],['what are taekwondo\'s forms for blue belt','blue belt'],['TKD’s black belt forms','black belt'],['which form is right for a yellow belt','yellow belt'],['which black belt form is right for me','black belt'],
  ['how to do sam jang','taegeuk 3'],['how do i do sa jang','taegeuk 4'],['how to do il jang','taegeuk 1'],['what is the taegeuk series','taegeuk forms'],['which forms have a high block','high block'],['which form has a knifehand strike','knifehand strike'],['which form has a left side kick','left side kick'],['what is the u shape block','u shape block'],['which form has a u block','u shape block']]){
  const ids=find(short);assert.ok(ids.length>0&&ids.length<forms.length,short);assert.deepEqual(find(q),ids,q);assert.equal(said(q),'',q);
 }
 // “Son” is no Songahm, “he” no heaven, “long” no longevity and “win” no wind. The side in a picture (“left low block”) says nothing about a form either.
 for(const q of ['what is son','which form is long','how long is the black belt form','which form will win','what does the king mean','hi what is the yellow belt form','so which form is the yellow belt form','is there a soft form','what forms are left','which one is on the right','which forms do I have left for black belt',
  'what form is good for sons','forms for kids','what are the high belt forms','which form is for a low belt','am I ready for black belt','what is on the front','what is the right order of forms',
  'who is the founder of taekwondo','founder of taekwondo','taekwondo’s founder','who is tkd founder'])assert.deepEqual(find(q),[],q);
 assert.deepEqual(find('founder of Korea'),['dan-gun']);assert.equal(find('태권도 품새'.normalize('NFD')).length,14,'Korean letters written apart, as in some copied text');
 assert.deepEqual(find('u shape block'),['joong-gun']);assert.deepEqual(find('right side kick'),['koryo','songahm-1']);assert.deepEqual(find('pre-dan'),['taegeuk-8'],'the word on a card');for(const q of ['green belt tuls','chang hun green belt','green belt 틀'])assert.deepEqual(find(q),['won-hyo','yul-gok'],q);assert.deepEqual(find('poomsea'),find('poomsae'));assert.deepEqual(find('poomsea 1'),['taegeuk-1']);
});

test('how many forms there are is not the number of one',()=>{
 const T=(...n)=>n.map(i=>`taegeuk-${i}`),eight=T(1,2,3,4,5,6,7,8),of=c=>forms.filter(f=>f.category===c).map(f=>f.id);
 for(const q of ['what are the 8 forms of taekwondo','What are the 8 forms?','the eight forms','all 8 forms','8 forms','the 8 poomsae','what are the 8 poomsae in taekwondo','eight poomsaes','the 8 taegeuk','what are the 8 taegeuks','the eight taegeuk poomsae','8 taegeuks','all taegeuks',
  'what are the 8 color belt forms','8 colored belt forms','the eight color belt poomsae','the 8 wt color belt forms'])assert.deepEqual(find(q),eight,q);
 for(const [q,short] of [['what are the 4 green belt forms','green belt forms'],['the four green belt forms','green belt forms'],['3 yellow belt forms','yellow belt forms'],['what are the six black belt poomsae','black belt poomsae'],['the ten black belt forms','black belt forms'],['the 3 beginner forms','beginner forms'],
  ['what are the 2 yellow belt taegeuk forms','yellow belt taegeuk'],['2 itf green belt patterns','itf green belt'],['the 3 songahms','songahm'],['what are the 3 forms for yellow belt','yellow belt forms'],['8 forms for color belts','color belt forms'],['the 3 taegeuk forms for green belt','taegeuk green belt']])assert.deepEqual(find(q),find(short),q);
 assert.deepEqual(find('the 24 patterns'),of('itf'));assert.deepEqual(find('the 8 songahm forms'),of('ata'));assert.equal(find('the 23 forms').length,forms.length);assert.deepEqual(find('taegeuks 1-3'),T(1,2,3));
 // Here the number is the form's: after a name or a form word, without “the”, beside one form, or after “first”.
 assert.deepEqual(find('taegeuk 3 forms for green belt'),T(3));assert.deepEqual(find('taegeuk 3 and 4 green belt forms'),[],'two numbers are no count');
 for(const q of ['8 poomsae','8 taegeuk poomsae','the 8 taegeuk form','color belt form 8','forms 8','the 8th form'])assert.deepEqual(find(q),T(8),q);
 assert.deepEqual(find('taegeuk 4 green belt forms'),T(4));assert.deepEqual(find('2 yellow belt form'),T(2));assert.deepEqual(find('the first two black belt forms'),[]);assert.equal(said('the last three taegeuk'),'Did you mean Taegeuk 1 to 8?');
});

test('a question with a word that says something else is not answered with a part of it',()=>{
 const every=q=>forms.filter(f=>q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).every(w=>[f.id,f.name,f.koreanName,...f.aliases||[],f.meaning,f.series,f.organization,f.beltLabel,`${f.belt} belt`,`${f.difficultyLabel}s forms`,f.description,f.thumbnail?.alt,...f.tags||[]].some(text=>normalize(text).includes(w))));
 for(const core of ['yellow belt form','black belt form','form','taegeuk form','itf pattern','blue belt poomsae'])for(const word of ['highest','hardest','easiest','next','last','longest','shortest','oldest','best','final']){
  const q=`what is the ${word} ${core}`;assert.deepEqual(find(q),[],q);assert.equal(every(q).length,0,`${q}: no form has all of these words`);
 }
 for(const q of ['which form is after yellow belt','what form comes before green belt','how many moves are in the yellow belt form','I passed my yellow belt test what form is next','who invented forms','what is the best form for beginners','which form is the most beautiful'])assert.deepEqual(find(q),[],q);
 for(const [q,answer] of [['what form comes after koryo','Koryo'],['which form is after do san','Do-San'],['1 and taegeuk 2 and songahm 3','Taegeuk 1 to 8'],['how long is koryo','Koryo'],['is there a video of koryo','Koryo'],['which form comes after taegeuk 3','Taegeuk 3 (Sam Jang)'],['who made taegeuk','Taegeuk 1 to 8']]){assert.deepEqual(find(q),[],q);assert.equal(said(q),`Did you mean ${answer}?`,q);}
 // Numbers alone are no question, and neither is another art.
 for(const q of ['1 to 3','number one','which one','all eight','what to do'])assert.deepEqual([find(q),said(q)],[[],''],q);
 for(const q of ['tang soo do','Tang Soo Do forms','karate do kata','hapkido forms'])assert.deepEqual([find(q),said(q)],[[],''],q);
});

test('nothing is said when the words are in a form’s name or in what a form says, or are close to no name',()=>{
 for(const f of forms)for(const q of [f.name,f.koreanName,f.id,...(f.aliases||[])])assert.equal(said(q),'',q);
 for(const q of ['','   ','?!','won','tae','song 2','il jang'])assert.equal(said(q),'',q);
 for(const q of ['four jang','sixth jang'])assert.deepEqual([find(q).length,said(q)],[1,''],`${q}: the form that was meant is already there`);
 // The series is named and the right forms are found, by a belt, a meaning or a technique: no question about it. A number that is wrong gets one.
 for(const q of ['taegeuk green belt','taegeuk water','taegeuk side kick','taegeuk intermediate','songahm orange'])assert.ok(find(q).length>0&&find(q).every(id=>id.startsWith(q.split(' ')[0]))&&said(q)==='',q);
 for(const q of ['taegeuk su jang','taegeuk hO jang','tegeuk i jang'])assert.equal(said(q),'Did you mean Taegeuk 1 to 8?',q);
 const words=new Set(forms.flatMap(f=>[f.description,f.meaning,f.series,f.organization,f.beltLabel,f.difficultyLabel,...f.tags].join(' ').toLowerCase().match(/[a-z]{3,}/g)));
 for(const q of [...words,...TECHNIQUE_NAMES,'zzzz','kata','heian','bassai','nunchaku','sine wave','white belt','sparring rules','shipment','human','money','dragon','jungle','parkway','coating','walkway'])assert.equal(said(q),'',q);
});

test('letters and sounds: a swap is one slip, and names that sound alike have one key',()=>{
 for(const [a,b,n] of [['koryo','koryo',0],['koryo','kroyo',1],['koryo','koyo',1],['koryo','korryo',1],['koryo','korea',2],['','abc',3]]){assert.equal(letterDistance(a,b),n,`${a} ${b}`);assert.equal(letterDistance(b,a),n,`${b} ${a}`);}
 for(const same of [['taegeuk','taegook','taekuk'],['dosan','doughsan','dohsan'],['jitae','geetay'],['chonji','jonji']])for(const name of same)assert.equal(soundKey(name),soundKey(same[0]),name);
 assert.notEqual(soundKey('dosan'),soundKey('sosan'));
});

test('a search for a technique or a stance gets a link to the technique finder that shows something, and only then',()=>{
 const index=buildTechniqueIndex(),model={forms:index.forms,groups:index.groups.map(g=>({key:g.key,forms:g.forms.map(f=>({id:f.id,rows:f.rows}))}))};
 assert.equal(read(NAMES),renderNames(index),`${NAMES} is stale: run npm run sync`);
 for(const [q,technique] of [['kick','kick'],['Kicks','Kick'],['front kicks','front kick'],['left low block','low block'],['roundhouse kick','roundhouse kick'],['punches','punch'],['knife hand','knife hand'],['back fists','back fist'],['frontkick','frontkick'],['앞차기','앞차기'],['지르기','지르기'],['차기','차기'],['막기','막기'],['KICKS','KICK'],['PUNCHES','PUNCH'],['rising elbow strike','rising elbow strike'],['right low block','low block'],['right side kick','side kick'],
  ['how to do a front kick','front kick'],['Which form has a side kick','side kick'],['patterns with a low block','low block'],['taekwondo kicks','kick'],['tkd front kick','front kick'],['blocks','block'],['low blocks','low block'],['one leg stance','one leg stance'],['x block','x block'],['how to do a roundhouse kick?','roundhouse kick'],['“Front kick”','Front kick'],['u shape block','u shape block'],
  ['오른아래막기','아래막기'],['왼쪽 아래막기','아래막기'],['오른 앞차기','앞차기']])assert.equal(techniqueIn(q),technique,q);
 for(const [q,stance] of [['back stance','back stance'],['Walking Stances','Walking Stance'],['left horse stance','horse stance'],['stance','stance'],['l stance','l stance'],['L-stance','L-stance'],['뒷굽이','뒷굽이'],['Dwitgubi','Dwitgubi'],['niunja sogi','niunja sogi'],['ap seogi','ap seogi']])assert.equal(techniqueIn(q),stance,q);
 for(const q of ['arae makgi','Arae-makgi','arae makki','najunde makgi','Chookyo Makgi','rising block'])assert.equal(techniqueIn(q),q,q);
 for(const q of ['','k','lo','up','ki','막','kr','left','zzzz','koryo','taegeuk 1','white belt','kick zzzz','form','song','sparring','gup','win','tong il','one','leg','cat','koryo stance','back stance kick','which form','how to do a koryo','taekwondo','son','son san','ap','gubi stan','frontki','왼','오른쪽'])assert.equal(techniqueIn(q),'',q);
 // Every pose of every lesson is known by its name.
 for(const name of new Set(index.groups.flatMap(g=>g.forms.flatMap(f=>f.rows.map(r=>r.name)))))assert.ok(techniqueIn(name.replaceAll(' + ',' ')),name);
 // Whatever it returns, the finder has something to show where the link leads, without the spoken instructions.
 const cues=prepareCues(JSON.parse(read('data/technique-cues.json'))),opened=words=>{const state=parseFinderState(finderFor(words).replace('/techniques.html',''),model.forms);assert.equal(state.q,words);return {state,shown:selectView(model,state,{cues}).groups.length};};
 for(const q of ['kick','low block','front kick','jump','back fist','block','ready','앞차기',...TECHNIQUE_NAMES.flatMap(n=>[n,...n.split(' ')]).filter(w=>w.length>2)]){
  const words=techniqueIn(q);if(!words)continue;const {state,shown}=opened(words);assert.ok(shown>0,`${q} → ${words}`);assert.equal(state.cues,false,`${words}: found by its name`);
  if(/[a-rt-z]$/.test(q)){const many=techniqueIn(q+(/(?:ch|sh|x)$/.test(q)?'es':'s'));assert.equal(many&&opened(many).shown,shown,`${q}, more than one`);}
 }
 assert.ok(STANCE_NAMES.length>9&&['back stance','front stance','walking stance','cat stance','bending ready stance'].every(s=>STANCE_NAMES.includes(s)));
 for(const q of ['stance','ready stance',...STANCE_NAMES,...Object.keys(KOREAN_NAMES)]){assert.ok(techniqueIn(q),q);const {state,shown}=opened(techniqueIn(q));assert.ok(!state.cues&&shown>0,q);}
});

test('a technique with a style or a form beside it: the link opens the finder there, if a lesson of theirs has it, and shows nothing else',()=>{
 const index=buildTechniqueIndex(),model={forms:index.forms,groups:index.groups.map(g=>({key:g.key,forms:g.forms.map(f=>({id:f.id,rows:f.rows}))}))},cues=prepareCues(JSON.parse(read('data/technique-cues.json')));
 const opened=({href})=>{assert.match(href,/^\/techniques\.html\?q=/);return [...new Set(selectView(model,parseFinderState(href.replace('/techniques.html',''),model.forms),{cues}).groups.flatMap(g=>g.forms.map(f=>f.id)))];};
 for(const [q,words,place] of [['side kick','side kick',''],['koryo side kick','side kick',' in Koryo'],['Side kicks in Koryo','Side kick',' in Koryo'],['koryo’s side kick','side kick',' in Koryo'],['taegeuk 5 side kick','side kick',' in Taegeuk Oh Jang'],['kicks in taegeuk il jang','kick',' in Taegeuk Il Jang'],['il jang front kick','front kick',' in Taegeuk Il Jang'],
  ['yul gok twin block','twin block',' in Yul-Gok'],['koryo stance','stance',' in Koryo'],['which taegeuk has a side kick','side kick',' in the Taegeuk forms'],['taegeuk front kick','front kick',' in the Taegeuk forms'],['Songahm back stance','back stance',' in the Songahm forms'],['itf front kick','front kick',' in ITF patterns'],['which itf pattern has a side kick','side kick',' in ITF patterns'],
  ['itf walking stance','walking stance',' in ITF patterns'],['ap gubi','ap gubi',''],['koryo dwit gubi','dwit gubi',' in Koryo'],['apkubi','apkubi',''],['앞 굽이','앞 굽이',''],['ata side kick','side kick',' in ATA forms'],['wt side kick','side kick',' in WT poomsae'],
  // Not in those lessons, or not one place: the finder opens for all of them.
  ['which itf pattern has a roundhouse kick','roundhouse kick',''],['taegeuk 3 side kick','side kick',''],['koryo and keumgang side kick','side kick','']]){
  const link=techniqueFor(forms,q);assert.deepEqual([link?.words,link?.place],[words,place],q);
  const ids=opened(link),form=forms.find(f=>place===` in ${f.name}`),of={' in the Taegeuk forms':id=>id.startsWith('taegeuk-'),' in the Songahm forms':id=>id.startsWith('songahm-'),' in ITF patterns':'itf',' in ATA forms':'ata',' in WT poomsae':'wt'}[place];
  assert.ok(ids.length>0,q);assert.ok(ids.every(id=>form?id===form.id:!of||(typeof of==='string'?forms.find(f=>f.id===id).category===of:of(id))),`${q}: ${ids}`);
 }
 assert.deepEqual(opened(techniqueFor(forms,'taegeuk side kick')),['taegeuk-4','taegeuk-5']);
 // Every technique and stance, with every style and in every lesson it is in. (An ITF pose also has the ITF's word for it, and the finder looks for
 // each word by itself: a pose may have one word in our name and the other in theirs. “오른 서기” asks for any stance on the right.)
 for(const [name,lessons] of [...Object.entries(TECHNIQUES).filter(([n])=>/^[a-z -]+$/.test(n)),...Object.entries(STANCES)]){
  const ids=lessons.split(' ');assert.ok(ids.length>0&&ids.every(id=>forms.some(f=>f.id===id)),name);
  for(const [style,has] of [['taegeuk',id=>/^taegeuk-/.test(id)],['songahm',id=>/^songahm-/.test(id)],['itf',id=>forms.find(f=>f.id===id).category==='itf'],['ata',id=>/^songahm-/.test(id)]]){
   const link=techniqueFor(forms,`${style} ${name}`),shown=opened(link);assert.ok(shown.length>0,`${style} ${name}`);assert.ok(link.place?shown.every(has):style==='itf'||/^(?:왼|오른) /.test(name)||!shown.some(has),`${style} ${name}, “${link.place}”: ${shown}`);if(ids.some(has))assert.ok(link.place,`${style} ${name}`);
  }
  for(const id of ids){const f=forms.find(x=>x.id===id),link=techniqueFor(forms,`${f.name} ${name}`);assert.equal(link.place,` in ${f.name}`,`${f.name} ${name}`);assert.deepEqual(opened(link),[id],`${f.name} ${name}`);}
 }
 // No question is asked beside such a link, unless a form is named that is not here.
 for(const q of ['taegeuk front kick','itf front kick','koryo front kick','which itf pattern has a side kick'])assert.equal(said(q),'',q);
 assert.equal(said('hwa rang side kick'),'Hwa-Rang is not in the library.');
 for(const q of ['','koryo','taegeuk 1','itf patterns','which form','koryo zzzz','the','song'])assert.equal(techniqueFor(forms,q),null,q);
});

test('another name of a technique leads to it too: “target kick” is “crescent kick” in the lessons',()=>{
 const index=buildTechniqueIndex(),model={forms:index.forms,groups:index.groups.map(g=>({key:g.key,forms:g.forms.map(f=>({id:f.id,rows:f.rows}))}))};
 const opened=({href})=>findView(model,parseFinderState(href.replace('/techniques.html',''),model.forms)),in_=view=>[...new Set(view.groups.flatMap(g=>g.forms.map(f=>f.id)))];
 for(const [name,ours] of Object.entries(OTHER_NAMES)){
  const lessons=TECHNIQUES[ours]||STANCES[ours];assert.ok(lessons,`${name}: ${ours}`);assert.ok(!TECHNIQUES[name]&&!STANCES[name]&&!KOREAN_NAMES[name],`${name} is a name of its own`);
  assert.ok(opened(techniqueFor(forms,name)).groups.length,name);
  // Beside a form, the finder shows this form and says the lessons' word where it needed it.
  const id=lessons.split(' ')[0],form=forms.find(f=>f.id===id),link=techniqueFor(forms,`${form.name} ${name}`),view=opened(link);
  assert.equal(link.place,` in ${form.name}`,`${form.name} ${name}`);assert.deepEqual(in_(view),[id],`${form.name} ${name}`);if(!selectView(model,{q:name,style:'',form:id,cues:false}).groups.length)assert.equal(view.meant,ours,name);
 }
 assert.deepEqual(in_(opened(techniqueFor(forms,'taegeuk 7 target kick'))),['taegeuk-7']);assert.equal(techniqueIn('chop'),'','a part of another name says too little');
 assert.ok(!Object.keys(OTHER_NAMES).some(name=>/^(?:keum|geum|kum)gang/.test(name)),'“Keumgang makki” is read as “in Keumgang”');
 assert.equal(OTHER_NAMES['short stance'],undefined,'WT’s walking stance is short, the ITF’s is long');
});

test('search terms stay in the catalogue’s own order of closeness',()=>{
 assert.equal(find('won')[0],'won-hyo');assert.ok(find('do son').length>0&&find('do son').every(id=>matchRank(forms.find(f=>f.id===id),'do son')===3),'found only in other text, so Do-San is offered beside them');
});
