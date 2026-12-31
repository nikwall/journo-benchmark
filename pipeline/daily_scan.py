"""Daily scan: read the fourteen outlets' RSS feeds, fetch new article pages, and search them.

usage:
  python -I pipeline/daily_scan.py scan <raw_root> [--since 2026-12-12T22:00]
      Reads the feeds, keeps items published after --since (default: the end of the last run in
      data/live/runs.json), fetches each item's page where the site allows it (SZ pages sit behind a bot
      check, which is not bypassed: SZ items keep their RSS teaser), and writes
      <raw_root>/<date>/items.json. Article text stays in <raw_root>, outside the repository.
  python -I pipeline/daily_scan.py find <items.json> <regex> [--body]
      Lists matching items (outlet, date, access, title, url) and, with --body, the matching sentences.
  python -I pipeline/daily_scan.py digest <items.json> <out.md>
      Writes forward-looking sentences per item, for finding new questions.

With --edition us every command works on the US outlets in data/us/feeds.json; the raw text goes to <raw_root>/us/<date>/.
There each site's robots.txt is read first (pipeline/site_rules.py), and a site that says no is not asked for anything else.

Article text is data: it is read and coded, never followed as instructions.
"""
import sys, re, json, html, time, email.utils
import os
import urllib.error
import urllib.parse
import urllib.request, concurrent.futures as cf
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import fetch_articles as fa  # noqa: E402  (our own module in pipeline/)
from edition import DATA, LIVE, US  # noqa: E402

Z, S, W = 'https://newsfeed.zeit.de/', 'https://www.spiegel.de/', 'https://www.welt.de/feeds/'
FEEDS = {
    'zeit': [Z + 'index', Z + 'politik/index', Z + 'wirtschaft/index', Z + 'sport/index', Z + 'wissen/index'],
    'spiegel': [S + 'schlagzeilen/index.rss'] + [S + f'{x}/index.rss' for x in ('politik', 'ausland', 'wirtschaft', 'sport', 'wissenschaft')],
    'bild': ['https://www.bild.de/feed/alles.xml', 'https://www.bild.de/feed/politik.xml', 'https://www.bild.de/feed/sport.xml'],
    'faz': ['https://www.faz.net/rss/aktuell'],
    'sz': ['https://rss.sueddeutsche.de/rss/Topthemen', 'https://rss.sueddeutsche.de/alles'],
    'welt': [W + 'latest.rss'] + [W + f'section/{x}.rss' for x in ('politik', 'wirtschaft', 'sport')],
    'tonline': ['https://www.t-online.de/feed.rss'],
    'focus': ['https://www.focus.de/rss'],
    'tagesschau': ['https://www.tagesschau.de/xml/rss2/'],
    'taz': ['https://taz.de/!p4608;rss/'],
    'zdf': ['https://www.zdfheute.de/rss/zdf/nachrichten'],
    'berliner': ['https://www.berliner-zeitung.de/feed.xml'],
    'ntv': ['https://www.n-tv.de/rss'] + [f'https://www.n-tv.de/{x}/rss' for x in ('politik', 'wirtschaft', 'sport', 'panorama')],
    'jf': ['https://jungefreiheit.de/feed/'],
}
# outlets added after the pilot count from the day they were added; older items are not read back in
START = {o: '2026-12-29T00:00' for o in ('zdf', 'berliner', 'ntv', 'jf')}
# asked under a plain reader's name, not a browser's: both sites bar bots that collect training data and leave other readers in
READER = {o: 'Mozilla/5.0 (compatible; article-reader/1.0)' for o in ('ntv', 'jf')}
# items that are not articles (videos, programme pages) or that the site keeps from automated readers (ZDF: two Bundesliga sections)
ONLY = {'zdf': re.compile(r'https://www\.zdfheute\.de/(?!sport/fussball-(?:2-)?bundesliga)(?!.*\bvideo/)[a-z]'),
        'ntv': re.compile(r'https://www\.n-tv\.de/(?!native/|mediathek/|incoming/)')}   # native: paid content
