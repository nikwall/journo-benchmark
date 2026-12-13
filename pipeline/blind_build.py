"""Build blinded coding packets for a second coder.

usage: python -I blind_build.py <scratchpad> <project> [tag]
Writes <scratchpad>/blind/INSTRUCTIONS.md, batch_<n>.md and <scratchpad>/blind_key.json (outside the coder's folder).
Each packet holds one article (outlet names, bylines and links masked) and the questions to code for it.
Articles are shuffled with a fixed seed so that the order reveals nothing about the outlet.
"""
import sys, os, re, json, random, html
from pathlib import Path

SP, PJ = Path(sys.argv[1]), Path(sys.argv[2])
RAW = SP / 'raw'
TAG = sys.argv[3] if len(sys.argv) > 3 else ''
OUT = SP / ('blind' + TAG)
OUT.mkdir(exist_ok=True)

src = (PJ / 'app/data.js').read_text(encoding='utf-8')
JB = json.loads(src[src.index('=') + 1:].strip().rstrip(';'))
ART = {a['id']: a for a in JB['articles']}
Q = {q['id']: q for q in JB['questions']}
CB = JB['codebook']

# ---------- sources of article text ----------
pool = {}
for d in ('art', 'new'):
    for fn in os.listdir(RAW / d):
        if fn.endswith('_articles.json'):
            for x in json.load(open(RAW / d / fn, encoding='utf-8')):
                pool[x['url']] = x

def digest_blocks(path):
    blocks, cur = {}, None
    for line in open(path, encoding='utf-8'):
        m = re.match(r'^### (.*) \[(.+?)\] \((.*)\)\s*$', line)
        if m:
            cur = m.group(2)
            blocks[cur] = {'headline': m.group(1), 'desc': '', 'sents': []}
        elif cur and line.startswith('DESC:'):
            blocks[cur]['desc'] = line[5:].strip()
        elif cur and line.strip().startswith('>'):
            blocks[cur]['sents'].append(line.strip()[1:].strip())
    return blocks
DIG = {}
for fn in ('zeit_digest.md', 'faz_digest1.md', 'faz_digest2.md'):
    DIG.update(digest_blocks(RAW / 'browser' / fn))

rss = {}
for fn in os.listdir(RAW / 'rss'):
    if fn.startswith('sz') and fn.endswith('.xml'):
        t = open(RAW / 'rss' / fn, encoding='utf-8').read()
        for it in re.findall(r'<item>(.*?)</item>', t, re.S):
            link = re.search(r'<link>(.*?)</link>', it)
            desc = re.search(r'<description><!\[CDATA\[(.*?)\]\]></description>', it, re.S)
            title = re.search(r'<title><!\[CDATA\[(.*?)\]\]></title>', it, re.S)
            if link:
                d = re.sub(r'<[^>]+>', ' ', desc.group(1)) if desc else ''
                rss[link.group(1).strip()] = {'headline': html.unescape(title.group(1)) if title else '', 'desc': html.unescape(re.sub(r'\s+', ' ', d)).strip()}

# Code and widgets are dropped; agency tags and share-widget prefixes are stripped, not the paragraph.
# v2: ';' and '|' no longer count as code, and promotion phrases are matched specifically (v1 dropped news paragraphs).
JUNK = re.compile(r'[{}<>]|=>|\bfunction\b|var\(|\dpx\b|@media|window\.|document\.|\$store|\$publish')
BOILER = re.compile(r'^(Mehr zum Thema|Lesen Sie|Anzeige|Hier finden Sie|Bildquelle|Foto:|©|Zur Startseite|Melden Sie sich|Newsletter|Teilen|Kommentare|Dieses Thema im Programm|Untermenü|Mobile Ansicht)'
                    r'|Zur \S*-?Startseite|Regenradar|wochentaz|Jeden Samstag|App herunterladen|unabhängigen Journalismus|Unterstützen Sie|zahl ich|Netiquette|eingeloggter \S+-User|Registrieren Sie sich'
                    r'|gehört zu 100 Prozent ihren Leser|ihre Kräfte und begleitet|meinungsstarke Tageszeitung|radikale Klimaver|Axel.Springer|Global Reporters|Wir benötigen Ihre Einwilligung|mit einem Klick'
                    r'|Quelleneinstellungen|Google-Konto|^\+\+\+|Haben Sie Fehler entdeckt|Herz für Kinder|als ePaper|informieren wir Sie einmal in der Woche|Impressum', re.I)
