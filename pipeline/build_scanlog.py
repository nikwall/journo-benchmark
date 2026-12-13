"""Build data/articles.json (the scan log: metadata only, no article text) from the raw scan files.

Usage: python -I build_scanlog.py <scan_root> <project_root>
<scan_root> holds raw/art/{spiegel,bild,sz}_articles.json, raw/browser/{zeit,faz}_list.txt,
raw/browser/sz_list.txt and raw/rss/sz_rss_digest.txt, as written by fetch_articles.py,
the in-browser extractor and the RSS digest.
"""
import json, os, re, sys
from datetime import datetime, timedelta, timezone

scan, proj = sys.argv[1], sys.argv[2]
MONTHS = {m: i for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(), 1)}
SINCE = '2026-12-09'
rows, stats = [], {}


def cet(d):
    """ISO timestamp with offset or 'Z' -> local time in Berlin (CET, UTC+1, valid for the December scan window)."""
    if not d or not re.search(r'(Z|[+-]\d\d:\d\d)$', d):
        return d
    t = datetime.fromisoformat(d.replace('Z', '+00:00'))
    return (t.astimezone(timezone.utc) + timedelta(hours=1)).strftime('%Y-%m-%dT%H:%M')


def add(o, url, title, authors, date, access, source):
    rows.append(dict(outlet=o, url=url, title=title.strip(), authors=authors, date=cet(date)[:16], access=access, source=source))


def st(o, k, n=1):
    stats.setdefault(o, {}).setdefault(k, 0)
    stats[o][k] += n


# Spiegel and Bild: fetched with fetch_articles.py (JSON-LD + paywall marker)
for o in ('spiegel', 'bild'):
    for x in json.load(open(os.path.join(scan, 'raw/art', f'{o}_articles.json'), encoding='utf-8')):
        st(o, 'links_found')
        if 'error' in x:
            st(o, 'fetch_failed'); continue
        st(o, 'fetched')
        if o == 'spiegel':
            acc = 'paid' if x.get('spiegel_plus') else 'free'
        else:
            acc = {True: 'free', False: 'paid'}.get(x.get('free'), 'unknown')
        st(o, 'access_' + acc)
        d = (x.get('published') or '')
        if d[:10] >= SINCE:
            title = re.sub(r'\s*\|\s*(Politik|Sport|News|Regional|Leben & Wissen|Geld|Auto|Unterhaltung|Digital)\s*$', '', x.get('headline') or '')
            add(o, x['url'], title, x.get('authors') or [], d, acc, 'article page')

# Zeit and FAZ: in-browser extraction lists (access flag from JSON-LD isAccessibleForFree)
for o, base, n_found in (('zeit', 'https://www.zeit.de/', 96), ('faz', 'https://www.faz.net/aktuell/', 77)):
    stats[o] = {'links_found': n_found, 'fetched': n_found}
    for line in open(os.path.join(scan, 'raw/browser', f'{o}_list.txt'), encoding='utf-8'):
        p = [s.strip() for s in line.rstrip('\n').split(' | ')]
        if o == 'zeit' and len(p) >= 6:
            flag, d, au, title, path = p[0], p[1], p[3], p[4], p[5]
        elif o == 'faz' and len(p) >= 7:
            flag, d, au, title, path = p[0], p[1], p[3], p[5], p[6]
        else:
            continue
        acc = {'F': 'free', 'P': 'paid'}.get(flag, 'unknown')
        authors = [a.strip() for a in au.split(',') if a.strip()]
        add(o, base + path, title, authors, '2026-' + d.replace('T', 'T'), acc, 'article page')
# whole-homepage access counts recorded during the browser scan
stats['zeit'].update(access_free=48, access_paid=48)
stats['faz'].update(access_free=52, access_paid=21, access_unknown=4)

