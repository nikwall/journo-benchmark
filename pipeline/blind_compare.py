"""Compare the blind second coding with the first coding.

usage: python -I blind_compare.py <scratchpad> <project>
Reads blind/out_*.json and blind_key.json; writes <project>/data/second_coder.json
(the second coder's codes per reading plus summary statistics).
"""
import sys, json, random, statistics as st
from pathlib import Path
from datetime import datetime, timezone, timedelta

SP, PJ = Path(sys.argv[1]), Path(sys.argv[2])
src = (PJ / 'app/data.js').read_text(encoding='utf-8')
JB = json.loads(src[src.index('=') + 1:].strip().rstrip(';'))
CB = json.load(open(PJ / 'data/codebook.json', encoding='utf-8'))
RULES = {r['code']: r for r in CB['rules']}
FC = {f['id']: f for f in JB['forecasts']}
KEY = json.load(open(SP / 'blind_key.json', encoding='utf-8'))
key = KEY['key']
kind_of = {}
for p in KEY['packets']:
    k = 'full' if p['kind'].startswith('full') else 'excerpt' if 'excerpt' in p['kind'] else 'teaser'
    for i in p['items']:
        kind_of[i] = k

def level_of(rule, about, adjust):           # identical to pipeline/build_app_data.py
    lv = RULES[rule]['level']
    if about == 'complement':
        lv = -lv
    if 'A1' in adjust and lv:
        lv -= 1 if lv > 0 else -1
    if 'A2' in adjust:
        lv = max(-1, min(1, lv))
    return lv

# ---------- read and validate ----------
codes, errors, first_pass = {}, [], {}
RECODE = SP / 'blind_r' / 'out_r.json'          # items re-coded from corrected packets (packet filter v2)
files = [SP / 'blind' / f'out_{k}.json' for k in range(1, 5)] + ([RECODE] if RECODE.exists() else [])
for p in files:
    if not p.exists():
        errors.append(f'missing {p.name}'); continue
    for c in json.load(open(p, encoding='utf-8')):
        b = c.get('item')
        if b not in key:
            errors.append(f'unknown item {b}'); continue
        rule = (c.get('rule') or '').replace('−', '-').strip().upper()
        if rule != 'NONE' and rule not in RULES:
            errors.append(f'{b}: bad rule {rule}'); continue
        about = c.get('about') or 'event'
        adjust = [a for a in ('A1', 'A2') if a in (c.get('adjust') or [])]
        if p == RECODE and key[b] in codes:
            first_pass[key[b]] = {k: codes[key[b]][k] for k in ('rule', 'about', 'adjust')}
        codes[key[b]] = dict(item=b, recoded=p == RECODE, rule=rule, about=about if about in ('event', 'complement') else 'event',
                             voice=c.get('voice') or '', src=c.get('src') or '', cue=c.get('cue') or '',
                             adjust=adjust, statement=c.get('statement') or '', flag=c.get('flag') or '')
missing = [f for f in key.values() if f not in codes]
if missing:
    errors.append(f'{len(missing)} readings without a second code: {missing[:10]}')
if errors:
    print('\n'.join(errors))
    if len(codes) < len(key):
        sys.exit(1)

for fid, c in codes.items():
    c['level'] = None if c['rule'] == 'NONE' else level_of(c['rule'], c['about'], c['adjust'])
    c['input'] = kind_of[fid]
    c['q'], c['article'] = FC[fid]['q'], FC[fid]['article']

pairs = [(fid, FC[fid]['level'], c['level']) for fid, c in codes.items() if c['level'] is not None]
N = len(pairs)
a = [x[1] for x in pairs]; b = [x[2] for x in pairs]

# ---------- Krippendorff's alpha, two coders, no missing values within pairs ----------
def kalpha(a, b, metric):
    vals = sorted(set(a) | set(b))
    o = {(c, k): 0.0 for c in vals for k in vals}
    for x, y in zip(a, b):
        o[(x, y)] += 1; o[(y, x)] += 1
    nc = {c: sum(o[(c, k)] for k in vals) for c in vals}
    n = sum(nc.values())
    def d2(c, k):
        if metric == 'interval':
            return (c - k) ** 2
        lo, hi = min(c, k), max(c, k)                       # ordinal
        return (sum(nc[g] for g in vals if lo <= g <= hi) - (nc[c] + nc[k]) / 2) ** 2
    do = sum(o[(c, k)] * d2(c, k) for c in vals for k in vals)
    de = sum(nc[c] * nc[k] * d2(c, k) for c in vals for k in vals)
    return 1 - (n - 1) * do / de if de else None

rng = random.Random(7)
def boot(metric, reps=4000):
    xs = []
    for _ in range(reps):
        idx = [rng.randrange(N) for _ in range(N)]
        v = kalpha([a[i] for i in idx], [b[i] for i in idx], metric)
        if v is not None:
            xs.append(v)
    xs.sort()
    return [round(xs[int(0.025 * len(xs))], 3), round(xs[int(0.975 * len(xs)) - 1], 3)]

def sub_alpha(keep):
    xs = [(x, y) for (f, x, y) in pairs if keep(f)]
    return round(kalpha([x for x, _ in xs], [y for _, y in xs], 'interval'), 4), len(xs)
same_in = sub_alpha(lambda f: kind_of[f] != 'excerpt')
# α as it was before the corrected packets were re-coded (for the record)
fp = []
for f, x, y in pairs:
    c = first_pass.get(f)
    if c is None:
        fp.append((x, y))
    elif c['rule'] != 'NONE':
        fp.append((x, level_of(c['rule'], c['about'], c['adjust'])))
