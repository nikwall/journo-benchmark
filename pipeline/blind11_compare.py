"""Codebook 1.1 adoption test: compare two fresh blind coders (A, B) under the 1.1 draft.

usage: python -I blind11_compare.py <scratchpad> <project>
Inputs: <scratchpad>/blind11_<A|B>/out_1..4.json and blind11_key_<A|B>.json; the project's data.
Writes <project>/data/codebook_1.1_test.json. All definitions below were fixed before the coders started
(see data/codebook_1.1_test_plan.json for the hashes and the time).

Definitions
- Reading: one of the 98 coded (article, question) pairs. Pair: a reading that both coders code (rule not NONE).
- Levels: computed from the rule code, 'about' and the adjustments with the effects in data/codebook_1.1_draft.json.
- Krippendorff's alpha (interval and ordinal) on the levels of the pairs; 95 % bootstrap interval, 4,000 resamples of pairs, seed 7.
- Fact-pattern readings: pairs where at least one coder used a P rule.
- A2 and A3 agreement: share of pairs where both coders apply the adjustment or both do not.
- Inclusion agreement: share of all 98 readings where both coders code or both exclude.
- Outlet tilt: permutation test (20,000 shuffles of outlet labels, seed 7) on the between-outlet sum of squares of
  (a) level A minus level B and (b) |level A| minus |level B|.
- The 1.0 baseline uses the same functions on the first coder and the blind second coder of codebook 1.0.
Criteria for adoption (all must hold)
  C1 alpha (interval) >= 0.83 and the lower end of its interval > 0.667
  C2 same level on fact-pattern readings >= 0.70
  C3 A2 agreement >= 0.85 and A3 agreement >= 0.85
  C4 outlet tilt: p >= 0.05 for direction and for confidence
  C5 inclusion agreement >= 0.85 (added before the test, because 1.1 widens exclusion)
"""
import sys, json, random, statistics as st
from pathlib import Path
from datetime import datetime, timezone, timedelta

sys.stdout.reconfigure(encoding='utf-8')
SP, PJ = Path(sys.argv[1]), Path(sys.argv[2])
js = (PJ / 'app/data.js').read_text(encoding='utf-8')
JB = json.loads(js[js.index('=') + 1:].strip().rstrip(';'))
FC = {f['id']: f for f in JB['forecasts']}
D = json.load(open(PJ / 'data/codebook_1.1_draft.json', encoding='utf-8'))
RL = {r['code']: r['level'] for r in D['rules']}
EFF = {a['code']: a['effect'] for a in D['adjustments']}
STD = dict(zip(D['levels'], D['scales']['standard']['p']))
SEC = json.load(open(PJ / 'data/second_coder.json', encoding='utf-8'))['readings']

def level(rule, about, adjust):
    if rule == 'NONE':
        return None
    lv = RL[rule] * (-1 if about == 'complement' else 1)
    for code in ('A1', 'A2', 'A3'):
        if code not in adjust:
            continue
        e = EFF[code]
        if e['type'] == 'toward0' and lv:
            lv -= e['by'] if lv > 0 else -e['by']
        elif e['type'] == 'cap':
            if code == 'A3' and 'A2' in adjust:
                continue
            lv = max(-e['max'], min(e['max'], lv))
    return lv

def read_coder(c):
    key = json.load(open(SP / f'blind11_key_{c}.json', encoding='utf-8'))['key']
    codes, errors, both23 = {}, [], 0
    for k in range(1, 5):
        p = SP / f'blind11_{c}' / f'out_{k}.json'
        if not p.exists():
            errors.append(f'{c}: missing {p.name}'); continue
        for x in json.load(open(p, encoding='utf-8')):
            lab = x.get('item')
            if lab not in key:
                errors.append(f'{c}: unknown item {lab}'); continue
            rule = (x.get('rule') or '').replace('−', '-').strip().upper()
            if rule != 'NONE' and rule not in RL:
                errors.append(f'{c} {lab}: bad rule {rule}'); continue
            adj = [a for a in ('A1', 'A2', 'A3') if a in (x.get('adjust') or [])]
            if 'A2' in adj and 'A3' in adj:
                adj.remove('A3'); both23 += 1
            about = x.get('about') if x.get('about') in ('event', 'complement') else 'event'
            fid = key[lab]
            codes[fid] = dict(item=lab, rule=rule, about=about, adjust=adj, level=level(rule, about, adj),
                              voice=x.get('voice') or '', src=x.get('src') or '', cue=x.get('cue') or '',
                              steps_yes=x.get('steps_yes') or [], steps_no=x.get('steps_no') or [],
                              presupposition=x.get('presupposition') or '', statement=x.get('statement') or '',
                              flag=x.get('flag') or '', exclude_reason=x.get('exclude_reason') or '')
    missing = [f for f in FC if f not in codes]
    if missing:
        errors.append(f'{c}: {len(missing)} readings without a code: {missing[:8]}')
    return codes, errors, both23

