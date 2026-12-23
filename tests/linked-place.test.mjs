/* A link to a heading of a page whose list arrives later (js/lib/linked-place.js), in a stand-in window that knows only heights. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {holdLinkedPlace} from '../js/lib/linked-place.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
/** `above` is the height of what stands above the heading; `arrive` adds to it, as a list that has loaded. */
function page({hash='#rules',above=900,y=0,came='navigate',visible=true}={}){
 const on=new Map(),win={scrollY:y,innerHeight:600,location:{hash},performance:{getEntriesByType:()=>[{type:came}]},getComputedStyle:()=>({scrollMarginTop:'84px'}),
  addEventListener:(t,f)=>on.set(t,[...(on.get(t)||[]),f]),removeEventListener:(t,f)=>on.set(t,(on.get(t)||[]).filter(g=>g!==f))};
 let observer=null;win.ResizeObserver=class{constructor(f){observer=f;}observe(){}disconnect(){observer=null;}};
 const heading={getClientRects:()=>visible?[1]:[],getBoundingClientRect:()=>({top:visible?above-win.scrollY:0}),scrollIntoView:()=>{win.scrollY=above-84;}};
 win.document={getElementById:id=>id==='rules'?heading:id==='main'?{}:null,documentElement:{scrollHeight:9000}};
 const fire=t=>{for(const f of [...(on.get(t)||[])])f({type:t});};
 return {win,fire,top:()=>above-win.scrollY,arrive:(more,{show}={})=>{above+=more;if(show)visible=true;observer?.();},scroll:by=>{win.scrollY+=by;fire('scroll');},held:()=>observer!==null};
}
test('the heading stays where the link put it while the page above it grows',()=>{
 const p=page();holdLinkedPlace(p.win);
 p.arrive(0);assert.equal(p.top(),84);p.arrive(3000);assert.equal(p.top(),84);p.fire('scroll');assert.ok(p.held(),'its own scrolling is not the visitor’s');
 p.arrive(200);assert.equal(p.top(),84);
});
test('a browser that keeps the place itself while the page grows is not taken for the visitor',()=>{
 const p=page();holdLinkedPlace(p.win);p.arrive(0);
 const seen=p.win.ResizeObserver;assert.ok(seen);p.win.scrollY+=500;p.arrive(500);p.fire('scroll');assert.ok(p.held());assert.equal(p.top(),84);
});
test('whoever scrolls, taps or presses a key keeps the page as it is',()=>{
 for(const act of ['wheel','touchstart','pointerdown','keydown']){const p=page();holdLinkedPlace(p.win);p.arrive(0);p.fire(act);const y=p.win.scrollY;p.arrive(3000);assert.equal(p.win.scrollY,y,act);}
 const p=page();holdLinkedPlace(p.win);p.arrive(0);p.scroll(-150);const y=p.win.scrollY;p.arrive(3000);assert.equal(p.win.scrollY,y,'a scroll bar, or a screen reader');
 const late=page({y:300});holdLinkedPlace(late.win);assert.equal(late.held(),false,'scrolled before the file arrived');late.arrive(3000);assert.equal(late.win.scrollY,300);
});
test('a heading that is shown later is found then; Back, a reload and an address without a heading move nothing',()=>{
 const p=page({visible:false});holdLinkedPlace(p.win);p.arrive(0);assert.equal(p.win.scrollY,0);p.arrive(100,{show:true});assert.equal(p.top(),84);
 for(const o of [{came:'back_forward'},{came:'reload'},{hash:''},{hash:'#none'},{hash:'#%'}]){const q=page(o);holdLinkedPlace(q.win);assert.equal(q.held(),false,JSON.stringify(o));}
});
test('every page holds the place a link leads to, and the community guidelines have an address of their own',()=>{
 assert.match(read('js/site.js'),/\nif \(window\.location\?\.hash\) import\('\.\/lib\/linked-place\.js'\)\.then\(\(m\) => m\.holdLinkedPlace\(\)\)/);
 assert.match(read('community.html'),/<h2 id="community-guidelines">Community guidelines<\/h2>/);
 const part=JSON.parse(read('data/search-index.json')).pages.find(p=>p.url==='/community.html').parts.find(p=>p.title==='Community guidelines');
 assert.equal(part.at,'community-guidelines');
});
test('a page opened at a heading goes there at once; only a link inside a loaded page glides',()=>{
 const css=read('styles.css');
 assert.deepEqual(css.match(/[^\n{}]*\{[^{}]*scroll-behavior: smooth[^{}]*\}/g),[':where(html.page-loaded) { scroll-behavior: smooth; }']);
 assert.match(read('js/site.js'),/addEventListener\('load', \(\) => document\.documentElement\.classList\.add\('page-loaded'\)\)/);
});
