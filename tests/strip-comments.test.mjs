/* The 3D library is sent without its comments (vendor/three/VENDOR.md). The script that takes them out must not touch the program. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const ROOT=new URL('../',import.meta.url).pathname,SCRIPT=join(ROOT,'scripts/strip-comments.mjs');
const run=(from,to)=>spawnSync(process.execPath,['--expose-internals',SCRIPT,from,to],{encoding:'utf8'});

test('comments and indentation go; strings, templates, patterns and line breaks that end a statement stay',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tkd-strip-')),from=join(dir,'a.js'),to=join(dir,'b.js');
 try{
  writeFileSync(from,`/**
 * @license
 * Copyright Someone
 */
/** Adds. */
export function add( a, b ) {

	// a line
	const url = 'https://example.com/*not a comment*/  two spaces'; /* why */ const slash = /\\/\\/  \\/*/g;
	const shader = /* glsl */\`
		// kept: \${ a /* gone */ + 1 }
		void main() {}\`;
	const c = a /* one */ - /* two
	lines */ b
	return /* a break here ends the statement
	*/ c

}
`);
  const done=run(from,to);assert.equal(done.status,0,done.stderr);
  assert.equal(readFileSync(to,'utf8'),`/**
 * @license
 * Copyright Someone
 */
export function add( a, b ) {
const url = 'https://example.com/*not a comment*/  two spaces'; const slash = /\\/\\/  \\/*/g;
const shader = \`
		// kept: \${ a + 1 }
		void main() {}\`;
const c = a -
b
return
c
}
`);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('a file that is no script is refused, and nothing is written',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tkd-strip-')),from=join(dir,'a.js'),to=join(dir,'b.js');
 try{writeFileSync(from,'const a = ;');assert.notEqual(run(from,to).status,0);assert.equal(existsSync(to),false);}
 finally{rmSync(dir,{recursive:true,force:true});}
});

test('the library that visitors download has no comments left but its license',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tkd-strip-'));
 try{
  for(const file of ['three.module.js','three.core.js']){
   const source=readFileSync(join(ROOT,'vendor/three',file),'utf8'),to=join(dir,file);
   execFileSync(process.execPath,['--expose-internals',SCRIPT,join(ROOT,'vendor/three',file),to]);
   assert.equal(readFileSync(to,'utf8')===source,true,`${file}: nothing left to take out`);
   assert.match(source,/^\/\*\*\n \* @license\n \* Copyright 2010-2026 Three\.js Authors\n \* SPDX-License-Identifier: MIT\n \*\/\n/,`${file}: the license stays`);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
