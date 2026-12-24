/* The menu of the header on phones (js/site.js, styles.css): the real header on a small stand-in for the browser's document. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './helpers/mini-dom.mjs';
import { parseInto } from './helpers/mini-html.mjs';
import { GUEST_KEY } from '../js/lib/learning-model.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

async function header(t, page = '/words.html') {
  const env = installDom({ url: `https://tkdflow.com${page}` }), html = read(page.slice(1)); t.after(() => env.restore());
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

test('“My learning” stands in the folded menu for somebody who has begun or saved a form, and for nobody else', async (t) => {
  const { env, nav, menu } = await header(t), mine = () => menu.querySelectorAll('.nav-mine'), again = () => { nav.setOpen(false); nav.setOpen(true); };
  const names = () => menu.querySelectorAll('a').map((a) => a.textContent.trim().split(' Games')[0]);
  again(); assert.equal(mine().length, 0, 'a new visitor');
  localStorage.setItem(GUEST_KEY, 'not JSON'); again(); assert.equal(mine().length, 0);
  localStorage.setItem(GUEST_KEY, JSON.stringify({ version: 1, records: [] })); again(); assert.equal(mine().length, 0, 'everything taken away again');
  localStorage.setItem(GUEST_KEY, JSON.stringify({ version: 1, records: [{ form_id: 'koryo', saved: true }] })); again(); again();
  assert.equal(mine().length, 1); assert.equal(mine()[0].querySelector('a').getAttribute('href'), '/learning.html');
  assert.deepEqual(names().slice(2, 5), ['Practice', 'My learning', 'Community']);
  localStorage.removeItem(GUEST_KEY); again(); assert.equal(mine().length, 0);
});

test('on the page “My learning” only its own entry is the page itself; Practice is the part of the site', async (t) => {
  const { nav, menu } = await header(t, '/learning.html'), current = () => menu.querySelectorAll('a').filter((a) => a.getAttribute('aria-current')).map((a) => `${a.textContent.trim().split(' Games')[0]}: ${a.getAttribute('aria-current')}`);
  assert.deepEqual(current(), ['Practice: page'], 'without the entry');
  localStorage.setItem(GUEST_KEY, JSON.stringify({ version: 1, records: [{ form_id: 'koryo', saved: true }] })); nav.setOpen(true);
  assert.deepEqual(current(), ['Practice: true', 'My learning: page']);
});

test('in a wide header there is no room for “My learning”: only the folded menu shows it', () => {
  const css = read('styles.css').replace(/\/\*[^]*?\*\//g, ''), older = inside(css, '@supports not (container-type: inline-size)');
  assert.equal(last(css.slice(css.indexOf('\n.navbar {'), css.indexOf('@container')), '.nav-mine', 'display'), 'none');
  assert.equal(last(inside(css, '@container header (max-width: 59.75em)'), '.nav-mine', 'display'), 'block');
  assert.equal(last(inside(`\n${older}`, '  @media (max-width: 59.75em)'), '.nav-mine', 'display'), 'block');
});

test('the names in the header stay on one line; in the menu of a phone long ones may take two', () => {
  const css = read('styles.css').replace(/\/\*[^]*?\*\//g, '');
  assert.match(css, /\.nav-links a:not\(\.btn\) \{\s*display: block; white-space: nowrap;/);
  assert.equal(css.match(/\.nav-links a:not\(\.btn\) \{ padding: 12px 14px; font-size: 1rem; white-space: normal; \}/g)?.length, 2, 'with and without container queries');
});

/** What a rule for exactly this selector sets, among the rules in `css`; the last one wins, as in a browser. */
const last = (css, selector, property) => [...css.matchAll(/(?:^|[}\n])\s*([^{}@]+?)\s*\{([^{}]*)\}/g)].filter((m) => m[1] === selector)
  .map((m) => new RegExp(`(?:^|[;\\s])${property}: ([^;]+);`).exec(m[2])?.[1]).filter(Boolean).at(-1);
/** The rules inside `head { … }`, whose closing brace stands at the depth of its first line. */
const inside = (css, head) => { const at = css.indexOf(`\n${head} {`), indent = /^ */.exec(head)[0]; assert.ok(at >= 0, head); return css.slice(at + head.length + 3, css.indexOf(`\n${indent}}`, at)); };

test('“Home” and the words beside “Practice” are in the folded menu only, with and without container queries; very large letters leave the words out', () => {
  const css = read('styles.css').replace(/\/\*[^]*?\*\//g, ''), home = '.nav-links > li:first-child';
  assert.match(read('layout/header.html'), /<ul class="nav-links" id="site-nav">\s*<li><a href="\/" data-nav="home">Home<\/a>/, 'the first entry is Home');
  const always = css.slice(css.indexOf('\n.navbar {'), css.indexOf('@container')), older = inside(css, '@supports not (container-type: inline-size)');
  assert.equal(last(always, home, 'display'), 'none', 'a wide header has no room for it');
  assert.equal(last(always, '.nav-note', 'display'), 'none');
  const kinds = [[css, (width) => `@container header (${width})`], [`\n${older}`, (width) => `  @media (${width})`]];
  for (const [sheet, head] of kinds) {
    const folded = inside(sheet, head('max-width: 59.75em')), large = inside(sheet, head('max-width: 16em'));
    assert.equal(last(folded, home, 'display'), 'block', head('max-width: 59.75em'));
    assert.equal(last(folded, '.nav-note', 'display'), 'inline');
    // 16em: a phone of 390 px from letters of 25 px on, one of 320 px from 20 px on.
    assert.equal(last(large, '.nav-note', 'display'), 'none', head('max-width: 16em'));
    assert.ok(sheet.indexOf(head('max-width: 16em')) > sheet.indexOf(head('max-width: 59.75em')), 'after the rules it changes');
    assert.equal(last(large, home, 'display'), undefined, 'Home stays');
  }
});
