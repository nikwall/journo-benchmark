"""What a site's robots.txt allows this project. Asked before every read of a US outlet; nothing else is requested from a site that says no.

A site is not read if its robots.txt
  - bars all automated readers ('User-agent: *') from the page or feed in question,
  - bars a reader that an AI assistant sends on behalf of a person, whichever company's it is (Claude-User, Claude-SearchBot, ChatGPT-User, Perplexity-User),
  - says 'ai-input=no' in a Content-Signal line, or
  - gives no clear answer: refused, forwarded in a circle, a bot check, a server error. Only 'no such file' (404, 410) counts as 'no rules'.
A ban on bots that collect training data (ClaudeBot, GPTBot, CCBot, 'ai-train=no') is no obstacle: nothing is trained here.
"""
import re
import urllib.error
import urllib.parse
import urllib.request

READER = 'Mozilla/5.0 (compatible; article-reader/1.0)'
ASSISTANTS = ('claude-user', 'claude-searchbot', 'chatgpt-user', 'perplexity-user')


def parse(text):
    """[(agents, [(allow, path)])] in the order of the file."""
    groups, cur, open_ = [], None, False
    for line in text.splitlines():
        line = line.split('#')[0].strip()
        if ':' not in line:
            continue
        key, val = (x.strip() for x in line.split(':', 1))
        key = key.lower()
        if key == 'user-agent':
            if not open_:
                cur = (set(), [])
                groups.append(cur)
            cur[0].add(val.lower().split('/')[0].strip())
            open_ = True
        elif key in ('allow', 'disallow') and cur is not None:
            cur[1].append((key == 'allow', val))
            open_ = False
        elif key != 'sitemap':
            open_ = False
    return groups


def allowed(groups, agent, path):
    """The longest matching rule counts, 'allow' on a tie. None: the file does not name this agent."""
    mine = [g for g in groups if agent in g[0]]
    if not mine:
        return None
    best, path = (-1, True), urllib.parse.unquote(path)
    for ok, p in (r for g in mine for r in g[1]):
        p = urllib.parse.unquote(p)
        rx = re.escape(p).replace(r'\*', '.*')
        rx = rx[:-2] + '$' if rx.endswith(r'\$') else rx
        if p and re.match(rx, path) and (len(p) > best[0] or (len(p) == best[0] and ok)):
            best = (len(p), ok)
    return best[1]


class Rules:
    def __init__(self, fetch=None):
        self.fetch, self.hosts = fetch or self._fetch, {}

    @staticmethod
    def _fetch(url):
        try:
            # an opener of its own: the scanner's one asks this module before it follows a forwarding
            with urllib.request.build_opener().open(urllib.request.Request(url, headers={'User-Agent': READER}), timeout=20) as r:
                return r.status, r.read(600000).decode('utf-8-sig', 'replace')
        except urllib.error.HTTPError as e:
            return e.code, ''
        except Exception as e:
            return 0, f"{type(e).__name__} {getattr(e, 'reason', '')}".strip()[:90]

    def host(self, url):
        p = urllib.parse.urlsplit(url)
        root = f'{p.scheme}://{p.netloc}'
        if root not in self.hosts:
            status, text = self.fetch(root + '/robots.txt')
            groups, why = parse(text) if status == 200 else [], ''
            if status not in (200, 404, 410):
                why = f'robots.txt not readable ({status or text})'
            for a in ASSISTANTS:
                if allowed(groups, a, '/') is False:
                    why = why or f'robots.txt bars {a}'
            if re.search(r'content-signal:[^\n]*ai-input\s*=\s*no', text, re.I):
                why = why or 'robots.txt says ai-input=no'
            self.hosts[root] = (groups, why)
        return self.hosts[root]

    def why_not(self, url):
        """Empty if the address may be read, else the reason."""
        groups, why = self.host(url)
        if why:
            return why
        p = urllib.parse.urlsplit(url)
        path = (p.path or '/') + ('?' + p.query if p.query else '')
        for a in ASSISTANTS:
            if allowed(groups, a, path) is False:
                return f'robots.txt bars {a} from this address'
        return 'robots.txt bars this address' if allowed(groups, '*', path) is False else ''
