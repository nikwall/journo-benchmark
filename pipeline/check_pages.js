'use strict';
/* Draws every page of the app without a browser, in German and in English. Fails if a page breaks or stays empty, if a
   German text is missing, or if the two languages do not show the same numbers.
   usage: node pipeline/check_pages.js [us]   (us: the US edition; after build_app_data.py and build_de.py; exit code 1 if something fails) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const app = path.join(__dirname, '..', 'app', process.argv[2] === 'us' ? 'us' : '');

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

function draw(lang) {
  const byId = {};
  const location = { hash: '', search: `?lang=${lang}` };
  const document = Object.assign(Object.create(null), {
    getElementById: id => (byId[id] = byId[id] || element()), querySelectorAll: () => [], querySelector: () => null,
    createElement: element, addEventListener() {}, body: element(), documentElement: element(), activeElement: null,
  });
  const window = { addEventListener() {}, scrollTo() {}, innerWidth: 1240, innerHeight: 900, location, matchMedia: () => ({ matches: false }) };
  const ctx = vm.createContext({ window, document, location, console, URLSearchParams, innerWidth: 1240, innerHeight: 900, matchMedia: window.matchMedia,
    requestAnimationFrame() {}, setTimeout() {}, localStorage: { getItem: () => null, setItem() {} } });
  const scripts = [...fs.readFileSync(path.join(app, 'index.html'), 'utf8').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(app, s), 'utf8'), ctx, { filename: s });
  const JB = window.JB;
  const routes = ['', 'questions', 'outlets', 'journalists', 'beats', 'scan', 'method', 'checks',
    ...JB.questions.map(q => 'q/' + q.id), ...Object.keys(JB.outlets).map(o => 'o/' + o), ...JB.journalists.map(j => 'j/' + j.id),
    ...Object.keys(JB.beats).map(b => 'b/' + b)];
  const pages = {};
  for (const r of routes) {
    location.hash = '#/' + r;
    byId.view.innerHTML = '';
    let why = '';
    try { vm.runInContext('render()', ctx); } catch (e) { why = e.message; }
    const html = String(byId.view.innerHTML), text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    const bad = text.match(/.{0,40}(\bundefined\b|\bNaN\b|\[object |\{\d\}).{0,20}/);
    if (!why && text.length < 150) why = 'almost no text';
    if (!why && bad) why = bad[0];
    if (!why && /Not found|Nicht gefunden/.test(html.slice(0, 60))) why = 'not found';
    /* numbers in table cells and tiles only; prose may word a number differently */
    const cells = [...html.matchAll(/<(td|div) class="([^"]*\b(?:num|val|v)\b[^"]*)"[^>]*>(.*?)<\/\1>/gs)]
      .filter(m => !/c-meta|nowrap/.test(m[2])).map(m => m[3].replace(/<[^>]*>/g, ' ').replace(/(\d)[.,](\d)/g, '$1$2').match(/\d+/g) || ['–']);
    pages[r] = { why, numbers: cells.map(c => c.join(' ')) };
  }
  return { pages, missing: vm.runInContext('[...missing]', ctx) };
}

const de = draw('de'), en = draw('en'), failed = [];
for (const r in de.pages) {
  if (de.pages[r].why) failed.push(`#/${r} (de): ${de.pages[r].why}`);
  if (en.pages[r].why) failed.push(`#/${r} (en): ${en.pages[r].why}`);
  const a = de.pages[r].numbers, b = en.pages[r].numbers, i = a.findIndex((x, k) => x !== b[k]);
  if (a.length !== b.length || i >= 0) failed.push(`#/${r}: German and English show different numbers, first "${a[i]}" and "${b[i]}" (cell ${i} of ${a.length}/${b.length})`);
}
de.missing.forEach(k => failed.push(`no German version: ${k.slice(0, 90)}`));
console.log(`${Object.keys(de.pages).length} pages drawn in two languages, ${failed.length} problems`);
failed.slice(0, 40).forEach(f => console.log('  ' + f));
process.exit(failed.length ? 1 : 0);