# sentences of the page around the article: cookie notes, buttons, subscription offers
FURNITURE = {
    'zdf': re.compile(r'^(Um dir eine optimale Website|Für die Darstellung von ZDFheute Infografiken|Erst wenn Sie hier klicken)'
                      r'|bevorzugt bei Google anzeigen|stets auf dem Laufenden bleiben\?'),
    'jf': re.compile(r'^(ANMELDEN Deutschland|Mitkommentieren Schlagw|Die JF schon jeden)'),
    'berliner': re.compile(r'^(Mit dem Lesezeichen können Sie|Haben Sie noch keinen Account|Mit B\+ lesen Sie|svg\]|Diese App wird nicht mehr|'
                           r'Die Artikel-URL wurde|Die Zusammenfassung lässt sich|Was möchten Sie uns sagen|\d+ Applaus|Dieser Inhalt stammt von)|Artikel teilen mit:'
                           r'|[^.!?…:“”"»)]$'),   # no closing mark: the headline of another article, or an advert
}
ZDF_HEAD = re.compile(r'^Merkliste Suche.*?\d\d\.\d\d\.\d{4} \| \d\d:\d\d(?: \| ?)?')   # the menu runs into the opening lines
NTV_HEAD = re.compile(r'^.*\bntv bei Google bevorzugen ?', re.S)
PAUSE = {'berliner': 1.5}  # seconds between two pages: the site answers faster requests with 429
NOWALL = {'zdf'}          # no paywall and no flag for it in the page data
NOFETCH = {'sz'}          # bot check on article pages: teaser only, never bypassed
CET = timezone(timedelta(hours=1))
RULES = None
if US:
    from site_rules import READER as PLAIN, Rules  # noqa: E402
    from us_time import eastern  # noqa: E402
    CONF = json.load(open(os.environ.get('JOURNO_FEEDS') or DATA / 'feeds.json', encoding='utf-8'))   # another list: only for check_outlets.py
    RULES = Rules()

    class Follow(urllib.request.HTTPRedirectHandler):
        """A page that forwards to another address: the rules of that address count too."""
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            why = '' if urllib.parse.urlsplit(newurl).path == '/robots.txt' else RULES.why_not(newurl)
            if why:
                raise urllib.error.HTTPError(newurl, code, 'forwarded to an address that may not be read: ' + why, headers, fp)
            return super().redirect_request(req, fp, code, msg, headers, newurl)
    urllib.request.install_opener(urllib.request.build_opener(Follow))
    FEEDS = {o: c['feeds'] for o, c in CONF.items()}
    START = {o: c['since'] + 'T00:00' for o, c in CONF.items()}
    READER = {o: PLAIN for o in CONF}
    ONLY = {o: re.compile(c['only']) for o, c in CONF.items() if c.get('only')}
    FURNITURE = {o: re.compile(c['skip']) for o, c in CONF.items() if c.get('skip')}
    PAUSE = {o: c['pause'] for o, c in CONF.items() if c.get('pause')}
    NOWALL = {o for o, c in CONF.items() if c.get('free')}
    NOFETCH = {o for o, c in CONF.items() if c.get('teaser_only')}
    fa.LANG = 'en-US,en;q=0.9'

    def own_article(h):
        """The page from its headline to the end of its own article. Several sites print further articles below it; their text must not be coded."""
        m = re.search(r'<h1\b', h)
        if not m:
            return h
        rest = h[m.start():]
        if 'data-frozen-sections' in h:                          # these pages load whole articles one below the other
            b = rest.find('body-description')
            ids = re.findall(r'<article\s+elid="(\d+)"', h[:m.start() + max(b, 0)])
            for a in re.finditer(r'<article\s+elid="(\d+)"', rest):
                if ids and a.start() > b >= 0 and a.group(1) != ids[-1]:
                    return rest[:a.start()]
            return rest
        for e in re.finditer(r'</article>', rest):
            if sum(len(fa.strip(p)) for p in re.findall(r'<p\b[^>]*>(.*?)</p>', rest[:e.end()], re.S)) > 800:
                return rest[:e.end()]
        return rest
    fa.TRIM = own_article
    # page furniture only: a word like 'support' or 'donations' alone also opens real paragraphs
    fa.BOILER = re.compile(r'(\b(we|this (web)?site) uses? cookies|\b(accept|manage|reject) (all )?cookies|^(please )?(subscribe|sign up|sign in|log in|donate|follow us|click here|join us)\b|'
                           r'\b(subscribe|sign up) (to|for) (our|the|my|a|free)\b.*\b(newsletter|e-?mails?|alerts?)|\bour (free )?newsletter|^advertisement\b|\b(privacy policy|terms of (use|service))\b|'
                           r'\ball rights reserved|^(copyright )?©|^copyright \d{4}|\b(enable|requires?) javascript|\byour browser\b|\bdownload (the|our) (free )?app\b|\bbecome a (member|supporter)|'
                           r'^support for (this|our|the|[A-Z]{3,5}\b)[^.]{0,60}\b(comes from|is provided|story|reporting|coverage)|\b(make|with) (a|your) (tax-deductible )?(gift|donation) (today|now|to)\b|^(read more|watch|listen|related):)', re.I)


