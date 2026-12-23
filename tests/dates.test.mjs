/* One order for every date a visitor reads: “December 24, 2026”. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {faqItem} from '../js/lib/lesson-faq-ui.js';
import {installDom} from './helpers/mini-dom.mjs';
const ROOT=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,ROOT),'utf8');
const all=(dir,end)=>readdirSync(new URL(dir||'.',ROOT),{withFileTypes:true}).flatMap(e=>e.isDirectory()?(dir?all(`${dir}/${e.name}`,end):[]):e.name.endsWith(end)?[dir?`${dir}/${e.name}`:e.name]:[]);
const MONTH='(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)';
/* “18 November”, “18–20 Nov.”, “the 18th of November”. In “Taegeuk 1 May 2, 2027” the 1 is no day: a day and a comma follow the month. */
const DAY_FIRST=new RegExp(`\\b[0-3]?\\d(?:st|nd|rd|th)?(?:\\s?[–-]\\s?[0-3]?\\d)?(?:\\s|&nbsp;)(?:of\\s)?${MONTH}\\b(?!\\s\\d{1,2}\\b)`,'g');
/* The name that one source of the Sipjin lesson has in its own data. */
const LEFT=text=>text.replaceAll('archived copy, 9 August 2026','');
/* Comments are for us. Addresses keep their //. */
const code=text=>text.replace(/\/\*[^]*?\*\//g,'').replace(/(^|\s)\/\/.*$/gm,'');
test('no page and no text in js/ or data/ puts the day before the month',()=>{
 assert.equal('18 November 2026, 3–5 Mar, the 2nd of May; March 18, 2027, 2027 March 18'.match(DAY_FIRST).length,3,'what is looked for');
 const files=[...all('','.html'),...all('companions','.html'),...all('layout','.html'),...all('layout','.json'),...all('data','.json'),...all('js','.js')];
 assert.ok(files.length>150&&files.includes('referee.html')&&files.includes('js/referee/rules.js'));
 const found=files.flatMap(f=>(LEFT(f.endsWith('.js')?code(read(f)):read(f)).match(DAY_FIRST)||[]).map(d=>`${f}: ${d}`));
 assert.deepEqual(found,[]);
});
test('dates that a script writes are in the site’s order, not in that of the browser or of another country',()=>{
 for(const f of all('js','.js'))for(const [call,locale] of code(read(f)).matchAll(/(?:toLocaleDateString|toLocaleTimeString|DateTimeFormat|toLocaleString(?=\([^()]*\{))\(([^,)]*)/g))assert.equal(locale,"'en-US'",`${f}: ${call}`);
 const env=installDom();
 try{assert.match(faqItem({id:'x',question:'Q',answer:'A',credit:'C',lesson_id:'koryo',pose_index:null,updated_at:'2026-11-18T07:00:00Z'}).textContent,/ · Updated November 18, 2026$/);}finally{env.restore();}
});
