'use strict';
/* Draws every page of the app without a browser and fails if one breaks or stays empty.
   usage: node pipeline/check_pages.js        (after build_app_data.py; exit code 1 if a page fails) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const app = path.join(__dirname, '..', 'app');

/* an element that accepts everything the app does with it */
function element() {
  const own = { value: '', checked: false, dataset: {}, style: {}, innerHTML: '', textContent: '', open: false };
  const call = () => element();
  return new Proxy(call, {
    get: (t, k) => k in own ? own[k] : k === 'querySelectorAll' ? () => [] : ['querySelector', 'closest', 'getAttribute'].includes(k) ? () => null
      : k === Symbol.toPrimitive ? () => '' : k === 'classList' ? { toggle() {}, add() {}, remove() {}, contains: () => false } : call,
    set: (t, k, v) => { own[k] = v; return true; },
  });
}
const byId = {};
const location = { hash: '', search: process.argv[2] ? `?lang=${process.argv[2]}` : '' };
const document = Object.assign(Object.create(null), {
  getElementById: id => (byId[id] = byId[id] || element()), querySelectorAll: () => [], querySelector: () => null,
  addEventListener() {}, body: element(), documentElement: element(), activeElement: null,
});
const window = { addEventListener() {}, scrollTo() {}, innerWidth: 1240, innerHeight: 900 };
const ctx = vm.createContext({ innerWidth: 1240, innerHeight: 900, window, document, location, console, URLSearchParams, matchMedia: () => ({ matches: false }), requestAnimationFrame() {}, setTimeout() {},
  localStorage: { getItem: () => null, setItem() {} } });
window.matchMedia = ctx.matchMedia; window.location = location;

const scripts = [...fs.readFileSync(path.join(app, 'index.html'), 'utf8').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(app, s), 'utf8'), ctx, { filename: s });

const JB = window.JB, routes = ['', 'questions', 'outlets', 'journalists', 'beats', 'scan', 'method', 'checks',
  ...JB.questions.map(q => 'q/' + q.id), ...Object.keys(JB.outlets).map(o => 'o/' + o), ...JB.journalists.map(j => 'j/' + j.id),
  ...(Array.isArray(JB.beats) ? JB.beats.map(b => b.id || b) : Object.keys(JB.beats)).map(b => 'b/' + b)];
const failed = [];
for (const r of routes) {
  location.hash = '#/' + r;
  byId.view.innerHTML = '';
  let why = '';
  try { vm.runInContext('render()', ctx); } catch (e) { why = e.message; }
  const html = String(byId.view.innerHTML), text = html.replace(/<[^>]*>/g, ' ');
  if (!why && text.replace(/\s+/g, ' ').length < 150) why = 'almost no text';
  if (!why && /\bundefined\b|\bNaN\b|\[object |\{\d\}/.test(text)) why = text.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object |\{\d\}).{0,20}/)[0];
  if (!why && /Not found|Nicht gefunden/.test(html.slice(0, 60))) why = 'not found';
  if (why) failed.push(`#/${r}: ${why}`);
}
console.log(`${routes.length} pages drawn, ${failed.length} failed`);
failed.forEach(f => console.log('  ' + f));
process.exit(failed.length ? 1 : 0);
