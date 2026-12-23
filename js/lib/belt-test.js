/* Belt test plan: the form that was asked for, and where each step of the plan leads. Pure logic, tested in Node. */
import {createChecklistStore} from './tournament-guide.js';

export const STORAGE_KEY='tkdflow.beltTestPlan.v1';
/** The plan without a chosen form keeps its ticks under this name. */
export const ANY='any';

/** The form named in the address (?form=yul-gok), or '' for the plan that fits every form. */
export function formFromSearch(search,ids){
 const asked=(new URLSearchParams(search).get('form')||'').trim().toLowerCase();
 return ids.includes(asked)?asked:'';
}
export const formQuery=id=>id?`?form=${encodeURIComponent(id)}`:'';
/** The address that is printed: on paper there are no links, and a plan printed from a test copy must lead to the site too. */
export const printedAddress=id=>`https://tkdflow.com/belt-test.html${formQuery(id)}`;

/** The Kukkiwon black belt test that always has this form (data/form-draws.json: "always"). Taegeuk 8 is left out: for the 1st poom it is drawn like the others.
    Sipjin is not here: no test always has it. */
export const BLACK_BELT_TEST={koryo:'kukkiwon-2',keumgang:'kukkiwon-3',taebaek:'kukkiwon-4',pyongwon:'kukkiwon-5',jitae:'kukkiwon-6'};

/** Where "Draw a form" opens for one form: the test that has it, else the visitor's own forms, from the first of the style up to this one. With one form there is nothing to draw. */
function drawLink({id,name,org},forms){
 if(BLACK_BELT_TEST[id])return {href:`/form-draw.html?list=${BLACK_BELT_TEST[id]}`,text:`Draw the forms of a test with ${name}`};
 const own=forms.filter(f=>f.org===org).map(f=>f.id),upTo=own.slice(0,own.indexOf(id)+1);
 return upTo.length>1?{href:`/form-draw.html?list=own&forms=${upTo.join('.')}`,text:`Let the page draw one of your forms up to ${name}`}:null;
}

/** Address and words of a link in the plan for one form; null for a kind that is not known. The other forms are only needed for the kind "draw". */
export function planLink(kind,form,forms=[]){
 const {id,name}=form;
 if(kind==='draw')return drawLink(form,forms);
 return {
  lesson:{href:`/${id}.html#player`,text:`${name} lesson`},
  text:{href:`/companions/${id}.html`,text:`${name} as text`},
  meaning:{href:`/${id}.html#about-form`,text:`What ${name} means`},
  // #test opens the text version with the test already on.
  test:{href:`/companions/${id}.html#test`,text:`Test yourself on ${name}`},
  theory:{href:`/theory.html?form=${id}`,text:`Theory questions for ${name}`},
 }[kind]||null;
}

export const createPlanStore=(source,{known,ids})=>createChecklistStore(source,{known,key:STORAGE_KEY,isContext:key=>key===ANY||ids.includes(key)});
