"""Looks once at each chosen US outlet: may it be read, does its feed work, are its articles open?

  python -I pipeline/check_outlets.py <report.json> [outlet ...] [--feeds candidates.json] --edition us

Order for every outlet, and it stops at the first no:
  1. robots.txt of the site and of the feed's host (pipeline/site_rules.py). If it bars automated readers or AI assistants, nothing else is requested.
  2. the feed, once. If data/us/feeds.json has no address, the start page is read for the feed it announces.
  3. two article pages, only if robots.txt allows them, the feed does not carry the full text and the outlet is not marked `teaser_only`.
One request at a time per outlet, under the plain reader's name. A refusal is written down, never worked around. No article text is kept.
"""
import concurrent.futures as cf
import json
import os
import re
import sys
import time
import urllib.parse
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
if '--feeds' in sys.argv:                  # outlets in reserve, in the format of data/us/feeds.json
    i = sys.argv.index('--feeds')
    os.environ['JOURNO_FEEDS'] = sys.argv[i + 1]
    del sys.argv[i:i + 2]
import daily_scan as ds  # noqa: E402
import fetch_articles as fa  # noqa: E402

BOTCHECK = re.compile(r'(just a moment|verify you are human|enable javascript and cookies|captcha|access denied|are you a robot)', re.I)


def announced(home):
    h = ds.get(home, ds.PLAIN)
    for link in re.findall(r'<link\b[^>]*>', h):
        if re.search(r'type=["\']application/(rss|atom)\+xml', link) and 'comments' not in link.lower():
            m = re.search(r'href=["\']([^"\']+)', link)
            if m:
                return urllib.parse.urljoin(home, fa.html.unescape(m.group(1)))
    links = [urllib.parse.urljoin(home, fa.html.unescape(x)) for x in re.findall(r'<a\b[^>]*href=["\']([^"\'#]+)', h)]
    return next((x for x in links if re.search(r'(/|\b)(rss|feeds?)(/|\.xml|\.rss|$)', x, re.I) and 'comments' not in x), None)


def look(o):
    c, r = ds.CONF[o], dict(outlet=o, verdict='', feed=None)
    try:
        r['robots'] = ds.RULES.why_not(c['home']) or 'allows it'
        if r['robots'] != 'allows it':
            return dict(r, verdict='out: ' + r['robots'])
        feeds = c['feeds'] or [f for f in [announced(c['home'])] if f]
        if not feeds:
            return dict(r, verdict='open: no feed announced')
        r['feed'] = feeds[0]
        why = ds.RULES.why_not(feeds[0])
        if why:
            return dict(r, verdict='out: feed, ' + why)
        time.sleep(1)
        items = [i for i in ds.feed_items(o, feeds[0]) if i['url']]
        dates = sorted(i['date'] for i in items if i['date'])
        days = {d[:10] for d in dates}
        r.update(items=len(items), oldest=dates[0] if dates else None, newest=dates[-1] if dates else None, per_day=round(len(dates) / max(1, len(days)), 1),
                 hosts=sorted({urllib.parse.urlsplit(i['url']).netloc for i in items})[:4], full_text=sum(1 for i in items if i.get('from_feed')), with_author=sum(1 for i in items if i['authors']))
        if not items:
            return dict(r, verdict='open: feed is empty')
        if r['full_text'] >= len(items) * .8:
            return dict(r, verdict='ok: full text in the feed')
        if c.get('teaser_only'):
            return dict(r, verdict='ok: feed only, pages not requested')
        r['pages'] = []
        for i in items[:2]:
            time.sleep(1.5)
            why = ds.RULES.why_not(i['url'])
            if why:
                r['pages'].append(why)
                continue
            p = fa.one(i['url'], ds.PLAIN)
            n = sum(map(len, p.get('paras', [])))
            r['pages'].append(p['error'][:80] if 'error' in p else 'bot check' if BOTCHECK.search(p['headline']) else f"{n} characters, free={p['free']}")
        good = [x for x in r['pages'] if x.endswith(('free=True', 'free=None')) and int(x.split()[0]) > 900]
        return dict(r, verdict='ok: articles open' if len(good) == len(r['pages']) else 'open: see pages')
    except Exception as e:
        return dict(r, verdict=f'open: {type(e).__name__} {str(e)[:80]}')


if __name__ == '__main__':
    out, names = Path(sys.argv[1]), sys.argv[2:] or list(ds.CONF)
    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        res = list(ex.map(look, names))
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
    for r in res:
        print(f"{r['outlet']:<14}{r['verdict']:<46}{r.get('items', ''):>5} items {str(r.get('per_day', '')):>6}/day  since {str(r.get('oldest', ''))[:10]}  {'; '.join(r.get('pages', []))[:90]}")
