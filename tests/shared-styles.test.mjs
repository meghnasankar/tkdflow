/* Rules in styles.css that every page relies on: letter sizes, the skip link, keyboard focus and the header, high-contrast colors.
   And the home page's way into each style (index.html, js/pages/home.js). */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {ORGS,sortForms,stateFromParams} from '../js/lib/catalog.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('styles.css'),forms=JSON.parse(read('data/forms.json'));
const rule=selector=>{const at=css.indexOf(`\n${selector} {`);assert.ok(at>=0,selector);return css.slice(at,css.indexOf('}',at)+1);};

test('an iPhone held sideways does not enlarge single paragraphs, and the letter size a visitor has chosen counts',()=>{
 assert.match(rule('html'),/font-size: 100%; -webkit-text-size-adjust: 100%; text-size-adjust: 100%;/,'“none” would also switch off the visitor’s own zoom in some browsers');
});

test('the skip link hides by its own height, so that no letter size shows a strip of it, and appears with the focus',()=>{
 assert.match(rule('.skip-link'),/top: 0; transform: translateY\(calc\(-100% - \d+px\)\);/);assert.doesNotMatch(rule('.skip-link'),/top: -\d/);
 assert.match(rule('.skip-link:focus'),/top: 12px; transform: none;/);
});

test('moving back with Shift+Tab stops below the header, and the rule never outweighs one for a single control',()=>{
 const margin=css.match(/\n(:where\(main\) :where\(([^)]*)\)), :where\(footer\) :where\(a\) \{ scroll-margin-top: (\d+)px; \}/);assert.ok(margin,'both halves in :where(), which counts for nothing');
 for(const control of ['a','button','summary','input','select','textarea','[tabindex]'])assert.ok(margin[2].split(', ').includes(control),control);
 const header=+rule('.navbar').match(/min-height: (\d+)px/)[1]+1;
 assert.ok(+margin[3]>=header+6,'room for the header and the 6 px of the focus ring');
});

test('high-contrast colors: what is chosen, the menu button and the focus of a search box can still be seen',()=>{
 const at=css.indexOf('\n@media (forced-colors: active) {'),part=css.slice(at,css.indexOf('\n}\n',at)+3);assert.ok(at>0);
 const chosen=part.match(/\n  ([^{}]*?) \{\s*forced-color-adjust: none; background: Highlight !important; color: HighlightText !important;/);assert.ok(chosen);
 for(const sign of ['button[aria-pressed="true"]','button[aria-current="step"]','button[aria-current="true"]','nav a[aria-current="page"]'])assert.ok(chosen[1].includes(sign),sign);
 assert.match(part,/\.nav-toggle-bars, \.nav-toggle-bars::before, \.nav-toggle-bars::after \{ background: ButtonText; \}/);
 assert.match(part,/\.search-bar:focus-within \{ outline: 3px solid CanvasText;/,'its frame shows the focus by color and shadow only');
});

test('home page: each style name is a link to the library of that style',()=>{
 const html=read('index.html'),strip=html.slice(html.indexOf('class="style-chips"')).split('</ul>')[0];
 const links=[...strip.matchAll(/<li><a class="style-chip" href="\/forms\.html(\?org=[a-z]+)">([^<]+)</g)].map(m=>[stateFromParams(m[1]).org,m[2]]);
 assert.deepEqual(links.map(l=>l[0]),ORGS.map(o=>o.id).filter(id=>id!=='all'));assert.equal(strip.match(/<li>/g).length,links.length,'and nothing that only looks like one');
 for(const [org,text] of links)assert.ok(text.startsWith({wt:'WT',itf:'ITF',ata:'ATA'}[org]),text);
 const look=read('css/home.css').match(/\n\.style-chip \{([^}]*)\}/)[1];
 assert.ok(+look.match(/min-height: (\d+)px/)?.[1]>=44,'tall enough for a finger');
 assert.match(look,/border: 2px solid var\(--red\)/,'and it does not look like a plain label');assert.match(look,/(?:^|[ ;])color: var\(--red-dark\)/);
});

test('home page: the first form of each style leads the featured row',()=>{
 const ids=[...read('js/pages/home.js').match(/const FEATURED = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 assert.deepEqual(ids.slice(0,3),['wt','itf','ata'].map(org=>sortForms(forms.filter(f=>f.category===org),'curriculum')[0].id));
 assert.equal(new Set(ids).size,8,'eight different forms');for(const id of ids)assert.ok(forms.some(f=>f.id===id),id);
});

test('Korean words use the shared list of letters everywhere, so that the site’s own files help a device without Korean letters',()=>{
 for(const name of readdirSync(new URL('../css/',import.meta.url)).filter(name=>name.endsWith('.css')&&name!=='fonts.css'))
  assert.doesNotMatch(read(`css/${name}`),/Apple SD Gothic|Malgun Gothic/,`${name}: use var(--font-kr)`);
 assert.match(read('styles.css'),/--font-kr:\s*'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif;/);
});

test('the Korean name in a title is never broken inside a word, and a lesson’s title stands on one line on a computer',()=>{
 for(const name of ['lesson','companion'])assert.match(read(`css/${name}.css`),/^(?:\.cp-hero )?\.kr-title \{[^}]*white-space: nowrap;/m,name);
 assert.match(read('css/lesson.css'),/\n\.lesson-top \.container \{ display: grid; justify-items: start; \}\n/,'the name has the whole width: nothing stands beside it');
});
