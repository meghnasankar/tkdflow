/* Letters at 200% on a 320 px phone: the longest words of titles, labels and tables stay in one piece. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
/** What a style sheet has for phones up to 480 px, all such parts together. */
const phone=css=>[...css.matchAll(/@media \(max-width: 480px\) \{([^]*?)\n\}/g)].map(m=>m[1]).join('\n');
test('page titles and labels grow with the letters only as far as their longest word fits the page',()=>{
 const shared=phone(read('styles.css')),content=phone(read('css/content.css'));
 const cap=(css,rule,usual)=>{const m=new RegExp(`${rule} \\{ font-size: min\\(([\\d.]+)rem, ([\\d.]+)vw\\); \\}`).exec(css);assert.ok(m,rule);assert.equal(Number(m[1]),usual);
  assert.ok(Number(m[1])*16<=3.2*Number(m[2]),`${rule}: the usual size is as before, also at 320 px`);return 3.2*Number(m[2]);};
 // Widths of the words in letters of 1 px, measured in the page's font: "companions" 5.8, "Competitions" 8.8, "Organizations" 9.5; the labels have 28 px of padding.
 assert.ok(5.8*cap(shared,'h1',1.9)<=288);assert.ok(8.8*cap(shared,'\\.page-hero \\.section-label',1.05)<=260);assert.ok(9.5*cap(content,'\\.content-section > \\.section-label',1.02)<=260);
 assert.match(read('start-here.html'),/WT\/<wbr>Kukkiwon, ITF and ATA<\/h2>/);
});
test('the label above a page title keeps its distance: it is a paragraph too, and the rule for the text under the title would put it right onto the title',()=>{
 const css=read('styles.css');assert.match(css,/\n\.page-hero p \{[^}]*margin: 10px 0 0;/);assert.match(css,/\n\.page-hero \.section-label \{ margin: 0 0 10px; \}/);
});
test('tables of three columns become wider than the page instead of breaking their words, and move sideways in a frame of their own',()=>{
 for(const [page,tables] of [['referee-guide.html',/<table class="rg-table"/g],['first-tournament.html',/<table class="ft-table ft-(?:traditional|ages)"/g]]){
  const html=read(page),all=html.match(tables);assert.ok(all.length>1);
  assert.equal(html.match(new RegExp(`<div class="table-frame">${tables.source}`,'g')).length,all.length,page);
 }
 assert.match(read('css/content.css'),/\.table-frame \{ overflow-x: auto; \}/);assert.match(phone(read('css/content.css')),/\.table-frame caption \{ max-width: calc\(100vw - 32px\); \}/,'the title of the table does not go with it');
 const wide=(css,rule)=>Number(new RegExp(`${rule} \\{ min-width: ([\\d.]+)em; \\}`).exec(phone(css))[1]);
 const rules=wide(read('css/referee.css'),'\\.rg-table'),forms=wide(read('css/tournament.css'),'\\.ft-traditional'),ages=wide(read('css/tournament.css'),'\\.ft-ages');
 assert.ok(rules*14.4<=288&&forms*16<=288,'with letters of the usual size no table moves');assert.ok(rules>=19&&forms>=17&&ages>=10,'room for the longest words');
});
test('referee practice: what the officials have goes below its name where the two do not fit side by side',()=>{
 const css=read('css/referee.css');
 assert.match(css,/\.rf-evidence dl > div \{ display: flex; flex-wrap: wrap;/);assert.match(css,/\.rf-evidence dt \{ flex: 0 0 7\.2rem;/);assert.match(css,/\.rf-evidence dd \{ flex: 1 1 7\.5rem;/);
});
test('a password never runs under its Show button, which a finger can hit',()=>{
 const css=read('css/account.css'),button=/\.toggle-pw \{([^}]*)\}/.exec(css)[1];
 assert.match(button,/min-height: 44px; min-width: 44px;/);assert.match(css,/\.input-wrap input \{ padding-right: calc\(24px \+ 3rem\); \}/);
});
