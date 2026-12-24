/* "Test yourself", "What comes next?" and the practice plan: when this browser keeps a plan with the form, the movements marked "Not sure", or missed, can be written
   into it, and there is a way back to it. The plan's own file and the list of forms are only loaded for somebody who has such a plan. */
import { h } from './dom.js';
import { loadJSON } from './data.js';
import { validateForms } from './validators.js';

const later = (named, them) => (named ? ` ${them === 'it' ? 'It stands' : 'They stand'} at the top of your next practice.` : ` The days left in the plan do not name ${them}, so practice ${them} now.`);

/**
 * @param {string} form the form that is tested
 * @param {{panel?: Element, result: Element, add?: boolean}} places where the way back stands during the test, and the list of marked poses. `add`: only a part of the
 *   form was asked for, so the marks that the plan has stay
 * @returns {(numbers: number[], finished: boolean) => void} tells the numbers of the marked movements, each time they change
 */
export function offerPlan(form, { panel, result, add = false }) {
  let text = null, now = null, draw = () => {};
  try { text = ['tkdflow.practicePlan.v1', 'tkdflow.practicePlan.more.v1'].map((name) => localStorage.getItem(name)).join(); } catch { /* no storage, no plan */ }
  if (!text?.includes(`"${form}"`)) return () => {};
  Promise.all([import('./practice-plan.js'), loadJSON('/data/forms.json', { validate: validateForms }).catch(() => null)]).then(([{ createPlanStore, isOver, localDay, namesMarks, numbersInWords, setMarks }, forms]) => {
    // A plan whose day has come names nothing any more: on a phone with two children it must not take the marks from the one that is running.
    const over = (plan) => (forms ? isOver(plan, localDay(), forms) : Boolean(plan.choice.date) && plan.choice.date <= localDay());
    const store = createPlanStore(), mine = () => store.all().find(({ plan }) => plan.choice.forms[form] && !over(plan)), first = mine();
    if (!first) return;
    const back = () => h('a', { href: `/practice-plan.html?plan=${first.id}` }, 'Back to my practice plan'), status = h('p', { class: 'cp-test-plan', role: 'status' });
    const keep = h('button', { type: 'button', class: 'btn btn-secondary cp-to-plan', on: { click: () => {
      const { plan, id } = mine() || {}, numbers = [...new Set([...now[0], ...((add && plan?.marks?.[form]) || [])])].sort((a, b) => a - b);   // another tab may have changed it since
      const next = plan && setMarks(plan, form, numbers), kept = plan && store.save(next, id), whose = plan?.choice.name ? ` for ${plan.choice.name}` : '';
      status.textContent = !kept ? 'That did not work: the plan could not be changed. Write the numbers down.'
        : numbers.length ? `Kept in your practice plan${whose}: ${numbers.length === 1 ? 'movement' : 'movements'} ${numbersInWords(numbers)}.${forms ? later(namesMarks(next, form, localDay(), forms), numbers.length === 1 ? 'it' : 'them') : ''}`
          : `Your practice plan${whose} has no marked movements of this form any more.`;
    } } });
    panel?.append(h('p', { class: 'cp-test-plan' }, back()));
    (result.querySelector('.cp-result-actions') || result).append(keep);
    result.append(status, h('p', { class: 'cp-test-plan' }, back()));
    draw = ([numbers, finished]) => {
      const old = !add && !numbers.length && finished && Boolean(mine()?.plan.marks?.[form]);   // nothing was marked this time: what the plan has is out of date
      keep.hidden = !numbers.length && !old;
      keep.textContent = old ? 'Take the old marks out of my practice plan' : 'Keep for my practice plan';
    };
    if (now) draw(now);
  }).catch(() => { /* the test works without it */ });
  return (numbers, finished) => {
    const next = [[...new Set(numbers)].sort((a, b) => a - b), finished];
    if (now && String(next) !== String(now)) for (const p of result.querySelectorAll('[role="status"]')) p.textContent = '';   // it spoke of other marks
    now = next; draw(now);
  };
}
