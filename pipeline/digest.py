"""Make a compact reading digest of forward-looking sentences per article.

usage: python -I digest.py <articles.json> <out.md> [mindate]
"""
import sys, re, json

FUT = re.compile(r"\b(dürfte|dürften|voraussichtlich|erwartet|erwarten|erwartbar|rechnet mit|rechnen mit|Prognose|prognostiz\w*|könnte|könnten|wahrscheinlich|unwahrscheinlich|vermutlich|droht|drohen|bis Ende|im kommenden|kommende[nr]? (Woche|Monat|Jahr)|nächste[nr]? (Woche|Monat|Jahr|Jahres)|2027|2028|demnächst|bald|künftig|geplant|plant|planen|Abstimmung|abstimmen|Wahl|entscheiden|Entscheidung|Chance\w*|Favorit\w*|gilt als|kaum|ausgeschlossen|absehbar|Szenario|Umfrage|wird wohl|werden wohl|soll im|sollen im|am Montag|am Dienstag|am Mittwoch|am Donnerstag|am Freitag|am Sonntag|im Januar|im Februar|im März|im Frühjahr|Gipfel|Verhandlung\w*|Waffenruhe|scheitern|gelingen)\b", re.I)
SPLIT = re.compile(r'(?<=[.!?»"])\s+(?=[A-ZÄÖÜ»„"])')

src, out = sys.argv[1], sys.argv[2]
mindate = sys.argv[3] if len(sys.argv) > 3 else "2026-12-11"
arts = [a for a in json.load(open(src, encoding="utf-8")) if "error" not in a]
lines, paid = [], []
n_free = 0
for a in sorted(arts, key=lambda x: x.get("published", ""), reverse=True):
    d = (a.get("published") or "")[:10]
    if d and d < mindate:
        continue
    if a.get("free") is False:
        paid.append(f"- {d} | {a['headline'][:140]} | {', '.join(a['authors'])}")
        continue
    n_free += 1
    sents = []
    for p in a.get("paras", []):
        for s in SPLIT.split(p):
            if FUT.search(s) and len(s) > 30:
                sents.append(s if len(s) <= 320 else s[:320] + "…")
    words = sum(len(p.split()) for p in a.get("paras", []))
    lines.append(f"### {a['headline'][:160]}\n{d} {a.get('published','')[11:16]} | {a.get('section','')} | {', '.join(a['authors']) or '—'} | free={a.get('free')} | words={words}\n{a['url']}\nDESC: {a.get('description','')[:300]}")
    for s in sents[:12]:
        lines.append(f"  > {s}")
    lines.append("")
with open(out, "w", encoding="utf-8") as f:
    f.write(f"# {src}\nfree/unknown articles since {mindate}: {n_free}; paywalled: {len(paid)}\n\n")
    f.write("\n".join(lines))
    f.write("\n\n## PAYWALLED (excluded)\n" + "\n".join(paid))
print(out, n_free, len(paid))