PREFIX = [re.compile(r'^(?:[a-z]{2,4}/)*[a-z]{2,4} \| ', re.I),                                     # agency tag "rtr/dpa | "
          re.compile(r'^Teilen Fee?dback Feedback Artikel drucken Drucken (?:\S+ bei Google bevorzugen|Zur \S+-Startseite)?\s*'),
          re.compile(r'^(?:Exklusiv für Abonnenten|Abo)\s+')]
INLINE = [re.compile(r'\s*\([^()]*Liveticker[^()]*\)')]                                              # "(ab 17.30 Uhr im Liveticker bei ...)"
def clean_paras(paras):
    out, seen = [], set()
    for p in paras:
        p = re.sub(r'\s+', ' ', html.unescape(str(p))).strip()
        for rx in PREFIX:
            p = rx.sub('', p)
        for rx in INLINE:
            p = rx.sub('', p)
        if len(p) < 30 or JUNK.search(p) or BOILER.search(p):
            continue
        letters = sum(c.isalpha() or c.isspace() for c in p)
        if letters / len(p) < 0.6 or p in seen:
            continue
        seen.add(p); out.append(p)
    return out

# ---------- blinding ----------
MASK = [r'\bDER SPIEGEL\b', r'\bSPIEGEL(?: ONLINE|\+)?', r'\bSpiegel(?: Online|\+)?\b', r'\bspiegel\.de\b',
        r'\bBILD(?:\.de| am SONNTAG|-[A-Za-zÄÖÜäöüß]+)?\b', r'\bBild(?:\.de|-Zeitung| am Sonntag|-[A-ZÄÖÜ][a-zäöüß]+)\b', r'\bbild\.de\b',
        r'\bDIE ZEIT\b', r'\bZEIT(?: ONLINE)?\b', r'\bZeit Online\b', r'\bzeit\.de\b',
        r'\bF\.A\.Z\.', r'\bFAZ(?:\.NET|\.net)?\b', r'\bFrankfurter Allgemeinen?(?: Zeitung| Sonntagszeitung)?\b',
        r'\bS[üu]ddeutschen? Zeitung\b', r'\bSZ(?:\.de)?\b', r'\bsueddeutsche\.de\b',
        r'\bWELT(?: AM SONNTAG|plus|TV)?\b', r'\bwelt\.de\b',
        r'\b[tT]-[Oo]nline(?:\.de)?\b',
        r'\bFOCUS(?: [Oo]nline)?\b', r'\bFocus [Oo]nline\b', r'\bfocus\.de\b',
        r'\b[Tt]agesschau(?:\.de)?\b', r'\btagesthemen\b', r'\bARD(?:-[A-Za-zÄÖÜäöüß]+)?\b',
        r'\b\w*taz\b', r'\bdie tageszeitung\b', r'(?<=["„“»«])Bild(?=["“”«»])']
MASKRX = re.compile('|'.join(MASK))
def blind(text, authors):
    text = re.sub(r'https?://\S+', '[link]', text)
    text = re.sub(r'\s*(Fass mir den Artikel zusammen|Was könnte ich als Nächstes lesen\?)', '', text)
    for a in authors:
        a = a.strip()
        if len(a) > 3 and ' ' in a:
            text = re.sub(re.escape(a), '[author]', text)
            last = a.split()[-1]
            if len(last) > 3:
                text = re.sub(r'\b' + re.escape(last) + r'\b', '[author]', text)
    return MASKRX.sub('[outlet]', text)

