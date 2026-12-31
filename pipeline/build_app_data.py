"""Join questions, forecasts and the scan log into app/data.js (Germany) or app/us/data.js (US).

Usage: python -I pipeline/build_app_data.py [--edition us]   (run from the project root)
Each forecast names its article by a URL fragment ('art'); the fragment must match exactly one
scan-log row. Journalists are taken from the byline; agencies, desk credits and datelines are not people.
"""
import hashlib, json, re, sys, unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')

sys.path.insert(0, str(Path(__file__).resolve().parent))
from edition import APP, DATA as D, NAME, US  # noqa: E402

def jd(name, default=None):
    """A file of the edition. The US edition has no pilot: its pilot files do not exist and count as empty."""
    if US and default is not None and not (D / name).exists():
        return default
    return json.load(open(D / name, encoding='utf-8'))
articles, questions, forecasts = jd('articles.json', []), jd('questions.json', []), jd('forecasts.json', [])
stats, exclusions = jd('scan_stats.json', {}), jd('exclusions.json', [])
outlets, beats, codebook = jd('outlets.json'), jd('beats.json'), jd('codebook.json')
RULES = {r['code']: r for r in codebook['rules']}
STD = codebook['scales']['standard']['p']

# live data: daily runs since 13 Dec 2026, coded under codebook 1.1; the frozen pilot files above stay untouched
L = D / 'live'
def jl(name, default):
    return json.load(open(L / name, encoding='utf-8')) if (L / name).exists() else default
outlets = {**outlets, **jl('outlets.json', {})}   # outlets added after the pilot, each with the day it counts from
CB11 = codebook if US else json.load(open(D / 'codebook_1.1.json', encoding='utf-8')) if (D / 'codebook_1.1.json').exists() else None
live_articles, live_questions = jl('articles.json', []), jl('questions.json', [])
live_forecasts, live_exclusions = jl('forecasts.json', []), jl('exclusions.json', [])
resolutions, runs = jl('resolutions.json', {}), jl('runs.json', [])
review = jl('corrections.json', {})       # append-only review log: 'withdraw' or 'recode' a live reading
CORR = {}
for c in review.get('corrections', []):
    CORR.setdefault(c['id'], []).append(c)
CODES = ('rule', 'about', 'adjust', 'voice', 'src', 'cue')
withdrawn, res_fixed = [], []
RES_CORR = {c['q']: c for c in review.get('resolution_corrections', [])}   # the last correction of a question counts
QTITLE = {q['id']: q['title'] for q in questions}
n_pilot_articles = len(articles)
articles = articles + live_articles
questions = questions + live_questions
exclusions = exclusions + live_exclusions
RULES11 = {r['code']: r for r in CB11['rules']} if CB11 else {}
EFF11 = {a['code']: a['effect'] for a in CB11['adjustments']} if CB11 else {}


def level_of11(f):
    """Codebook 1.1: the same rule levels; A1 one level towards 0, A2 caps at 1, A3 caps at 2 unless A2 applies."""
    lv = RULES11[f['rule']]['level'] * (-1 if f.get('about') == 'complement' else 1)
    for code in ('A1', 'A2', 'A3'):
        if code not in f['adjust']:
            continue
        e = EFF11[code]
        if e['type'] == 'toward0' and lv:
            lv -= e['by'] if lv > 0 else -e['by']
        elif e['type'] == 'cap' and not (code == 'A3' and 'A2' in f['adjust']):
            lv = max(-e['max'], min(e['max'], lv))
    return lv


def level_of(f):
    """The level is computed from the rule and the adjustments, never typed by hand (codebook steps 4-6)."""
    lv = RULES[f['rule']]['level']
    if f.get('about') == 'complement':
        lv = -lv
    if 'A1' in f['adjust'] and lv:
        lv -= 1 if lv > 0 else -1
    if 'A2' in f['adjust']:
        lv = max(-1, min(1, lv))
    return lv

