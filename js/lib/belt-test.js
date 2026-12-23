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

/** Address and words of a link in the plan for one form; null for a kind that is not known. */
export function planLink(kind,{id,name}){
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