def kalpha(a, b, metric):
    vals = sorted(set(a) | set(b))
    o = {(x, y): 0.0 for x in vals for y in vals}
    for x, y in zip(a, b):
        o[(x, y)] += 1; o[(y, x)] += 1
    nc = {x: sum(o[(x, y)] for y in vals) for x in vals}
    n = sum(nc.values())
    def d2(x, y):
        if metric == 'interval':
            return (x - y) ** 2
        lo, hi = min(x, y), max(x, y)
        return (sum(nc[g] for g in vals if lo <= g <= hi) - (nc[x] + nc[y]) / 2) ** 2
    do = sum(o[(x, y)] * d2(x, y) for x in vals for y in vals)
    de = sum(nc[x] * nc[y] * d2(x, y) for x in vals for y in vals)
    return 1 - (n - 1) * do / de if de else None

def compare(c1, c2, cls1, cls2):
    """c1, c2: {fid: level or None}; cls1, cls2: {fid: (rule, adjust)}."""
    rng = random.Random(7)
    ids = sorted(FC)
    pairs = [f for f in ids if c1[f] is not None and c2[f] is not None]
    a = [c1[f] for f in pairs]; b = [c2[f] for f in pairs]; N = len(pairs)
    boots = []
    for _ in range(4000):
        idx = [rng.randrange(N) for _ in range(N)]
        v = kalpha([a[i] for i in idx], [b[i] for i in idx], 'interval')
        if v is not None:
            boots.append(v)
    boots.sort()
    pat = [f for f in pairs if cls1[f][0].startswith('P') or cls2[f][0].startswith('P')]
    agree = lambda code: sum((code in cls1[f][1]) == (code in cls2[f][1]) for f in pairs) / N
    diff = [x - y for x, y in zip(a, b)]; dconf = [abs(x) - abs(y) for x, y in zip(a, b)]
    outl = [FC[f]['outlet'] for f in pairs]
    def bss(d, g):
        m = st.mean(d); grp = {}
        for x, o in zip(d, g):
            grp.setdefault(o, []).append(x)
        return sum(len(v) * (st.mean(v) - m) ** 2 for v in grp.values())
    o1, o2 = bss(diff, outl), bss(dconf, outl)
    perm, h1, h2 = list(outl), 0, 0
    for _ in range(20000):
        rng.shuffle(perm)
        h1 += bss(diff, perm) >= o1 - 1e-12; h2 += bss(dconf, perm) >= o2 - 1e-12
    by = {}
    for f, x, y in zip(pairs, a, b):
        by.setdefault(FC[f]['outlet'], []).append((x, y))
    return dict(
        n_pairs=N, inclusion=round(sum((c1[f] is None) == (c2[f] is None) for f in ids) / len(ids), 4),
        excluded_1=sum(c1[f] is None for f in ids), excluded_2=sum(c2[f] is None for f in ids),
        alpha=round(kalpha(a, b, 'interval'), 4), alpha_ci=[round(boots[int(0.025 * len(boots))], 4), round(boots[int(0.975 * len(boots)) - 1], 4)],
        alpha_ordinal=round(kalpha(a, b, 'ordinal'), 4),
        exact=round(sum(d == 0 for d in diff) / N, 4), within1=round(sum(abs(d) <= 1 for d in diff) / N, 4),
        n_pattern=len(pat), pattern_exact=round(sum(c1[f] == c2[f] for f in pat) / len(pat), 4) if pat else None,
        cue_exact=round(sum(c1[f] == c2[f] for f in pairs if f not in pat) / max(1, N - len(pat)), 4),
        a1=round(agree('A1'), 4), a2=round(agree('A2'), 4), a3=round(agree('A3'), 4),
        mean_diff=round(st.mean(diff), 4), mean_abs_p=round(st.mean(abs(STD[x] - STD[y]) for x, y in zip(a, b)), 2),
        p_direction=round((h1 + 1) / 20001, 4), p_confidence=round((h2 + 1) / 20001, 4),
        by_outlet={o: dict(n=len(v), mean=round(st.mean(x - y for x, y in v), 3), exact=round(sum(x == y for x, y in v) / len(v), 3)) for o, v in by.items()},
        by_input={k: dict(n=len(v), exact=round(sum(c1[f] == c2[f] for f in v) / len(v), 3)) for k in ('full', 'teaser', 'excerpt')
                  for v in [[f for f in pairs if SEC[f]['input'] == k]] if v},
        differ=[f for f in pairs if abs(c1[f] - c2[f]) >= 2] + [f for f in ids if (c1[f] is None) != (c2[f] is None)],
    )

