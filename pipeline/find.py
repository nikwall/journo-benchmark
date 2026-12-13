"""Search all collected article metadata. Usage: python -I find.py <scratch_root> <regex> [--body]
Prints outlet | date | access | authors | title | url, and with --body the matching sentences."""
import json, re, sys, os
sys.stdout.reconfigure(encoding='utf-8')
root, pat = sys.argv[1], re.compile(sys.argv[2], re.I)
body = '--body' in sys.argv
recs = []
for o in ('spiegel', 'bild', 'sz'):
    for x in json.load(open(os.path.join(root, 'raw/art', f'{o}_articles.json'), encoding='utf-8')):
        if 'error' in x:
            continue
        acc = 'paid' if (x.get('spiegel_plus') or x.get('free') is False) else ('free' if x.get('free') else '?')
        recs.append(dict(o=o, d=(x.get('published') or '')[:16], acc=acc, a=', '.join(x.get('authors') or []),
                         h=x.get('headline') or '', desc=x.get('description') or '', u=x['url'], paras=x.get('paras') or []))
B = os.path.join(root, 'raw/browser')
for line in open(os.path.join(B, 'zeit_list.txt'), encoding='utf-8'):
    p = [s.strip() for s in line.split(' | ')]
    if len(p) >= 6:
        recs.append(dict(o='zeit', d='2026-' + p[1], acc='free' if p[0] == 'F' else 'paid', a=p[3], h=p[4], desc='', u='https://www.zeit.de/' + p[5], paras=[]))
for line in open(os.path.join(B, 'faz_list.txt'), encoding='utf-8'):
    p = [s.strip() for s in line.split(' | ')]
    if len(p) >= 7:
        recs.append(dict(o='faz', d='2026-' + p[1], acc={'F': 'free', 'P': 'paid'}.get(p[0], '?'), a=p[3], h=p[5], desc='', u='https://www.faz.net/aktuell/' + p[6], paras=[]))
txt = open(os.path.join(root, 'raw/rss/sz_rss_digest.txt'), encoding='utf-8').read().split('\n')
for i, line in enumerate(txt):
    m = re.match(r'\[(\w+)\] (.+?) \| (.+?) \| ?(.*)$', line)
    if m and i + 2 < len(txt):
        recs.append(dict(o='sz-rss', d=m.group(2), acc='teaser', a=m.group(4), h=m.group(3), desc=txt[i + 1].strip(), u=txt[i + 2].strip(), paras=[]))
seen = set()
for r in recs:
    hay = r['h'] + ' ' + r['desc'] + ' ' + r['u']
    hits = [s for s in r['paras'] if pat.search(s)] if body else []
    if pat.search(hay) or hits:
        key = (r['o'], r['u'])
        if key in seen:
            continue
        seen.add(key)
        print(f"{r['o']} | {r['d']} | {r['acc']} | {r['a']} | {r['h'][:110]} | {r['u']}")
        if r['desc'] and body:
            print('   D:', r['desc'][:300])
        for s in hits[:4]:
            print('   >', s[:400])