AGENCY = re.compile(r'^(dpa|afp|reuters|ap|epd|kna|sid|dpa/sid|dpa-afx|bloomberg)$|pressedienst|nachrichten-agentur', re.I)
DESKRX = re.compile(r'^(ard|zdf|zdfheute|ndr|wdr|swr|br|mdr|hr|rbb)\b|studio|redaktion|tagesschau|t-online|spot on news|teleschau', re.I)
DESK = {'der spiegel', 'spiegel', 'bild', 'süddeutsche zeitung', 'sz', 'f.a.z.', 'faz', 'zeit online', 'die zeit', 'berliner zeitung', 'n-tv', 'ntv', 'ntv.de', 'n-tv.de', 'n-tv nachrichten', 'junge freiheit',
        'alle entwicklungen im liveblog', ''}
PLACES = {'new york', 'berlin', 'brüssel', 'münchen', 'frankfurt', 'washington', 'madrid', 'paris', 'london',
          'erlangen', 'rom', 'jerusalem', 'tel aviv', 'moskau', 'kiew', 'peking', 'wien', 'garmisch-partenkirchen'}
PREFIX = re.compile(r'^(von|kommentar von|kolumne von|essay von|gastbeitrag von|interview von|analyse von|by)\s+', re.I)


if US:
    AGENCY = re.compile(r'\b(associated press|reuters|agence france|bloomberg|cnn newsource|cnn wire|newsnation|nexstar media wire|tribune news service|'
                        r'states newsroom|stateline|missouri independent|commonwealth beacon|new england news collaborative|state house news service|word in black|wib|kff health news|the conversation|npr|scripps news group|news service of|prnewswire|pr newswire|stacker)\b|^(ap|afp|upi|cnn)$', re.I)
    AGENCY_CAPS = re.compile(r'\b(AP|AFP|UPI|CNN)\b')       # 'Jane Doe, AP Sports Writer'; capital letters only, so that no name is hit
    ROLE = re.compile(r'\b(staff|newsroom|editors?|editorial|desk|digital|web|producers?|press|release|contribut\w+|radio|television|tv|news|media|magazine|report|online|team|network|'
                      r'reporters?|correspondents?|writers?|columnists?|anchors?|bureau|professors?|lecturers?|fellows?|students?|candidate|researchers?|scientists?|directors?|'
                      r'university|college|school|institute|center|department|special to|guest|opinion|contributor|photographers?|chief|senior|managing|associate|assistant|intern|'
                      r'podcast|show|public|county|city of|police|office)\b|\d|@|https?:', re.I)
    TITLE_END = re.compile(r'[\s|/–-]+(?:(?:staff|senior|chief|general assignment|investigative|sports|news|political|education|business|health|digital|web|special|guest|contributing|managing|associate|assistant|executive)\s+)*'
                           r'(?:writer|reporter|editor|correspondent|columnist|producer|anchor|staff|intern|contributor)s?\s*$', re.I)
    PREFIX = re.compile(r'^\s*(by|analysis by|opinion by|story by|reported by|commentary by)\b\s*:?\s*', re.I)
    PARTICLE = {'de', 'del', 'de la', 'la', 'van', 'von', 'der', 'den', 'di', 'da', 'dos', 'du', 'bin', 'al', 'el', 'y', 'ten', 'ter'}


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def plain_name(s):
    return re.sub(r'^the ', '', re.sub(r'\s+', ' ', s).strip(' .').lower())


OWN = {plain_name(o[k]) for o in outlets.values() for k in ('name', 'short')} if US else set()


def agency_us(outlet, authors):
    """A byline that names a news agency or a partner newsroom; an outlet's own name is no agency on its own site."""
    own = {plain_name(outlets[outlet][k]) for k in ('name', 'short')} | ({'conversation'} if outlet == 'conversation' else set())
    return any(AGENCY_CAPS.search(a) or any(plain_name(m.group(0)) not in own for m in AGENCY.finditer(a)) for a in authors)


def people_us(outlet, authors):
    """Named authors of a US article. Agency and partner copy counts for the outlet only."""
    if agency_us(outlet, authors):
        return []
    out = []
    for a in authors:
        a = PREFIX.sub('', a.strip())
        if outlet == 'conversation':                         # 'Name, position, university'
            a = a.split(',')[0]
        for part in re.split(r',|\s+and\s+|&|;|\|| with ', re.sub(r'\([^)]*\)', '', a), flags=re.I):
            n = TITLE_END.sub('', ' ' + re.sub(r'\s+', ' ', part)).strip(' .')
            words = n.split()
            if len(words) < 2 or len(words) > 5 or len(n) > 40 or ROLE.search(n) or plain_name(n) in OWN or n.lower().startswith(('the ', plain_name(outlets[outlet]['name']) + ' ')) or re.match(r'(?i)(m\.?d|ph\.?d|jr|sr)\b', n):
                continue
            if n.isupper() or n.islower():
                n = n.title()
            if any(w[0].islower() and w not in PARTICLE for w in n.split()):      # a phrase, not a name
                continue
            out.append(n)
    return list(dict.fromkeys(out))