def consensus(lv):
    """standard scale, all readings: latest reading per byline unit, mean per outlet, mean over outlets (2+ outlets)."""
    out = {}
    for q in JB['questions']:
        fs = [f for f in JB['forecasts'] if f['q'] == q['id'] and lv[f['id']] is not None]
        latest = {}
        for f in fs:
            if f['unit'] not in latest or f['date'] >= latest[f['unit']]['date']:
                latest[f['unit']] = f
        per = {}
        for f in latest.values():
            per.setdefault(f['outlet'], []).append(STD[lv[f['id']]])
        if len(per) > 1:
            out[q['id']] = round(st.mean(st.mean(v) for v in per.values()), 1)
    return out

A, eA, bA = read_coder('A'); B, eB, bB = read_coder('B')
if eA or eB:
    print('\n'.join(eA + eB)); sys.exit(1)

res = compare({f: A[f]['level'] for f in FC}, {f: B[f]['level'] for f in FC},
              {f: (A[f]['rule'], A[f]['adjust']) for f in FC}, {f: (B[f]['rule'], B[f]['adjust']) for f in FC})
base = compare({f: FC[f]['level'] for f in FC}, {f: SEC[f]['level'] for f in FC},
               {f: (FC[f]['rule'], FC[f]['adjust']) for f in FC}, {f: (SEC[f]['rule'], SEC[f]['adjust']) for f in FC})
crit = {
 'C1': dict(text="α ≥ 0.83 and lower end of its interval > 0.667", value=f"{res['alpha']:.2f} ({res['alpha_ci'][0]:.2f}–{res['alpha_ci'][1]:.2f})", ok=res['alpha'] >= 0.83 and res['alpha_ci'][0] > 0.667),
 'C2': dict(text='same level on fact-pattern readings ≥ 70 %', value=f"{100 * res['pattern_exact']:.0f} % of {res['n_pattern']}", ok=res['pattern_exact'] is not None and res['pattern_exact'] >= 0.70),
 'C3': dict(text='A2 and A3 agreement ≥ 85 % each', value=f"A2 {100 * res['a2']:.0f} %, A3 {100 * res['a3']:.0f} %", ok=res['a2'] >= 0.85 and res['a3'] >= 0.85),
 'C4': dict(text='no outlet tilt (p ≥ 0.05, direction and confidence)', value=f"p = {res['p_direction']:.2f} and {res['p_confidence']:.2f}", ok=res['p_direction'] >= 0.05 and res['p_confidence'] >= 0.05),
 'C5': dict(text='inclusion agreement ≥ 85 %', value=f"{100 * res['inclusion']:.0f} %", ok=res['inclusion'] >= 0.85),
}
cons = dict(first_1_0=consensus({f: FC[f]['level'] for f in FC}), second_1_0=consensus({f: SEC[f]['level'] for f in FC}),
            A_1_1=consensus({f: A[f]['level'] for f in FC}), B_1_1=consensus({f: B[f]['level'] for f in FC}))
now = datetime.now(timezone.utc) + timedelta(hours=1)
out = dict(created=now.strftime('%Y-%m-%d %H:%M CET'), codebook=D['version'],
           design='Two fresh instances of the same language model (Claude), A and B, each in separate sessions per batch, blind to outlet, byline, each other and all earlier codings; corrected packets, each coder with its own article order and labels.',
           adopted=all(c['ok'] for c in crit.values()), criteria=crit, test=res, baseline_1_0=base, consensus=cons,
           a2_a3_both_dropped={'A': bA, 'B': bB},
           readings={f: {'A': A[f], 'B': B[f]} for f in sorted(FC)})
json.dump(out, open(PJ / 'data/codebook_1.1_test.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in res.items() if k not in ('by_outlet', 'differ')}, ensure_ascii=False))
print('baseline 1.0:', json.dumps({k: base[k] for k in ('alpha', 'alpha_ci', 'pattern_exact', 'n_pattern', 'a2', 'inclusion', 'exact', 'within1')}))
for k, c in crit.items():
    print(k, 'PASS' if c['ok'] else 'FAIL', c['text'], '|', c['value'])
print('adopted:', out['adopted'])