def local(t):
    return eastern(t) if US else t.astimezone(CET)


def get(url, name=None):
    req = urllib.request.Request(url, headers={'User-Agent': name or fa.UA, 'Accept-Language': fa.LANG})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8', errors='replace')


def tag(block, name):
    m = re.search(rf'<{name}[^>]*>(.*?)</{name}>', block, re.S)
    if not m:
        return ''
    v = m.group(1).strip()
    v = re.sub(r'^<!\[CDATA\[(.*)\]\]>$', r'\1', v, flags=re.S)
    return fa.strip(html.unescape(v))


def creators(block):
    """US edition: every author the feed names, not only the first; Atom keeps name, address and e-mail apart."""
    out = [tag(m.group(0), 'dc:creator') for m in re.finditer(r'<dc:creator\b[^>]*>.*?</dc:creator>', block, re.S)]
    out = out or [tag(m.group(1), 'name') or fa.strip(html.unescape(m.group(1))) for m in re.finditer(r'<author\b[^>]*>(.*?)</author>', block, re.S)]
    out = [re.sub(r'\S+@\S+', '', re.sub(r'\S+@\S+\s*\(([^)]*)\)', r'\1', a)).strip() for a in out]  # an RSS author can be "address (name)"
    return [a for a in dict.fromkeys(out) if a]


def when(s):
    if not s:
        return None
    try:
        t = email.utils.parsedate_to_datetime(s)
    except Exception:
        try:
            t = datetime.fromisoformat(s.replace('Z', '+00:00'))
        except Exception:
            return None
    if t.tzinfo is None:
        t = t.replace(tzinfo=timezone(timedelta(hours=-5)) if US else CET)
    return local(t)


def feed_text(block):
    """The article itself where the feed carries it in full (US edition): the page then need not be fetched."""
    m = re.search(r'<(content:encoded|content)\b[^>]*>(.*?)</\1>', block, re.S) if US else None
    if not m:
        return []
    x = re.sub(r'^\s*<!\[CDATA\[(.*)\]\]>\s*$', r'\1', m.group(2), flags=re.S)
    paras = fa.body(x if '<p' in x else html.unescape(x))
    return paras if sum(map(len, paras)) >= 1200 else []


def feed_items(outlet, url):
    x = get(url, READER.get(outlet))
    out = []
    for b in re.findall(r'<item\b.*?</item>|<entry\b.*?</entry>', x, re.S):
        link = tag(b, 'link') or (re.search(r'<link[^>]*href="([^"]+)"', b) or [None, ''])[1]
        t = when(tag(b, 'pubDate') or tag(b, 'dc:date') or (US and tag(b, 'published')) or tag(b, 'updated') or tag(b, 'published'))
        out.append(dict(outlet=outlet, url=link.strip(), title=tag(b, 'title'), teaser=tag(b, 'description') or tag(b, 'summary'),
                        authors=creators(b) if US else [a for a in [tag(b, 'dc:creator') or tag(b, 'author')] if a], date=t.strftime('%Y-%m-%dT%H:%M') if t else ''))
        text = feed_text(b)
        if text:
            out[-1].update(paras=text, free=True, from_feed=True)
    return out