# ---------- packets ----------
fByArt = {}
for f in JB['forecasts']:
    fByArt.setdefault(f['article'], []).append(f)

packets, log = [], []
for aid, fs in fByArt.items():
    a = ART[aid]
    url, o = a['url'], a['outlet']
    teaser_only = a['access'] in ('paid', 'teaser')
    kind, head, desc, body = None, '', '', []
    if url in pool:
        x = pool[url]
        head, desc = x.get('headline') or a['title'], x.get('description') or ''
        if teaser_only:
            kind = 'headline and teaser only (the rest is behind a paywall)'
        else:
            kind = 'full text as extracted from the page'
            body = clean_paras(x['paras'] if isinstance(x['paras'], list) else [])
    elif o == 'sz' and url in rss:
        kind = 'headline and teaser only (from the outlet\'s RSS feed)'
        head, desc = rss[url]['headline'] or a['title'], rss[url]['desc']
    elif o in ('zeit', 'faz'):
        key = next((k for k in DIG if k in url), None)
        if key:
            b = DIG[key]
            head, desc, body = b['headline'], b['desc'], b['sents']
            kind = ('headline and teaser only (the rest is behind a paywall)' if teaser_only and not body else
                    'headline, teaser and an excerpt: only the sentences of the article that contain a forward-looking word or a date were kept')
    if kind is None:
        log.append(f'NO TEXT {aid} {o} {url}'); continue
    if not head:
        head = a['title']
    authors = a.get('authors') or []
    btxt = '\n\n'.join(body)
    capped = len(btxt) > 16000
    if capped:
        btxt = btxt[:16000] + ' [...]'
    packets.append(dict(aid=aid, outlet=o, kind=kind, date=fs[0]['date'], head=blind(head, authors), desc=blind(desc, authors),
                        body=blind(btxt, authors), items=[f['id'] for f in fs], capped=capped))

rng = random.Random(20261213)
rng.shuffle(packets)
items = [i for p in packets for i in p['items']]
labels = [f'B{n:03d}' for n in rng.sample(range(100, 1000), len(items))]
key, lab = {}, {}
for i, l in zip(items, labels):
    key[l] = i; lab[i] = l
FC = {f['id']: f for f in JB['forecasts']}

def render(p, n):
    qs = '\n'.join(f"- **{lab[i]}**: {Q[FC[i]['q']]['question']}\n  Resolves: {Q[FC[i]['q']]['criteria']} Closes: {Q[FC[i]['q']]['closes']}." for i in p['items'])
    return (f"## Article {n}\n\nPublished: {p['date'].replace('T', ' ')} (Berlin time)\nText available: {p['kind']}\n\n"
            f"HEADLINE: {p['head']}\n\nTEASER: {p['desc'] or '(none)'}\n\n" + (f"BODY:\n\n{p['body']}\n\n" if p['body'] else '') +
            f"Questions to code for this article:\n\n{qs}\n\n---\n")

# four batches of similar length, articles kept whole
NB = 4
sizes = [0] * NB; batches = [[] for _ in range(NB)]
for n, p in enumerate(packets, 1):
    txt = render(p, n)
    k = sizes.index(min(sizes)); batches[k].append(txt); sizes[k] += len(txt)
for k, b in enumerate(batches, 1):
    (OUT / f'batch_{k}.md').write_text(f'# Batch {k}\n\n' + '\n'.join(b), encoding='utf-8')

json.dump({'key': key, 'packets': [{k: v for k, v in p.items() if k not in ('head', 'desc', 'body')} for p in packets]},
          open(SP / f'blind_key{TAG}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('packets', len(packets), 'items', len(items), 'batch chars', sizes, 'capped', sum(p['capped'] for p in packets))
print('kinds', {k: sum(p['kind'].startswith(k) for p in packets) for k in ('full', 'headline and teaser only (the rest', 'headline and teaser only (from', 'headline, teaser and an excerpt')})
print('\n'.join(log) or 'all articles have text')
