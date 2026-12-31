"""Helpers for the weekly review (pipeline/WEEKLY_REVIEW.md) and the resolve run (pipeline/RESOLVE.md).

  python -I pipeline/review_checks.py due              open questions, those past their close date first
  python -I pipeline/review_checks.py scope            what the next review covers
  python -I pipeline/review_checks.py flags            mechanical flags for the readings in scope
  python -I pipeline/review_checks.py list [Qnn]       readings in scope, grouped by question
  python -I pipeline/review_checks.py text Lnnn [re]   the article text kept for one reading (outside the repo)

With --edition us every command works on the US edition.

Flags are prompts to look, not findings: each one is checked against the article text before anything is corrected.
"""
import json, os, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, str(Path(__file__).resolve().parent))
from edition import DATA, LIVE, ROOT, US  # noqa: E402
RAW = Path(os.environ.get('JOURNO_RAW', ROOT.parent / 'journo_benchmark_raw')) / ('us' if US else '')


def jl(p, default):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


pilot_q = {q['id'] for q in jl(DATA / 'questions.json', [])}
pilot_art = jl(DATA / 'articles.json', [])
pilot_fc = jl(DATA / 'forecasts.json', [])
live_q = jl(LIVE / 'questions.json', [])
live_art = jl(LIVE / 'articles.json', [])
live_fc = jl(LIVE / 'forecasts.json', [])
res = jl(LIVE / 'resolutions.json', {})
log = jl(LIVE / 'corrections.json', {})
reviews = log.get('reviews', [])
corr = {c['id']: c for c in log.get('corrections', [])}
Q = {q['id']: q for q in jl(DATA / 'questions.json', []) + live_q}
ARTS = pilot_art + live_art


def norm(t):
    return re.sub(r'\W+', ' ', (t or '').lower()).strip()


def art_of(f):
    hits = [a for a in ARTS if f['art'] in a['url']]
    return hits[0] if len(hits) == 1 else None


def scope():
    done = {int(r['through'][1:]) for r in reviews if r.get('through')}
    start = max(done) if done else 0
    ids = [(f"L{i + 1:03d}", f) for i, f in enumerate(live_fc) if i + 1 > start]
    qs_done = {q for r in reviews for q in r.get('questions_checked', [])}
    res_done = {q for r in reviews for q in r.get('resolutions_checked', [])}
    runs_done = {d for r in reviews for d in r.get('runs', [])}
    runs = [r['date'] for r in jl(LIVE / 'runs.json', []) if r['date'] not in runs_done]
    return ids, [q['id'] for q in live_q if q['id'] not in qs_done], [q for q in res if q not in res_done], runs


def raw_item(url):
    for p in sorted(RAW.glob('*/items.json')):
        for it in jl(p, {}).get('items', []):
            if it.get('url') == url:
                return it
    return None


def paras(it):
    p = it.get('paras') or []
    if isinstance(p, str):
        try:
            p = json.loads(p.replace("'", '"'))
        except ValueError:
            p = [p]
    return [x for x in p if isinstance(x, str)]


def flags():
    ids, _, _, _ = scope()
    pilot_titles = {norm(a['title']) for a in pilot_art}
    pilot_urls = {a['url'] for a in pilot_art}
    seen = {(f['art'], f['q']) for f in pilot_fc if 'art' in f}
    out, no_text = [], 0
    A2_HINT = re.compile(r'\b(final|semi-?final|league|table|standings|position|polls?|poll lead|qualif\w*|play-?offs?)\b', re.I)
    for fid, f in ids:
        a, q = art_of(f), Q.get(f['q'])
        tag = ' (already corrected)' if fid in corr else ''
        def flag(kind, why):
            out.append(f"{fid} {f['q']} {a['outlet'] if a else '?'}  {kind}{tag}: {why}")
        if not a:
            flag('article', f"'{f['art']}' does not match exactly one article URL"); continue
        if not q:
            flag('question', 'unknown question'); continue
        if (f['art'], f['q']) in seen:
            flag('duplicate', 'second reading of this article for this question')
        seen.add((f['art'], f['q']))
        if f['q'] in pilot_q and (a['url'] in pilot_urls or norm(a['title']) in pilot_titles):
            flag('pilot article', 'article from the pilot scan coded for a pilot question')
        if a.get('access') in ('paid', 'teaser') and f.get('src') == 'body':
            flag('paywall', f"access {a['access']} but coded from the body")
        day = (a.get('date') or '')[:10]
        if day and q.get('closes') and day >= q['closes']:
            flag('outcome report?', f"published {day}, question closes {q['closes']}: check it is a forecast")
        r = res.get(f['q'])
        if r and day and day >= r.get('date', '9999'):
            flag('after resolution', f"published {day}, resolved {r['date']}")
        if len((f.get('cue') or '').replace('...', ' ').split()) > 6:
            flag('cue', 'cue longer than six words')
        if A2_HINT.search(f.get('evidence', '')) and 'A2' not in f.get('adjust', []):
            flag('A2?', 'evidence mentions a result on the way (final, table, poll...) without A2')
        it = raw_item(a['url'])
        if not it:
            no_text += 1
        if it:
            text = norm(' '.join([it.get('title', ''), it.get('teaser', '')] + paras(it)))
            w = norm(f.get('evidence', '')).split()
            for k in range(len(w) - 7):
                if ' '.join(w[k:k + 8]) in text:
                    flag('copied text', 'evidence repeats eight or more words of the article'); break
    print('\n'.join(out) if out else 'no flags')
    print(f"\n{len(out)} flags on {len(ids)} readings" + (f"; copied-text check skipped for {no_text} without kept text" if no_text else ''))


