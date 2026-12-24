/* The QR codes of js/lib/qr.js: the worked example of the standard, whole codes compared with those of another encoder, and every
   version read back by the small reader below. The reader is written from the reading side of the standard and shares nothing with
   the encoder, so that a mistake in one does not hide in the other. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {MAX_VERSION,capacity,drawCode,errorCorrection,qrCode,qrPath} from '../js/lib/qr.js';

const known=JSON.parse(readFileSync(new URL('./helpers/qr-codes.json',import.meta.url),'utf8'));
const rows=code=>code.map(row=>row.join(''));
const linkFor=version=>known.start.padEnd(capacity(version),known.fill).slice(0,capacity(version));

/* ---------- a reader ---------- */

// Table 9, level M: groups of [blocks, codewords in each, data codewords in each].
const TABLE_9={1:[[1,26,16]],2:[[1,44,28]],3:[[1,70,44]],4:[[2,50,32]],5:[[2,67,43]],6:[[4,43,27]],7:[[4,49,31]],8:[[2,60,38],[2,61,39]],9:[[3,58,36],[2,59,37]],10:[[4,69,43],[1,70,44]],
 11:[[1,80,50],[4,81,51]],12:[[6,58,36],[2,59,37]],13:[[8,59,37],[1,60,38]],14:[[4,64,40],[5,65,41]],15:[[5,65,41],[5,66,42]],16:[[7,73,45],[3,74,46]],17:[[10,74,46],[1,75,47]],18:[[9,69,43],[4,70,44]],19:[[3,70,44],[11,71,45]],20:[[3,67,41],[13,68,42]]};
const TABLE_E1={2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50],11:[6,30,54],12:[6,32,58],13:[6,34,62],14:[6,26,46,66],15:[6,26,48,70],16:[6,26,50,74],17:[6,30,54,78],18:[6,30,56,82],19:[6,30,58,86],20:[6,34,62,90]};
const TABLE_10=[(i,j)=>(i+j)%2===0,i=>i%2===0,(i,j)=>j%3===0,(i,j)=>(i+j)%3===0,(i,j)=>((i>>1)+Math.floor(j/3))%2===0,(i,j)=>(i*j)%2+(i*j)%3===0,(i,j)=>((i*j)%2+(i*j)%3)%2===0,(i,j)=>((i+j)%2+(i*j)%3)%2===0];
const mul=(a,b)=>{let r=0;for(;b;b>>=1){if(b&1)r^=a;a<<=1;if(a&256)a^=285;}return r;};
/** All values of the block polynomial at the roots are 0 if nothing in it is wrong. */
const intact=(block,ec)=>{let x=1;for(let i=0;i<ec;i++){if(block.reduce((sum,w)=>mul(sum,x)^w,0)!==0)return false;x=mul(x,2);}return true;};
function read(code){
 const size=code.length,version=(size-17)/4,at=(r,c)=>code[r][c];
 const formatA=[[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]].map(([r,c])=>at(r,c)).join('');
 const formatB=[...Array(7).keys()].map(i=>at(size-1-i,8)).join('')+[...Array(8).keys()].map(i=>at(8,size-8+i)).join('');
 assert.equal(formatA,formatB,'both copies of the format');assert.equal(at(size-8,8),1,'the module that is always dark');
 const format=parseInt(formatA,2)^0b101010000010010;assert.equal(format>>13,0,'level M');
 const mask=TABLE_10[(format>>10)&7],centers=TABLE_E1[version]||[];
 const fixed=(r,c)=>(r<9&&c<9)||(r<9&&c>=size-8)||(r>=size-8&&c<9)||r===6||c===6||(version>=7&&((r<6&&c>=size-11)||(c<6&&r>=size-11)))
  ||centers.some(y=>centers.some(x=>Math.abs(r-y)<3&&Math.abs(c-x)<3&&!((y===6&&x===6)||(y===6&&x===centers.at(-1))||(x===6&&y===centers.at(-1)))));
 let bits='',up=true;
 for(const right of [...Array((size-1)/2).keys()].map(i=>size-1-2*i).map(c=>c<=6?c-1:c)){for(let i=0;i<size;i++)for(const c of [right,right-1]){const r=up?size-1-i:i;if(!fixed(r,c))bits+=at(r,c)^(mask(r,c)?1:0);}up=!up;}
 const words=bits.match(/.{8}/g).map(b=>parseInt(b,2)),blocks=TABLE_9[version].flatMap(([n,all,data])=>Array.from({length:n},()=>({data,ec:all-data,words:[]})));
 let w=0;const most=Math.max(...blocks.map(b=>b.data));
 for(let i=0;i<most;i++)for(const b of blocks)if(i<b.data)b.words.push(words[w++]);
 for(let i=0;i<blocks[0].ec;i++)for(const b of blocks)b.words.push(words[w++]);
 assert.equal(w,words.length,'every codeword of the version is used');
 for(const b of blocks)assert.ok(intact(b.words,b.ec),'no error in a block');
 const data=blocks.flatMap(b=>b.words.slice(0,b.data)).map(x=>x.toString(2).padStart(8,'0')).join('');
 assert.equal(data.slice(0,4),'0100','byte mode');
 const head=version<10?12:20,length=parseInt(data.slice(4,head),2);
 return {version,text:new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from({length},(_,i)=>parseInt(data.slice(head+8*i,head+8*i+8),2)))};
}

