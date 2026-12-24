/* Belt test plan: the form that was asked for, and where each step of the plan leads. The same plan serves a tournament (?for=tournament).
   Pure logic, tested in Node. */
import {createChecklistStore} from './tournament-guide.js';

export const STORAGE_KEY='tkdflow.beltTestPlan.v1';
/** The plan without a chosen form keeps its ticks under this name. */
export const ANY='any';

/** The form named in the address (?form=yul-gok), or '' for the plan that fits every form. */
export function formFromSearch(search,ids){
 const asked=(new URLSearchParams(search).get('form')||'').trim().toLowerCase();
 return ids.includes(asked)?asked:'';
}
/** True for the plan before a tournament, which has its own steps for the ring and none for the other parts of a belt test. */
export const forTournament=search=>new URLSearchParams(search).get('for')==='tournament';
/** The style asked for without a form (?org=ata), or ''. Only ATA: it is the one organization of the tournament guide whose forms are one style here. */
export const styleFromSearch=search=>new URLSearchParams(search).get('org')==='ata'?'ata':'';
/** A form says its style itself, so the address names one of the two. */
export function formQuery(id,tournament=false,style=''){
 const asked=[tournament?'for=tournament':'',id?`form=${encodeURIComponent(id)}`:style==='ata'?'org=ata':''].filter(Boolean).join('&');
 return asked?`?${asked}`:'';
}
/** The address that is printed: on paper there are no links, and a plan printed from a test copy must lead to the site too. */
export const printedAddress=(id,tournament,style)=>`https://tkdflow.com/belt-test.html${formQuery(id,tournament,style)}`;

/** The Kukkiwon black belt test that always has this form (data/form-draws.json: "always"). Taegeuk 8 is left out: for the 1st poom it is drawn like the others.
    Sipjin is not here: no test always has it. */
export const BLACK_BELT_TEST={koryo:'kukkiwon-2',keumgang:'kukkiwon-3',taebaek:'kukkiwon-4',pyongwon:'kukkiwon-5',jitae:'kukkiwon-6'};

/** Where "Draw a form" opens for one form: the test that has it, else the visitor's own forms, from the first of the style up to this one. With one form there is nothing to draw. */
/** For a belt test the draw of that test; for a tournament the visitor's own forms, because each event draws from its own list. */
function drawLink({id,name,org},forms,tournament){
 if(!tournament&&BLACK_BELT_TEST[id])return {href:`/form-draw.html?list=${BLACK_BELT_TEST[id]}`,text:`Draw the forms of a test with ${name}`};
 const own=forms.filter(f=>f.org===org).map(f=>f.id),upTo=own.slice(0,own.indexOf(id)+1);
 return upTo.length>1?{href:`/form-draw.html?list=own&forms=${upTo.join('.')}`,text:`Let the page draw one of your forms up to ${name}`}:null;
}

const AT_TOURNAMENT='tournament:';
/** The name under which a plan keeps its checkmarks: a form can have one plan for a belt test and one for a tournament. */
export const planKey=(id,tournament)=>(tournament?AT_TOURNAMENT:'')+(id||ANY);
/** The plan that a name stands for: {id, tournament}. */
export function planOf(key){
 const tournament=key.startsWith(AT_TOURNAMENT),id=tournament?key.slice(AT_TOURNAMENT.length):key;
 return {id:id===ANY?'':id,tournament};
}

/** Address and words of a link in the plan for one form, or for a style without a form ({org}); null for a kind that is not known or needs a form.
    The other forms are only needed for the kind "draw". */
export function planLink(kind,form,forms=[],tournament=false){
 const {id,name,org}=form;
 // Of the three styles only ATA is also one organization of the tournament guide.
 const guide=`/first-tournament.html${org==='ata'?'?org=ata':''}`;
 const general={
  guide:{href:guide,text:'first tournament guide'},
  ring:{href:`${guide}#ft-ring${org==='itf'?'-itf':''}`,text:'What you do in the ring'},
  // The days until a tournament or a test, for several forms.
  weeks:{href:`/practice-plan.html${[tournament&&'for=tournament',id&&`new=${id}`].filter(Boolean).map((part,i)=>(i?'&':'?')+part).join('')}`,text:id?`Practice plan with ${name}`:'Make a practice plan'},
 }[kind];
 if(general||!id)return general||null;
 if(kind==='draw')return drawLink(form,forms,tournament);
 return {
  lesson:{href:`/${id}.html#player`,text:`${name} lesson`},
  parts:{href:`/${id}.html#learn-days`,text:`${name} part by part`},
  text:{href:`/companions/${id}.html`,text:`${name} as text`},
  meaning:{href:`/${id}.html#about-form`,text:`What ${name} means`},
  // #test opens the text version with the test already on.
  test:{href:`/companions/${id}.html#test`,text:`Test yourself on ${name}`},
  theory:{href:`/theory.html?form=${id}`,text:`Theory questions for ${name}`},
 }[kind]||null;
}

export const createPlanStore=(source,{known,ids})=>createChecklistStore(source,{known,key:STORAGE_KEY,isContext:key=>['',...ids].some(id=>key===planKey(id)||key===planKey(id,true))});
