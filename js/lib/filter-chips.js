import {h} from './dom.js';
import {icon} from './icons.js';
import {focusTarget} from './focus-keep.js';
/** Explicit, individually removable selections, shared by library and events. When the last one is gone, focus goes to the count beside them,
 *  and the page stays where it is: with the filters unfolded, the search box is far above. It moves only if the header covers the count, which
 *  stands above the labels: that goes by the press, not by the focus, because Safari gives a pressed button none.
 *  Labels that say the same as before are left alone. The events page draws itself anew every minute, and a new copy of the label that has
 *  the focus would pull the page back to it and be read out again. */
export function renderFilterChips(container, selections, onRemove, onClear, count) {
  const shown = [...container.children].map((chip) => [chip.dataset.filterKey, chip.textContent]);
  const same = shown.length === selections.length + 1 && selections.every(({key,label}, i) => shown[i][0] === key && shown[i][1] === label);
  if (same) return;
  const focused = document.activeElement?.dataset?.filterKey, press = (act) => () => { act(); count?.scrollIntoView?.({block:'nearest',behavior:'instant'}); };
  container.hidden = selections.length === 0;
  container.replaceChildren(...selections.map(({key,label}) => h('button', {
    type:'button',class:'filter-chip','data-filter-key':key,'aria-label':`Remove filter: ${label}`,
    on:{click:press(()=>onRemove(key))},
  },label,icon('close'))), ...(selections.length ? [h('button',{
    type:'button',class:'filter-clear','data-filter-key':'clear',on:{click:press(onClear)},
  },'Clear all')] : []));
  if (focused && !container.querySelector(`[data-filter-key="${CSS.escape(focused)}"]`)) {
    const next = container.querySelector('button');
    if (next) next.focus(); else focusTarget(count);
  } else if (focused) container.querySelector(`[data-filter-key="${CSS.escape(focused)}"]`)?.focus();
}
