/* What belongs to the pose on the screen, from the page’s own <template id="pose-more"> (scripts/pose-more.mjs): the links to its technique and
   its stance and the word “chamber” in the line below the instruction, everything else under “More about this movement”. */
export function createPoseMore(doc, { onLeave }) {
  const store = doc.getElementById('pose-more'), line = doc.getElementById('pose-words'), box = doc.getElementById('move-details');
  const items = [...((store?.content || store)?.children || [])].map((node) => ({ node, short: node.tagName !== 'DIV', poses: node.getAttribute('data-poses').split(' ').map(Number) }));
  const fill = (place, short, index) => {
    const found = items.filter((item) => item.short === short && item.poses.includes(index + 1)).map(({ node }) => node), held = place.contains(doc.activeElement);
    if (found.length === place.children.length && found.every((node, i) => node === place.children[i])) return found.length > 0;   // the same links: the one with the focus keeps it
    place.replaceChildren(...found);
    if (held) doc.getElementById('player-region').focus({ preventScroll: true });   // the keys of the player go on working
    return found.length > 0;
  };
  /* A link leads to another page. Back from there comes to the pose it stood under, not to the start of the form. In a new tab it leaves nothing. */
  for (const place of [line, box]) place.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (e.target.closest?.('a')?.getAttribute('href').startsWith('/')) onLeave();
  });
  /* While the lesson plays, the part keeps the height it once had: else everything below the player would go up and down with every pose. */
  let height = 0;
  return {
    show(index) {
      fill(line, true, index);
      box.parentNode.classList.toggle('is-empty', !fill(box, false, index));
    },
    hold(playing) {
      const part = box.parentNode;
      height = playing ? Math.max(height, part.offsetHeight || 0) : 0;
      part.style.minHeight = height ? `${height}px` : '';
    },
  };
}
