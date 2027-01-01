'use strict';
/* JournalMark: static single-page app over window.JB (data.js). */
const JB = window.JB;

/* ---------- language: German unless the reader asks for English ---------- */
/* Texts are written in English in this file and marked with $t; de.js holds the German interface, data_de.js the German
   versions of questions and readings. Whatever has no German version yet appears in English. */
const DE = window.JB_DE || {}, DD = window.JB_DD || {}, LANG_KEY = 'jm_lang';
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
let LANG = 'de';
try { LANG = localStorage.getItem(LANG_KEY) || 'de'; } catch (e) { /* storage off */ }
LANG = new URLSearchParams(location.search).get('lang') || LANG;   // ?lang=en opens the English edition
if (LANG !== 'en') LANG = 'de';
const missing = new Set();   // texts without a German version, for the check
function $t(s, ...a) {
  const key = Array.isArray(s) ? s.reduce((r, x, i) => r + (i ? `{${i - 1}}` : '') + x, '') : s;
  let v = key;
  if (LANG === 'de') { if (has(DE, key)) v = DE[key]; else missing.add(key); }
  return typeof v === 'function' ? v(...a) : a.length ? v.replace(/\{(\d+)\}/g, (m, i) => (i in a ? a[i] : m)) : v;
}
const fx = (x, d) => { const r = Number(x).toFixed(d); return LANG === 'de' ? r.replace('.', ',') : r; };
const big = n => n.toLocaleString(LANG === 'de' ? 'de-DE' : 'en-US');
const GERMAN = new Set(Object.values(DD));
/* every text in the data that has a German version, with its place, so the switch works both ways */
const dataTexts = [];
(function walk(o) {
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'string') { if (has(DD, v)) dataTexts.push([o, k, v, DD[v]]); } else if (v && typeof v === 'object') walk(v);
  }
})(JB);
function applyLang() {
  dataTexts.forEach(([o, k, en, de]) => { o[k] = LANG === 'de' ? de : en; });
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = $t(el.dataset.t); });
  const b = document.getElementById('lang');
  b.innerHTML = LANG === 'de' ? '<span class="wide">English</span><span class="nar" aria-hidden="true">EN</span>' : '<span class="wide">Deutsch</span><span class="nar" aria-hidden="true">DE</span>';
  b.setAttribute('aria-label', LANG === 'de' ? 'English' : 'Deutsch');
  b.lang = LANG === 'de' ? 'en' : 'de';
  document.getElementById('nav').setAttribute('aria-label', $t('Sections'));
  document.getElementById('editions').setAttribute('aria-label', $t('Edition'));
}
applyLang();
document.getElementById('lang').onclick = () => {
  LANG = LANG === 'de' ? 'en' : 'de';
  try { localStorage.setItem(LANG_KEY, LANG); } catch (e) { /* storage off */ }
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);   // the choice counts, not the link
  applyLang(); render();
};
/* ---------- edition: Germany or the United States; same rules, same code, never one ranking ---------- */
const US = JB.edition === 'us';
document.body.classList.toggle('us', US);
const REGIONS = US ? { national: 'National', boston: 'Boston region', missouri: 'Missouri' } : {};
const OUT = JB.outlets, BEATS = JB.beats, CB = JB.codebook;
const OIDS = Object.keys(OUT).sort((a, b) => OUT[a].slot - OUT[b].slot);
const QS = JB.questions;
const Q = Object.fromEntries(QS.map(q => [q.id, q]));
const A = Object.fromEntries(JB.articles.map(a => [a.id, a]));
const J = Object.fromEntries(JB.journalists.map(j => [j.id, j]));
const F = JB.forecasts;
const RULE = Object.fromEntries(CB.rules.map(r => [r.code, r]));
const ADJ = Object.fromEntries(CB.adjustments.map(a => [a.code, a]));
const SCALES = CB.scales;
const fByQ = {};
F.forEach(f => (fByQ[f.q] = fByQ[f.q] || []).push(f));
const view = document.getElementById('view');

/* ---------- helpers ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const pct = p => (p == null ? '—' : Math.round(p * 100) + '\u00a0%');   // no line break before the sign
const MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], de: ['Jan.', 'Feb.', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'] };
function fmtD(s, withTime = true) {
  if (!s) return '—';
  const [d, t] = s.split('T');
  const [y, m, dd] = d.split('-');
  return `${+dd}${LANG === 'de' ? '.' : ''} ${MON[LANG][+m - 1]}${y !== '2026' ? ' ' + y : ''}${withTime && t ? ' ' + t.slice(0, 5) : ''}`;
}
const minus = s => String(s).replace(/-/g, '−');
const signed = x => (x == null ? '—' : (x > 0.5 ? '+' : x < -0.5 ? '−' : '±') + Math.abs(x).toFixed(0));
const scoreTxt = x => (x == null ? '—' : (x < -0.5 ? '−' : '') + Math.abs(x).toFixed(0));
const lvTxt = l => (l > 0 ? '+' + l : l < 0 ? '−' + -l : '0');
const byline = f => {
  if (f.journalists.length) return f.journalists.map(j => J[j].name).join(', ');
  if (US) return A[f.article].agency ? $t('Agency copy') : $t('Desk');
  const au = (A[f.article].authors || []).join(' ');
  return /\b(dpa|AFP|Reuters|epd|KNA|sid|rtr)\b/i.test(au) ? $t('Agency copy') : $t('Desk');
};
const bylineLinks = f => f.journalists.length
  ? f.journalists.map(j => `<a href="#/j/${j}">${esc(J[j].name)}</a>`).join(', ')
  : `<span class="muted">${byline(f)}</span>`;
const accessChip = (a, used) => {
  const m = { free: $t('free'), paid: used ? $t('paywalled: teaser used') : $t('paywalled'), teaser: $t('teaser only'), unknown: $t('access not flagged') };
  return `<span class="chip ${a.access === 'paid' ? 'paid' : ''}">${m[a.access] || a.access}</span>`;
};

/* ---------- outlet identity: the outlets' own logos ---------- */
const initials = o => esc(OUT[o].short.replace(/^The /, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2));   // until an outlet's logo is there
const logo = (o, cls = '') => OUT[o].logo ? `<img class="logo ${cls}" src="${esc(OUT[o].logo)}" alt="" width="16" height="16" loading="lazy">` : `<span class="logo mono ${cls}" aria-hidden="true">${initials(o)}</span>`;
const READ = OIDS.filter(o => !OUT[o].paused);   // an outlet whose site says no to the reader is marked `paused` with the reason
const LOGOS = OIDS.some(o => OUT[o].logo);   // an edition without logos shows initials, and its captions say so
const outletLink = o => `<a href="#/o/${o}" class="nowrap olink">${logo(o)}${esc(OUT[o].short)}</a>`;
const legend = os => `<div class="legend">${os.map(o => `<span>${logo(o)}${esc(OUT[o].short)}</span>`).join('')}<span><svg width="14" height="16" aria-hidden="true"><line x1="7" y1="1" x2="7" y2="15" class="cons"/></svg>${$t`Consensus (mean of outlets)`}</span></div>`;

/* ---------- codebook: readings -> probabilities ---------- */
const state = { region: '', beat: '', mode: 'abs', period: '', from: '', to: '', scale: 'standard', strict: false, coder: 'first', qStatus: 'open', qBeat: '', qOutlet: '', scanOutlet: '', scanAccess: '', scanOnly: false, scanText: '' };
/* A variant v = scale × strict × coder. The second coder is blind to outlet and byline; 'NONE' (no statement found) has no level. */
const SECOND = JB.second;
const T11 = JB.test11;
const LIVE = JB.live;
const liveNote = () => LIVE && LIVE.runs.length ? US ? ` ${$t`The feeds have been read since ${fmtD(LIVE.runs[0].date)} (${LIVE.runs.length} run${LIVE.runs.length > 1 ? 's' : ''}, last ${esc(LIVE.runs[LIVE.runs.length - 1].finished || LIVE.runs[LIVE.runs.length - 1].date)}; ${LIVE.n_readings} reading${LIVE.n_readings === 1 ? '' : 's'}).`}` : ` ${$t`Since 13 Dec 2026 a daily run reads the outlets' RSS feeds, codes new readings under codebook 1.1 and records outcomes (${LIVE.runs.length} run${LIVE.runs.length > 1 ? 's' : ''}, last ${esc(LIVE.runs[LIVE.runs.length - 1].finished || LIVE.runs[LIVE.runs.length - 1].date)}; ${LIVE.n_readings} new reading${LIVE.n_readings === 1 ? '' : 's'}${LIVE.n_withdrawn ? `${$t`, ${LIVE.n_withdrawn} more withdrawn on review`}` : ''}).`}` : '';

/* ---------- period: which articles are rated ---------- */
const TODAY = JB.generated.slice(0, 10), dayOf = f => f.date.slice(0, 10);
const DAY1 = F.map(dayOf).sort()[0] || TODAY;
const daysAgo = n => new Date(Date.parse(TODAY) - n * 864e5).toISOString().slice(0, 10);
/* Days from which the reading and the set of outlets stayed the same: the first daily run, then each day outlets joined. */
const JOINED = OIDS.map(o => OUT[o].since).filter(Boolean);
const STAGES = [...new Set([...(US && JOINED.length ? [] : [LIVE && LIVE.runs.length ? LIVE.runs[0].date : DAY1]), ...JOINED])].sort();
const MIN_STAGE = 20;   // decided questions a stage needs before it becomes the default
const STD_FROM = STAGES.slice().reverse().find(d => QS.filter(q => q.outcome != null && (fByQ[q.id] || []).some(f => dayOf(f) >= d)).length >= MIN_STAGE) || STAGES[0];
function period() {
  const k = state.period || STD_FROM;
  if (k === 'all') return { from: DAY1, to: TODAY };
  if (k === '7') return { from: daysAgo(6), to: TODAY };
  if (k !== 'own') return { from: k, to: TODAY };
  const a = state.from || STD_FROM, b = state.to || TODAY;
  return a <= b ? { from: a, to: b } : { from: b, to: a };
}
const periodTxt = () => { const p = period(); return p.to === TODAY ? $t`since ${fmtD(p.from, false)}` : p.from === p.to ? $t`on ${fmtD(p.from, false)}` : $t`${fmtD(p.from, false)} to ${fmtD(p.to, false)}`; };
/* The period governs what is rated: articles on decided questions, and with 'hard' every article. Forecasts on open questions
   are shown from all articles. The second coder read only the pilot's articles, so no period applies to that coding. */
const V = () => ({ scale: state.scale, strict: state.strict, coder: state.coder, ...(state.coder === 'second' ? {} : period()) });
const hard = (v = V()) => ({ ...v, hard: true });
const inPeriod = (f, v) => !v.from || (!v.hard && outcomeOf(f.q) == null) || (dayOf(f) >= v.from && dayOf(f) <= v.to);
/* a decided question without an article in the period is still shown, from all its articles, but not rated */
const unrated = qid => { const v = V(); return !!v.from && outcomeOf(qid) != null && !(fByQ[qid] || []).some(f => inPeriod(f, v)); };
const VQ = qid => (unrated(qid) ? { ...V(), from: '' } : V());
const vKey = v => [v.scale, v.strict ? 'strict' : '', v.coder || 'first', v.from || '', v.from ? v.to : '', v.hard ? 'hard' : ''].join('|');
const lvOf = (f, v = V()) => (v.coder === 'second' ? (f.second ? f.second.level : null) : f.level);
const pAt = (f, v = V()) => { const l = lvOf(f, v); return l == null ? null : SCALES[v.scale].p[l + 3] / 100; };
const isStrictOut = (f, v = V()) => (v.coder === 'second'
  ? f.teaser || !f.second || f.second.weak || f.second.rule === 'C-1'
  : f.teaser || f.weak || f.rule === 'C-1');
const counts = (f, v = V()) => lvOf(f, v) != null && inPeriod(f, v) && (!v.strict || !isStrictOut(f, v));
const variantNote = () => variantOn()
  ? `${$t`<span class="vnote">Shown with ${state.coder === 'second' ? $t('the blind second coder\'s readings, ') : ''}the ${SCALES[state.scale].label.toLowerCase()} scale${state.strict ? $t(', strict readings only') : ''}</span>`}` : '';

function ruleChip(f) {
  return codeChip(f.rule) + (f.codebook === '1.1' ? $t(' <span class="chip lite" data-tip="Coded under codebook 1.1, in force for readings from 13 Dec 2026">1.1</span>') : '')
    + (f.corrected && typeof f.corrected === 'object' ? ` <span class="chip lite" data-tip="${esc(`${$t`Corrected on review, ${f.corrected.date}: ${f.corrected.reason} Before: ${Object.entries(f.corrected.before).map(([k, v]) => `${k} ${Array.isArray(v) ? (v.join(', ') || 'none') : v}`).join('; ')}.`}`)}">${$t`corrected`}</span>` : '');
}
function codeChip(code) {
  if (code === 'NONE') return $t('<span class="chip lite" data-tip="The second coder found no statement on this question\'s event in the article">no statement</span>');
  const r = RULE[code];
  return `<span class="chip rule ${r.class}" data-tip="${esc(`${minus(r.code)} ${r.label} (${r.class === 'cue' ? $t('cue word') : $t('fact pattern')}): ${r.text}`)}">${minus(r.code)} ${esc(r.label)}</span>`;
}
/* an adjustment as defined in the codebook version the reading was coded with */
const adjOf = (f, a) => (f.codebook !== CB.version && LIVE && LIVE.codebook && LIVE.codebook.adjustments.find(x => x.code === a)) || ADJ[a] || { label: a, text: '' };
function flagChips(f) {
  const c = [];
  if (f.voice !== 'own') c.push(`<span class="chip lite" data-tip="${f.voice === 'quoted' ? $t('Based on one party\'s claim as quoted by the outlet') : $t('The outlet reports a decider\'s plan or an expert expectation without distance')}">${$t(f.voice)}</span>`);
  if (f.about === 'complement') c.push($t('<span class="chip lite" data-tip="The statement is about the opposite event, so its level is mirrored">mirrored</span>'));
  f.adjust.forEach(a => { const d = adjOf(f, a); c.push(`<span class="chip lite" data-tip="${esc(d.label + ': ' + d.text)}">${a} ${a === 'A1' ? $t('single source') : a === 'A3' ? $t('no date') : $t('weak')}</span>`); });
  if (f.teaser) c.push($t('<span class="chip lite" data-tip="Only the headline and teaser were open (paywall or blocked page); same rules apply">teaser</span>'));
  if (f.src === 'headline') c.push($t('<span class="chip lite" data-tip="The headline was the most specific statement in the article">headline</span>'));
  return c.join(' ');
}
function ladder(level) {
  const alt = ['compressed', 'extended'].map(k => `${SCALES[k].label.toLowerCase()} ${SCALES[k].p[level + 3]} %`).join(', ');
  const cells = CB.levels.map(l => `<i class="${l === level ? 'on' : ''}"></i>`).join('');
  return `<span class="ladder" data-tip="${esc(`${$t`Level ${lvTxt(level)} of −3…+3 → ${SCALES.standard.p[level + 3]} % on the standard scale (${alt})`}`)}" aria-label="${$t`level ${lvTxt(level)}`}">${cells}</span>`;
}

