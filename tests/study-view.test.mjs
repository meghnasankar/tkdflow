/* Study view on a tablet held sideways, a laptop, a TV or a projector, and the line about the keys: read from the stylesheet (what it looks like was checked in
   a browser). The numbers are worked out for real screens, so a size that shrinks is noticed. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('css/lesson.css').replace(/\/\*[^]*?\*\//g,'');
const block=query=>{const from=css.indexOf(query+'{')>=0?css.indexOf(query+'{'):css.indexOf(query+' {');assert.ok(from>=0,query);let depth=0;for(let i=css.indexOf('{',from);;i++){if(css[i]==='{')depth++;if(css[i]==='}'&&!--depth)return css.slice(css.indexOf('{',from)+1,i);}};
const wide=block('@media(min-width:960px) and (min-height:561px) and (orientation:landscape)');
const rule=(text,selector)=>text.split('}').map(r=>r.split('{')).filter(([s])=>s?.split(',').some(one=>one.trim()===selector)).map(([,body])=>body).join(';');
/** Works out a size in px on a screen of w × h with letters of `rem` px. */
function size(value,{w,h,rem=16}){
 const [,vw,vh,most]=/--u: clamp\(1px, min\(([\d.]+)vw, ([\d.]+)vh\), ([\d.]+)px\)/.exec(wide).map(Number),u=Math.min(most,Math.max(1,Math.min(vw*w/100,vh*h/100)));
 const js=value.replace(/calc\(([\d.]+)\*var\(--u\)\)/g,(_,n)=>String(n*u)).replace(/([\d.]+)rem/g,(_,n)=>String(n*rem)).replace(/\b(max|min)\(/g,'Math.$1(');
 assert.match(js,/^[\d.\s,()Mathminx]+$/,value);return Function(`return ${js}`)();
}
const font=selector=>/font-size: ([^;]+);/.exec(rule(wide,selector))[1];

test('Study view on a wide screen: she has the full height on one side, the words and the controls stand beside her, and the whole width is used',()=>{
 assert.match(rule(css,'.lesson-study .player-card'),/max-width: none/);
 assert.match(rule(wide,'.lesson-study .player-region'),/grid-template-columns: minmax\(0,1\.2fr\) minmax\(0,1fr\); grid-template-rows: auto auto minmax\(min-content,1fr\) auto auto/);
 assert.match(rule(wide,'.lesson-study .canvas-wrap'),/grid-area: 1 \/ 1 \/ 6 \/ 2;/,'all five rows');
 const rows=['.progress-wrap','.lesson-controls','.move-info','.lesson-more','.lesson-view-toolbar'].map(s=>/grid-area: (\d) \/ 2;/.exec(rule(wide,`.lesson-study ${s}`))?.[1]);assert.deepEqual(rows,['1','2','3','4','5'],'in the order of the page');
});

test('Study view on a wide screen: the move and its instruction can be read across a room, larger on a larger screen',()=>{
 const name=font('.lesson-study .move-name'),words=font('.lesson-study .move-info .voice-caption');
 const laptop={w:1366,h:768},tv={w:1920,h:1080},large={w:3840,h:2160};
 assert.ok(size(name,laptop)>=32&&size(words,laptop)>=22,'1366 × 768');assert.ok(size(name,{w:1200,h:600})>=32&&size(words,{w:1200,h:600})>=22,'the smallest such window');
 for(const tablet of [{w:1024,h:768},{w:1112,h:834},{w:1180,h:820},{w:1194,h:834}])assert.ok(size(name,tablet)>=32&&size(words,tablet)>=22,`a tablet, ${tablet.w} × ${tablet.h}`);
 assert.ok(size(name,tv)>=size(name,laptop)*1.3&&size(words,tv)>=size(words,laptop)*1.3,'1920 × 1080');assert.ok(size(name,large)>=size(name,tv)*1.9&&size(words,large)>=size(words,tv)*1.9,'3840 × 2160 at 100 %');
 assert.ok(size(name,{...laptop,rem:32})>=size(name,laptop)*1.2,'letters somebody has enlarged are larger here too');
 for(const s of ['.lesson-study .lesson-pace #practice','.lesson-study #play-label','.lesson-study .lesson-camera-pad button'])assert.ok(size(font(s),large)>=size(font(s),laptop)*2,`${s}: the controls grow too`);
 for(const s of ['.lesson-study .lesson-ctrl','.lesson-study .lesson-play'])assert.ok(size(/height: ([^;]+);/.exec(rule(wide,s))[1],laptop)>=44,s);
});

test('Study view in a low window: the longest name and instruction fit between the controls, so that Play stays where it is',()=>{
 const low=block('@media(min-width:1200px) and (min-height:561px) and (max-height:679px)'),buttons=Number(/grid-template-columns: minmax\(0,1fr\) minmax\(0,1fr\) calc\((\d+)\*var\(--u\)\);/.exec(rule(low,'.lesson-study .player-region'))[1]);
 const inside=(1200-26-buttons)/2+buttons-2*20;   // the smallest such window, without the card's edges and the padding of the rows
 const basis=s=>16*Number(/flex: 1 1 ([\d.]+)rem/.exec(rule(low,`.lesson-study ${s}`))[1]);
 assert.ok(basis('.lesson-focus-switch')+basis('.lesson-camera-pad')+10<=inside,'the camera buttons stand in one row');
 assert.ok(44+138+44+72+3*6+2*18<=buttons,'Previous, Play, Next and the switch stand beside the time');
 const row=s=>/grid-area: (\d) \//.exec(rule(low,`.lesson-study ${s}`))[1];assert.deepEqual(['.lesson-controls','.move-info','.lesson-more','.lesson-view-toolbar'].map(row),['1','2','3','4']);
 // the buttons beside the time, Practice, Speed and More and the line below them, sound and camera; the words need 221 px at most (Taebaek, pose 10, as drawn)
 assert.ok((4+56+4)+(4+44+6+44+6+22+4)+(6+44+6+50+12)+221<=561-26,'everything fits the lowest window');
});

test('Study view on phones and tablets keeps its own rules: nothing of the wide layout reaches them',()=>{
 for(const q of ['@media(min-width:560px) and (max-height:560px)','@media(min-width:800px) and (min-height:386px) and (max-height:560px)'])assert.ok(css.includes(q),q);
 // (the blocks for wide screens: the layout, its low window, and those with a space after the colon: the floor pattern beside it, the Korean name)
 const others=[wide,block('@media(min-width:1200px) and (min-height:561px) and (max-height:679px)')].reduce((rest,part)=>rest.replace(part,''),css).split('@media (min-width: 960px) and (min-height: 561px) and (orientation: landscape)').map((part,i)=>{
  if(!i)return part;let depth=0,at=part.indexOf('{');do{depth+=part[at]==='{'?1:part[at]==='}'?-1:0;at+=1;}while(depth&&at<part.length);return part.slice(at);
 }).join('');
 assert.ok(!/--u/.test(others),'the sizes that grow with the screen are used on wide screens only');
});

test('Study view: “More” and “From … to …” leave every control on the screen of a small phone and in a low window (heights measured in a browser)',()=>{
 const three=/@media \(min-width: (\d+)px\) \{ \.lesson-study \.lesson-tools-box \{ grid-template-columns: repeat\((\d), minmax\(0, 1fr\)\); max-width: ([\d.]+)rem; \} \}/.exec(css);
 assert.ok(three&&Number(three[1])<=560&&three[2]==='3','two rows of buttons instead of three, on a phone held sideways and on a tablet');
 const small=block('@media(max-width:345px)'),px=(text,selector,name)=>Number(new RegExp(`${name}: ([\\d.]+)`).exec(rule(text,selector))[1]);
 const speed=px(small,'.lesson-study .lesson-more .speed-select','min-width'),number=px(small,'.lesson-study .lesson-more .range-label .speed-select','min-width'),gap=px(small,'.lesson-study .lesson-pace','column-gap'),practice=16*px(small,'.lesson-study .lesson-pace > .practice-label','flex-basis');
 assert.ok(number>=44&&practice>=44&&practice+2*number+speed+60+4*gap<=320-12-2-20,'320 px: Practice, From, To, Speed and More in one row, each wide enough for a thumb');
 const tight=/@media\(min-width:560px\) and \(max-width:(\d+)px\) and \(max-height:560px\)\{ \.lesson-study \.player-region \{ grid-template-columns: minmax\(0,1fr\) 304px; \}/.exec(css);assert.ok(Number(tight[1])>=667,'667 px: the switch fits beside Next');
 assert.ok(css.includes('@media(orientation:landscape) and (min-width:560px) and (max-height:345px)'),'667 x 331, a small iPhone in Safari, has the lowest rows');
});

test('the line in the rest never lies over her feet: below them where the picture is high, beside her head where it is low',()=>{
 assert.match(rule(css.slice(0,css.indexOf('.lesson-waiting.lesson-rest')+200),'.lesson-waiting.lesson-rest'),/bottom: 3px/);
 for(const [query,selector] of [['@media (max-height: 560px)','.lesson-waiting.lesson-rest'],['@media (max-width: 560px)','.lesson-study .lesson-waiting.lesson-rest']]){
  const at=css.indexOf(`${query} { ${selector} {`);assert.ok(at>0,query);assert.match(css.slice(at,css.indexOf('}',at)),/top: 58px; bottom: auto; left: auto; margin: 0; max-width: calc\(50% - 38px\)/,`${query}: below “Do it with me”`);
 }
 assert.match(css,/@media \(max-width: 345px\) \{ \.lesson-study \.lesson-waiting\.lesson-rest \{ top: 8px; z-index: 3; \} \}/,'320 px: the picture is too low for the button and the line, which is over it for a few seconds');
 assert.ok(read('js/pages/lesson-player.js').match(/at==='end'\?'([^']+)'/)[1].length<=32,'short enough for one line on a phone');
});

test('the line about the keys: on the page where a keyboard is likely, else for a screen reader and for a connected keyboard, without moving anything',()=>{
 const touch=block('@media not all and (hover: hover) and (pointer: fine)'),away=rule(touch,'.player-keys'),shown=rule(touch,'.player-region:focus-visible ~ .player-keys');
 assert.match(away,/position: absolute; width: 1px; height: 1px;[^]*overflow: hidden; clip-path: inset\(50%\);/);assert.doesNotMatch(away,/display: none|visibility/,'a screen reader still finds it');
 assert.match(shown,/width: auto; height: auto;[^]*clip-path: none;/);assert.doesNotMatch(shown,/position: (static|relative)/,'it lies over the view: nothing below moves');
 assert.match(rule(touch,'.player-card'),/position: relative/);
 for(const {lessonUrl} of JSON.parse(read('data/forms.json')))assert.match(read(lessonUrl),/id="player-region" tabindex="0" role="group" aria-labelledby="player-title" aria-describedby="player-keys">/,lessonUrl);
});
