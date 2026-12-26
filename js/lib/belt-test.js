/* Belt test plan: the form that was asked for, and where each step of the plan leads. The same plan serves a tournament (?for=tournament).
   Pure logic, tested in Node. */
import {createChecklistStore} from './tournament-guide.js';
import {STORAGE_KEY as PLAN_KEY,MORE_KEY,aimOf,readPlans,localDay} from './practice-plan.js';
import {GUEST_KEY} from './learning-model.js';
import {startsEarly} from './belt-choice.js';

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
/** The name under which a plan keeps its checkmarks: a form can have one plan for a belt test and one for a tournament. A belt whose form has no lesson here has a
    plan too, under the name of the belt: two children with two such belts have two lists. */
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
  mistakes:{href:`/${id}.html#judged`,text:`Mistakes to look for in ${name}`},
  test:{href:`/companions/${id}.html#test`,text:`Test yourself on ${name}`},
  theory:{href:`/theory.html?form=${id}`,text:`Theory questions for ${name}`},
 }[kind]||null;
}

/** The forms that this browser knows already, for the question “Which form will you show?”: those of the practice plan that was open last, else the
    lesson that was started last. The hardest form of a plan comes first, because it is most often the new one. At most three, or it is a second list.
    plan, more, lessons: what the storage holds under the three names; tournament: a plan for the same occasion goes before the others.
    @returns {{from:string, forms:string[]}|null} */
export function ownForms({plan=null,more=null,lessons=null},ids,tournament=false,today=localDay()){
 const open=readPlans(plan,more).map(p=>p.plan.choice).filter(c=>(c.aim==='none'||c.date>=today)&&ids.some(id=>Object.hasOwn(c.forms,id)));
 const choice=open.find(c=>aimOf(c)===(tournament?'tournament':'test'))||open[0];
 if(choice)return {from:choice.name?`From your practice plan “${choice.name}”:`:'From your practice plan:',forms:ids.filter(id=>Object.hasOwn(choice.forms,id)).reverse().slice(0,3)};
 try{
  const last=JSON.parse(lessons).records.filter(r=>ids.includes(r.form_id)&&Number.isInteger(r.last_pose)&&!r.practised)
   .sort((a,b)=>String(b.studied_at||'').localeCompare(String(a.studied_at||'')))[0];
  return last?{from:'From the lesson that you started:',forms:[last.form_id]}:null;
 }catch{return null;}
}
/** What stands in this browser for ownForms(). With an account, the places in the lessons are kept there, and what is here can be somebody else’s (js/home-early.js). */
export function readOwn(source=()=>globalThis.localStorage){
 try{
  const box=source(),signedIn=Object.keys(box).some(key=>/^sb-.+-auth-token$/.test(key));
  return {plan:box.getItem(PLAN_KEY),more:box.getItem(MORE_KEY),lessons:signedIn?null:box.getItem(GUEST_KEY)};
 }catch{return {};}
}

/** What stands under the list of belts for the one that is chosen. Schools differ, so it never says that this is the form of the test.
    name: the name of a form by its id; kept: whether the browser remembers the belt; open: whether the list below is for a form, chosen by hand. */
export function beltNote({id,forms,later,form},name,kept=true,open=false){
 const about=form?form===forms[0]?`${startsEarly({id})?`Some schools already start ${name(form)} with this belt.`:`${name(form)} is usually learned with this belt.`} If your school uses another form, choose it above.`:`You chose ${name(form)} for this belt.`
  :later.length?`${later.join(', ')}: no lesson here yet.${open?'':' Learn the moves in class. This list has the other steps.'}`:'There is no form in the list for this belt yet.';
 return `${about} ${kept?'Only this browser remembers your belt.':'This browser does not let us remember your belt.'}`;
}
/** What the list begins with when the address names no form, for somebody who has told the belt (js/lib/my-belt.js): the form of the practice plan, else that of the
    belt. A checklist for another form that was used before is one press away (“You have checkmarks for …”): after a test it is the one of the old belt.
    Without a belt nothing is chosen for the visitor.
    kept: what readOwn() gives. @returns {{id:string, text:string}|null} an empty id if the belt has no lesson here; text: why, unless it is for the belt */
export function firstForm({belt,kept={}},ids,tournament=false,today=localDay()){
 if(!belt)return null;
 const planned=ownForms({...kept,lessons:null},ids,tournament,today)?.forms[0];
 if(planned)return {id:planned,text:'This form is in your practice plan.'};
 return {id:ids.includes(belt.form)?belt.form:'',text:''};
}

export const createPlanStore=(source,{known,ids})=>createChecklistStore(source,{known,key:STORAGE_KEY,isContext:key=>['',...ids].some(id=>key===planKey(id)||key===planKey(id,true))});
