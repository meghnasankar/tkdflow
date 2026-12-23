import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {discussionUrl} from '../js/lib/discussions.js';
import {faqHref} from '../js/lib/lesson-help-model.js';
import {contextQuery,ORGS} from '../js/lib/tournament-guide.js';

const root=new URL('../',import.meta.url).pathname;

test('links keep their topic, lesson and organization in Safari before 17, whose search parameters have no “size”',()=>{
 const org=Object.keys(ORGS).find(key=>key!=='all'),made=()=>[
  discussionUrl({category:'forms',query:'chamber hand',topic:'t1'}),discussionUrl(),faqHref('koryo'),faqHref('nothing'),
  contextQuery({org,discipline:'both'}),contextQuery({org:'all',discipline:'both'})];
 const size=Object.getOwnPropertyDescriptor(URLSearchParams.prototype,'size'),now=made();
 assert.deepEqual(now,['/community.html?category=forms&q=chamber+hand&topic=t1','/community.html','/lesson-faq.html?lesson=koryo','/lesson-faq.html',`?org=${org}`,'']);
 delete URLSearchParams.prototype.size;
 try{assert.equal(new URLSearchParams('a=1').size,undefined);assert.deepEqual(made(),now);}
 finally{Object.defineProperty(URLSearchParams.prototype,'size',size);}
});

test('no script of the site asks search parameters for their “size”',()=>{
 const files=(dir)=>readdirSync(join(root,dir),{withFileTypes:true}).flatMap(e=>e.name==='vendor'?[]:e.isDirectory()?files(join(dir,e.name)):e.name.endsWith('.js')?[join(dir,e.name)]:[]);
 for(const file of files('js')){
  const text=readFileSync(join(root,file),'utf8');
  // The names given to search parameters in this file, and whether one of them is asked for its size.
  for(const [,name] of text.matchAll(/(?:const|let|,)\s*([\w$]+)\s*=\s*(?:new URLSearchParams|[\w$.]+\.searchParams|stateToParams)/g))
   assert.doesNotMatch(text,new RegExp(`(?<![\\w$.])${name.replace(/\$/g,'\\$')}\\.size\\b`),`${file}: ${name}.size`);
  assert.doesNotMatch(text,/searchParams\.size|URLSearchParams\([^)]*\)\.size/,file);
 }
});