/* ---------- tests ---------- */

const ANNEX_I=[0x10,0x20,0x0c,0x56,0x61,0x80,0xec,0x11,0xec,0x11,0xec,0x11,0xec,0x11,0xec,0x11];
test('error correction and format are those of the worked example in the standard (annex I)',()=>{
 assert.deepEqual(errorCorrection(ANNEX_I,10),[0b10100101,0b00100100,0b11010100,0b11000001,0b11101101,0b00110110,0b11000111,0b10000111,0b00101100,0b01010101]);
 const code=drawCode(1,ANNEX_I,0b010),format=[0,1,2,3,4,5,7,8].map(c=>code[8][c]).join('')+[7,5,4,3,2,1,0].map(r=>code[r][8]).join('');
 assert.equal(format,'101111001111100');
 assert.equal([0,1,2,3,4,5,7,8].map(c=>drawCode(1,ANNEX_I,0b101)[8][c]).join(''),'10000001','the example of 6.9.1');
 assert.deepEqual(rows(drawCode(1,ANNEX_I,known.annexI.mask)),known.annexI.rows,'the whole code, as another encoder draws it');
});

test('whole codes of every version are the same as those of another encoder',()=>{
 assert.equal(known.links.length,MAX_VERSION);
 for(const {version,mask,sha256,rows:whole} of known.links){
  const mine=rows(qrCode(linkFor(version),{mask}));
  assert.equal(mine.length,17+4*version);
  if(whole)assert.deepEqual(mine,whole,`version ${version}`);
  assert.equal(createHash('sha256').update(mine.join('\n')).digest('hex'),sha256,`version ${version}`);
 }
});

test('from version 7 on, the version stands in the code twice, as in table D.1',()=>{
 const TABLE_D1=[0x07c94,0x085bc,0x09a99,0x0a4d3,0x0bbf6,0x0c762,0x0d847,0x0e60d,0x0f928,0x10b78,0x1145d,0x12a17,0x13532,0x149a6];
 TABLE_D1.forEach((bits,i)=>{
  const code=qrCode(linkFor(7+i)),n=code.length;let top=0,side=0;
  for(let b=17;b>=0;b--){top=top*2+code[Math.floor(b/3)][n-11+b%3];side=side*2+code[n-11+b%3][Math.floor(b/3)];}
  assert.equal(top,bits);assert.equal(side,bits);
 });
});

test('every length reads back, at the edges of each version and in Korean, and the smallest version is taken',()=>{
 for(let v=1;v<=MAX_VERSION;v++)for(const size of [capacity(v)-1,capacity(v)]){const text=linkFor(v).slice(0,size);assert.deepEqual(read(qrCode(text)),{version:v,text});}
 for(let v=1;v<MAX_VERSION;v++)assert.equal(read(qrCode('x'.repeat(capacity(v)+1))).version,v+1);
 for(const text of ['','a','태권도 품새 😀 ← نموذج'])assert.equal(read(qrCode(text)).text,text);
 for(let mask=0;mask<8;mask++)assert.equal(read(qrCode(linkFor(8),{mask})).text,linkFor(8),`mask ${mask}`);
 assert.equal(qrCode('x'.repeat(capacity(MAX_VERSION)+1)),null,'too fine for a camera: no code');
});

test('the picture has the empty edge of four squares, and its path covers exactly the dark squares',()=>{
 const code=qrCode(linkFor(5)),{size,path}=qrPath(code),drawn=code.map(row=>row.map(()=>0));
 assert.equal(size,code.length+8);assert.match(path,/^(M\d+ \d+h\d+v1h-\d+z)+$/);
 for(const [,x,y,w,back] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)){assert.equal(w,back);for(let i=0;i<+w;i++)drawn[y-4][x-4+i]+=1;}
 assert.deepEqual(drawn,code);
});

test('the code on the printed sheets of each form is the address of its lesson, and only paper shows it',()=>{
 const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),forms=JSON.parse(file('data/forms.json')).filter(f=>f.lessonUrl),css=file('css/companion.css');
 for(const f of forms){
  // The squares are read out of the drawing itself; it leaves out the empty edge above and at the right, where the margin of the paper is.
  const svg=file(`assets/qr/${f.id}.svg`),side=Number(svg.match(/viewBox="0 4 (\d+) \1"/)[1]),size=side-4,code=Array.from({length:size},()=>Array(size).fill(0));
  for(const [,x,y,wide] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g))for(let i=0;i<Number(wide);i++)code[y-4][Number(x)-4+i]=1;
  assert.equal(read(code).text,`https://tkdflow.com/${f.lessonUrl}`,f.id);
  const page=file(`companions/${f.id}.html`);assert.equal(page.split(`<img class="cp-code" src="/assets/qr/${f.id}.svg"`).length,2,f.id);
 }
 const at=css.indexOf('\n@media print');assert.match(css.slice(0,at),/\.cp-code[^{}]*\{ display: none; \}/);assert.match(css.slice(at),/\.cp-main:not\(\.is-test\) > \.cp-code \{ display: block;/,'not on the sheet to fill in');
});
