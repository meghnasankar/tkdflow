/* What the forms library, the home page and the lesson answers say without JavaScript. (The lessons: lesson-page.test.mjs.) */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {titleOf} from '../js/lib/form-name.js';
import {beltLine} from '../scripts/form-notes.mjs';
import {renderPlainForms} from '../scripts/sync-layout.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const forms=JSON.parse(read('data/forms.json')),notes=p=>[...read(p).matchAll(/<noscript>([^]*?)<\/noscript>/g)].map(m=>m[1]);
const LINK='<link rel="stylesheet" href="/css/noscript.css">',text=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
test('the forms library lists every lesson with its style and belt, and leads to the text versions',()=>{
 const [list,...more]=notes('forms.html');assert.equal(more.length,0);assert.ok(read('forms.html').includes(renderPlainForms()),'run: npm run sync');
 const styles=list.split('<h3>').slice(1);assert.deepEqual(styles.map(s=>text(s).split(' ')[0]),['WT','ITF','ATA']);
 for(const f of forms){
  const part=styles[['wt','itf','ata'].indexOf(f.category)];
  assert.ok(part.includes(`<li><a href="/companions/${f.id}.html">${titleOf(f)}</a> ${beltLine(f).join(': ')}</li>`),f.id);
  assert.ok(existsSync(new URL(`../companions/${f.id}.html`,import.meta.url)));
 }
 assert.equal(list.match(/<li>/g).length,forms.length);assert.doesNotMatch(list,/href="\/[a-z0-9-]+\.html"/,'a lesson itself needs scripts');
});
test('the home page and the lesson answers say so in a sentence and lead to that list',()=>{
 for(const page of ['index.html','lesson-faq.html']){const all=notes(page);assert.equal(all.length,1,page);assert.match(text(all[0]),/JavaScript, which is off in this browser/);assert.ok(all[0].includes('href="/forms.html"'));}
});
test('all of it is inside <noscript>, and what waits for a script is hidden there only',()=>{
 for(const page of ['forms.html','index.html','lesson-faq.html']){
  assert.ok(notes(page)[0].trim().startsWith(LINK),page);assert.doesNotMatch(notes(page)[0],/style=|<style/,'the security policy');
  assert.doesNotMatch(read(page).replace(/<noscript>[^]*?<\/noscript>/g,''),/noscript\.css|plain-note|plain-forms/,page);
 }
 const gone=read('css/noscript.css').match(/\n(\.org-tabs[^{]+)\{ display: none; \}/)[1];
 for(const [page,name] of [['forms.html','org-tabs'],['forms.html','toolbar'],['forms.html','filters-toggle'],['forms.html','filter-and-sort'],['index.html','featured-forms'],['lesson-faq.html','faq-status']]){assert.match(gone,new RegExp(`[#.]${name}\\b`));assert.match(read(page),new RegExp(`(?:id|class)="[^"]*\\b${name}\\b`),name);}
});