# SZ: article pages mostly blocked (403, bot check); agency pages and RSS teasers were open
sz = json.load(open(os.path.join(scan, 'raw/art', 'sz_articles.json'), encoding='utf-8'))
stats['sz'] = {'links_found': len(sz), 'fetched': 0, 'fetch_failed': 0}
seen = set()
for x in sz:
    if 'error' in x:
        stats['sz']['fetch_failed'] += 1; continue
    stats['sz']['fetched'] += 1
    d = x.get('published') or ''
    if d[:10] >= SINCE:
        add('sz', x['url'], x.get('headline') or '', x.get('authors') or [], d, 'free', 'article page')
        seen.add(x['url'])
sz_urls = [u.strip() for u in open(os.path.join(scan, 'raw/art', 'sz_urls.txt'), encoding='utf-8') if u.strip()]
for r in json.loads(open(os.path.join(scan, 'raw/browser', 'sz_list.txt'), encoding='utf-8').readline()):
    # the browser log dropped the first character of the path; recover the full URL from the link list
    full = [u for u in sz_urls if u.endswith(r[4])]
    url = full[0] if len(full) == 1 else 'https://www.sueddeutsche.de/?' + r[4]
    if url not in seen:
        add('sz', url, r[3], [r[2]], r[1], 'free', 'article page')
        seen.add(url)
txt = open(os.path.join(scan, 'raw/rss/sz_rss_digest.txt'), encoding='utf-8').read().split('\n')
n_rss = 0
for i, line in enumerate(txt):
    m = re.match(r'\[(\w+)\] (\d\d) (\w{3}) (\d{4}) (\d\d:\d\d) \| (.+?) \| ?(.*)$', line)
    if not (m and i + 2 < len(txt)):
        continue
    url = txt[i + 2].strip()
    if url in seen:
        continue
    seen.add(url)
    n_rss += 1
    d = f'{m.group(4)}-{MONTHS[m.group(3)]:02d}-{m.group(2)}T{m.group(5)}'
    by = m.group(7).strip()
    if d[:10] >= SINCE:
        add('sz', url, m.group(6), [by] if by else [], d, 'teaser', 'RSS teaser')
stats['sz']['rss_teasers'] = n_rss

# Round 2 (12 Dec, about 21:30 CET): Welt, t-online, Focus Online, tagesschau.de, taz, all over plain HTTP
# (homepage links, then each article page's JSON-LD and paragraphs; fetched with fetch_articles.py into raw/new/).
#   Welt: isAccessibleForFree marks WELTplus; for plus pieces only the teaser was readable.
#   t-online, tagesschau.de and taz have no paywall (taz asks for voluntary payment).
#   Focus Online exposes no paywall flag in its page data; all texts used were readable without login.
for o in ('welt', 'tonline', 'focus', 'tagesschau', 'taz'):
    xs = json.load(open(os.path.join(scan, 'raw/new', f'{o}_articles.json'), encoding='utf-8'))
    for x in xs:
        st(o, 'links_found')
        if 'error' in x:
            st(o, 'fetch_failed'); continue
        st(o, 'fetched')
        if o == 'welt':
            acc = {True: 'free', False: 'paid'}.get(x.get('free'), 'unknown')
        elif o == 'focus':
            acc = 'unknown'
        else:
            acc = 'free'
        st(o, 'access_' + acc)
        d = x.get('published') or ''
        if cet(d)[:10] >= SINCE:
            add(o, x['url'], x.get('headline') or '', x.get('authors') or [], d, acc, 'article page')

rows.sort(key=lambda r: (r['outlet'], r['date']), reverse=False)
for i, r in enumerate(rows):
    r['id'] = f"a{i:04d}"
os.makedirs(os.path.join(proj, 'data'), exist_ok=True)
json.dump(rows, open(os.path.join(proj, 'data/articles.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
json.dump(stats, open(os.path.join(proj, 'data/scan_stats.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
by = {}
for r in rows:
    by.setdefault(r['outlet'], {}).setdefault(r['access'], 0)
    by[r['outlet']][r['access']] += 1
print(len(rows), 'scan-log rows'); print(json.dumps(by)); print(json.dumps(stats))