def due():
    from datetime import datetime, timedelta, timezone
    today = (datetime.now(timezone.utc) + timedelta(hours=1)).strftime('%Y-%m-%d')
    open_q = sorted((q for q in Q.values() if q['id'] not in res), key=lambda q: (q.get('closes') or '9999', q['id']))
    past = [q for q in open_q if (q.get('closes') or '9999') < today]
    print(f"today {today}: {len(open_q)} open questions, {len(past)} past their close date\n")
    runs = jl(LIVE / 'runs.json', [])
    pend = [q for q in (runs[-1].get('pending', []) if runs else []) if q not in res]
    if pend:
        print(f"pending from the last daily run ({runs[-1]['date']}): {', '.join(pend)}\n      its notes: {runs[-1].get('notes', '')}\n")
    for q in past:
        print(f"{q['id']} closed {q['closes']}  {q['title']}\n      criteria: {q.get('criteria', '')}\n      check: {q.get('check', '')}")
    print('\nstill open (resolve early only if the event has clearly happened or become impossible):')
    for q in open_q:
        if q not in past:
            print(f"{q['id']} closes {q.get('closes')}  {q['title']}  | check: {q.get('check', '')}")


def listing(qid=None):
    ids, _, _, _ = scope()
    by = {}
    for fid, f in ids:
        if not qid or f['q'] == qid:
            by.setdefault(f['q'], []).append((fid, f))
    for q, rows in sorted(by.items()):
        qq = Q[q]
        print(f"\n== {q} {qq['title']} (closes {qq.get('closes')}){' RESOLVED ' + str(res[q]['outcome']) if q in res else ''}")
        for fid, f in rows:
            a = art_of(f) or {}
            c = corr.get(fid)
            print(f"{fid} {a.get('outlet', '?'):10} {(a.get('date') or '')[:10]} {a.get('access', '?'):6} src={f.get('src')} {f['rule']} {f.get('about')} "
                  f"{'+'.join(f.get('adjust', [])) or '-'} voice={f.get('voice')} cue='{f.get('cue', '')}'"
                  f"{' [' + c['action'] + ' ' + ' '.join(f'{k}={v}' for k, v in c.items() if k in ('rule', 'about', 'adjust', 'voice', 'src')) + ']' if c else ''}\n      {f.get('evidence', '')}"
                  f"{'  yes:' + '; '.join(f['steps_yes']) if f.get('steps_yes') else ''}{'  no:' + '; '.join(f['steps_no']) if f.get('steps_no') else ''}"
                  f"{'  presup:' + f['presupposition'] if f.get('presupposition') else ''}")


def text(fid, pat=None):
    f = live_fc[int(fid[1:]) - 1]
    a = art_of(f)
    it = raw_item(a['url']) if a else None
    if not it and a and a.get('access') not in ('paid', 'teaser'):
        sys.path.insert(0, str(Path(__file__).parent))
        import fetch_articles as fa
        if US:                        # same way as the scan: robots.txt first, the plain reader's name, no forwarding to barred pages
            import daily_scan as ds
            r = {'error': 'only the feed is read'} if a['outlet'] in ds.NOFETCH else ds.page(a)
            if 'error' in r:
                print('(page not requested or not readable: ' + r['error'] + ')')
        else:
            r = fa.one(a['url'])
        if 'error' not in r:
            it = {'title': r.get('headline', ''), 'teaser': r.get('description', ''), 'paras': r.get('paras', [])}
            print('(no text kept from the run: fetched again now; the page may have changed since it was coded)')
    if not it:
        print('no text kept for this article'); return
    print(f"{a['outlet']} {a['date']} access={a.get('access')}\n{it.get('title')}\n{it.get('teaser', '')}\n")
    if a.get('access') in ('paid', 'teaser'):
        print('(paywalled: only headline and teaser may be used)'); return
    rx = re.compile(pat, re.I) if pat else None
    for i, p in enumerate(paras(it)):
        if not rx or rx.search(p):
            print(f"[{i}] {p}")


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'scope'
    if cmd == 'due':
        due()
    elif cmd == 'scope':
        ids, qs, rs, runs = scope()
        print(f"runs not yet reviewed: {', '.join(runs) or 'none'}")
        print(f"readings: {ids[0][0]}..{ids[-1][0]} ({len(ids)})" if ids else 'readings: none')
        print(f"new questions: {', '.join(qs) or 'none'}")
        print(f"resolutions: {', '.join(rs) or 'none'}")
    elif cmd == 'flags':
        flags()
    elif cmd == 'list':
        listing(sys.argv[2] if len(sys.argv) > 2 else None)
    elif cmd == 'text':
        text(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    else:
        print(__doc__)