def people(authors, outlet=None):
    if US:
        return people_us(outlet, authors)
    out = []
    for a in authors:
        a = PREFIX.sub('', a.strip())
        a = re.sub(r'\((Text|Fotos?)\)', '', a)
        for part in re.split(r',| und ', a):
            n = re.sub(r'\s+', ' ', part).strip()
            n = re.sub(r'^Dr\. ', '', n)
            if not n or AGENCY.search(n) or n.lower() in DESK or n.lower() in PLACES or DESKRX.search(n):
                continue
            if ' ' not in n:          # single tokens are datelines or credits, not names
                continue
            out.append(n)
    return list(dict.fromkeys(out))


if US:                                   # agency and partner copy is recognised here once; the app only shows it
    for a in articles:
        if agency_us(a['outlet'], a.get('authors') or []):
            a['agency'] = True
art_by_id = {a['id']: a for a in articles}
errors, fc_out, journalists = [], [], {}
allfc = [(f, '1.0', f"F{i + 1:03d}") for i, f in enumerate(forecasts)] + [(f, '1.1', f"L{i + 1:03d}") for i, f in enumerate(live_forecasts)]
for f, cbv, fid in allfc:
    i = fid
    hits = [a for a in articles if f['art'] in a['url']]
    if len(hits) != 1:
        errors.append(f"forecast {i} ({f['q']}): fragment '{f['art']}' matches {len(hits)} articles")
        continue
    a = hits[0]
    corrected = None
    for c in CORR.get(fid, []):
        if c['q'] != f['q']:
            errors.append(f"correction for {fid}: question {c['q']} does not match {f['q']}")
        if c['action'] == 'withdraw':
            corrected = 'withdrawn'
        elif c['action'] == 'recode':
            before = {k: f.get(k) for k in CODES if k in c}
            f = {**f, **{k: c[k] for k in CODES if k in c}}
            corrected = dict(reason=c['reason'], date=c['date'], before=before)
        else:
            errors.append(f"correction for {fid}: unknown action {c['action']}")
    if corrected == 'withdrawn':
        c = CORR[fid][-1]
        withdrawn.append(dict(id=fid, q=f['q'], q_title=QTITLE.get(f['q'], f['q']), outlet=a['outlet'], article=a['id'], date=a['date'], rule=f['rule'],
                              adjust=f['adjust'], evidence=f['evidence'], reason=c['reason'], corrected_on=c['date']))
        continue
    names = people(a['authors'], a['outlet'])
    jids = []
    for n in names:
        j = slug(n)
        journalists.setdefault(j, {'id': j, 'name': n, 'outlets': set()})['outlets'].add(a['outlet'])
        jids.append(j)
    bad = [k for k, ok in (('rule', f['rule'] in RULES), ('voice', f['voice'] in ('own', 'reported', 'quoted')),
                             ('src', f['src'] in ('body', 'headline', 'teaser')), ('about', f['about'] in ('event', 'complement')),
                             ('adjust', set(f['adjust']) <= ({'A1', 'A2'} if cbv == '1.0' else {'A1', 'A2', 'A3'}))) if not ok]
    if bad:
        errors.append(f"forecast {i} ({f['q']}): invalid {bad}")
        continue
    lv = level_of(f) if cbv == '1.0' else level_of11(f)
    fc_out.append(dict(id=fid, codebook=codebook['version'] if US else cbv, coded=f.get('coded'), corrected=corrected, q=f['q'], outlet=a['outlet'], article=a['id'], date=a['date'],
                       rule=f['rule'], cls=RULES[f['rule']]['class'], about=f['about'], voice=f['voice'], src=f['src'],
                       cue=f['cue'], adjust=f['adjust'], evidence=f['evidence'], flag=f.get('flag', ''),
                       level=lv, p=STD[lv + 3] / 100, p_free=f.get('p_free'),
                       teaser=f['src'] == 'teaser' or a['access'] in ('teaser',), weak='A2' in f['adjust'],
                       journalists=jids, unit=a['outlet'] + ':' + ('+'.join(jids) if jids else 'desk')))
    a['forecasts'] = a.get('forecasts', 0) + 1

