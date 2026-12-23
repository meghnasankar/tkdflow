/* The menu of the header on phones (js/site.js, styles.css): the real header on a small stand-in for the browser's document. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

async function header(t) {
  const env = installDom({ url: 'https://tkdflow.com/words.html' }), html = read('words.html'); t.after(() => env.restore());
  for (const [from, to] of [['<header class="navbar"', '<!-- /layout:header -->'], ['<main', '</main>']]) { const at = html.indexOf(from); assert.ok(at > 0, from); parseInto(env.doc, env.doc.body, html.slice(at, html.indexOf(to, at) + (to === '</main>' ? 7 : 0))); }
  const toggle = env.doc.querySelector('.nav-toggle'), menu = env.doc.getElementById('site-nav');
  const nav = (await import('../js/site.js')).initNav(env.doc), links = menu.querySelectorAll('a');   // the script has made the account's links new
  const leave = (from, to) => from.dispatchEvent(env.event('focusout', { bubbles: true, relatedTarget: to }));
  return { env, nav, toggle, menu, links, leave, open: () => toggle.getAttribute('aria-expanded') === 'true' };
}

test('the menu closes when the focus goes on to the page, stays while it moves inside the header, and does not mind another window', async (t) => {
  const { env, nav, toggle, menu, links, leave, open } = await header(t), outside = env.doc.querySelector('main').querySelector('a');
  nav.setOpen(true); assert.ok(open());
  leave(toggle, links[0]); assert.ok(open()); leave(links[0], links[1]); assert.ok(open()); leave(links[1], null); assert.ok(open(), 'only the window was left');
  leave(links.at(-1), outside); assert.ok(!open()); assert.ok(!menu.classList.contains('open')); assert.match(toggle.textContent, /Open menu/);
});

test('the names in the header stay on one line; in the menu of a phone long ones may take two', () => {
  const css = read('styles.css').replace(/\/\*[^]*?\*\//g, '');
  assert.match(css, /\.nav-links a:not\(\.btn\) \{\s*display: block; white-space: nowrap;/);
  assert.equal(css.match(/\.nav-links a:not\(\.btn\) \{ padding: 12px 14px; font-size: 1rem; white-space: normal; \}/g)?.length, 2, 'with and without container queries');
});