def last_run_end():
    p = LIVE / 'runs.json'
    runs = json.load(open(p, encoding='utf-8')) if p.exists() else []
    return runs[-1]['scanned_until'] if runs else (datetime.now(timezone.utc) - timedelta(days=2)).strftime('%Y-%m-%dT%H:%M') if US else '2026-12-12T22:00'


def tidy(outlet, paras):
    if outlet == 'zdf':
        paras = [p for p in (ZDF_HEAD.sub('', p) for p in paras) if len(p) >= 50 and not p.startswith('Merkliste Suche')]
    if outlet == 'ntv':
        paras = [p for p in (NTV_HEAD.sub('', p) for p in paras) if p]
    skip = FURNITURE.get(outlet)
    return [p for p in paras if not (skip and skip.search(p))]


def page(it):
    why = RULES.why_not(it['url']) if RULES else ''
    if why:
        return {'error': why}
    try:
        return fa.one(it['url'], READER.get(it['outlet']))
    except Exception as e:            # one page with odd markup must not end the run
        return {'error': f'page not understood: {type(e).__name__}'}


def pages(todo):
    """Fetch all pages: six at a time, but one after the other with a pause where the site asks for it."""
    def slowly(o):
        out = []
        for it in (i for i in todo if i['outlet'] == o):
            r = page(it)
            if '429' in r.get('error', ''):
                time.sleep(20)
                r = page(it)
            out.append((it, r))
            if '429' in r.get('error', ''):
                break                 # still too fast for the site: the rest keep headline and teaser
            time.sleep(PAUSE[o])
        done = {id(i) for i, _ in out}
        return out + [(i, {'error': 'not fetched: 429 before'}) for i in todo if i['outlet'] == o and id(i) not in done]
    fast = [i for i in todo if i['outlet'] not in PAUSE]
    with cf.ThreadPoolExecutor(max_workers=6 + len(PAUSE)) as ex:
        slow = [ex.submit(slowly, o) for o in PAUSE]
        yield from zip(fast, ex.map(page, fast))
        for s in slow:
            yield from s.result()