# a live question whose readings were all withdrawn on review leaves the benchmark; it stays listed on the checks page
has_fc = {f['q'] for f in fc_out}
dropped_q = [q['id'] for q in questions if q['id'] not in has_fc and any(w['q'] == q['id'] for w in withdrawn)]
questions = [q for q in questions if q['id'] not in dropped_q]
qids = {q['id'] for q in questions}
for f in fc_out:
    if f['q'] not in qids:
        errors.append(f"{f['id']}: unknown question {f['q']}")
for q in questions:
    fs = [f for f in fc_out if f['q'] == q['id']]
    if not fs:
        errors.append(f"{q['id']}: no forecasts")
    q.setdefault('status', 'open'); q.setdefault('outcome', None); q.setdefault('resolved_on', None)
    r = resolutions.get(q['id'])
    rc = RES_CORR.get(q['id'])
    if rc and not r:
        errors.append(f"resolution correction for {q['id']}, which has no resolution")
    elif rc:
        if rc.get('outcome') not in (0, 1):
            errors.append(f"{q['id']}: corrected outcome must be 0 or 1")
        res_fixed.append(dict(q=q['id'], q_title=q['title'], before=dict(outcome=r['outcome'], date=r['date'], source=r.get('source')),
                              outcome=rc['outcome'], source=rc.get('source'), reason=rc['reason'], corrected_on=rc['date']))
        r = {**r, 'outcome': rc['outcome'], 'date': rc.get('resolved', r['date']), 'source': rc.get('source', r.get('source')),
             'note': f"{rc['reason']} (corrected on review {rc['date']})"}
    if r:
        if r.get('outcome') not in (0, 1):
            errors.append(f"{q['id']}: resolution outcome must be 0 or 1")
        q.update(status='resolved', outcome=r['outcome'], resolved_on=r['date'], resolution_source=r.get('source'), resolution_note=r.get('note'))
    q['opened'] = min(f['date'] for f in fs) if fs else None
    q['outlets'] = sorted({f['outlet'] for f in fs})
    if q['beat'] not in beats:
        errors.append(f"{q['id']}: unknown beat {q['beat']}")
# blind second coding (optional): codes per reading, levels recomputed here with the same rule
second = None
if (D / 'second_coder.json').exists():
    second = json.load(open(D / 'second_coder.json', encoding='utf-8'))
    byid = {f['id']: f for f in fc_out}
    for fid, c in second['readings'].items():
        f = byid.get(fid)
        if not f or f['q'] != c['q'] or f['article'] != c['article']:
            errors.append(f'second coder: {fid} does not match the first coding'); continue
        lv = None if c['rule'] == 'NONE' else level_of(c)
        if lv != c['level']:
            errors.append(f'second coder: {fid} level {c["level"]} differs from the rule ({lv})')
        f['second'] = dict(rule=c['rule'], cls=RULES[c['rule']]['class'] if c['rule'] in RULES else None, about=c['about'],
                           voice=c['voice'], src=c['src'], cue=c['cue'], adjust=c['adjust'], statement=c['statement'],
                           flag=c['flag'], level=lv, input=c['input'], weak='A2' in c['adjust'], recoded=c.get('recoded', False))
    if len(second['readings']) != len(forecasts):
        errors.append(f"second coder covers {len(second['readings'])} of {len(forecasts)} pilot readings")

ex_out = []
for x in exclusions:
    hits = [a for a in articles if x['art'] in a['url'] and a['outlet'] == x['outlet']]
    if len(hits) != 1:
        errors.append(f"exclusion {x['art']}: matches {len(hits)} articles")
        continue
    if x['q'] in qids:
        ex_out.append(dict(outlet=x['outlet'], article=hits[0]['id'], q=x['q'], reason=x['reason']))
if errors:
    print('\n'.join(errors)); sys.exit(1)