alpha_fp = round(kalpha([x for x, _ in fp], [y for _, y in fp], 'interval'), 4) if first_pass else None

P = {l: p / 100 for l, p in zip(CB['levels'], CB['scales']['standard']['p'])}
diff = [x - y for x, y in zip(a, b)]

# ---------- outlet effect: does first-minus-second differ by outlet? (permutation test) ----------
outl = [FC[f]['outlet'] for f, _, _ in pairs]
def between_ss(d, g):
    m = st.mean(d); grp = {}
    for x, o in zip(d, g):
        grp.setdefault(o, []).append(x)
    return sum(len(v) * (st.mean(v) - m) ** 2 for v in grp.values())
# direction: first minus second level; confidence: |first level| minus |second level|
dconf = [abs(x) - abs(y) for x, y in zip(a, b)]
obs, obs_c = between_ss(diff, outl), between_ss(dconf, outl)
perm, R = list(outl), 20000
hits = hits_c = 0
for _ in range(R):
    rng.shuffle(perm)
    hits += between_ss(diff, perm) >= obs - 1e-12
    hits_c += between_ss(dconf, perm) >= obs_c - 1e-12
p_outlet, p_outlet_conf = (hits + 1) / (R + 1), (hits_c + 1) / (R + 1)

def group(keyf):
    g = {}
    for (f, x, y) in pairs:
        g.setdefault(keyf(f), []).append((x, y))
    se = lambda v: round(st.stdev(v) / len(v) ** 0.5, 3) if len(v) > 1 else None
    out = {}
    for k, xy in g.items():
        d = [x - y for x, y in xy]; c = [abs(x) - abs(y) for x, y in xy]
        out[k] = dict(n=len(d), mean=round(st.mean(d), 3), se=se(d), conf=round(st.mean(c), 3), conf_se=se(c),
                      exact=round(sum(v == 0 for v in d) / len(d), 3))
    return out

conf = {f'{x}|{y}': 0 for x in CB['levels'] for y in CB['levels']}
for x, y in zip(a, b):
    conf[f'{x}|{y}'] += 1

same_rule = sum(FC[f]['rule'] == codes[f]['rule'] for f, _, _ in pairs)
same_cls = sum(FC[f]['cls'] == RULES[codes[f]['rule']]['class'] for f, _, _ in pairs)
def adj_agree(code):
    return sum((code in FC[f]['adjust']) == (code in codes[f]['adjust']) for f, _, _ in pairs)
big = sorted([(abs(x - y), f) for f, x, y in pairs if abs(x - y) >= 2], reverse=True)

stats = dict(
    n_items=len(codes), n_pairs=N, n_none=sum(c['level'] is None for c in codes.values()),
    none_items=[f for f, c in codes.items() if c['level'] is None],
    alpha_interval=round(kalpha(a, b, 'interval'), 4), alpha_interval_ci=boot('interval'),
    alpha_same_input=same_in[0], n_same_input=same_in[1],
    alpha_first_pass=alpha_fp, n_recoded=len(first_pass), recoded=sorted(first_pass),
    alpha_ordinal=round(kalpha(a, b, 'ordinal'), 4), alpha_ordinal_ci=boot('ordinal'),
    exact=round(sum(d == 0 for d in diff) / N, 3), within1=round(sum(abs(d) <= 1 for d in diff) / N, 3),
    same_sign=round(sum((x > 0) == (y > 0) and (x < 0) == (y < 0) for x, y in zip(a, b)) / N, 3),
    mean_diff=round(st.mean(diff), 3), mean_abs_p=round(100 * st.mean(abs(P[x] - P[y]) for x, y in zip(a, b)), 1),
    mean_abs_level_first=round(st.mean(abs(x) for x in a), 3), mean_abs_level_second=round(st.mean(abs(y) for y in b), 3),
    same_rule=round(same_rule / N, 3), same_class=round(same_cls / N, 3),
    a1_agree=round(adj_agree('A1') / N, 3), a2_agree=round(adj_agree('A2') / N, 3),
    by_outlet=group(lambda f: FC[f]['outlet']), by_input=group(lambda f: kind_of[f]), by_class=group(lambda f: FC[f]['cls']),
    p_outlet=round(p_outlet, 4), p_outlet_conf=round(p_outlet_conf, 4), permutations=R, confusion=conf,
    big=[f for _, f in big],
)
now = datetime.now(timezone.utc) + timedelta(hours=1)
out = dict(created=now.strftime('%Y-%m-%d %H:%M CET'), codebook=CB['version'],
           coder='A second instance of the same language model (Claude) in a separate session, given only the codebook and the blinded articles',
           blinding='Outlet names, bylines and links masked; outlet promotion, navigation and subscription text removed; articles shuffled; the first coder\'s codes, notes and paraphrases not shown.',
           packets=('Packets were built from stored page text. After the first pass, a check of the "no statement" cases showed that the packet filter had dropped '
                    f'text from {len({FC[f]["article"] for f in first_pass})} articles, mostly paragraphs of the article itself ("|" in agency tags such as "rtr |" and semicolons were taken as signs of page code; some promotion phrases matched ordinary sentences). '
                    f'The filter was corrected and the {len(first_pass)} items in those articles were re-coded blind from the corrected packets; the first-pass codes are kept in the file.') if first_pass else '',
           readings={f: {**c, **({'first_pass': first_pass[f]} if f in first_pass else {})} for f, c in sorted(codes.items())}, stats=stats)
json.dump(out, open(PJ / 'data/second_coder.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in stats.items() if k not in ('confusion',)}, ensure_ascii=False, indent=1))