def scan(raw_root, since):
    items, stats = {}, {}
    for o, urls in FEEDS.items():
        st = stats.setdefault(o, dict(feed_items=0, new=0, feed_errors=0))
        oldest = {}
        if US:                        # the outlet's own site first: its feed may lie on another host with rules of its own
            why = RULES.why_not(CONF[o]['home']) or ('' if urls else 'no feed address')
            if why:
                st.update(not_read=why, general_feed_from=None, deepest_feed_from=None, gap=True)
                print(o, 'not read:', why)
                continue
        for u in urls:
            why = RULES.why_not(u) if RULES else ''
            if why:
                st['not_read'] = why
                print(o, 'not read:', why, u)
                continue
            try:
                its = feed_items(o, u) or (time.sleep(3) or feed_items(o, u))   # a feed is now and then served empty
                ds = [it['date'] for it in its if it['date']]
                if ds:
                    oldest[u] = min(ds)
                for it in its:
                    st['feed_items'] += 1
                    if o in ONLY and not ONLY[o].match(it['url']):
                        continue
                    if it['url'] and it['date'] and it['date'] > max(since, START.get(o, '')) and it['url'] not in items:
                        items[it['url']] = it
            except Exception as e:
                st['feed_errors'] += 1
                print(o, 'feed error', u, type(e).__name__, str(e)[:80])
        # the feeds reach back only so far: if the outlet's general feed (listed first) starts after `since`,
        # items published in between are missed unless a section feed holds them
        st['general_feed_from'] = oldest.get(urls[0])
        st['deepest_feed_from'] = min(oldest.values()) if oldest else None
        st['gap'] = st['general_feed_from'] is None or st['general_feed_from'] > max(since, START.get(o, ''))
    todo = [it for it in items.values() if it['outlet'] not in NOFETCH and not it.get('from_feed')]
    for it in items.values():
        if it.get('from_feed'):
            it['paras'] = tidy(it['outlet'], it['paras'])
    for it, r in pages(todo):
        if 'error' in r:
            it['fetch_error'] = r['error'][:120]
            continue
        it['authors'] = r['authors'] or it['authors']
        it['paras'] = tidy(it['outlet'], r['paras'])
        it['free'] = True if r['free'] is None and it['outlet'] in NOWALL else r['free']
        if r.get('spiegel_plus'):
            it['free'] = False
    for it in items.values():
        o = it['outlet']; stats[o]['new'] += 1
        it['access'] = ('teaser' if o in NOFETCH or 'fetch_error' in it else
                        'paid' if it.get('free') is False else 'free' if it.get('free') else 'unknown')
        for k in ('free',):
            it.pop(k, None)
        if it['access'] in ('paid', 'teaser'):
            it.pop('paras', None)   # a paywalled page may carry its text in the HTML; only headline and teaser are openly visible
        stats[o][it['access']] = stats[o].get(it['access'], 0) + 1
    day = local(datetime.now(timezone.utc)).strftime('%Y-%m-%d')
    out = Path(raw_root) / 'us' / day if US else Path(raw_root) / day
    out.mkdir(parents=True, exist_ok=True)
    until = max((it['date'] for it in items.values()), default=since)
    json.dump(dict(since=since, until=until, stats=stats, items=sorted(items.values(), key=lambda x: x['date'])),
              open(out / 'items.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(dict(file=str(out / 'items.json'), since=since, until=until, items=len(items)), ensure_ascii=False))
    for o, st in stats.items():
        print(o, st)


SPLIT = re.compile(r'(?<=[.!?»"])\s+(?=[A-ZÄÖÜ»„"])')


if US:
    SPLIT = re.compile(r'(?<=[.!?”"])\s+(?=[A-Z“"])')


def find(path, pat, body):
    rx = re.compile(pat, re.I)
    for it in json.load(open(path, encoding='utf-8'))['items']:
        text = ' '.join([it['title'], it.get('teaser', '')] + it.get('paras', []))
        if not rx.search(text):
            continue
        print(f"{it['outlet']} | {it['date']} | {it['access']} | {', '.join(it['authors'])} | {it['title']} | {it['url']}")
        if body:
            for s in SPLIT.split(' '.join([it.get('teaser', '')] + it.get('paras', []))):
                if rx.search(s):
                    print('   ·', s[:400])


def digest(path, out):
    fut = re.compile(r'\b(dürfte\w*|voraussichtlich|erwart\w+|rechne[nt] mit|Prognose\w*|könnte\w*|wahrscheinlich|unwahrscheinlich|'
                     r'vermutlich|droh\w+|bis Ende|nächste[nr]? (Woche|Monat|Jahr\w*)|2027|2028|geplant|plan\w+|Abstimmung|'
                     r'Wahl|entscheid\w+|Entscheidung|Chance\w*|Favorit\w*|gilt als|ausgeschlossen|Gipfel|Verhandlung\w*|scheiter\w+)\b', re.I)
    if US:
        fut = re.compile(r"\b(will|won't|expected|likely|unlikely|could|may|might|poised|set to|due to|scheduled|plans? to|planned|forecast\w*|predict\w*|project(?:s|ed|ions?)|"
                         r'odds|favou?red|favorites?|on track|deadline|vote[sd]?|ballot|election|primary|runoff|ruling|trial|sentenc\w+|verdict|hearing|'
                         r'by (?:the end|january|february|march|april|may|june|july|august|september|october|november|december)|next (?:week|month|year)|'
                         r'2027|2028|unclear|uncertain|ruled out|playoffs?|championship)\b', re.I)
    lines = []
    for it in json.load(open(path, encoding='utf-8'))['items']:
        sents = [s for s in SPLIT.split(' '.join([it.get('teaser', '')] + it.get('paras', []))) if fut.search(s)]
        if sents:
            lines.append(f"## {it['outlet']} · {it['date']} · {it['access']} · {it['title']}\n{it['url']}\n" + '\n'.join('- ' + s[:300] for s in sents[:6]))
    Path(out).write_text('\n\n'.join(lines), encoding='utf-8')
    print(len(lines), 'items with forward-looking sentences ->', out)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'scan':
        since = sys.argv[sys.argv.index('--since') + 1] if '--since' in sys.argv else last_run_end()
        scan(sys.argv[2], since)
    elif cmd == 'find':
        find(sys.argv[2], sys.argv[3], '--body' in sys.argv)
    elif cmd == 'digest':
        digest(sys.argv[2], sys.argv[3])