# coding freeze: hashes of the coded files and the time the coding was last changed (Berlin time)
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
FROZEN = ('codebook.json',) if US else ('codebook.json', 'questions.json', 'forecasts.json', 'exclusions.json')
mt = datetime.fromtimestamp(max((D / n).stat().st_mtime for n in FROZEN), tz=timezone.utc) + timedelta(hours=1)
freeze = dict(coded=mt.strftime('%Y-%m-%d %H:%M CET'), codebook=codebook['version'],
              sha256={n: sha(D / n) for n in FROZEN})
t11p = D / 'codebook_1.1_test.json'
test11 = None
if t11p.exists():
    t = json.load(open(t11p, encoding='utf-8'))
    plan = json.load(open(D / 'codebook_1.1_test_plan.json', encoding='utf-8'))
    test11 = {k: t[k] for k in ('created', 'codebook', 'design', 'adopted', 'criteria', 'test', 'baseline_1_0', 'consensus')}
    test11['plan_fixed'] = plan['fixed']
    test11['sha256'] = sha(t11p)
    test11['differ'] = {f: {c: {k: t['readings'][f][c][k] for k in ('rule', 'level', 'adjust', 'statement', 'exclude_reason')} for c in 'AB'}
                        for f in t['test']['differ']}
if second:
    freeze['second'] = second['created']
    freeze['sha256']['second_coder.json'] = sha(D / 'second_coder.json')

for j in journalists.values():
    j['outlets'] = sorted(j['outlets'])
per_outlet = {o: sum(1 for f in fc_out if f['outlet'] == o) for o in outlets}
used = [a for a in articles if a.get('forecasts')]
now = datetime.now(timezone.utc) + timedelta(hours=1)
known = {fid for _, _, fid in allfc if fid.startswith('L')}
for fid in CORR:
    if fid not in known:
        errors.append(f'correction for unknown reading {fid}')
if errors:
    print('\n'.join(errors)); sys.exit(1)
live = dict(runs=runs, n_readings=len(live_forecasts) - len(withdrawn), n_withdrawn=len(withdrawn),
            review=dict(reviews=review.get('reviews', []), withdrawn=withdrawn, dropped_questions=dropped_q, resolutions_corrected=res_fixed,
                        recoded=[f['id'] for f in fc_out if isinstance(f.get('corrected'), dict)]), n_questions=len(live_questions) - len(dropped_q), n_articles=len(live_articles),
            n_pilot_articles=n_pilot_articles, codebook=({k: CB11[k] for k in ('version', 'status', 'adopted', 'adjustments')} if CB11 else None))
if US:   # the US edition runs on Eastern time
    from us_time import eastern
    stamp = eastern(datetime.now(timezone.utc)).strftime('%Y-%m-%d %H:%M ET')
    freeze = dict(coded=codebook['adopted'], codebook=codebook['version'], sha256={n: sha(D / n) for n in FROZEN})
else:
    stamp = now.strftime('%Y-%m-%d %H:%M CET')
data = dict(edition=NAME, generated=stamp, scan_window=None if US else '9–12 Dec 2026 (round 1 scanned on 12 Dec about 20:40 CET, round 2 about 21:30 CET)', live=live,
            outlets=outlets, beats=beats, questions=questions, forecasts=fc_out, codebook=codebook,
            exclusions=ex_out, freeze=freeze,
            second={k: second.get(k) for k in ('created', 'coder', 'blinding', 'packets', 'stats')} if second else None,
            test11=test11,
            journalists=sorted(journalists.values(), key=lambda j: j['name']),
            articles=articles, scan_stats=stats)
APP.mkdir(exist_ok=True)
js = 'window.JB = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
(APP / 'data.js').write_text(js, encoding='utf-8')
print(f"{len(questions)} questions, {len(fc_out)} forecasts from {len(used)} articles, {len(journalists)} journalists")
print('forecasts per outlet:', per_outlet)
print('questions per outlet:', {o: sum(1 for q in questions if o in q['outlets']) for o in outlets})
print('multi-outlet questions:', sum(1 for q in questions if len(q['outlets']) > 1))
print('journalists:', ', '.join(f"{j['name']} ({'/'.join(j['outlets'])})" for j in data['journalists']))
print(f"data.js: {len(js) // 1024} KB")