/* ---------- outcomes (data + local overrides in this browser) ---------- */
const LS = US ? 'jb_outcomes_us_v1' : 'jb_outcomes_v1';
let local = {};
try { local = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { local = {}; }
const isLocal = qid => local[qid] === 0 || local[qid] === 1;
const outcomeOf = qid => (isLocal(qid) ? local[qid] : (Q[qid].outcome == null ? null : Q[qid].outcome));
function setLocal(qid, v) {
  if (v == null) delete local[qid]; else local[qid] = v;
  try { localStorage.setItem(LS, JSON.stringify(local)); } catch (e) { /* storage off: keep in memory */ }
  render();
}
const nResolved = () => QS.filter(q => outcomeOf(q.id) != null).length;

/* ---------- scoring ---------- */
const clamp = p => Math.min(0.999, Math.max(0.001, p));
const absScore = (p, o) => 100 * (1 + Math.log2(clamp(o ? p : 1 - p)));
const relScore = (p, c, o) => 100 * (Math.log2(clamp(o ? p : 1 - p)) - Math.log2(clamp(o ? c : 1 - c)));
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
/* Competition ranking on rounded scores: ties (same whole point) share a rank. */
const MIN_RES = 5;   // resolved questions an outlet or journalist needs before it is ranked
const sharedRank = (v, vals) => 1 + vals.filter(x => Math.round(x) > Math.round(v)).length;

const memo = new Map();
/* Standing forecast: latest reading per byline unit; outlet = mean over its units; consensus = mean over outlets. */
function standing(qid, v = V()) {
  const key = qid + '|' + vKey(v);
  if (memo.has(key)) return memo.get(key);
  const fs = (fByQ[qid] || []).filter(f => counts(f, v));
  const latest = {};
  fs.forEach(f => { if (!latest[f.unit] || f.date >= latest[f.unit].date) latest[f.unit] = f; });
  const outlets = {};
  OIDS.forEach(o => {
    const L = Object.values(latest).filter(f => f.outlet === o);
    if (L.length) outlets[o] = mean(L.map(f => pAt(f, v)));
  });
  const journalists = {};
  new Set(fs.flatMap(f => f.journalists)).forEach(j => {
    const L = fs.filter(f => f.journalists.includes(j)).sort(byDate);
    journalists[j] = pAt(L[L.length - 1], v);
  });
  const ps = Object.values(outlets);
  const r = {
    outlets, journalists, consensus: mean(ps), nOut: ps.length,
    spread: ps.length > 1 ? Math.max(...ps) - Math.min(...ps) : null
  };
  memo.set(key, r);
  return r;
}

const standings = (beat, v) => QS.filter(q => !beat || q.beat === beat).map(q => ({ q, s: standing(q.id, v), o: outcomeOf(q.id) }));
const chanceOf = (kind, id, s) => s[kind === 'outlet' ? 'outlets' : 'journalists'][id];
/* One entry per decided question: p and c are the chances that the forecaster and the consensus gave to what happened. */
function pointsOf(kind, id, beat, all = standings(beat, hard())) {
  return all.filter(x => x.o != null && chanceOf(kind, id, x.s) != null).map(({ q, s, o }) => {
    const p = chanceOf(kind, id, s);
    return { q, o, p: o ? p : 1 - p, c: o ? s.consensus : 1 - s.consensus, abs: absScore(p, o), rel: s.nOut >= 2 ? relScore(p, s.consensus, o) : null };
  });
}
/* How a forecaster sounds: one value per article, then the mean over the articles, on open and decided questions.
   sure: distance from 50 %, whichever way it points; vague: the statement leaves the outcome open. */
const LEAVES_OPEN = ['C0', 'C-1', 'P0'];
const fOf = { outlet: {}, journalist: {} };
F.forEach(f => { (fOf.outlet[f.outlet] = fOf.outlet[f.outlet] || []).push(f); f.journalists.forEach(j => (fOf.journalist[j] = fOf.journalist[j] || []).push(f)); });
function tone(kind, id, beat, v) {
  const w = { ...v, strict: false }, by = {};
  (fOf[kind][id] || []).forEach(f => { if ((!beat || Q[f.q].beat === beat) && counts(f, w)) (by[f.article] = by[f.article] || []).push(f); });
  const arts = Object.values(by), avg = g => mean(arts.map(fs => mean(fs.map(g))));
  return { arts: arts.length, sure: avg(f => { const p = pAt(f, w); return Math.max(p, 1 - p); }), vague: avg(f => +LEAVES_OPEN.includes((w.coder === 'second' ? f.second : f).rule)) };
}
const joinedLate = (o, v) => !!v.from && (OUT[o].since || '') > v.from;   // not read during the whole period
function scoreRows(kind, beat, v = hard(), only = null) {
  const ids = only ? [only] : kind === 'outlet' ? OIDS : JB.journalists.map(j => j.id), all = standings(beat, v);
  return ids.map(id => {
    const n = all.filter(x => chanceOf(kind, id, x.s) != null).length;
    if (!n) return null;
    const pts = pointsOf(kind, id, beat, all), rel = pts.filter(x => x.rel != null);
    return { id, n, nRes: pts.length, nRel: rel.length, open: n - pts.length, abs: mean(pts.map(x => x.abs)), rel: mean(rel.map(x => x.rel)),
      late: kind === 'outlet' ? joinedLate(id, v) : J[id].outlets.every(o => joinedLate(o, v)), ...tone(kind, id, beat, v) };
  }).filter(Boolean);
}

/* ---------- dot strips with logo marks ---------- */
/* HTML strip, so logos keep a fixed pixel size at any width. points: [{p, o, tip, old}].
   Marks that would overlap stack upwards and downwards in lanes; overlap is judged for an assumed
   strip width (minW), so on wider screens stacking is conservative. */
const SPAD = 12, MK = 18;
const xCss = p => `${`calc(${SPAD}px + ${(+p).toFixed(4)} * (100% - ${2 * SPAD}px))`}`;
function strip(points, cons, { minW = 420 } = {}) {
  const step = MK + 2, near = q => (MK + 1 + (q.n > 1 ? 16 : 0)) / (minW - 2 * SPAD);
  const order = k => (k === 0 ? 0 : k % 2 ? -(k + 1) / 2 : k / 2);
  const placed = [];
  points.slice().sort((a, b) => a.p - b.p || (a.old ? -1 : 1)).forEach(pt => {
    let k = 0;
    while (placed.some(q => q.lane === order(k) && Math.abs(q.p - pt.p) < near(q))) k++;
    placed.push({ ...pt, lane: order(k) });
  });
  const maxLane = Math.max(0, ...placed.map(q => Math.abs(q.lane)));
  const H = Math.max(MK + 12, (2 * maxLane + 1) * step + 8), mid = H / 2;
  let h = [0, 0.25, 0.5, 0.75, 1].map(t => `<i class="gl${t === 0.5 ? ' mid' : ''}" style="left:${xCss(t)}"></i>`).join('');
  h += `<i class="bl" style="top:${mid}px"></i>`;
  if (cons != null) h += `<i class="cons" style="left:${xCss(cons)}" title="${$t`Consensus ${pct(cons)}`}"></i>`;
  placed.forEach(pt => {
    h += `<span class="mk${pt.old ? ' old' : ''}" tabindex="0" data-tip="${esc(pt.tip)}" style="left:${xCss(pt.p)};top:${mid + pt.lane * step}px">${OUT[pt.o].logo ? `<img src="${esc(OUT[pt.o].logo)}" alt="${esc(OUT[pt.o].short)}">` : logo(pt.o)}${pt.n > 1 ? `<b>${pt.n}</b>` : ''}</span>`;
  });
  return `<div class="strip" role="img" aria-label="${esc(points.map(p => OUT[p.o].short + ' ' + pct(p.p)).join(', ') + (cons != null ? $t('; consensus ') + pct(cons) : ''))}" style="height:${H}px">${h}</div>`;
}
const axisHead = () => `<div class="axhead" aria-hidden="true">${[0, 0.25, 0.5, 0.75, 1].map(t => `<span style="left:${xCss(t)}">${t * 100} %</span>`).join('')}</div>`;

/* ---------- shared blocks ---------- */
function pilotBanner() {
  const nl = QS.filter(q => isLocal(q.id)).length;
  document.getElementById('noteSum').textContent = $t('Pilot edition');
  const [y, m, d] = JB.generated.slice(0, 10).split('-').map(Number), D = new Date(y, m - 1, d);
  const loc = LANG === 'de' ? 'de-DE' : 'en-GB';
  document.getElementById('today').textContent = `${D.toLocaleDateString(loc, { weekday: 'long' })}, ${d}${LANG === 'de' ? '.' : ''} ${D.toLocaleDateString(loc, { month: 'long' })} ${y}`;
  document.getElementById('pilot').innerHTML =
    $t('A language model reads each probability from article text with a fixed <a href="#/method">codebook</a>. It is not a statement by the outlet or journalist. ')
    + `${$t`With so few questions resolved, scores test the measurement; they are not evidence about outlets.${nl ? ` ${$t`Outcomes set locally in this browser, not verified: ${nl}.`}` : ''}`}`;
}

const variantOn = () => state.scale !== 'standard' || state.strict || state.coder === 'second';
const filterBtn = () => `<button class="icon-btn${variantOn() ? ' on' : ''}" data-filters aria-expanded="${!!state.robustOpen}" aria-controls="moreFilters" aria-label="${$t`More filters`}" data-tip="${$t`More filters: coder, scale, strict readings`}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 2.5h12.4L9.6 8.3v4.4l-3.2 1.6V8.3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button>`;
const robustCtl = () => `<div class="controls robust" id="moreFilters"${state.robustOpen ? '' : ' hidden'}>${SECOND ? `<span class="ctl">${$t`<span class="muted small">Coder</span>`}<div class="seg" role="group" aria-label="${$t`Coder`}"><button data-coder="first" class="${state.coder === 'first' ? 'on' : ''}" data-tip="${$t`The readings shown everywhere by default`}">${$t`First`}</button><button data-coder="second" class="${state.coder === 'second' ? 'on' : ''}" data-tip="${$t`An independent coder who saw the articles with outlet and bylines masked; see Bias checks`}">${$t`Second, blind`}</button></div></span>` : ''}<span class="ctl">${$t`<span class="muted small">Scale</span>`}<div class="seg" role="group" aria-label="${$t`Probability scale`}">${Object.entries(SCALES).map(([k, s]) => `<button data-scale="${k}" class="${state.scale === k ? 'on' : ''}" data-tip="${esc(s.p.join(' / ') + $t(' % for levels −3 … +3. ') + s.note)}">${esc(s.label)}</button>`).join('')}</div></span>
  <label data-tip="${$t(US ? "Leave out teaser readings, weak readings (A2) and 'could' readings (C−1), the three noisiest kinds" : "Leave out teaser readings, weak readings (A2) and 'könnte' readings (C−1), the three noisiest kinds")}"><input type="checkbox" data-strict ${state.strict ? 'checked' : ''}> ${$t`strict readings only`}</label></div>`;
function periodCtl() {
  const cur = state.period || STD_FROM, opt = (v, label) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${label}</option>`;
  const last = STAGES[STAGES.length - 1], off = state.coder === 'second';
  const day = (id, label, v) => `<label>${label} <input type="date" id="${id}" value="${v}" min="${DAY1}" max="${TODAY}"></label>`;
  return `<label>${$t`Period`} <select id="perSel"${off ? ' disabled' : ''}>${STAGES.map(d => opt(d, `${$t`since ${fmtD(d, false)}`}${d === STD_FROM ? $t(' (default)') : ''}${d === last && STAGES.length > 1 ? $t`, all ${OIDS.length} outlets` : ''}`)).join('')}${opt('7', $t('the last 7 days'))}${US ? '' : opt('all', $t`since ${fmtD(DAY1, false)}, with the pilot`)}${opt('own', $t('choose dates'))}</select></label>${cur === 'own' && !off ? day('perFrom', $t('from'), period().from) + day('perTo', $t('to'), period().to) : ''}`;
}
const regionCtl = () => US ? `<label>${$t`Region`} <select id="regSel"><option value="">${$t`All`}</option>${Object.entries(REGIONS).map(([k, v]) => `<option value="${k}" ${state.region === k ? 'selected' : ''}>${$t(v)}</option>`).join('')}</select></label>` : '';
const inRegion = (kind, id) => !state.region || (kind === 'outlet' ? [id] : J[id].outlets).some(o => OUT[o].region === state.region);
/* choices for an outlet filter; the US outlets are grouped by region */
function outletOpts(cur) {
  const o = x => `<option value="${x}" ${cur === x ? 'selected' : ''}>${esc(OUT[x].short)}</option>`;
  return US ? Object.entries(REGIONS).map(([k, v]) => `<optgroup label="${$t(v)}">${OIDS.filter(x => OUT[x].region === k).map(o).join('')}</optgroup>`).join('') : OIDS.map(o).join('');
}
/* one listener for every page that offers a period or a list of points */
let dateWait = 0;
view.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'regSel') { state.region = t.value; render(); }
  if (t.id === 'perSel') { state.period = t.value === STD_FROM ? '' : t.value; render(); }
  if (t.id === 'perFrom' || t.id === 'perTo') {
    if (!t.value || t.value < DAY1 || t.value > TODAY) return;
    state[t.id === 'perFrom' ? 'from' : 'to'] = t.value;
    clearTimeout(dateWait); dateWait = setTimeout(render, 900);   // a date is typed in three parts
  }
});
view.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-why]');
  if (!b) return;
  const tr = b.closest('tr'), open = b.getAttribute('aria-expanded') === 'true';
  b.setAttribute('aria-expanded', String(!open));
  if (open) { tr.nextElementSibling.remove(); return; }
  const [kind, id, beat, key] = b.dataset.why.split('|'), row = document.createElement('tr');
  row.className = 'whyrow'; row.innerHTML = `<td colspan="${tr.cells.length}">${pointsList(kind, id, beat, key)}</td>`;
  tr.after(row);
});
function bindRobust() {
  view.querySelectorAll('[data-filters]').forEach(b => (b.onclick = () => { state.robustOpen = !state.robustOpen; render(); }));
  view.querySelectorAll('[data-scale]').forEach(b => (b.onclick = () => { state.scale = b.dataset.scale; render(); }));
  view.querySelectorAll('[data-strict]').forEach(c => (c.onchange = e => { state.strict = e.target.checked; render(); }));
  view.querySelectorAll('[data-coder]').forEach(b => (b.onclick = () => { state.coder = b.dataset.coder; render(); }));
}

function board(kind, beat, mode, limit) {
  const rows = scoreRows(kind, beat).filter(r => inRegion(kind, r.id));
  const anyRes = rows.some(r => r.nRes > 0);
  const key = mode === 'rel' ? 'rel' : 'abs', nOf = r => (key === 'rel' ? r.nRel : r.nRes);
  const okR = r => r[key] != null && nOf(r) >= MIN_RES && !r.late;   // ranked only with enough decided questions and if read throughout the period
  rows.sort((a, b) => {
    const ar = okR(a), br = okR(b);
    if (ar !== br) return ar ? -1 : 1;
    if (ar && b[key] !== a[key]) return b[key] - a[key];
    return b.n - a.n || (kind === 'outlet' ? OUT[a.id].slot - OUT[b.id].slot : J[a.id].name.localeCompare(J[b.id].name));
  });
  const shown = limit ? rows.slice(0, limit) : rows;
  const name = r => kind === 'outlet' ? outletLink(r.id)
    : `<a href="#/j/${r.id}">${esc(J[r.id].name)}</a> <span class="logos">${J[r.id].outlets.map(o => logo(o)).join('')}</span>`;
  const vals = rows.filter(okR).map(r => r[key]);
  const ranked = vals.length > 0;
  const body = shown.map(r => {
    const v = r[key], txt = key === 'rel' ? signed(v) : scoreTxt(v);
    const rk = okR(r) ? sharedRank(v, vals) : '—';
    return `<tr>${ranked ? `<td class="rank">${rk}</td>` : ''}<td>${name(r)}</td>
      <td class="r num val">${v == null ? '<span class="muted">—</span>' : `<button class="why${okR(r) ? '' : ' muted'}" data-why="${kind}|${r.id}|${beat}|${key}" aria-expanded="false" aria-label="${$t`${txt} points, show how they came about`}">${txt}</button>`}</td>
      <td class="r num nowrap">${nOf(r)} / ${r.open}</td>
      <td class="r num nowrap tone${r.arts < MIN_RES ? ' muted' : ''}">${pct(r.sure)}</td>
      <td class="r num nowrap tone${r.arts < MIN_RES ? ' muted' : ''}">${pct(r.vague)}</td></tr>`;
  }).join('');
  const late = kind === 'outlet' ? rows.filter(r => r.late) : [];
  const note = !anyRes
    ? `<p class="empty-note">${$t`No question in this view is decided yet, so nobody is ranked. Listed by number of questions forecast. ${nextResolutions(beat)}`}</p>`
    : !rows.some(okR) ? `<p class="empty-note">${US && state.region ? $t`No ${kind} from this region has ${MIN_RES} decided questions yet, so nobody is ranked. Listed by number of questions forecast; scores in grey. ${nextResolutions(beat)}` : $t`No ${kind} has ${MIN_RES} decided questions yet, so nobody is ranked. Listed by number of questions forecast; scores in grey. ${nextResolutions(beat)}`}</p>`
    : late.length ? `<p class="empty-note">${$t`${late.map(r => esc(OUT[r.id].short)).join(', ')}: read only for part of the period, so not ranked.`}</p>` : '';
  return `<div class="tbl-wrap"><table class="ranks"><thead><tr>${ranked ? '<th></th>' : ''}<th class="who">${kind === 'outlet' ? $t('Outlets') : $t('Journalists')}</th>
    <th class="r" data-tip="${key === 'rel' ? $t('Mean points relative to the consensus of all outlets on the same question; 0 = same as the consensus') : $t('Mean log score: +100 confidently right, 0 at 50 %, about −900 confidently wrong')}">${key === 'rel' ? $t('Relative') : $t('Score')}</th>
    <th class="r" data-tip="${$t('Questions with a forecast in the period: decided / still open')}">${$t`<span class="wide">Decided / open</span><span class="nar">dec. / open</span>`}</th>
    <th class="r" data-tip="${$t('How sure the articles sound on average, whichever way they point: 50 % = leaves it open, 100 % = certain')}">${$t`Confidence`}</th>
    <th class="r" data-tip="${$t('Share of statements that leave the outcome open: “open”, “could”, or facts without a tendency')}">${$t`Vague`}</th></tr></thead><tbody>${body || $t('<tr><td colspan="6" class="muted">No forecasts in this view.</td></tr>')}</tbody></table></div>${note}`;
}
const rankNote = () => `<p class="empty-note">${$t`A click on the points shows how they came about. A rank needs at least ${MIN_RES} decided questions; on so few, points swing widely and are no evidence of quality. Confidence and vagueness also depend on which questions someone writes about.`}${state.coder === 'second' ? ` ${$t`The second coder read only the pilot's articles, so the period does not apply here.`}` : ''}</p>`;

/* how the points came about: every decided question with the chance given to what happened */
function pointsList(kind, id, beat, key) {
  const rel = key === 'rel', L = pointsOf(kind, id, beat).filter(x => x[key] != null).sort((a, b) => b[key] - a[key]);
  if (!L.length) return '';
  const vals = L.map(x => x[key]), lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), at = x => (x - lo) / (hi - lo || 1) * 100;
  const show = rel ? signed : scoreTxt;
  const rows = L.map(x => {
    const y = x[key], a = Math.min(at(0), at(y)), w = Math.abs(at(y) - at(0));
    return `<tr><td class="pq"><a href="#/q/${x.q.id}">${esc(x.q.title)}</a></td><td class="po">${x.o ? $t('yes') : $t('no')}</td><td class="r num pc"><span class="nar">${$t`Chance given`} </span>${pct(x.p)}</td>${rel ? `<td class="r num pc"><span class="nar">${$t`Consensus`} </span>${pct(x.c)}</td>` : ''}<td class="pb" aria-hidden="true"><i style="left:${at(0).toFixed(1)}%"></i><b class="${y < 0 ? 'dn' : 'up'}" style="left:${a.toFixed(1)}%;width:${w.toFixed(1)}%"></b></td><td class="r num pv">${show(y)}</td></tr>`;
  }).join('');
  return `<table class="pts${rel ? ' rel' : ''}"><thead><tr><th>${$t`Question`}</th><th>${$t`Outcome`}</th><th class="r">${$t`Chance given`}</th>${rel ? `<th class="r">${$t`Consensus`}</th>` : ''}<th class="pb"></th><th class="r">${$t`Points`}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="ptsum">${L.length === 1 ? $t`One question: <b>${show(vals[0])}</b> points.` : $t`Mean of the ${L.length} questions: <b>${show(mean(vals))}</b> points.`} ${rel ? $t('0 = as good as the consensus of all outlets, plus = closer to the outcome.') : $t('100 = certain and right, 0 = 50 %, minus = on the wrong side; the surer the mistake, the more it costs.')} ${kind === 'outlet' ? $t('An outlet\'s chance is the mean of each author\'s latest article.') : $t('What counts is the latest article.')}</p>`;
}

function nextResolutions(beat) {
  const qs = QS.filter(q => (!beat || q.beat === beat) && outcomeOf(q.id) == null && (!US || !state.region || (fByQ[q.id] || []).some(f => OUT[f.outlet].region === state.region))).sort((a, b) => (a.closes < b.closes ? -1 : 1)).slice(0, 3);
  return qs.length ? $t('Next to be decided: ') + qs.map(q => `<a href="#/q/${q.id}">${esc(q.title)}</a> (${fmtD(q.closes, false)})`).join('; ') + '.' : '';
}

function updateEvents() {
  const ev = [];
  QS.forEach(q => {
    const fs = (fByQ[q.id] || []).filter(f => counts(f, { ...V(), from: '' })).sort(byDate);
    const last = {}, seenOut = new Set();
    fs.forEach(f => {
      const prev = last[f.unit];
      if (prev && lvOf(prev) !== lvOf(f)) ev.push({ type: 'update', f, prev });
      else if (!prev && seenOut.size && !seenOut.has(f.outlet)) ev.push({ type: 'join', f });
      last[f.unit] = f; seenOut.add(f.outlet);
    });
  });
  return ev.sort((a, b) => byDate(b.f, a.f));
}

function fcTip(f) {
  const a = A[f.article];
  const sec = state.coder === 'second' && !!f.second;
  return `${OUT[f.outlet].short} · ${byline(f)}\n${a.title}\n${fmtD(f.date)} · ${sec ? $t('second coder: ') : ''}${minus(sec ? f.second.rule : f.rule)} → ${pct(pAt(f))}${(sec ? f.second.weak : f.weak) ? $t(' · weak') : ''}${f.teaser ? $t(' · teaser') : ''}`;
}

/* black: from the lowest to the highest outlet; red: the consensus */
function rangeBar(s) {
  const v = Object.values(s.outlets);
  if (!v.length) return '';
  const lo = Math.min(...v), hi = Math.max(...v), one = v.length === 1;
  const tip = one ? `${$t`One outlet: ${pct(lo)}`}` : hi - lo < 0.005 ? `${$t`All ${v.length} outlets: ${pct(lo)}`}` : `${$t`${v.length} outlets, from ${pct(lo)} to ${pct(hi)}; consensus ${pct(s.consensus)}`}`;
  return `<span class="rg" role="img" aria-label="${tip}" data-tip="${tip}"><i style="left:${lo * 100}%;width:${(hi - lo) * 100}%"></i><b class="${one ? 'one' : ''}" style="left:${s.consensus * 100}%"></b></span>`;
}
function questionRow(q, withStatus) {
  const s = standing(q.id, VQ(q.id)), o = outcomeOf(q.id);
  return `<tr><td class="qt"><a href="#/q/${q.id}">${esc(q.title)}</a><div class="muted small">${esc(BEATS[q.beat])}<span class="nar"> · ${$t`closes ${fmtD(q.closes, false)}`}</span></div></td>
    <td class="logos wide">${OIDS.filter(x => x in s.outlets).map(x => logo(x)).join('')}</td>
    <td class="wide rgc">${rangeBar(s)}</td>
    <td class="r num val">${pct(s.consensus)}</td>
    <td class="r num nowrap wide">${fmtD(q.closes, false)}</td>
    ${withStatus ? `<td class="r">${o == null ? $t('<span class="status-open">open</span>') : `<span class="status-res">${o ? $t('YES') : $t('NO')}</span>${isLocal(q.id) ? $t(' <span class="tag-local">local</span>') : ''}`}</td>` : ''}</tr>`;
}
const questionTable = qs => { const st = qs.some(q => outcomeOf(q.id) != null); return `<div class="tbl-wrap"><table class="qlist"><thead><tr><th>${$t`Question`}</th><th class="wide">${$t`Outlets`}</th><th class="wide rgc"><span class="rgh"><span>0 %</span><span>100 %</span></span></th><th class="r">${$t`Consensus`}</th><th class="r wide">${$t`Closes`}</th>${st ? $t('<th class="r">Outcome</th>') : ''}</tr></thead><tbody>${qs.map(q => questionRow(q, st)).join('') || $t('<tr><td colspan="6" class="muted">None.</td></tr>')}</tbody></table></div>`; };

function agreementChart(qs) {
  const rows = qs.map(q => {
    const s = standing(q.id);
    const pts = OIDS.filter(o => o in s.outlets).map(o => ({ p: s.outlets[o], o, tip: `${OUT[o].short}: ${pct(s.outlets[o])}\n${q.title}` }));
    return `<div class="ql"><a href="#/q/${q.id}">${esc(q.title)}</a></div><div>${strip(pts, s.consensus)}</div><div class="sp" data-tip="${$t`Spread: highest minus lowest outlet`}">${$t`${Math.round(s.spread * 100)} pts`}</div>`;
  }).join('');
  return `<div class="agree"><div class="hd qlh">${$t`Question`}</div><div class="hd">${axisHead()}</div><div class="hd sp">${$t`Spread`}</div>${rows}</div>`;
}

/* ---------- lead: what the project teaches, in one line and one figure ---------- */
/* Always on the default readings: only the period changes the lead and the numbers under it. */
const V0 = () => ({ scale: 'standard', strict: false, coder: 'first', hard: true, ...period() });
const median = xs => { const a = xs.slice().sort((x, y) => x - y), n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
const LEAD_MAX = 400;   // more lines than this would merge into a block; then the latest are drawn
/* One entry per article with a forecast on a decided question. r: probability it gave to what happened
   (above 0.5 = right side); c: how sure it sounded, whichever way it pointed. Several forecasts are averaged. */
function leadArticles() {
  const by = {}, v0 = V0();
  F.forEach(f => { if (outcomeOf(f.q) != null && counts(f, v0)) (by[f.article] = by[f.article] || []).push(f); });
  return Object.values(by).map(fs => {
    const ps = fs.map(f => pAt(f, v0));
    const r = mean(fs.map((f, i) => (outcomeOf(f.q) ? ps[i] : 1 - ps[i])));
    const days = Math.min(...fs.map(f => Math.max(0, Math.round((Date.parse(Q[f.q].resolved_on || JB.generated.slice(0, 10)) - Date.parse(f.date.slice(0, 10))) / 864e5))));
    return { f: fs[0], fs, r, c: mean(ps.map(p => Math.max(p, 1 - p))), side: Math.abs(r - 0.5) < 1e-9 ? 0 : r > 0.5 ? 1 : -1, days };
  }).sort((x, y) => y.days - x.days || (x.f.date < y.f.date ? -1 : 1));
}
/* A gap counts only if it exceeds twice its standard error, clustered by question: articles on one question share
   one outcome, so twenty misses on one final are one miss, not twenty. */
function gapHolds(L, gap) {
  const cl = {};
  L.forEach(a => { cl[a.f.q] = (cl[a.f.q] || 0) + (a.side > 0 ? 1 : 0) - a.c - gap; });
  const G = Object.keys(cl).length;
  if (G < 10) return false;
  const se = Math.sqrt(Object.values(cl).reduce((s, x) => s + x * x, 0) * G / (G - 1)) / L.length;
  return Math.abs(gap) > 2 * se;
}
function leadLine(L, right, sure) {
  const gap = right - sure;
  if (gapHolds(L, gap)) return gap > 0 ? $t('The hit rate is above the confidence.') : $t('The hit rate is below the confidence.');
  return Math.abs(gap) >= 0.1 ? $t('The gap between the two could still be chance.') : $t('The hit rate roughly matches the confidence.');
}
/* one hand-drawn stroke: slightly tilted and bent, always the same for the same place */
const pen = (x, y0, h, i) => { const a = ((i * 37) % 9 - 4) / 3, b = ((i * 23) % 7 - 3) / 2.5; return `<svg x="${x}" y="${y0}" overflow="visible"><path class="pen" d="M${(-a).toFixed(1)} 1Q${b.toFixed(1)} ${(h * .55).toFixed(1)} ${a.toFixed(1)} ${(h + (i * 13) % 5 - 2).toFixed(1)}"/></svg>`; };
const LEAD_DAY = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(LANG === 'de' ? 'de-DE' : 'en-US', { day: 'numeric', month: 'long' }); };
let leadSeen = false;   // the lines grow once per visit, not on every filter change
function leadFigure() {
  const L = leadArticles();
  if (!L.length && US && !QS.some(q => outcomeOf(q.id) != null)) {
    const first = QS.filter(q => outcomeOf(q.id) == null && q.closes >= TODAY).map(q => q.closes).sort()[0];
    return `<section class="lead">${first ? `<p class="big first"><span>${$t`First answer:`}</span> <span>${LEAD_DAY(first)}</span></p><p class="story">${$t`Then we will see whether the hit rate matches the confidence.`}</p>` : `<p class="story">${QS.length ? $t`No question with an article from this period is decided yet.` : $t`This edition starts with its first reading of the outlets.`}</p>`}</section>`;
  }
  if (!L.length) return `<section class="lead"><p class="story">${$t`No question with an article from this period is decided yet.`}</p></section>`;
  const right = L.filter(a => a.side > 0).length / L.length, sure = mean(L.map(a => a.c));
  const D = L.length > LEAD_MAX ? L.slice().sort((x, y) => (x.f.date < y.f.date ? 1 : -1)).slice(0, LEAD_MAX) : L;
  const shown = L.filter(a => D.includes(a));
  const PT = 2.7, top = 8 + 50 * PT, low = Math.max(22, ...shown.map(a => (0.5 - a.r) * 100)), H = top + low * PT + 8;
  let slot = 0;
  const pos = shown.map((a, i) => { if (i && shown[i - 1].days !== a.days) slot += 1.1; return slot++; }), total = slot;
  const marks = shown.map((a, i) => {
    const x = ((pos[i] + 0.5) / total * 100).toFixed(3) + '%', y = (top - (a.r - 0.5) * 100 * PT).toFixed(1);
    const q = Q[a.f.q], when = a.days ? `${$t`${a.days} day${a.days > 1 ? 's' : ''} before`}` : $t('on the day');
    const tip = `${OUT[a.f.outlet].short}: ${A[a.f.article].title}\n${a.side ? pct(a.c) + $t(' sure, ') + (a.side > 0 ? $t('right side') : $t('wrong side')) : $t('Exactly 50 %')}, ${when}\n${q.title}: ${outcomeOf(q.id) ? $t('YES') : $t('NO')}`;
    return `<a href="#/q/${q.id}" tabindex="-1" class="${a.side > 0 ? 'up' : a.side < 0 ? 'dn' : 'ev'}" data-tip="${esc(tip)}"><rect x="${(pos[i] / total * 100).toFixed(3)}%" y="0" width="${(100 / total).toFixed(3)}%" height="${H}"/><g style="--i:${(i / shown.length).toFixed(3)}">${a.side < 0 ? pen(x, top, y - top, i) : `${a.side ? `<line class="stem" x1="${x}" x2="${x}" y1="${top}" y2="${y}"/>` : ''}<line class="tip-dot" x1="${x}" x2="${x}" y1="${y}" y2="${y}"/>`}</g></a>`;
  }).join('');
  const grow = !leadSeen; leadSeen = true;
  const R = [...new Set(L.flatMap(a => a.fs.map(f => f.q)))].map(id => Q[id]), yes = R.filter(q => outcomeOf(q.id)).length;
  const cnt = k => L.filter(a => a.side === k).length;
  return `<section class="lead" aria-label="${$t`What we learn`}">
    <p class="big">${$t`<span><b>${pct(right)}</b> right.</span> <span><b>${pct(sure)}</b> sure.</span>`}</p>
    <p class="story">${leadLine(L, right, sure)}</p>
    <figure class="field${grow ? ' grow' : ''}" style="--n:${total.toFixed(1)};--y0:${top}px">
      <svg width="100%" height="${H}" role="img" aria-label="${$t`One line per article, ordered by days before the outcome. ${cnt(1)} of ${L.length} articles were on the right side of 50 %, ${cnt(0)} exactly at 50 %, ${cnt(-1)} on the wrong side. They sounded ${pct(sure)} sure on average.`}">
        <defs><linearGradient id="gUp" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="8"><stop offset="0" class="g0"/><stop offset=".75" class="g1"/></linearGradient>
        <linearGradient id="gDn" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${top}" y2="${H}"><stop offset="0" class="r0"/><stop offset=".6" class="r1"/></linearGradient></defs>
        <line class="mid" x1="0" x2="100%" y1="${top}" y2="${top}"/>${marks}</svg>
      <div class="fl" aria-hidden="true">${$t`<span style="top:${top - 34}px">right</span><span style="top:${top - 9}px">50 %</span>`}<span class="w" style="top:${top + 16}px">${$t`wrong`}</span></div>
      <div class="fx" aria-hidden="true">${$t`<span>${shown[0].days > 1 ? `${$t`${shown[0].days} days before`}` : ''}</span><span>the day itself</span>`}</div>
      <figcaption>${$t`Each line is one of ${shown.length < L.length ? `${$t`the latest ${shown.length}`}` : L.length} articles on decided questions, published ${periodTxt()}; the longer, the surer it sounded. ${R.length - yes > 1 ? `${$t`${R.length - yes} questions ended NO.`}` : `${$t`${yes === R.length ? $t('All decided questions') : $t('All but one question')} ended YES, which flatters articles that expect things to happen.`}`}`}</figcaption>
    </figure></section>`;
}

/* ---------- the same articles twice more: by confidence (calibration) and by the day their questions were decided ---------- */
/* 95 % interval for a share (Wilson). n is the number of questions, not of articles: articles on one question share its outcome. */
function wilson(p, n) {
  const z2 = 1.96 ** 2, m = (p + z2 / (2 * n)) / (1 + z2 / n), h = 1.96 * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / (1 + z2 / n);
  return [Math.max(0, m - h), Math.min(1, m + h)];
}
const hits = as => as.filter(a => a.side > 0).length / as.length;
const questionsIn = as => new Set(as.flatMap(a => a.fs.map(f => f.q))).size;
/* articles that sounded about equally sure; those at exactly 50 % take no side and are left out */
function calibration(L) {
  return [[0.5, 0.775], [0.775, 0.9], [0.9, 1.01]].map(([lo, hi]) => L.filter(a => a.side && a.c >= lo && a.c < hi)).filter(as => questionsIn(as) >= 3)
    .map(as => { const y = hits(as), g = questionsIn(as); return { n: as.length, g, right: as.filter(a => a.side > 0).length, x: mean(as.map(a => a.c)), y, ci: wilson(y, g) }; });
}
/* the two headline numbers as they stood after each day on which questions were decided, from the fifth question on */
function hitHistory(L) {
  const day = a => a.fs.map(f => Q[f.q].resolved_on || JB.generated.slice(0, 10)).sort().pop();
  return [...new Set(L.map(day))].sort().map(d => {
    const as = L.filter(a => day(a) <= d), y = hits(as), g = questionsIn(as), own = {};
    L.filter(a => day(a) === d).forEach(a => { own[a.f.q] = (own[a.f.q] || 0) + 1; });
    return { d, n: as.length, g, y, c: mean(as.map(a => a.c)), ci: wilson(y, g), top: Object.keys(own).sort((x, z) => own[z] - own[x])[0] };
  }).filter(p => p.g >= MIN_RES);
}
const PLOT_H = 210;
let plotLow = 0;   // foot of both charts: the next lower quarter below everything they show
const plotY = v => ((1 - v) / (1 - plotLow) * PLOT_H).toFixed(1), plotTicks = () => [1, 0.75, 0.5, 0.25, 0].filter(v => v >= plotLow);
const plotGrid = () => plotTicks().map(v => `<line class="grid" x1="0" x2="100%" y1="${plotY(v)}" y2="${plotY(v)}"/>`).join('');
const plotScale = () => `<div class="py" aria-hidden="true">${plotTicks().map(v => `<span style="top:${plotY(v)}px">${pct(v)}</span>`).join('')}</div>`;
const stretched = inner => `<svg class="fit" viewBox="0 0 100 ${PLOT_H}" preserveAspectRatio="none" width="100%" height="${PLOT_H}">${inner}</svg>`;
function calibrationFigure(L, B) {
  const even = L.filter(a => !a.side).length;
  if (!B.length) return '';
  const px = v => ((v - 0.5) * 200).toFixed(2);
  const marks = B.map(b => {
    const tip = `${$t`${pct(b.x)} sure on average: ${b.right} of ${b.n} articles right (${pct(b.y)})`}\n${$t`${b.g} questions leave room from ${pct(b.ci[0])} to ${pct(b.ci[1])}`}`, r = 3 + Math.sqrt(b.n) * 0.75;
    return `<line class="room" x1="${px(b.x)}%" x2="${px(b.x)}%" y1="${plotY(b.ci[1])}" y2="${plotY(b.ci[0])}"/><circle class="dot" cx="${px(b.x)}%" cy="${plotY(b.y)}" r="${r.toFixed(1)}"/>
      <text x="${px(b.x)}%" y="${plotY(b.y)}" dx="${b.x > 0.75 ? -(r + 5) : r + 5}" dy="5" text-anchor="${b.x > 0.75 ? 'end' : 'start'}">${Math.round(b.y * 100)}</text><rect x="${px(b.x)}%" y="0" width="44" height="${PLOT_H}" transform="translate(-22)" data-tip="${esc(tip)}"/>`;
  }).join('');
  return `<div class="plotbox"><h2>${$t`Calibration`}</h2>
    <p class="key"><span><i class="k-dot"></i>${$t`Hit rate`}</span><span><i class="k-eq"></i>${$t`a perfect match`}</span></p>
    <div class="plot">${plotScale()}<svg width="100%" height="${PLOT_H}" role="img" aria-label="${$t`Hit rate by confidence:`} ${B.map(b => `${pct(b.x)} → ${pct(b.y)}`).join(', ')}">${plotGrid()}${stretched(`<path class="equal" d="M0 ${plotY(0.5)}L100 0"/>`)}${marks}</svg>
      <div class="px" aria-hidden="true"><span>50 %</span><span>${$t`Confidence`}</span><span>100 %</span></div></div>
    <p class="cap">${$t`Each dot stands for articles that sounded about equally sure; the larger, the more articles. The strokes show how much room so few questions leave (95 %).`}${even ? ` ${$t`${even} articles at exactly 50 % take no side and are left out.`}` : ''}</p></div>`;
}
function historyFigure(P) {
  if (P.length < 3) return '';
  const t = d => Date.parse(d), a = t(P[0].d), w = t(P[P.length - 1].d) - a, px = p => ((t(p.d) - a) / w * 100).toFixed(2), last = P[P.length - 1];
  const path = f => P.map((p, i) => `${i ? 'L' : 'M'}${px(p)} ${plotY(f(p))}`).join('');
  const area = path(p => p.ci[1]) + P.slice().reverse().map(p => `L${px(p)} ${plotY(p.ci[0])}`).join('') + 'Z';
  const marks = P.map((p, i) => {
    const l = i ? (+px(P[i - 1]) + +px(p)) / 2 : 0, r = i < P.length - 1 ? (+px(p) + +px(P[i + 1])) / 2 : 100;
    const tip = `${fmtD(p.d, false)}: ${$t`${pct(p.y)} right, ${pct(p.c)} sure`}\n${$t`${p.n} articles on ${p.g} questions; room from ${pct(p.ci[0])} to ${pct(p.ci[1])}`}`;
    return `<circle class="pt" cx="${px(p)}%" cy="${plotY(p.y)}" r="${p === last ? 4.5 : 2.6}"/><rect x="${l.toFixed(2)}%" y="0" width="${(r - l).toFixed(2)}%" height="${PLOT_H}" data-tip="${esc(tip)}"/>`;
  }).join('');
  const falls = P.map((p, i) => ({ p, by: i ? P[i - 1].y - p.y : 0 })).filter(x => x.by >= 0.1).sort((x, y) => y.by - x.by).slice(0, 2).sort((x, y) => (x.p.d < y.p.d ? -1 : 1));
  const named = falls.map(({ p }) => `<a href="#/q/${p.top}">${esc(Q[p.top].title)}</a> (${fmtD(p.d, false)})`).join('; ');
  return `<div class="plotbox"><h2>${$t`Hit rate over time`}</h2>
    <p class="key"><span><i class="k-hit"></i>${$t`Hit rate`} <b>${pct(last.y)}</b></span><span><i class="k-conf"></i>${$t`Confidence`} <b>${pct(last.c)}</b></span></p>
    <div class="plot">${plotScale()}<svg width="100%" height="${PLOT_H}" role="img" aria-label="${$t`Hit rate after each day with decided questions:`} ${P.map(p => `${fmtD(p.d, false)} ${pct(p.y)}`).join(', ')}">${plotGrid()}${stretched(`<path class="band" d="${area}"/><path class="conf" d="${path(p => p.c)}"/><path class="hit" d="${path(p => p.y)}"/>`)}${marks}</svg>
      <div class="px" aria-hidden="true"><span>${fmtD(P[0].d, false)}</span><span>${fmtD(last.d, false)}</span></div></div>
    <p class="cap">${$t`All articles on the questions decided up to that day. The shading shows how much room so few questions leave (95 %).`}${named ? ` ${$t`Single questions pulled the rate down: ${named}.`}` : ''}</p></div>`;
}
function proofFigures() {
  const L = leadArticles(), B = calibration(L), P = hitHistory(L);
  plotLow = Math.min(0.5, Math.floor(Math.min(1, ...B.concat(P).map(x => x.ci[0])) * 4) / 4);
  const two = [calibrationFigure(L, B), historyFigure(P)].filter(Boolean);
  return two.length ? `<section class="section proof"><div class="grid2">${two.join('')}</div></section>` : '';
}

/* ---------- pages ---------- */
function pageHome() {
  const multi = QS.filter(q => outcomeOf(q.id) == null && standing(q.id).nOut > 1).sort((a, b) => standing(b.id).spread - standing(a.id).spread || (a.closes < b.closes ? -1 : 1)).slice(0, 8);
  const v0 = V0(), inF = F.filter(f => inPeriod(f, v0)), inQ = [...new Set(inF.map(f => f.q))];
  const read = JB.articles.filter(a => a.date.slice(0, 10) >= v0.from && a.date.slice(0, 10) <= v0.to).length, usedArts = new Set(inF.map(f => f.article)).size;
  const shared = QS.filter(q => standing(q.id, v0).nOut > 1);
  const next = QS.filter(q => outcomeOf(q.id) == null && q.closes >= JB.generated.slice(0, 10)).map(q => q.closes).sort()[0];
  const beatOpts = `<option value="">${$t`All beats`}</option>` + Object.entries(BEATS).map(([k, v]) => `<option value="${k}" ${state.beat === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const opened = q => (fByQ[q.id] || []).map(f => f.date).sort()[0];
  const newest = QS.slice().sort((a, b) => (opened(a) < opened(b) ? 1 : -1)).slice(0, 5);
  const ev = updateEvents().slice(0, 5);
  const soon = QS.filter(q => outcomeOf(q.id) == null).sort((a, b) => (a.closes < b.closes ? -1 : 1)).slice(0, 6);
  const evTxt = e => {
    const q = Q[e.f.q], who = `${OUT[e.f.outlet].short} · ${byline(e.f)}`;
    const up = e.prev && pAt(e.f) > pAt(e.prev);
    return e.type === 'update'
      ? `<li><a href="#/q/${q.id}">${esc(q.title)}</a><div class="meta">${logo(e.f.outlet)} ${esc(who)}: ${pct(pAt(e.prev))} <span class="trend">${up ? '↑' : '↓'} ${pct(pAt(e.f))}</span> · ${fmtD(e.f.date)}</div></li>`
      : `<li><a href="#/q/${q.id}">${esc(q.title)}</a><div class="meta">${$t`${logo(e.f.outlet)} ${esc(who)} joined at`} <span class="trend">${pct(pAt(e.f))}</span> · ${fmtD(e.f.date)}</div></li>`;
  };
  return `
  ${leadFigure()}
  <div class="tiles">
    <div class="tile"><div class="v">${big(read)}</div><div class="l">${$t`articles read`}</div></div>
    <div class="tile"><div class="v">${usedArts}</div><div class="l">${$t`with a forecast`}</div></div>
    <div class="tile"><div class="v">${big(inF.length)}</div><div class="l">${$t`forecasts`}</div></div>
    <div class="tile"><div class="v">${inQ.length}</div><div class="l">${$t`questions`}</div></div>
    <div class="tile"><div class="v">${inQ.filter(id => outcomeOf(id) != null).length}</div><div class="l">${$t`decided`}</div></div>
    <div class="tile"><div class="v">${shared.length ? Math.round(median(shared.map(q => standing(q.id, v0).spread)) * 100) + $t(' points') : '—'}</div><div class="l">${$t`median gap between outlets`}</div></div>
  </div>
  ${proofFigures()}

  <section class="section">
    <div class="section-head"><h2>${$t`Top 10`}</h2>
      <div class="controls">
        ${regionCtl()}${periodCtl()}
        <label>${$t`Beat`} <select id="beatSel">${beatOpts}</select></label>
        <div class="seg" role="group" aria-label="${$t`Score type`}"><button data-mode="abs" class="${state.mode === 'abs' ? 'on' : ''}">${$t`Absolute`}</button><button data-mode="rel" class="${state.mode === 'rel' ? 'on' : ''}">${$t`Relative to consensus`}</button></div>
        ${filterBtn()}
      </div>
    </div>
    <div class="robust-row">${robustCtl()}${variantNote()}</div>
    <div class="grid2">
      <div class="card">${board('outlet', state.beat, state.mode, 10)}</div>
      <div class="card">${board('journalist', state.beat, state.mode, 10)}</div>
    </div>
    ${rankNote()}
  </section>

  <section class="section">
    <div class="section-head"><h2>${$t`Current forecasts`}</h2>${$t`<a href="#/questions">All questions →</a>`}</div>
    <div class="grid3">
      <div class="card"><h3>${$t`New questions`}</h3><ul class="list">${newest.map(q => `<li><a href="#/q/${q.id}">${esc(q.title)}</a><div class="meta">${$t`consensus <span class="val">${pct(standing(q.id).consensus)}</span> · ${standing(q.id).nOut} outlet${standing(q.id).nOut === 1 ? '' : 's'} · since ${fmtD(opened(q))}`}</div></li>`).join('')}</ul></div>
      <div class="card"><h3>${$t`Changes of mind`}</h3><p class="sub" style="margin:0">${$t`An author's forecast moved, or another outlet joined.`}</p><ul class="list">${ev.map(evTxt).join('')}</ul></div>
      <div class="card"><h3>${$t`Next to be decided`}</h3><ul class="list">${soon.map(q => `<li><a href="#/q/${q.id}">${esc(q.title)}</a><div class="meta">${$t`closes ${fmtD(q.closes, false)} · consensus <span class="val">${pct(standing(q.id).consensus)}</span>`}</div></li>`).join('')}</ul></div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2>${$t`Where outlets differ most`}</h2>${$t`<a href="#/questions">All questions →</a>`}</div>
    <p class="sub">${LOGOS ? $t`The eight open questions with the widest gap. Each logo is one outlet's current forecast; the red line is their consensus.` : $t`The eight open questions with the widest gap. Each pair of initials is one outlet's current forecast; the red line is their consensus.`}</p>
    ${legend(US ? OIDS.filter(o => multi.some(q => o in standing(q.id).outlets)) : OIDS)}
    <div class="card" style="margin-top:10px">${agreementChart(multi)}</div>
  </section>`;
}

function bindHome() {
  const sel = document.getElementById('beatSel');
  if (sel) sel.onchange = e => { state.beat = e.target.value; render(); };
  view.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => { state.mode = b.dataset.mode; render(); }));
  bindRobust();
}

function pageQuestions() {
  const opt = (v, cur, label) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
  const qs = QS.filter(q => {
    const o = outcomeOf(q.id);
    if (state.qStatus === 'open' && o != null) return false;
    if (state.qStatus === 'resolved' && o == null) return false;
    if (state.qBeat && q.beat !== state.qBeat) return false;
    if (state.qOutlet && !(state.qOutlet in standing(q.id, VQ(q.id)).outlets)) return false;
    return true;
  }).sort((a, b) => (a.closes < b.closes ? -1 : 1));
  return `<h1>${$t`Questions`}</h1>
  <p class="sub">${$t`Every question is implied by at least one open article; criteria are fixed in advance so that anyone can resolve it. Each question page shows how every probability was derived.`}</p>
  <div class="controls" style="margin-bottom:12px">
    <label>${$t`Status`} <select id="fStatus">${opt('open', state.qStatus, $t('Open'))}${opt('resolved', state.qStatus, $t('Decided'))}${opt('all', state.qStatus, $t('All'))}</select></label>
    <label>${$t`Beat`} <select id="fBeat">${opt('', state.qBeat, $t('All beats'))}${Object.entries(BEATS).map(([k, v]) => opt(k, state.qBeat, v)).join('')}</select></label>
    <label>${$t`Outlet`} <select id="fOutlet">${opt('', state.qOutlet, $t('All outlets'))}${outletOpts(state.qOutlet)}</select></label>
    ${$t`<span class="muted small">${qs.length} question${qs.length === 1 ? '' : 's'}</span> ${variantNote()}`}
  </div>
  <div class="card">${questionTable(qs)}</div>`;
}
function bindQuestions() {
  const on = (id, k) => { const el = document.getElementById(id); if (el) el.onchange = e => { state[k] = e.target.value; render(); }; };
  on('fStatus', 'qStatus'); on('fBeat', 'qBeat'); on('fOutlet', 'qOutlet');
}

function readingsTable(fs, v = V()) {
  return `<div class="tbl-wrap"><table class="readings"><thead><tr><th>${$t`Outlet · byline`}</th><th>${$t`Article · the statement coded (our paraphrase)`}</th><th>${$t`Rule · cue`}</th><th>${$t`Level`}</th><th class="r">${$t`P(YES)`}</th>${SECOND ? $t('<th data-tip="An independent coder who saw the article with outlet and bylines masked">Second coder, blind</th>') : ''}</tr></thead><tbody>${fs.map(f => {
    const a = A[f.article], dropped = !counts(f, v), F1 = { ...V(), coder: 'first' };
    return `<tr class="${dropped ? 'dropped' : ''}"><td class="c-main">${outletLink(f.outlet)}<div class="small">${bylineLinks(f)}</div><div class="muted small nowrap">${fmtD(f.date)}</div></td>
      <td class="c-full"><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a> ${accessChip(a, true)}<div class="evidence">${esc(f.evidence)}</div>${f.flag ? `<div class="flag">⚑ ${esc(f.flag)}</div>` : ''}</td>
      <td class="c-rule">${ruleChip(f)}${f.cue ? `<div class="cueword">„${esc(f.cue)}“</div>` : ''}<div class="chips">${flagChips(f)}</div></td>
      <td class="c-lvl">${ladder(f.level)}</td>
      <td class="r num c-num"><b class="val">${pct(pAt(f, F1))}</b>${f.p_free != null ? `<div class="muted small nowrap" data-tip="${$t`Round 1 used free estimates; the codebook replaced them`}">${$t`round 1: ${f.p_free} %`}</div>` : ''}${dropped ? `<div class="muted small">${!inPeriod(f, v) ? $t('outside the period') : $t`left out (${f.second && state.coder === 'second' && f.second.level == null ? $t('second coder: no statement') : $t('strict')})`}</div>` : ''}</td>${SECOND ? secondCell(f) : ''}</tr>`;
  }).join('')}</tbody></table></div>`;
}

function secondCell(f) {
  const c = f.second;
  if (!c) return '<td class="muted c-2nd none">—</td>';
  const v2 = { ...V(), coder: 'second' }, d = c.level == null ? null : f.level - c.level;
  const off = c.level == null || Math.abs(d) >= 2;
  return `<td class="second c-2nd${off ? ' off' : ''}"><span class="nar muted small">${$t`Second coder, blind:`} </span>${codeChip(c.rule)}${c.level != null ? ` ${ladder(c.level)} <b class="val num nowrap">${pct(pAt(f, v2))}</b>` : ''}
    ${c.adjust.length ? `<div class="chips">${c.adjust.map(x => `<span class="chip lite">${x}</span>`).join(' ')}</div>` : ''}
    ${d !== 0 && c.statement ? `<div class="muted small" style="margin-top:4px">${esc(c.statement)}</div>` : ''}${c.flag ? `<div class="flag">⚑ ${esc(c.flag)}</div>` : ''}</td>`;
}

/* Articles of one outlet at the same probability share one logo with a count, so a busy outlet stays one line high. */
function groupPoints(mine, o) {
  const by = {}, isOld = f => mine.some(g => g.unit === f.unit && g.date > f.date);
  mine.forEach(f => { const k = pAt(f).toFixed(3); (by[k] = by[k] || []).push(f); });
  return Object.values(by).map(g => {
    const p = pAt(g[0]), old = g.every(isOld), late = g.slice().sort(byDate).reverse();
    return { p, o, old, n: g.length, tip: g.length === 1 ? fcTip(g[0]) + (old ? $t('\nSuperseded by a later reading of the same byline') : '')
      : `${$t`${OUT[o].short}: ${g.length} articles at ${pct(p)}\n${late.slice(0, 4).map(f => `${fmtD(f.date, false)} · ${A[f.article].title}`).join('\n')}${g.length > 4 ? `${$t`\nand ${g.length - 4} more, listed below`}` : ''}`}` };
  });
}
const aPct = p => (LANG === 'de' ? '' : /^(8|11|18)/.test(Math.round(p * 100)) ? $t('an ') : 'a ') + pct(p);
const NUMW = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen'];
function questionLine(q, s, o) {
  const v = Object.values(s.outlets), lo = Math.min(...v), hi = Math.max(...v);
  const end = o == null ? '' : ` ${$t`The answer was ${o ? $t('yes') : $t('no')}.`}`;
  if (!v.length) return end.trim();
  if (v.length === 1) return `${$t`Only ${esc(OUT[Object.keys(s.outlets)[0]].short)} implies a forecast: ${aPct(lo)} chance.${end}`}`;
  return `${$t`${NUMW[v.length] ? $t(NUMW[v.length]) : v.length} outlets imply ${aPct(s.consensus)} chance on average, ${hi - lo < 0.005 ? $t('and all of them the same') : `${$t`from ${pct(lo)} to ${pct(hi)}`}`}.${end}`}`;
}
function pageQuestion(qid) {
  const q = Q[qid];
  if (!q) return `<h1>${$t`Not found`}</h1><p>${$t`<a href="#/questions">All questions</a>`}</p>`;
  const v = VQ(qid), s = standing(qid, v), o = outcomeOf(qid);
  const all = (fByQ[qid] || []).slice().sort(byDate);
  const fs = all.filter(f => counts(f, v));
  const late = unrated(qid) ? $t`All articles on this question appeared outside the period (${periodTxt()}). It is shown, but does not count towards the points of any outlet or journalist.`
    : all.some(f => !inPeriod(f, v)) ? $t`Only articles ${periodTxt()} count here. Earlier or later ones are shown in grey in the list below.` : '';
  const rowsOutlet = OIDS.filter(x => x in s.outlets).map(x => {
    const mine = fs.filter(f => f.outlet === x);
    const pts = groupPoints(mine, x);
    return `<div>${outletLink(x)}</div><div>${strip(pts, s.nOut > 1 ? s.consensus : null, { minW: innerWidth < 700 ? 170 : 400 })}</div><div class="v val">${pct(s.outlets[x])}</div>`;
  }).join('');
  const consRow = s.nOut > 1 ? `<div class="consrow">${$t`Consensus`}</div><div>${strip([], s.consensus, { minW: 260 })}</div><div class="v val consrow">${pct(s.consensus)}</div>` : '';
  const stakeRows = [
    ...OIDS.filter(x => x in s.outlets).map(x => ({ who: outletLink(x), p: s.outlets[x] })),
    ...Object.entries(s.journalists).map(([j, p]) => ({ who: `<a href="#/j/${j}">${esc(J[j].name)}</a>`, p }))
  ].map(r => {
    const cell = oc => {
      const ab = absScore(r.p, oc), re = s.nOut > 1 ? relScore(r.p, s.consensus, oc) : null;
      const real = o != null && o === oc;
      return `<td class="r num val">${real ? '<b>' : ''}${scoreTxt(ab)}${real ? '</b>' : ''}</td><td class="r num val">${real ? '<b>' : ''}${signed(re)}${real ? '</b>' : ''}</td>`;
    };
    return `<tr><td>${r.who}</td><td class="r num val">${pct(r.p)}</td>${cell(1)}${cell(0)}</tr>`;
  }).join('');
  const ex = JB.exclusions.filter(x => x.q && x.q.split(/,\s*/).includes(qid));
  const status = o == null ? `<span class="chip">${$t`open · closes ${fmtD(q.closes, false)}`}</span>`
    : `<span class="chip">${$t`<b>Ended ${o ? $t('YES') : $t('NO')}</b></span>${isLocal(qid) ? $t('<span class="tag-local">set locally in this browser, not verified</span>') : ''}`}`;
  return `
  <div class="qhead"><a href="#/b/${q.beat}" class="chip">${esc(BEATS[q.beat])}</a>${status}<span class="chip">${q.id}</span></div>
  <h1>${esc(q.question).replace(/[^ ]+-[^ ]+/g, w => `<span class="nowrap">${w}</span>`)}</h1>
  <p class="lede">${questionLine(q, s, o)}</p>
  <div class="grid2 qgrid section">
    <div class="card">
      <div class="section-head"><h2>${$t`What each outlet implies`}</h2>${s.nOut > 1 ? variantNote() : $t('<span class="muted small">one outlet, no relative score</span>')}</div>
      ${s.nOut ? `<div class="dotrows"><div class="hd">${$t`Outlet`}</div><div class="hd">${axisHead()}</div><div class="hd v">${$t`Standing`}</div>${rowsOutlet}${consRow}</div>` : $t('<p class="muted small">No reading counts under the strict setting.</p>')}
      <p class="sub" style="margin-top:10px">${LOGOS ? $t`A logo stands for one article, or for as many as the number beside it. Faded: replaced by a later article of the same author. An outlet's standing forecast is the mean of the latest reading per author. The red line is the consensus.` : $t`An outlet's initials stand for one article, or for as many as the number beside them. Faded: replaced by a later article of the same author. An outlet's standing forecast is the mean of the latest reading per author. The red line is the consensus.`}</p>${late ? `<p class="sub">${late}</p>` : ''}
    </div>
    <div class="card side">
      <h3>${$t`How it is decided`}</h3>
      <p class="small">${esc(q.criteria)}</p><p class="small muted">${$t`Checked against: ${esc(q.check)}.`}</p>
      <h3>${$t`Same question across articles?`}</h3>
      <p class="small">${esc(q.match)}</p>
      ${q.status === 'resolved' ? '' : `<h3>${$t`Try an outcome`}</h3>
      <p class="sub">${$t`Sets the outcome only in this browser, to see the scores it would give.`}</p>
      <div class="resolve"><button class="btn ${o === 1 && isLocal(qid) ? 'on' : ''}" data-res="1">${$t`YES`}</button><button class="btn ${o === 0 && isLocal(qid) ? 'on' : ''}" data-res="0">${$t`NO`}</button>${isLocal(qid) ? $t('<button class="btn" data-res="clear">Clear</button>') : ''}</div>`}
    </div>
  </div>
  <section class="section card">
    <div class="section-head"><h3>${$t`How the probabilities were derived`}</h3>${$t`<a href="#/method" class="small">Codebook →</a>`}</div>
    ${LANG === 'de' && q.derivation && !GERMAN.has(q.derivation) ? '<p class="sub">Unsere Notizen zu den Artikeln gibt es bisher nur auf Englisch.</p>' : ''}<p class="derivation">${esc(q.derivation)}</p>
    ${readingsTable(all.slice().reverse(), v)}
    <p class="sub" style="margin-top:8px">${$t`The level is computed from the rule and the adjustments by the build script; the probability follows from the level on the fixed scale. Point at a label or tap it for its definition.`}</p>
    ${ex.length ? `<h3 style="margin-top:14px">${$t`Articles considered and not coded`}</h3><ul class="list">${ex.map(x => `<li>${outletLink(x.outlet)} <a href="${esc(A[x.article].url)}" target="_blank" rel="noopener">${esc(A[x.article].title)}</a><div class="meta">${esc(x.reason)}</div></li>`).join('')}</ul>` : ''}
  </section>
  <section class="section card">
    <div class="section-head"><h3>${$t`Points at stake`}</h3><span class="muted small">${o == null ? $t('Scenario: what each would score under either outcome') : $t('Realised scores in bold')}</span></div>
    <div class="tbl-wrap"><table class="stake"><thead><tr><th>${$t`Forecaster`}</th><th class="r">${$t`Standing`}</th><th class="r">${$t`If YES`}</th><th class="r">${$t`rel.`}</th><th class="r">${$t`If NO`}</th><th class="r">${$t`rel.`}</th></tr></thead><tbody>${stakeRows}</tbody></table></div>
    <p class="sub" style="margin-top:8px">${$t`Score = 100 × (1 + log₂ p of the outcome). Relative = 100 × (log₂ p − log₂ consensus) for the same outcome; the consensus itself scores 0.`}</p>
  </section>`;
}
function bindQuestion(qid) {
  view.querySelectorAll('[data-res]').forEach(b => (b.onclick = () => setLocal(qid, b.dataset.res === 'clear' ? null : +b.dataset.res)));
}

function forecastTable(fs, { showOutlet = true, showByline = true } = {}) {
  const st = fs.some(f => outcomeOf(f.q) != null);
  const rows = fs.slice().sort(byDate).reverse().map(f => {
    const q = Q[f.q], a = A[f.article], s = standing(f.q, VQ(f.q)), o = outcomeOf(f.q), out = !inPeriod(f, V());
    const sc = o == null || pAt(f) == null ? null : absScore(pAt(f), o);
    return `<tr class="${counts(f) ? '' : 'dropped'}"><td class="c-main"><a href="#/q/${q.id}">${esc(q.title)}</a><div class="muted small"><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></div></td>
      ${showOutlet ? `<td class="c-meta">${outletLink(f.outlet)}</td>` : ''}${showByline ? `<td class="c-meta">${bylineLinks(f)}</td>` : ''}
      <td class="num nowrap c-meta">${fmtD(f.date)}</td><td class="c-meta">${ruleChip(f)}</td>
      <td class="r num c-num"><b class="val">${pct(pAt(f))}</b></td><td class="r num c-meta"><span class="nar">${$t`Consensus`} </span>${s.nOut > 1 ? pct(s.consensus) : '<span class="muted">—</span>'}</td>
      ${!st ? '' : `<td class="nowrap c-meta">${o == null ? $t('<span class="status-open">open</span>') : `<span class="status-res">${$t`${o ? $t('YES') : $t('NO')}</span> <span class="muted num">${out ? $t('outside the period') : $t`${scoreTxt(sc)} points`}</span>`}`}</td>`}</tr>`;
  }).join('');
  return `<div class="tbl-wrap"><table class="flist"><thead><tr><th>${$t`Question · article`}</th>${showOutlet ? $t('<th>Outlet</th>') : ''}${showByline ? $t('<th>Byline</th>') : ''}<th>${$t`Published`}</th><th>${$t`Rule`}</th><th class="r">${$t`P(YES)`}</th><th class="r">${$t`Consensus`}</th>${st ? $t('<th>Outcome</th>') : ''}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function scoreSummary(row) {
  if (!row) return `<p class="lede">${$t`No forecast in this period yet.`}</p>`;
  return `<div class="tiles">
    <div class="tile"><div class="v">${row.nRes} / ${row.open}</div><div class="l">${$t`questions decided / open`}</div></div>
    <div class="tile"><div class="v">${scoreTxt(row.abs)}</div><div class="l">${$t`mean score`}</div></div>
    <div class="tile"><div class="v">${signed(row.rel)}</div><div class="l">${$t`mean relative score (${row.nRel} shared)`}</div></div>
    <div class="tile"><div class="v">${pct(row.sure)}</div><div class="l">${$t`Confidence`}</div></div>
    <div class="tile"><div class="v">${pct(row.vague)}</div><div class="l">${$t`vague statements`}</div></div></div>`;
}
const pointsSection = (kind, id) => { const h = pointsList(kind, id, '', 'abs'); return h ? `<section class="section card"><h3>${$t`How the points came about`}</h3>${h}</section>` : ''; };
const periodRow = region => `<div class="controls period">${region ? regionCtl() : ''}${periodCtl()}</div>`;

function pageOutlets() {
  const st = JB.scan_stats;
  const card = o => {
    const fs = F.filter(f => f.outlet === o), qn = new Set(fs.map(f => f.q)).size;
    const js = JB.journalists.filter(j => j.outlets.includes(o));
    return `<div class="card"><h3 class="ohead"><a href="#/o/${o}">${logo(o, 'big')}${esc(OUT[o].name)}</a></h3><p class="muted small" style="margin:0 0 8px">${US ? `${esc(OUT[o].kind)} · ${esc(OUT[o].site)}${OUT[o].since > STAGES[0] ? ` · ${$t`since ${fmtD(OUT[o].since)}`}` : ''}${OUT[o].paused ? `<br>${$t`not read at present: the site does not allow it`}` : ''}` : OUT[o].since ? $t`${esc(OUT[o].kind)} · ${esc(OUT[o].site)} · since ${fmtD(OUT[o].since)}` : $t`${esc(OUT[o].kind)} · ${esc(OUT[o].site)} · round ${OUT[o].round}`}</p>
      ${US && !F.length ? '' : `<div class="kv"><div>${$t`Forecasts`}</div><div class="num">${$t`${fs.length} on ${qn} questions`}</div><div>${$t`Journalists`}</div><div class="num">${js.length}</div>${st[o] ? `<div>${$t`Pages read`}</div><div class="num">${st[o].fetched}${o === 'sz' ? ` ${$t`(+ ${st.sz.rss_teasers} RSS teasers)`}` : ''}</div>` : ''}</div>`}</div>`;
  };
  const cards = OIDS.map(card).join(''), nR = r => READ.filter(o => OUT[o].region === r).length;
  if (US) return `<h1>${$t`Outlets`}</h1>${periodRow(true)}<div class="one">${board('outlet', '', state.mode)}${rankNote()}</div>
  <section class="section"><h2>${$t`Who is read`}</h2><p class="sub">${$t`${READ.length} outlets: ${nR('national')} that report for the whole country, ${nR('boston')} from the Boston region and ${nR('missouri')} from Missouri. They were chosen by a written rule (see <a href="#/method">Method</a>). Most of the best-known names are missing because their rules bar automated reading. Each outlet's page lists its forecasts on open and decided questions.`}</p>
  ${Object.entries(REGIONS).map(([k, v]) => `<h3 class="region">${$t(v)}</h3><div class="grid3 cards">${OIDS.filter(o => OUT[o].region === k).map(card).join('')}</div>`).join('')}</section>`;
  return `<h1>${$t`Outlets`}</h1>${periodRow()}<div class="one">${board('outlet', '', state.mode)}${rankNote()}</div>
  <section class="section"><h2>${$t`Who is read`}</h2><p class="sub">${$t`Fourteen outlets. Ten were first read on 12 Dec 2026 in two rounds. Round 1: DIE ZEIT, DER SPIEGEL, BILD, FAZ, Süddeutsche Zeitung. Round 2: WELT, then the four next most important news sites by a stated rule (see <a href="#/method">Method</a>): t-online and FOCUS online (largest reach), tagesschau.de (public broadcaster) and taz (to cover the left end of the spectrum). ZDFheute, Berliner Zeitung, n-tv and Junge Freiheit followed on 29 Dec 2026 and count from that day. Each outlet's page lists its forecasts on open and decided questions.`}</p><div class="grid3 cards">${cards}</div></section>`;
}

function pageOutlet(o) {
  if (!OUT[o]) return $t('<h1>Not found</h1>');
  const fs = F.filter(f => f.outlet === o), st = JB.scan_stats[o] || {};   // outlets added after the pilot have no pilot scan
  const row = scoreRows('outlet', '', hard(), o)[0];
  const js = JB.journalists.filter(j => j.outlets.includes(o));
  const openF = fs.filter(f => outcomeOf(f.q) == null), resF = fs.filter(f => outcomeOf(f.q) != null);
  return `<div class="qhead"><span class="chip">${esc(OUT[o].kind)}</span><a class="chip" href="${esc(OUT[o].home || 'https://www.' + OUT[o].site)}" target="_blank" rel="noopener">${esc(OUT[o].site)}</a></div>
  <h1 class="ohead">${logo(o, 'big')}${esc(OUT[o].name)}</h1>
  ${periodRow()}
  ${scoreSummary(row)}
  ${pointsSection('outlet', o)}
  <div class="grid2 ogrid section">
    <div class="card"><h3>${$t`How it was scanned`}</h3><p class="small">${esc(OUT[o].access)}</p>
      <div class="kv">${st.fetched != null ? `<div>${$t`Links found`}</div><div class="num">${st.links_found}</div><div>${$t`Pages read`}</div><div class="num">${st.fetched}</div>` : ''}
      ${st.access_free != null ? `<div>${$t`Free / paywalled`}</div><div class="num">${st.access_free} / ${st.access_paid || 0}${st.access_unknown ? ` ${$t`/ ${st.access_unknown} not flagged`}` : ''}</div>` : ''}
      ${st.rss_teasers ? `<div>${$t`RSS teasers`}</div><div class="num">${st.rss_teasers}</div>` : ''}
      <div>${$t`Forecast articles`}</div><div class="num">${new Set(fs.map(f => f.article)).size}</div></div>
      <p class="sub" style="margin-top:8px">${$t`<a href="#/scan">Scan log →</a> · <a href="#/checks">Coding profile →</a>`}</p></div>
    <div class="card"><h3>${$t`Journalists with forecasts`}</h3><ul class="list cols">${js.map(j => { const n = F.filter(f => f.journalists.includes(j.id)).length; return `<li><a href="#/j/${j.id}">${esc(j.name)}</a> <span class="muted small num" data-tip="${$t`${n} forecast${n > 1 ? 's' : ''}`}">${n}</span></li>`; }).join('') || (fs.length ? $t('<li class="muted">Desk and agency copy only.</li>') : $t('<li class="muted">None yet.</li>'))}</ul></div>
  </div>
  <section class="section card"><h3>${$t`Forecasts on open questions (${openF.length})`}</h3>${openF.length ? forecastTable(openF, { showOutlet: false }) : $t('<p class="muted small">None yet.</p>')}</section>
  <section class="section card"><h3>${$t`Forecasts on decided questions (${resF.length})`}</h3>${resF.length ? forecastTable(resF, { showOutlet: false }) : $t('<p class="muted small">None yet.</p>')}</section>`;
}

function pageJournalists() {
  return `<h1>${$t`Journalists`}</h1><p class="sub">${$t(US ? 'Named authors of forecast-bearing articles. Agency copy (AP, Reuters, AFP …) and desk credits count for the outlet only.' : 'Named authors of forecast-bearing articles. Agency copy (dpa, AFP, Reuters …) and desk credits count for the outlet only.')}</p>
  ${periodRow(true)}<div class="one">${board('journalist', '', state.mode)}${rankNote()}</div>`;
}

function pageJournalist(j) {
  const p = J[j];
  if (!p) return $t('<h1>Not found</h1>');
  const fs = F.filter(f => f.journalists.includes(j));
  const row = scoreRows('journalist', '', hard(), j)[0];
  const openF = fs.filter(f => outcomeOf(f.q) == null), resF = fs.filter(f => outcomeOf(f.q) != null);
  return `<div class="qhead">${p.outlets.map(o => `<span class="chip">${outletLink(o)}</span>`).join('')}</div>
  <h1>${esc(p.name)}</h1>${periodRow()}${scoreSummary(row)}
  ${pointsSection('journalist', j)}
  <section class="section card"><h3>${$t`Forecasts on open questions (${openF.length})`}</h3>${openF.length ? forecastTable(openF, { showByline: false }) : $t('<p class="muted small">None yet.</p>')}</section>
  <section class="section card"><h3>${$t`Forecasts on decided questions (${resF.length})`}</h3>${resF.length ? forecastTable(resF, { showByline: false }) : $t('<p class="muted small">None yet.</p>')}</section>`;
}

function pageBeats() {
  const cards = Object.entries(BEATS).map(([k, v]) => {
    const qs = QS.filter(q => q.beat === k), n = F.filter(f => Q[f.q].beat === k).length;
    const outs = OIDS.filter(o => qs.some(q => o in standing(q.id, VQ(q.id)).outlets));
    return `<tr><td class="qt"><a href="#/b/${k}">${esc(v)}</a></td><td class="logos wide">${outs.map(o => logo(o)).join('')}</td><td class="r num">${qs.length}</td><td class="r num">${n}</td><td class="r num">${qs.filter(q => outcomeOf(q.id) != null).length}</td></tr>`;
  }).join('');
  return `<h1>${$t`Beats`}</h1><p class="sub">${$t`Each question has one beat, assigned from its subject.`}</p><div class="one"><table><thead><tr><th>${$t`Beat`}</th><th class="wide">${$t`Outlets`}</th><th class="r">${$t`Questions`}</th><th class="r">${$t`Forecasts`}</th><th class="r">${$t`Decided`}</th></tr></thead><tbody>${cards}</tbody></table></div>`;
}

function pageBeat(b) {
  if (!BEATS[b]) return $t('<h1>Not found</h1>');
  const qs = QS.filter(q => q.beat === b).sort((a, c) => (a.closes < c.closes ? -1 : 1));
  return `<div class="qhead">${$t`<a class="chip" href="#/beats">Beats</a>`}</div><h1>${esc(BEATS[b])}</h1>${periodRow(true)}
  <div class="grid2 section"><div class="card">${board('outlet', b, state.mode)}</div><div class="card">${board('journalist', b, state.mode)}</div></div>${rankNote()}
  <section class="section card"><h3>${$t`Questions`}</h3>${questionTable(qs)}</section>`;
}

function pageScan() {
  const st = JB.scan_stats;
  const inLog = o => JB.articles.filter(a => a.outlet === o);
  const sumRows = OIDS.filter(o => st[o]).map(o => {
    const L = inLog(o), fa = new Set(F.filter(f => f.outlet === o).map(f => f.article)).size;
    const c = k => L.filter(a => a.access === k).length;
    return `<tr><td>${outletLink(o)}</td><td class="r num wide">${OUT[o].round}</td><td class="r num">${st[o].links_found}</td><td class="r num">${st[o].fetched}</td><td class="r num wide">${L.length}</td><td class="r num wide">${c('free')}</td><td class="r num wide">${c('paid')}</td><td class="r num wide">${c('teaser')}</td><td class="r num wide">${c('unknown')}</td><td class="r num val">${fa}</td><td class="small muted wide">${esc(OUT[o].access)}</td></tr>`;
  }).join('');
  const t = state.scanText.trim().toLowerCase();
  const arts = JB.articles.filter(a => (!state.scanOutlet || a.outlet === state.scanOutlet) && (!state.scanAccess || a.access === state.scanAccess) && (!state.scanOnly || a.forecasts) && (!t || (a.title + ' ' + a.authors.join(' ')).toLowerCase().includes(t)))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const opt = (v, cur, label) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
  const rows = arts.slice(0, 600).map(a => `<tr><td class="num nowrap c-meta">${fmtD(a.date)}</td><td class="c-meta">${logo(a.outlet)}<span class="nar"> ${esc(OUT[a.outlet].short)}</span></td><td class="c-meta">${accessChip(a)}</td><td class="small c-meta${a.forecasts ? '' : ' last'}">${esc(a.authors.join(', '))}</td><td class="c-full"><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></td><td class="r num c-meta last">${a.forecasts ? `<b class="val">${a.forecasts}</b><span class="nar"> ${a.forecasts === 1 ? $t('forecast') : $t('forecasts')}</span>` : ''}</td></tr>`).join('');
  return `<h1>${$t`Scan log`}</h1>
  ${US ? `<p class="sub">${$t`The articles read for coding, from the outlets' RSS feeds. A site is read only if its robots.txt allows it, and only openly visible text is used: the full text of articles open to everyone, headline and teaser of paywalled or blocked ones and of outlets of which only the feed is read. The log lists metadata only; times are Eastern time.${liveNote()}`}</p>` : `<p class="sub">${$t`What was read on 12 Dec 2026: round 1 at about 20:40 CET, round 2 at about 21:30 CET. Only openly visible text is used: the full text of free articles, and headline plus teaser of paywalled or blocked ones. The log lists metadata only; times are Berlin time.${liveNote()} Daily runs add to this log only the articles they read for coding. The table shows the ten outlets of that day; ZDFheute, Berliner Zeitung, n-tv and Junge Freiheit joined on 29 Dec 2026.`}</p>
  <div class="card tbl-wrap"><table><thead><tr><th>${$t`Outlet`}</th><th class="r wide">${$t`Round`}</th><th class="r">${$t`Links`}</th><th class="r">${$t`Read`}</th><th class="r wide">${$t`In log 9–12 Dec`}</th><th class="r wide">${$t`Free`}</th><th class="r wide">${$t`Paywalled`}</th><th class="r wide">${$t`Teaser only`}</th><th class="r wide">${$t`Not flagged`}</th><th class="r">${$t`Forecast articles`}</th><th class="wide">${$t`Access`}</th></tr></thead><tbody>${sumRows}</tbody></table></div>`}
  <section class="section">
    <div class="controls" style="margin-bottom:10px">
      <label>${$t`Outlet`} <select id="sOutlet">${opt('', state.scanOutlet, $t('All'))}${outletOpts(state.scanOutlet)}</select></label>
      <label>${$t`Access`} <select id="sAccess">${opt('', state.scanAccess, $t('All'))}${opt('free', state.scanAccess, $t('Free'))}${opt('paid', state.scanAccess, $t('Paywalled'))}${opt('teaser', state.scanAccess, $t('Teaser only'))}${opt('unknown', state.scanAccess, $t('Not flagged'))}</select></label>
      <label><input type="checkbox" id="sOnly" ${state.scanOnly ? 'checked' : ''}> ${$t`forecast articles only`}</label>
      <input type="search" id="sText" placeholder="${$t`Search title or author`}" value="${esc(state.scanText)}">
      ${$t`<span class="muted small">${big(arts.length)} articles${arts.length > 600 ? $t(', first 600 shown') : ''}</span>`}
    </div>
    <div class="card tbl-wrap"><table class="scanlist"><thead><tr><th>${$t`Published`}</th><th></th><th>${$t`Access`}</th><th>${$t`Byline`}</th><th>${$t`Title`}</th><th class="r">${$t`Forecasts`}</th></tr></thead><tbody>${rows}</tbody></table></div>
  </section>`;
}
function bindScan() {
  const on = (id, k, ev = 'onchange', get = e => e.target.value) => { const el = document.getElementById(id); if (el) el[ev] = e => { state[k] = get(e); render(); }; };
  on('sOutlet', 'scanOutlet'); on('sAccess', 'scanAccess'); on('sOnly', 'scanOnly', 'onchange', e => e.target.checked);
  const s = document.getElementById('sText');
  if (s) s.onchange = e => { state.scanText = e.target.value; render(); };
}

/* ---------- method: the codebook, rendered from data ---------- */
function codebookTable() {
  const sc = k => SCALES[k].p;
  const row = r => `<tr><td class="nowrap"><span class="chip rule ${r.class}">${minus(r.code)}</span></td><td><b>${esc(r.label)}</b><div class="small muted">${esc(r.text)}</div>${r.cues ? `<div class="cueword">${r.cues.map(c => /^[a-zäöü]/i.test(c) && !/^the /.test(c) ? (US ? '“' + esc(c) + '”' : '„' + esc(c) + '“') : esc(c)).join(', ')}</div>` : ''}</td>
    <td class="r num">${lvTxt(r.level)}</td><td class="r num val"><b>${sc('standard')[r.level + 3]} %</b></td><td class="r num muted">${sc('compressed')[r.level + 3]} %</td><td class="r num muted">${sc('extended')[r.level + 3]} %</td></tr>`;
  const head = `<thead><tr><th>${$t`Rule`}</th><th>${$t`Meaning · cue words`}</th><th class="r">${$t`Level`}</th><th class="r">${$t`Standard`}</th><th class="r">${$t`Compressed`}</th><th class="r">${$t`Extended`}</th></tr></thead>`;
  return `<h3>${$t`C · cue words in the outlet's text`}</h3><div class="tbl-wrap card"><table>${head}<tbody>${CB.rules.filter(r => r.class === 'cue').map(row).join('')}</tbody></table></div>
  <h3 style="margin-top:16px">${$t`P · fact patterns, used only when no cue word applies`}</h3><div class="tbl-wrap card"><table>${head}<tbody>${CB.rules.filter(r => r.class === 'pattern').map(row).join('')}</tbody></table></div>`;
}

function pageMethod() {
  const nCue = F.filter(f => f.cls === 'cue').length;
  return `<div class="prose">
  <h1>${$t`Method`}</h1>
  <p class="lede">${$t`Every probability on this site is the output of a fixed rule applied to one statement in one article. The rules are the same for every outlet and are published below, so a single reading can be wrong, but not in a way that favours one outlet over another.`}</p>
  <h2 class="section">${$t`1 · Scan`}</h2>
  <p>${US ? $t`${READ.length} outlets are read, chosen by a written rule: articles open without a login or a bot check, no site rule against this kind of reading, a feed that reaches back at least one day and enough articles in it, and a mix of types and political leanings. Most of the best-known US newsrooms bar this kind of reading and are therefore missing; the results describe these outlets, not US journalism as a whole. Where only the feed is open to this use, article pages are left alone. Before every read the program asks the site's robots.txt. A site that bars automated readers, or the readers that AI assistants send for a person, is not read, whatever the reader is called. Only openly visible text is used. The <a href="#/scan">scan log</a> lists every article read for coding, and <code>data/us/OUTLETS.md</code> every outlet considered, with the reason.` : $t`On 12 Dec 2026 the homepages of ten outlets were read and their linked article pages fetched where the site allowed it. Round 1 (about 20:40 CET): DIE ZEIT, DER SPIEGEL, BILD, FAZ, Süddeutsche Zeitung. Round 2 (about 21:30 CET): WELT, as requested, plus four outlets chosen by a stated rule: the two largest German news sites by reach (t-online, FOCUS online), the public broadcaster's news site (tagesschau.de), and taz, so that the left end of the spectrum is covered. n-tv.de was the runner-up. Only openly visible text is used. SZ article pages were blocked by a bot check, which was not bypassed; SZ enters through its RSS teasers and open agency pages. ZDFheute, Berliner Zeitung, n-tv and Junge Freiheit were added on 29 Dec 2026: of 18 further outlets checked, only these four had article pages open to read, no rule against this kind of reading and enough articles a day in a feed that reaches back at least one day. They count from that day; older articles are not read back in. The <a href="#/scan">scan log</a> lists every article.`}</p>

  <h2 class="section">${$t`2 · From an article to a probability`}</h2>
  <ol>${CB.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  <p>${$t`The coder is a language model (Claude) working through these steps; it writes a paraphrase of the coded statement, the rule, the cue word and any adjustment. The build script computes the level from the rule and the adjustments and checks that every reading points to exactly one article in the scan log. ${nCue} of ${F.length} readings rest on a cue word; the rest on a fact pattern.`}</p>

  <h2 class="section">${$t`3 · The codebook (version ${esc(CB.version)})`}</h2>
  ${US ? `<p class="sub">${$t`Rules, levels and adjustments are the same as in the German edition from 13 Dec 2026. Only the cue words are in English; they were fixed on ${fmtD(CB.adopted)}, before the first article was read. The test behind these rules used German articles, so a blind second coder for the English ones is still to come.`}</p>` : LIVE && LIVE.codebook ? `<p class="sub">${$t`Readings coded from 13 Dec 2026 use codebook ${esc(LIVE.codebook.version)}, adopted after a test fixed in advance (see <a href="#/checks">Bias checks</a>). It keeps the levels and scale below, defines deciders, occasions and steps, and adds A3 (no timing: cap at level ±2). The pilot readings of 12 Dec stay under version ${esc(CB.version)}. Full text: data/codebook_1.1.json and CODEBOOK_1.1_DRAFT.md in the project.`}</p>` : ''}
  <p>${$t`Seven levels, mapped to fixed probabilities. The standard scale is used for every number on the site; the two other scales are robustness checks, selectable on the <a href="#/checks">checks page</a> and on the overview.`}</p>
  ${codebookTable()}
  <h3 style="margin-top:16px">${$t`Adjustments`}</h3>
  <ul>${CB.adjustments.map(a => `<li><b>${a.code} ${esc(a.label)}.</b> ${esc(a.text)}</li>`).join('')}</ul>
  <h3 style="margin-top:16px">${$t`Why these numbers`}</h3>
  <p>${$t`People read verbal probability words in fairly stable, roughly linear ways, but with wide individual spread. The scale follows four sources:`}</p>
  <ul>${CB.anchors.map(a => `<li><b>${esc(a.ref)}.</b> ${esc(a.use)}</li>`).join('')}</ul>
  <p class="sub">${$t`The Kent and ICD 203 values are given as widely reported; they were not checked against the original documents in this pilot.`}</p>
  <p>${$t`The scale stops at 5 and 95 %: newspaper language rarely supports more, and a wrong 95 % already costs about −330 points.`}</p>

  <h2 class="section">${$t`4 · Same question?`}</h2>
  <p>${US ? $t`Statements are mapped to one question when they bear on the same event with the same resolution, however they phrase it. Close neighbours stay separate when they can resolve differently, such as a bill passing one chamber and the same bill becoming law. Each question page shows its matching judgement and the articles considered but not coded.` : $t`Statements are mapped to one question when they bear on the same event with the same resolution, however they phrase it. Close neighbours stay separate when they can resolve differently: Heil's election (Q02) and the timing of a co-chair nomination (Q03); a ceasefire (Q06) and a prisoner exchange (Q07). Each question page shows its matching judgement and the articles considered but not coded.`}</p>

  <h2 class="section">${$t`5 · Scoring`}</h2>
  <p>${$t`For the outcome that occurs, with p the forecaster's probability of that outcome, clamped to [0.001, 0.999]:`}</p>
  <span class="formula">${$t`score = 100 × (1 + log₂ p)`}</span>
  <p>${$t`A confident correct forecast earns about +100, 50 % earns 0, and a confident wrong forecast earns about −900 (−330 at the codebook's 95 % cap). The rule is symmetric, so how a question is phrased (YES or NO) does not change anyone's score.`}</p>
  <span class="formula">${$t`relative = 100 × (log₂ p − log₂ p̄)`}</span>
  <p>${$t`p̄ is the consensus: the mean of the outlets' standing forecasts on that question, one vote per outlet, so five articles averaging 25 % make 25 % worth 0 points. It exists only where at least two outlets forecast the question. An outlet's standing forecast is the mean, over its bylines, of each byline's latest reading; a journalist's is their latest reading.`}</p>
  <p>${US ? $t`Points, hit rate, confidence and vagueness count only articles from the chosen period. The default starts with the first articles read, on ${fmtD(STAGES[0])}. If outlets join later, it moves to their first day once 20 decided questions have an article published since then. An outlet is ranked only if it was read during the whole period.` : $t`Points, hit rate, confidence and vagueness count only articles from the chosen period. The default starts on the day from which the reading and the set of outlets stayed the same: 13 Dec 2026, when the daily runs began. It moves to 29 Dec 2026, when four outlets joined, once 20 decided questions have an article published since then. An outlet is ranked only if it was read during the whole period.`}</p>
  <p>${$t`Confidence is the average distance from the open middle: 50 % leaves everything open, 100 % is certain, whichever way it points. Vague is the share of statements coded as open (C0), “could” (C−1) or facts without a tendency (P0). Both are averaged per article, on open and decided questions.`}</p>

  <h2 class="section">${$t`6 · Attribution`}</h2>
  <p>${US ? $t`Named authors are credited as journalists, every co-author in full. Agency credits (AP, Reuters, AFP, Bloomberg, States Newsroom, KFF Health News and others) and desk credits (“Staff”, “Editorial board”) count for the outlet only. German and US outlets never share a ranking.` : $t`Named authors are credited as journalists, every co-author in full. Agency credits (dpa, AFP, Reuters, epd, KNA, SID) and desk credits (“DER SPIEGEL”, “WELT”, “tagesschau.de”, “ZDFheute”, “FOCUS-online-Redaktion”, ARD studios) count for the outlet only.`}</p>

  <h2 class="section">${$t`7 · Safeguards against bias, and what is still missing`}</h2>
  <ul>
    <li>${US ? $t`<b>In place:</b> one fixed scale; levels computed, not typed; mirrored cues for opposite events; a precedence rule for articles with several statements; a log of articles considered and not coded; coder flags where the rule seems to misread an article (the rule's value still stands); a hash of the codebook; robustness scales and a strict variant. All are shown on the <a href="#/checks">checks page</a>.` : $t`<b>In place:</b> one fixed scale; levels computed, not typed; mirrored cues for opposite events; a precedence rule for articles with several statements; a log of articles considered and not coded; coder flags where the rule seems to misread an article (the rule's value still stands); a hash of the coded files; robustness scales and a strict variant. All are shown on the <a href="#/checks">checks page</a>.`}</li>
    ${SECOND ? `<li>${$t`<b>Blind second coder:</b> every reading was coded again from the article text with outlet and bylines masked. Agreement on the levels: Krippendorff's α ${fx(SECOND.stats.alpha_interval, 2)} (95 % interval ${SECOND.stats.alpha_interval_ci.map(x => fx(x, 2)).join('–')}); ${SECOND.stats.p_outlet >= 0.05 && SECOND.stats.p_outlet_conf >= 0.05 ? $t('no outlet stands out in direction or confidence') : $t('the gap between the codings differs between outlets more than chance would explain')}. Both coders are the same language model, so a human coder on a sample is the stronger test still to come. Details on the <a href="#/checks">checks page</a>.`}</li>`
    : `<li>${$t`<b>Missing:</b> a second coder who does not see the outlet's name, and an agreement statistic (Krippendorff's α) on the levels. Until then, the coding is one coder's application of the rules.`}</li>`}
    <li>${$t`<b>Question selection:</b> questions come from what the articles bear on. Outlets that write fewer forward-looking statements get fewer questions, not lower scores; outlets with more paywalled text enter more often through teasers.`}</li>
    <li>${$t`<b>Timing:</b> later articles know more. A fair comparison needs time-weighted scoring, which this pilot does not do.`}</li>
    <li>${$t`<b>Scope:</b> ${US ? $t`${LIVE.runs.length} run${LIVE.runs.length === 1 ? '' : 's'} over the outlets' feeds` : LIVE && LIVE.runs.length ? `${$t`one evening of articles plus ${LIVE.runs.length} daily run${LIVE.runs.length > 1 ? 's' : ''}`}` : $t('one evening of articles')}; ${nResolved() ? `${$t`${nResolved()} question${nResolved() > 1 ? 's' : ''} resolved`}` : $t('no question has resolved')}. The data are not evidence about any outlet or journalist.`}</li>
  </ul>

  <h2 class="section">${$t`8 · Reproduce`}</h2>
  <p>${US ? $t`<code>data/us/codebook.json</code> holds the rules and scales, <code>data/us/live</code> the questions, readings, articles considered and outcomes. The scripts are those of the German edition, called with <code>--edition us</code>.` : $t`<code>data/codebook.json</code> holds the rules and scales; <code>data/questions.json</code> the questions with their derivation notes; <code>data/forecasts.json</code> the coded readings; <code>data/exclusions.json</code> the selection log. <code>pipeline/build_scanlog.py</code> builds the scan log, <code>pipeline/build_app_data.py</code> computes the levels and writes <code>app/data.js</code>. To resolve a question, set <code>outcome</code> (1 or 0) in <code>questions.json</code> and rebuild.`}</p>
  </div>`;
}

/* ---------- checks: is the measure biased? ---------- */
const VARIANTS = [['standard', false, 'first'], ['compressed', false, 'first'], ['extended', false, 'first'],
  ['standard', true, 'first'], ['compressed', true, 'first'], ['extended', true, 'first'],
  ['standard', false, 'second'], ['standard', true, 'second']]
  .map(([scale, strict, coder]) => ({ scale, strict, coder })).filter(v => SECOND || v.coder === 'first');
const varHead = (first, last) => `<tr><th rowspan="2">${first}</th><th class="grp" colspan="3">${$t`First coder, all readings`}</th><th class="grp" colspan="3">${$t`First coder, strict`}</th>${SECOND ? $t('<th class="grp" colspan="2">Second coder, blind</th>') : ''}<th rowspan="2" class="${last === 'Range' ? 'r' : ''}">${last}</th></tr>
  <tr>${VARIANTS.map(v => `<th class="r">${v.coder === 'second' ? (v.strict ? $t('Strict') : $t('All')) : SCALES[v.scale].label}</th>`).join('')}</tr>`;

/* codebook 1.1 adoption test: two fresh blind coders under the draft, compared with each other */
function test11Section() {
  const T = T11.test, B = T11.baseline_1_0, C = T11.criteria, p100 = x => x == null ? '—' : `${Math.round(x * 100)} %`;
  const ci = (a, c) => `${fx(a, 2)} <span class="muted">(${fx(c[0], 2)}–${fx(c[1], 2)})</span>`;
  const row = (k, label, now, base) => `<tr><td><b>${k}</b> ${esc(label)}</td><td class="r num val">${now}</td><td class="r num">${base}</td><td class="r">${C[k].ok ? $t('met') : $t('<b class="miss">not met</b>')}</td></tr>`;
  const crit = `<div class="tbl-wrap"><table><thead><tr><th>${$t`Criterion, fixed before coding`}</th><th class="r">${$t`1.1: coder A vs B`}</th><th class="r">${$t`1.0: first vs blind second`}</th><th class="r">${$t`Result`}</th></tr></thead><tbody>
    ${row('C1', $t('α on the levels ≥ 0.83, lower end of interval > 0.667'), ci(T.alpha, T.alpha_ci), ci(B.alpha, B.alpha_ci))}
    ${row('C2', $t('same level on fact-pattern readings ≥ 70 %'), `${$t`${p100(T.pattern_exact)} <span class="muted">of ${T.n_pattern}</span>`}`, `${$t`${p100(B.pattern_exact)} <span class="muted">of ${B.n_pattern}</span>`}`)}
    ${row('C3', $t('agreement on A2 and on A3 ≥ 85 % each'), `${p100(T.a2)} · ${p100(T.a3)}`, `${$t`${p100(B.a2)} · <span class="muted">no A3</span>`}`)}
    ${row('C4', $t('no outlet tilt (p ≥ 0.05, direction and confidence)'), `p = ${fx(T.p_direction, 2)} · ${fx(T.p_confidence, 2)}`, `p = ${fx(B.p_direction, 2)} · ${fx(B.p_confidence, 2)}`)}
    ${row('C5', $t('both code or both exclude ≥ 85 %'), p100(T.inclusion), p100(B.inclusion))}
  </tbody></table></div>`;
  const failed = Object.keys(C).filter(k => !C[k].ok);
  const verdict = T11.adopted
    ? $t('All five criteria hold, so codebook 1.1 is in force for readings coded from 13 Dec 2026; the frozen 1.0 readings of the pilot stay as they are. A and B are two instances of the same model, which can agree more with each other than two people would; a human coder on a sample remains the stronger test.')
    : `${$t`Criteria ${failed.join(', ')} ${failed.length > 1 ? 'are' : 'is'} not met, so codebook 1.1 is not adopted. Codebook 1.0 stays in force and every reading on this site remains a 1.0 reading.`}`;
  const cons = T11.consensus, qids = Object.keys(cons.A_1_1).filter(q => cons.first_1_0[q] != null && cons.second_1_0[q] != null && cons.B_1_1[q] != null);
  const spread = q => { const v = [cons.first_1_0[q], cons.second_1_0[q], cons.A_1_1[q], cons.B_1_1[q]]; return Math.max(...v) - Math.min(...v); };
  const consRows = qids.sort((a, b) => spread(b) - spread(a)).map(q => `<tr><td><a href="#/q/${q}">${esc(Q[q].title)}</a></td>${['first_1_0', 'second_1_0', 'A_1_1', 'B_1_1'].map(k => `<td class="r num">${Math.round(cons[k][q])} %</td>`).join('')}<td class="r num val">${Math.round(spread(q))}</td></tr>`).join('');
  const FB = Object.fromEntries(F.map(f => [f.id, f]));
  const cell = x => `${codeChip(x.rule)}${x.level != null ? ` <b class="val num">${SCALES.standard.p[x.level + 3]} %</b>` : ''}${(x.adjust || []).map(a => ` <span class="chip">${a}</span>`).join('')}<div class="muted small" style="margin-top:4px">${esc(x.statement || x.exclude_reason || '')}</div>`;
  const dRows = Object.entries(T11.differ).map(([id, d]) => { const f = FB[id]; return f ? `<tr><td><a href="#/q/${f.q}">${esc(Q[f.q].title)}</a><div class="small">${outletLink(f.outlet)} · ${fmtD(f.date)}</div></td><td>${cell(d.A)}</td><td>${cell(d.B)}</td></tr>` : ''; }).join('');
  return `<section class="section card">
    <div class="section-head"><h3>${$t`Codebook 1.1 adoption test`}</h3>${$t`<span class="muted small">Plan fixed ${esc(T11.plan_fixed)} · compared ${esc(T11.created)}</span>`}</div>
    <p class="small">${$t`${esc(T11.design)} The criteria, the comparison script and hashes of every input were recorded before either coder started. The 1.0 column applies the same script to the two 1.0 codings above.`}</p>
    <p class="small"><b>${T11.adopted ? $t('Adopted.') : $t('Not adopted.')}</b> ${verdict}</p>
    ${crit}
    <div class="tiles" style="margin-top:12px">
      <div class="tile"><div class="v">${p100(T.exact)}</div><div class="l">${$t`same level, ${T.n_pairs} readings both coded (1.0: ${p100(B.exact)})`}</div></div>
      <div class="tile"><div class="v">${p100(T.within1)}</div><div class="l">${$t`within one level (1.0: ${p100(B.within1)})`}</div></div>
      <div class="tile"><div class="v">${fx(T.mean_abs_p, 1)}</div><div class="l">${$t`mean gap in percentage points (1.0: ${fx(B.mean_abs_p, 1)})`}</div></div>
      <div class="tile"><div class="v">${T.excluded_1} · ${T.excluded_2}</div><div class="l">${$t`readings coder A and coder B found no statement in, of ${F.length}`}</div></div>
    </div>
    <h3 style="margin-top:16px">${$t`Consensus under each coding`}</h3>
    <div class="tbl-wrap"><table><thead><tr><th>${$t`Question`}</th><th class="r">${$t`1.0 first`}</th><th class="r">${$t`1.0 blind`}</th><th class="r">1.1 A</th><th class="r">1.1 B</th><th class="r">${$t`Range`}</th></tr></thead><tbody>${consRows}</tbody></table></div>
    <p class="sub" style="margin-top:8px">${$t`Standard scale, all readings, one vote per outlet. Only the 1.0 first coding is used on the rest of the site.`}</p>
    ${dRows ? `<h3 style="margin-top:16px">${$t`Where A and B part by two levels or more, or one excludes`}</h3>
    <div class="tbl-wrap"><table><thead><tr><th>${$t`Question`}</th><th>${$t`Coder A`}</th><th>${$t`Coder B`}</th></tr></thead><tbody>${dRows}</tbody></table></div>` : ''}
  </section>`;
}

/* review of the daily runs: withdrawn and recoded readings, open points */
function reviewSection() {
  const R = LIVE.review, last = R.reviews[R.reviews.length - 1], n = R.reviews.length;
  const sum = k => R.reviews.reduce((t, r) => t + (Array.isArray(r[k]) ? r[k].length : (r[k] || 0)), 0);
  const FB = Object.fromEntries(F.map(f => [f.id, f]));
  const qCell = (id, title) => Q[id] ? `<a href="#/q/${id}">${esc(Q[id].title)}</a>` : `${$t`${esc(title || id)} <span class="muted">(left the benchmark)</span>`}`;
  const wRows = R.withdrawn.map(w => `<tr><td>${qCell(w.q, w.q_title)}<div class="small">${outletLink(w.outlet)} · ${fmtD(w.date)}</div></td><td>${codeChip(w.rule)}${w.adjust.map(x => ` <span class="chip lite">${x}</span>`).join('')}<div class="muted small" style="margin-top:4px">${esc(w.evidence)}</div></td><td class="small">${esc(w.reason)}</td></tr>`).join('');
  const rc = R.recoded.map(id => FB[id]).filter(Boolean);
  const rRows = rc.map(f => `<tr><td>${qCell(f.q)}<div class="small">${outletLink(f.outlet)} · ${fmtD(f.date)}</div></td><td>${ruleChip(f)}${f.adjust.map(x => ` <span class="chip lite">${x}</span>`).join('')}</td><td class="small">${esc(f.corrected.reason)}</td></tr>`).join('');
  const yn = o => o === 1 ? $t('Yes') : $t('No');
  const sRows = (R.resolutions_corrected || []).map(c => `<tr><td>${qCell(c.q, c.q_title)}</td><td>${yn(c.before.outcome)} → <b>${yn(c.outcome)}</b></td><td class="small">${esc(c.reason)}</td></tr>`).join('');
  const nq = sum('questions_checked'), nr = sum('resolutions_checked'), dq = (R.dropped_questions || []).length;
  return `<section class="section card">
    <div class="section-head"><h3>${$t`Review of the daily runs`}</h3>${$t`<span class="muted small">${n === 1 ? $t('One review') : `${$t`${n} reviews`}`}, last ${esc(last.date)}</span>`}</div>
    <p class="small">${$t`Once a week a separate session checks the daily runs' readings against the article text and the codebook, and their resolutions against the sources. Readings and resolutions are never edited: a correction is logged with its reason, and the original stays visible here. Only clear breaches of a written rule are corrected; judgement calls stay as coded and are listed as open points. In total, ${sum('readings_checked')} readings, ${nq} new question${nq === 1 ? '' : 's'} and ${nr} resolution${nr === 1 ? '' : 's'} were checked: ${R.withdrawn.length} readings withdrawn, ${R.recoded.length} recoded${sRows ? `${$t`, ${R.resolutions_corrected.length} resolution${R.resolutions_corrected.length === 1 ? '' : 's'} corrected`}` : ''}${dq ? `${$t`, ${dq} question${dq === 1 ? '' : 's'} left the benchmark because no reading remained`}` : ''}. Last reviewer: ${esc(last.by)}.`}</p>
    ${wRows ? `<h3 style="margin-top:12px">${$t`Withdrawn`}</h3><div class="tbl-wrap"><table><thead><tr><th>${$t`Question`}</th><th>${$t`As coded`}</th><th>${$t`Why withdrawn`}</th></tr></thead><tbody>${wRows}</tbody></table></div>` : ''}
    ${rRows ? `<h3 style="margin-top:16px">${$t`Recoded`}</h3><div class="tbl-wrap"><table><thead><tr><th>${$t`Question`}</th><th>${$t`Now`}</th><th>${$t`Why`}</th></tr></thead><tbody>${rRows}</tbody></table></div>` : ''}
    ${sRows ? `<h3 style="margin-top:16px">${$t`Resolutions corrected`}</h3><div class="tbl-wrap"><table><thead><tr><th>${$t`Question`}</th><th>${$t`Outcome`}</th><th>${$t`Why`}</th></tr></thead><tbody>${sRows}</tbody></table></div>` : ''}
    ${last.open_points.length ? `<h3 style="margin-top:16px">${$t`Open points for the codebook and the procedure`}</h3><p class="muted small">${$t`From the last review; they wait for a decision and change nothing until then.`}</p><ul class="small checks-list">${last.open_points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  </section>`;
}

/* blind second coder: agreement with the first coder */
function secondSection() {
  const S = SECOND.stats, fmt2 = x => (x < 0 ? '−' : '') + fx(Math.abs(x), 2), sgn = x => (x > 0.005 ? '+' : x < -0.005 ? '−' : '±') + fx(Math.abs(x), 2);
  const a = S.alpha_interval, ci = S.alpha_interval_ci;
  const verdict = a >= 0.8 && ci[0] >= 0.8 ? $t('This meets the bar Krippendorff sets for reliable data (0.8).')
    : a >= 0.8 ? `${$t`The estimate meets the bar Krippendorff sets for reliable data (0.8), but the interval reaches down to ${fx(ci[0], 2)}, so these ${S.n_pairs} readings do not yet establish it.`}`
    : a >= 0.667 ? $t('This is above the floor Krippendorff names for tentative conclusions (0.667) but below his bar for reliable data (0.8).')
      : $t('This is below the floor Krippendorff names for tentative conclusions (0.667).');
  const outs = OIDS.filter(o => S.by_outlet[o]);
  const D = Math.max(1, Math.ceil(2 * Math.max(...outs.map(o => Math.abs(S.by_outlet[o].mean) + 2 * (S.by_outlet[o].se || 0)))) / 2);
  const t = x => (x + D) / (2 * D);
  const rows = outs.map(o => {
    const g = S.by_outlet[o], lo = t(g.mean - 2 * (g.se || 0)), hi = t(g.mean + 2 * (g.se || 0));
    return `<div>${outletLink(o)}</div><div><div class="strip" style="height:30px"><i class="gl" style="left:${xCss(0)}"></i><i class="gl mid" style="left:${xCss(0.5)}"></i><i class="gl" style="left:${xCss(1)}"></i>
      <i class="wh" style="left:${xCss(lo)};width:calc(${(hi - lo).toFixed(4)} * (100% - ${2 * SPAD}px))"></i>
      <span class="mk" tabindex="0" style="left:${xCss(t(g.mean))};top:15px" data-tip="${esc(`${$t`${OUT[o].short}: first minus second coder ${sgn(g.mean)} levels on average over ${g.n} readings; same level in ${Math.round(g.exact * 100)} %. Whisker: ±2 standard errors.`}`)}"><img src="${esc(OUT[o].logo)}" alt="${esc(OUT[o].short)}"></span></div></div>
      <div class="v val">${sgn(g.mean)}</div><div class="v val">${sgn(g.conf)}</div><div class="v muted">${g.n}</div>`;
  }).join('');
  const multi = QS.filter(q => standing(q.id, { scale: 'standard', strict: false, coder: 'first' }).nOut > 1);
  const cd = multi.map(q => ({ q, c1: standing(q.id, { scale: 'standard', strict: false, coder: 'first' }).consensus, c2: standing(q.id, { scale: 'standard', strict: false, coder: 'second' }).consensus }))
    .filter(x => x.c2 != null).map(x => ({ ...x, d: Math.abs(x.c1 - x.c2) * 100 })).sort((x, y) => y.d - x.d);
  const cdMean = mean(cd.map(x => x.d)), cdBig = cd.filter(x => x.d >= 15);
  const hot = {};
  [...S.big, ...S.none_items].forEach(id => { const f = F.find(x => x.id === id); if (f) hot[f.q] = (hot[f.q] || 0) + 1; });
  const [hq, hn] = Object.entries(hot).sort((x, y) => y[1] - x[1])[0] || [];
  const bc = S.by_class, bi = S.by_input;
  const lessons = `<h3 style="margin-top:16px">${$t`Where the coders part`}</h3>
    <ul class="small checks-list">
      <li>${$t`<b>Fact patterns more than cue words.</b> Readings resting on a cue word got the same level from both coders in ${Math.round(bc.cue.exact * 100)} % of cases, readings resting on a fact pattern in ${Math.round(bc.pattern.exact * 100)} %. Judging whether reported facts lean towards YES (P+1) or stress obstacles (P−1) leaves more room than recognising a word.`}</li>
      ${bi.teaser ? `<li>${$t`<b>Teasers.</b> On the ${bi.teaser.n} readings from headline and teaser, the first coder read the text ${sgn(bi.teaser.mean)} levels further towards YES and agreed on the level in ${Math.round(bi.teaser.exact * 100)} %; in ${S.none_items.filter(id => (F.find(x => x.id === id) || {}).teaser).length} more teaser readings the second coder found no statement at all. The strict variant leaves teaser readings out.`}</li>` : ''}
      <li>${$t`<b>The weak-inference cap.</b> The coders agree on whether A2 applies in ${Math.round(S.a2_agree * 100)} % of readings, the least of all coding decisions.`}</li>
      ${hn > 1 && hq === 'Q10' ? `<li>${$t`<b>One question.</b> ${hn} of the ${S.big.length + S.none_items.length} largest disagreements concern <a href="#/q/${hq}">${esc(Q[hq].title)}</a>: reports that Länder want to examine a ban were read by the first coder as a missing earlier step and by the blind coder as momentum. The codebook does not yet say how to code steps that only prepare a decision.`}</li>` : ''}
    </ul>
    <p class="sub">${T11 ? `${$t`A draft codebook 1.1 addresses these points (in the project folder: CODEBOOK_1.1_DRAFT.md). It was tested with two fresh blind coders against criteria fixed in advance; the result is in the next section.`}` : $t('A draft codebook 1.1 addresses these points (in the project folder: CODEBOOK_1.1_DRAFT.md). It is not in force: it is adopted only if two fresh blind coders agree more under it, by criteria fixed in advance. Codebook 1.0 and its readings stay as frozen; 1.1 readings would get their own freeze and count only for questions that close after it.')}</p>`;
  const axis = `<div class="axhead" aria-hidden="true"><span style="left:${xCss(0)}">−${D}</span><span style="left:${xCss(0.5)}">0</span><span style="left:${xCss(1)}">+${D}</span></div>`;
  const L = CB.levels, maxc = Math.max(...Object.values(S.confusion));
  const conf = `<table class="confusion"><thead><tr><th>${$t`First ↓ · Second →`}</th>${L.map(l => `<th class="r">${lvTxt(l)}</th>`).join('')}</tr></thead><tbody>${L.map(x => `<tr><th>${lvTxt(x)}</th>${L.map(y => {
    const c = S.confusion[`${x}|${y}`];
    return `<td class="r num${x === y ? ' diag' : ''}" style="${c ? `${`background:color-mix(in srgb, var(--ink) ${Math.round(8 + 62 * c / maxc)}%, transparent);${c / maxc > 0.5 ? 'color:#fff;' : ''}`}` : ''}">${c || ''}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table>`;
  const grpTable = (title, g, label) => `<table><thead><tr><th>${title}</th><th class="r">n</th><th class="r">${$t`Same level`}</th><th class="r">${$t`Mean first − second`}</th></tr></thead><tbody>${Object.entries(g).map(([k, v]) => `<tr><td>${esc(label[k] || k)}</td><td class="r num">${v.n}</td><td class="r num">${Math.round(v.exact * 100)} %</td><td class="r num val">${sgn(v.mean)}</td></tr>`).join('')}</tbody></table>`;
  const FB = Object.fromEntries(F.map(f => [f.id, f]));
  const dis = [...S.big, ...S.none_items].map(id => FB[id]).filter(Boolean);
  const v1 = { scale: 'standard', strict: false, coder: 'first' }, v2 = { ...v1, coder: 'second' };
  const disRows = dis.map(f => `<tr><td><a href="#/q/${f.q}">${esc(Q[f.q].title)}</a><div class="small">${outletLink(f.outlet)} · ${fmtD(f.date)}</div></td>
    <td>${ruleChip(f)} <b class="val num">${pct(pAt(f, v1))}</b><div class="muted small" style="margin-top:4px">${esc(f.evidence)}</div></td>
    <td>${codeChip(f.second.rule)}${f.second.level != null ? ` <b class="val num">${pct(pAt(f, v2))}</b>` : ''}<div class="muted small" style="margin-top:4px">${esc(f.second.statement || '')}</div></td></tr>`).join('');
  return `<section class="section card">
    <div class="section-head"><h3>${$t`Blind second coder`}</h3>${$t`<span class="muted small">Compared ${esc(SECOND.created)}</span>`}</div>
    <p class="small">${$t`${esc(SECOND.coder)}. ${esc(SECOND.blinding)} ${SECOND.packets ? esc(SECOND.packets) + ' ' : ''}Of the ${S.n_pairs} readings both coders coded, ${S.by_input.full ? S.by_input.full.n : 0} rest on full texts, ${S.by_input.teaser ? S.by_input.teaser.n : 0} on headline and teaser only, ${S.by_input.excerpt ? S.by_input.excerpt.n : 0} on excerpts (Zeit and FAZ: the first coder read the full text in the browser, which was not stored, so these are not a clean comparison).`}</p>
    <div class="tiles">
      <div class="tile"><div class="v">${fx(a, 2)}</div><div class="l">${$t`Krippendorff's α on the levels, ${S.n_pairs} readings (95 % interval ${fx(ci[0], 2)}–${fx(ci[1], 2)})`}</div></div>
      <div class="tile"><div class="v">${fx(S.alpha_same_input, 2)}</div><div class="l">${$t`α where both coders had the same text (${S.n_same_input} full texts and teasers)`}</div></div>
      <div class="tile"><div class="v">${Math.round(S.exact * 100)} %</div><div class="l">${$t`same level`}</div></div>
      <div class="tile"><div class="v">${Math.round(S.within1 * 100)} %</div><div class="l">${$t`within one level`}</div></div>
      <div class="tile"><div class="v">${fx(S.mean_abs_p, 1)}</div><div class="l">${$t`mean gap in percentage points (standard scale)`}</div></div>
      <div class="tile"><div class="v">${S.n_none}</div><div class="l">${$t`readings where the second coder found no statement`}</div></div>
    </div>
    <p class="small" style="margin-top:10px">${$t`${verdict} ${S.alpha_first_pass != null ? `${$t`Before the corrected packets were re-coded, α was ${fx(S.alpha_first_pass, 2)}.`} ` : ''}Ordinal α: ${fx(S.alpha_ordinal, 2)} (${fx(S.alpha_ordinal_ci[0], 2)}–${fx(S.alpha_ordinal_ci[1], 2)}). Same rule code in ${Math.round(S.same_rule * 100)} % of readings, same rule class (cue word or fact pattern) in ${Math.round(S.same_class * 100)} %; agreement on A1 ${Math.round(S.a1_agree * 100)} %, on A2 ${Math.round(S.a2_agree * 100)} %. Mean distance from 0 on the level scale: first coder ${fx(S.mean_abs_level_first, 2)}, second coder ${fx(S.mean_abs_level_second, 2)}.`}</p>
    <h3 style="margin-top:16px">${$t`Did knowing the outlet tilt the first coding?`}</h3>
    <p class="small">${$t`The first coder saw the outlet; the second did not. Favouring an outlet could show in two ways: reading its articles further toward YES or NO than the text supports, or reading them as more confident (further from 50 %), which the log score rewards when right and punishes when wrong. Both are tested by asking whether the gap between the coders differs more between outlets than chance would make it (permutation test, ${big(S.permutations)} shuffles of the outlet labels).`}</p>
    <ul class="small checks-list">
      <li>${$t`Direction: the gaps differ across outlets ${S.p_outlet < 0.05 ? $t('<b>more than chance would explain</b>') : $t('no more than chance would explain')} (p = ${fx(S.p_outlet, 2)}). Overall the first coder sits ${sgn(S.mean_diff)} levels from the second.`}</li>
      <li>${$t`Confidence: the gaps differ across outlets ${S.p_outlet_conf < 0.05 ? $t('<b>more than chance would explain</b>') : $t('no more than chance would explain')} (p = ${fx(S.p_outlet_conf, 2)}). Overall the first coder reads ${(S.mean_abs_level_first - S.mean_abs_level_second) >= 0 ? $t('slightly more') : $t('slightly less')} confidence into the articles (mean distance from level 0: ${fx(S.mean_abs_level_first, 2)} against ${fx(S.mean_abs_level_second, 2)}).`}</li>
    </ul>
    <div class="dotrows diffrows"><div class="hd">${$t`Outlet`}</div><div class="hd">${axis}</div><div class="hd v" data-tip="${$t`Mean of first minus second level`}">${$t`Toward YES`}</div><div class="hd v" data-tip="${$t`Mean of |first level| minus |second level|`}">${$t`More confident`}</div><div class="hd v">n</div>${rows}</div>
    <p class="sub" style="margin-top:6px">${$t`The chart shows direction: mean difference in levels, first coder minus second, with ±2 standard errors; right of 0 means the first coder read the outlet's articles as leaning more toward YES. The next column gives the confidence gap in levels. With ${Math.min(...outs.map(o => S.by_outlet[o].n))} to ${Math.max(...outs.map(o => S.by_outlet[o].n))} readings per outlet the whiskers reach up to ±${fx(Math.max(...outs.map(o => 2 * (S.by_outlet[o].se || 0))), 1)} levels, so a tilt of that size for a single outlet could go unnoticed.`}</p>
    <p class="small" style="margin-top:10px">${$t`Effect on the consensus: on the ${cd.length} questions with two or more outlets, the consensus under the blind coder's readings differs from the first coder's by ${fx(cdMean, 1)} points on average${cdBig.length ? `${$t`; by 15 points or more on ${cdBig.map(x => `<a href="#/q/${x.q.id}">${x.q.id}</a> (${pct(x.c1)} → ${pct(x.c2)})`).join(', ')}`}` : ''}. The consensus table further down shows every question.`}</p>
    ${lessons}
    <div class="grid2" style="margin-top:14px">
      <div><h3>${$t`Levels: first coder against second coder`}</h3>${conf}<p class="sub" style="margin-top:6px">${$t`Counts of readings; the diagonal is agreement.`}</p></div>
      <div><h3>${$t`By input and by rule class`}</h3>${grpTable($t('Text the second coder saw'), S.by_input, { full: $t('Full text'), teaser: $t('Headline and teaser'), excerpt: $t('Excerpt (Zeit, FAZ)') })}
        <div style="height:12px"></div>${grpTable($t('First coder\'s rule class'), S.by_class, { cue: $t('Cue word (C)'), pattern: $t('Fact pattern (P)') })}</div>
    </div>
    ${dis.length ? `<h3 style="margin-top:16px">${$t`Largest disagreements: two levels or more, or no statement found (${dis.length})`}</h3>
    <div class="tbl-wrap"><table class="pairs"><thead><tr><th>${$t`Question · outlet`}</th><th>${$t`First coder`}</th><th>${$t`Second coder, blind`}</th></tr></thead><tbody>${disRows}</tbody></table></div>` : ''}
  </section>`;
}

function levelHist(fs) {
  const n = fs.length || 1, c = CB.levels.map(l => fs.filter(f => f.level === l).length);
  const max = Math.max(...c, 1), W = 7 * 12, H = 26;
  const bars = c.map((k, i) => `<rect x="${i * 12 + 1}" y="${H - 2 - (k / max) * (H - 6)}" width="10" height="${(k / max) * (H - 6) + 0.01}" rx="2" class="hb${CB.levels[i] === 0 ? ' mid' : ''}"><title>${$t`Level ${lvTxt(CB.levels[i])}: ${k} of ${n}`}</title></rect>`).join('');
  return `<svg class="hist" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${$t`Levels −3 to +3: ${c.join(', ')}`}"><line x1="0" x2="${W}" y1="${H - 1.5}" y2="${H - 1.5}" class="base"/>${bars}</svg>`;
}

function pageChecks() {
  const share = (fs, pred) => (fs.length ? Math.round(100 * fs.filter(pred).length / fs.length) + ' %' : '—');
  const profRows = OIDS.filter(o => F.some(f => f.outlet === o)).map(o => {
    const fs = F.filter(f => f.outlet === o);
    const conf = mean(fs.map(f => Math.abs(pAt(f, { scale: 'standard', strict: false, coder: 'first' }) - 0.5))) * 100;
    return `<tr><td>${outletLink(o)}</td><td class="r num">${fs.length}</td><td class="r num">${share(fs, f => f.cls === 'cue')}</td><td class="r num">${share(fs, f => f.teaser)}</td><td class="r num">${share(fs, f => f.weak)}</td><td class="r num">${share(fs, f => f.adjust.includes('A1'))}</td><td class="r num">${share(fs, f => f.rule === 'C-1')}</td><td class="r num">${fs.filter(f => f.flag).length || ''}</td>
      <td class="r num val">${(m => (m > 0 ? '+' : m < 0 ? '−' : '') + fx(Math.abs(m), 2))(mean(fs.map(f => f.level)))}</td><td class="r num val">${fx(conf, 0)}</td><td>${levelHist(fs)}</td></tr>`;
  }).join('');

  const r1 = F.filter(f => f.p_free != null);
  const dif = f => SCALES.standard.p[f.level + 3] - f.p_free;
  const mae = mean(r1.map(f => Math.abs(dif(f))));
  const big = r1.filter(f => Math.abs(dif(f)) >= 20).sort((a, b) => Math.abs(dif(b)) - Math.abs(dif(a)));
  const r1Rows = OIDS.filter(o => r1.some(f => f.outlet === o)).map(o => {
    const fs = r1.filter(f => f.outlet === o), d = mean(fs.map(dif));
    return `<tr><td>${outletLink(o)}</td><td class="r num">${fs.length}</td><td class="r num">${mean(fs.map(f => f.p_free)).toFixed(0)} %</td><td class="r num">${mean(fs.map(f => SCALES.standard.p[f.level + 3])).toFixed(0)} %</td><td class="r num val">${(d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toFixed(1)}</td><td class="r num">${mean(fs.map(f => Math.abs(dif(f)))).toFixed(1)}</td></tr>`;
  }).join('');

  const multi = QS.filter(q => standing(q.id, VARIANTS[0]).nOut > 1).sort((a, b) => (a.closes < b.closes ? -1 : 1));
  const consRows = multi.map(q => {
    const cs = VARIANTS.map(v => standing(q.id, v).consensus);
    const ok = cs.filter(c => c != null);
    const range = ok.length ? Math.max(...ok) - Math.min(...ok) : null;
    return `<tr><td><a href="#/q/${q.id}">${esc(q.title)}</a></td>${cs.map(c => `<td class="r num">${pct(c)}</td>`).join('')}<td class="r num val">${range == null ? '—' : Math.round(range * 100) + $t(' pts')}</td></tr>`;
  }).join('');

  const anyRes = nResolved() > 0;
  let rankBlock;
  if (!anyRes) {
    rankBlock = `<p class="empty-note">${$t`No question has resolved, so there is no ranking to test yet. Once questions resolve, this table ranks every outlet under all ${VARIANTS.length} variants and marks outlets whose rank changes. ${nextResolutions('')} To try it now, set a test outcome on a question page (it stays in this browser and is labelled as unverified).`}</p>`;
  } else {
    const nIn = QS.filter(q => outcomeOf(q.id) != null && standing(q.id, V0()).nOut).length;
    const ranks = VARIANTS.map(v => {
      const rows = scoreRows('outlet', '', v.coder === 'second' ? v : { ...v, hard: true, ...period() }).filter(r => r.abs != null);
      const vals = rows.map(r => r.abs);
      return Object.fromEntries(rows.map(r => [r.id, { rank: sharedRank(r.abs, vals), abs: r.abs }]));
    });
    const ids = OIDS.filter(o => ranks[0][o]).sort((a, b) => ranks[0][a].rank - ranks[0][b].rank);
    rankBlock = `<div class="tbl-wrap"><table class="variants"><thead>${varHead($t('Outlet'), $t('Stable?'))}</thead><tbody>${ids.map(o => {
      const rs = ranks.map(R => R[o] ? R[o].rank : null);
      const stable = rs.every(x => x === rs[0]);
      return `<tr><td>${outletLink(o)}</td>${ranks.map(R => `<td class="r num">${R[o] ? `<b>${R[o].rank}</b> <span class="val">${scoreTxt(R[o].abs)}</span>` : '—'}</td>`).join('')}<td>${stable ? $t('yes') : $t('<b>rank changes</b>')}</td></tr>`;
    }).join('')}</tbody></table></div>
    <p class="sub" style="margin-top:8px">${$t`Rank (ties share a rank) and mean score per variant, on ${nIn} resolved question${nIn > 1 ? 's' : ''}${QS.some(q => isLocal(q.id)) ? $t(', including outcomes set locally in this browser (not verified)') : ''}. A ranking is reported only if it holds in all ${VARIANTS.length} columns.`} ${US ? $t`Articles ${periodTxt()}.` : $t`The first coder's columns cover articles ${periodTxt()}, the second coder's only the pilot's.`}</p>`;
  }

  const fz = JB.freeze;
  const exRows = JB.exclusions.map(x => `<tr><td>${outletLink(x.outlet)}</td><td>${x.q ? x.q.split(/,\s*/).map(id => `<a href="#/q/${id}">${id}</a>`).join(', ') : $t('<span class="muted">no question</span>')}</td><td><a href="${esc(A[x.article].url)}" target="_blank" rel="noopener">${esc(A[x.article].title)}</a><div class="muted small">${esc(x.reason)}</div></td></tr>`).join('');

  return `<h1>${$t`Is the measure biased?`}</h1>
  <p class="lede">${$t`Bias would show up as differences between outlets in how their readings were made, or as rankings that depend on arbitrary choices. This page shows both, computed from the coded data.`}</p>
  ${SECOND ? $t('<p class="sub">A second coder, blind to outlet and byline, recoded every reading from the article text. The first section compares the two codings.</p>') : $t('<p class="sub">What it cannot show yet: whether a second coder, blind to the outlet, would assign the same levels.</p>')}
  ${SECOND ? secondSection() : ''}
  ${T11 ? test11Section() : ''}
  ${LIVE && LIVE.review && LIVE.review.reviews.length ? reviewSection() : ''}

  <section class="section card">
    <div class="section-head"><h3>${$t`Coding profile by outlet`}</h3>${$t`<span class="muted small">All ${F.length} readings, standard scale</span>`}</div>
    <div class="tbl-wrap"><table><thead><tr><th>${$t`Outlet`}</th><th class="r">${$t`Readings`}</th><th class="r" data-tip="${$t`Share resting on a cue word (rules C) rather than a fact pattern (rules P)`}">${$t`Cue word`}</th><th class="r" data-tip="${$t`Only headline and teaser were open`}">${$t`Teaser`}</th><th class="r" data-tip="${$t`A2: the statement does not name the question's event or window`}">${$t`Weak`}</th><th class="r" data-tip="${$t`A1: one interested party's claim`}">${$t`Single source`}</th><th class="r" data-tip="${$t(US ? "Readings resting on 'could' (C−1), the noisiest class" : "Readings resting on 'könnte' (C−1), the noisiest class")}">${$t(US ? "'could'" : "'könnte'")}</th><th class="r" data-tip="${$t`Readings where the coder thinks the rule misreads the article`}">${$t`Flags`}</th><th class="r" data-tip="${$t`Mean level, −3 to +3. Depends on which questions an outlet's articles bear on, not only on tone`}">${$t`Mean level`}</th><th class="r" data-tip="${$t`Mean distance from 50 %, in percentage points`}">${$t`Confidence`}</th><th>${$t`Levels −3 … +3`}</th></tr></thead><tbody>${profRows}</tbody></table></div>
    <p class="sub" style="margin-top:8px">${$t(US ? "How to read it: an outlet that is coded mostly from teasers, weak inferences or 'could' carries more measurement noise. Differences in mean level and confidence partly reflect which questions an outlet writes about, so they are not a bias by themselves; the relative score compares outlets on the same question only." : "How to read it: an outlet that is coded mostly from teasers, weak inferences or 'könnte' carries more measurement noise. Differences in mean level and confidence partly reflect which questions an outlet writes about, so they are not a bias by themselves; the relative score compares outlets on the same question only.")}</p>
  </section>

  ${r1.length ? `<section class="section card">
    <div class="section-head"><h3>${$t`Codebook versus the round-1 free estimates`}</h3>${$t`<span class="muted small">${r1.length} readings of round 1</span>`}</div>
    <p class="small">${$t`Round 1 used free estimates by the same coder. Recoding them with the codebook changed them by <b class="val">${fx(mae, 1)}</b> points on average; ${big.length} moved by 20 points or more. If the free estimates had favoured an outlet, its mean change would stand out here.`}</p>
    <div class="tbl-wrap"><table><thead><tr><th>${$t`Outlet`}</th><th class="r">${$t`Readings`}</th><th class="r">${$t`Free estimate, mean`}</th><th class="r">${$t`Codebook, mean`}</th><th class="r">${$t`Mean change`}</th><th class="r">${$t`Mean absolute change`}</th></tr></thead><tbody>${r1Rows}</tbody></table></div>
    ${big.length ? `<p class="small" style="margin-top:10px">${$t`Largest changes: ${big.slice(0, 6).map(f => `<a href="#/q/${f.q}">${f.q}</a> ${esc(OUT[f.outlet].short)} ${f.p_free} → ${SCALES.standard.p[f.level + 3]} %`).join('; ')}.`}</p>` : ''}
  </section>` : ''}

  <section class="section card">
    <div class="section-head"><h3>${$t`Consensus under other assumptions`}</h3>${$t`<span class="muted small">${multi.length} questions with 2+ outlets</span>`}</div>
    <div class="tbl-wrap"><table class="variants"><thead>${varHead($t('Question'), $t('Range'))}</thead><tbody>${consRows}</tbody></table></div>
    <p class="sub" style="margin-top:8px">${US ? $t`Standard, compressed and extended map the same levels to different probabilities; strict leaves out teaser, weak and 'could' readings. A dash means no reading is left under that variant.` : $t`Standard, compressed and extended map the same levels to different probabilities; strict leaves out teaser, weak and 'könnte' readings.${SECOND ? $t(' The second-coder columns use the blind coder\'s levels on the standard scale.') : ''} A dash means no reading is left under that variant.`}</p>
  </section>

  <section class="section card">
    <div class="section-head"><h3>${$t`Do rankings hold?`}</h3></div>
    ${rankBlock}
  </section>

  <section class="section card">
    <h3>${$t`Coding freeze`}</h3>
    <p class="small">${US ? $t`The codebook was fixed on <b>${fmtD(fz.coded)}</b>, before the first article was read. SHA-256 of the file:` : $t`Coding last changed: <b>${esc(fz.coded)}</b>, codebook version ${esc(fz.codebook)}, before any question closed. SHA-256 of the coded files:`}</p>
    <div class="kv mono">${Object.entries(fz.sha256).map(([k, v]) => `<div>${esc(k)}</div><div>${esc(v)}</div>`).join('')}</div>
    <p class="sub" style="margin-top:8px">${US ? $t('Each run records the hashes of its files and is committed to a public repository before the questions it bears on close.') : $t`The freeze becomes verifiable once these hashes are stored outside this project before outcomes are known, for example in a dated email or a public commit.${LIVE && LIVE.runs.length ? $t(' Readings of the daily runs are kept in separate files (data/live), so these hashes stay valid; each run records the hashes of its files and is committed to git before the questions it bears on close.') : ''}`}</p>
  </section>

  ${JB.exclusions.length ? `<section class="section card">
    <div class="section-head"><h3>${$t`Selection log: articles considered and not coded`}</h3>${US ? $t`<span class="muted small">${JB.exclusions.length} entries</span>` : $t`<span class="muted small">${JB.exclusions.length} entries, round 2</span>`}</div>
    <div class="tbl-wrap"><table><thead><tr><th>${$t`Outlet`}</th><th>${$t`Question`}</th><th>${$t`Article · reason`}</th></tr></thead><tbody>${exRows}</tbody></table></div>
    ${US ? '' : `<p class="sub" style="margin-top:8px">${$t`Round 1 kept no such log; its readings were recoded but its exclusions were not recorded.`}</p>`}
  </section>` : ''}

  <section class="section card">
    <h3>${SECOND ? $t('Next tests') : $t('Next test: a blind second coder')}</h3>
    <p class="small">${SECOND ? $t('Both coders are instances of the same language model, so they may share the same misreadings, and agreement between them overstates how far the codebook pins down a reading. The stronger test is a human coder on a sample, blind to the outlet, compared with both. Blinding is also imperfect: house style (for example a reporter\'s \'[outlet] knows\' or ages in brackets) can still hint at the outlet.') : $t('A second, independent coder receives each article with the outlet and byline removed, applies the codebook, and the two codings are compared with Krippendorff\'s α on the levels. Until that is done, the levels are one coder\'s application of the rules.')}</p>
  </section>`;
}

/* ---------- router ---------- */
const focusKey = el => { if (!el || !view.contains(el)) return null; for (const a of ['data-filters', 'data-mode', 'data-scale', 'data-coder', 'data-strict', 'data-qstatus', 'id']) if (el.hasAttribute(a)) return `[${a}${a === 'data-strict' ? '' : `="${el.getAttribute(a)}"`}]`; return null; };
function render() {
  const was = document.activeElement, fk = focusKey(was), top0 = fk ? was.getBoundingClientRect().top : 0;
  memo.clear();
  pilotBanner();
  const h = location.hash.replace(/^#\/?/, '');
  const [p, arg] = h.split('/');
  const route = p || '';
  document.body.classList.toggle('home', !route);   // full nameplate on the front page only
  document.querySelectorAll('#nav a').forEach(a => {
    const t = a.getAttribute('href').replace(/^#\/?/, '');
    const map = { q: 'questions', o: 'outlets', j: 'journalists', b: 'beats' };
    const on = t === (map[route] || route);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const other = document.querySelector('#editions a:not(.on)');
  let kept = 'de'; try { kept = localStorage.getItem(LANG_KEY) || 'de'; } catch (e) { /* storage off */ }
  const lq = kept === LANG ? '' : '?lang=' + LANG;   // a language that came with the link goes along
  document.querySelectorAll('#editions a').forEach(a => { a.href = a.dataset.base + lq; });
  if (other) other.href += route && !arg ? '#/' + route : '';   // pages both editions have
  let html, bind = () => {};
  switch (route) {
    case '': html = pageHome(); bind = bindHome; break;
    case 'questions': html = pageQuestions(); bind = bindQuestions; break;
    case 'q': html = pageQuestion(arg); bind = () => bindQuestion(arg); break;
    case 'outlets': html = pageOutlets(); break;
    case 'o': html = pageOutlet(arg); break;
    case 'journalists': html = pageJournalists(); break;
    case 'j': html = pageJournalist(arg); break;
    case 'beats': html = pageBeats(); break;
    case 'b': html = pageBeat(arg); break;
    case 'scan': html = pageScan(); bind = bindScan; break;
    case 'method': html = pageMethod(); break;
    case 'checks': html = pageChecks(); break;
    default: html = $t('<h1>Not found</h1><p><a href="#/">Overview</a></p>');
  }
  view.innerHTML = html;
  bind();
  foldLists(); fitTables();
  view.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on')));
  const back = fk && view.querySelector(fk);
  if (back) { back.focus({ preventScroll: true }); window.scrollBy(0, back.getBoundingClientRect().top - top0); }   // the control stays where it was
}
/* ---------- phones ---------- */
/* Long lists start short; the rows carry a class that only the phone layout hides. */
function foldLists() {
  view.querySelectorAll('.tbl-wrap > table, .list.cols').forEach(el => {
    const items = [...(el.tBodies ? el.tBodies[0].rows : el.children)], n = el.matches('.readings, .flist, .pairs') ? 8 : el.matches('.cols') ? 10 : 30;
    if (items.length <= n + 3) return;
    items.slice(n).forEach(x => x.classList.add('more'));
    const b = document.createElement('button');
    b.className = 'btn showall';
    b.textContent = $t`Show all ${items.length}`;
    b.onclick = () => { items.forEach(x => x.classList.remove('more')); b.remove(); };
    (el.closest('.tbl-wrap') || el).after(b);
  });
}
/* A table too wide for the phone turns into entries, each value beside the name of its column. */
function columnNames(t) {
  const grid = [];
  [...t.tHead.rows].forEach((tr, y) => {
    let x = 0;
    [...tr.cells].forEach(c => {
      while (grid[y] && grid[y][x] != null) x++;
      for (let i = 0; i < c.rowSpan; i++) for (let k = 0; k < c.colSpan; k++) (grid[y + i] = grid[y + i] || [])[x + k] = i ? '' : c.textContent.trim();
      x += c.colSpan;
    });
  });
  return (grid[0] || []).map((_, x) => grid.map(r => r[x]).filter(Boolean).join(' · '));
}
function fitTables() {
  view.querySelectorAll('.tbl-wrap > table').forEach(t => {
    if (!t.tHead || t.matches('.readings, .flist, .scanlist, .ranks, .qlist')) return;
    t.classList.remove('stack');
    if (window.innerWidth > 700 || t.scrollWidth <= t.parentNode.clientWidth + 1) return;
    if (!t.dataset.named) {
      const names = columnNames(t);
      [...t.tBodies].forEach(b => [...b.rows].forEach(r => [...r.cells].forEach((c, i) => { c.dataset.h = names[i] || ''; c.classList.toggle('long', !c.matches('.r, .num') && c.textContent.trim().length > 24); })));
      t.classList.toggle('single', names.slice(1).some(n => n.length > 16));
      t.dataset.named = '1';
    }
    t.classList.add('stack');
  });
}
let lastWidth = window.innerWidth;
window.addEventListener('resize', () => { if (window.innerWidth !== lastWidth) { lastWidth = window.innerWidth; fitTables(); } });

/* ---------- menu and side note: both close on Escape, on a choice and on a tap elsewhere ---------- */
const note = document.getElementById('note'), menu = document.getElementById('menu'), menuBtn = document.getElementById('menuBtn');
const openMenu = on => { menu.hidden = !on; menuBtn.setAttribute('aria-expanded', String(on)); if (on) note.open = false; };
menuBtn.onclick = () => openMenu(menu.hidden);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!menu.hidden) { openMenu(false); menuBtn.focus(); }
  if (note.open) { note.open = false; note.querySelector('summary').focus(); }
});
document.addEventListener('click', e => {
  if (note.open && !note.contains(e.target)) note.open = false;
  if (!menu.hidden && !menuBtn.contains(e.target) && (!menu.contains(e.target) || e.target.closest('a'))) openMenu(false);
});

/* ---------- moving between pages: a link starts at the top, the back button returns to the same place ---------- */
const places = {};
let here = location.hash, viaLink = false;
if (window.history && window.history.scrollRestoration) window.history.scrollRestoration = 'manual';
window.addEventListener('scroll', () => { if (location.hash === here) places[here] = window.scrollY; }, { passive: true });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href^="#"]')) viaLink = true; }, true);
window.addEventListener('hashchange', () => {
  openMenu(false);
  render();
  here = location.hash;
  window.scrollTo(0, viaLink ? 0 : places[here] || 0);
  viaLink = false;
});

/* ---------- tooltip ---------- */
const tip = document.getElementById('tip');
function showTip(el, x, y) {
  tip.textContent = el.getAttribute('data-tip');
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.max(8, Math.min(window.innerWidth - r.width - 8, x + 12)) + 'px';
  tip.style.top = (y + 16 + r.height > window.innerHeight ? y - r.height - 10 : y + 16) + 'px';
}
document.addEventListener('mousemove', e => {
  const el = e.target.closest && e.target.closest('[data-tip]');
  if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
});
document.addEventListener('focusin', e => {
  const el = e.target.closest && e.target.closest('[data-tip]');
  if (el) { const b = el.getBoundingClientRect(); showTip(el, b.left + b.width / 2, b.bottom); }
});
document.addEventListener('focusout', () => { tip.hidden = true; });
/* fingers have no hover: a tap on an explained label shows its text, the next tap or scrolling hides it */
document.addEventListener('pointerup', e => {
  if (e.pointerType !== 'touch') return;
  const el = e.target.closest && !e.target.closest('a, button, select, input, summary') && e.target.closest('[data-tip]');
  if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
});
window.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

render();
