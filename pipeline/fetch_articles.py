"""Fetch article pages for one outlet and extract metadata + body text.

usage: python -I fetch_articles.py <outlet> <urls.txt> <outdir>
Writes <outdir>/<outlet>_articles.json (list of dicts).
Raw HTML is not kept; only extracted fields.
"""
import sys, re, json, html, hashlib, time, urllib.request, concurrent.futures as cf

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

LANG = "de-DE,de;q=0.9"
TRIM = None      # US edition: cuts a page down to its own article

def get(url, ua=None):
    req = urllib.request.Request(url, headers={"User-Agent": ua or UA, "Accept-Language": LANG})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")

def strip(s):
    s = re.sub(r"<script.*?</script>|<style.*?</style>", " ", s, flags=re.S)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()

def jsonld(h):
    out = []
    for s in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', h, re.S):
        try:
            j = json.loads(s)
        except Exception:
            continue
        items = j if isinstance(j, list) else j.get("@graph", [j])
        for it in items:
            if isinstance(it, dict) and str(it.get("@type", "")).lower().find("article") >= 0:
                out.append(it)
    return out[0] if out else {}

BOILER = re.compile(r"(Cookie|Abo|abonn|Newsletter|Anzeige|Datenschutz|Zustimmung|Werbung|Tracking|Pur-Abo|JavaScript|Browser|Push-Mitteilung|Kommentarfunktion|Alle Rechte|© )", re.I)

def body(h):
    paras = []
    for p in re.findall(r"<p[^>]*>(.*?)</p>", h, re.S):
        t = strip(p)
        if len(t) >= 50 and not BOILER.search(t[:80]):
            paras.append(t)
    # de-duplicate preserving order
    seen, res = set(), []
    for t in paras:
        if t not in seen:
            seen.add(t); res.append(t)
    return res

def authors(j):
    a = j.get("author", [])
    if isinstance(a, dict): a = [a]
    names = []
    for x in a if isinstance(a, list) else []:
        if isinstance(x, dict) and x.get("name"):
            names.append(x["name"].strip())
        elif isinstance(x, str):
            names.append(x.strip())
    return names

def one(url, ua=None):
    try:
        h = get(url, ua)
    except Exception as e:
        return {"url": url, "error": str(e)}
    j = jsonld(h)
    free = j.get("isAccessibleForFree")
    if isinstance(free, str): free = free.lower() == "true"
    if free is None:
        hp = j.get("hasPart")
        if isinstance(hp, dict) and "isAccessibleForFree" in hp:
            free = str(hp["isAccessibleForFree"]).lower() == "true"
    title = j.get("headline") or (re.search(r"<title>(.*?)</title>", h, re.S).group(1) if "<title>" in h else "")
    return {
        "url": url,
        "headline": html.unescape(strip(title)),
        "description": html.unescape(strip(j.get("description", "") or "")),
        "authors": authors(j),
        "published": j.get("datePublished", ""),
        "modified": j.get("dateModified", ""),
        "section": j.get("articleSection", "") if isinstance(j.get("articleSection", ""), str) else ", ".join(j.get("articleSection")),
        "free": free,
        "spiegel_plus": ("paywall-purchase-button" in h) if "spiegel.de" in url else None,
        "paras": body(TRIM(h) if TRIM else h),
    }

if __name__ == "__main__":
    outlet, urlfile, outdir = sys.argv[1:4]
    urls = [u.strip() for u in open(urlfile, encoding="utf-8") if u.strip()]
    res = []
    import os
    workers = int(os.environ.get("WORKERS", "6")); delay = float(os.environ.get("DELAY", "0"))
    if workers == 1:
        for u in urls:
            r = one(u); r["outlet"] = outlet; res.append(r); time.sleep(delay)
    else:
        with cf.ThreadPoolExecutor(max_workers=workers) as ex:
            for r in ex.map(one, urls):
                r["outlet"] = outlet
                res.append(r)
    json.dump(res, open(f"{outdir}/{outlet}_articles.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = [r for r in res if "error" not in r]
    print(outlet, "fetched", len(ok), "errors", len(res) - len(ok), "free", sum(1 for r in ok if r["free"]), "paid", sum(1 for r in ok if r["free"] is False), "unknown", sum(1 for r in ok if r["free"] is None))
