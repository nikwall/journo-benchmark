"""Packets and instructions for the codebook 1.1 adoption test: two fresh blind coders, A and B.

usage: python -I blind11_build.py <scratchpad> <project>
Reuses the article text of the corrected packet build (blind_v2), reshuffles it per coder with its own seed and labels,
adds each question's deciders and occasion, and writes the instructions from data/codebook_1.1_draft.json.
Writes <scratchpad>/blind11_<A|B>/INSTRUCTIONS.md and batch_1..4.md, keys to <scratchpad>/blind11_key_<A|B>.json.
"""
import sys, re, json, random
from pathlib import Path

SP, PJ = Path(sys.argv[1]), Path(sys.argv[2])
src = (PJ / 'app/data.js').read_text(encoding='utf-8')
JB = json.loads(src[src.index('=') + 1:].strip().rstrip(';'))
Q = {q['id']: q for q in JB['questions']}
FC = {f['id']: f for f in JB['forecasts']}
CB = json.load(open(PJ / 'data/codebook_1.1_draft.json', encoding='utf-8'))
QF = json.load(open(PJ / 'data/questions_1.1_fields.json', encoding='utf-8'))['questions']
KEY2 = json.load(open(SP / 'blind_key_v2.json', encoding='utf-8'))['key']

# ---------- article texts from the corrected build ----------
arts = []
for f in sorted((SP / 'blind_v2').glob('batch_*.md')):
    for bl in re.split(r'\n(?=## Article )', f.read_text(encoding='utf-8')):
        if not bl.startswith('## Article'):
            continue
        body, qpart = bl.split('Questions to code for this article:')
        body = body.split('\n', 1)[1].strip()                       # drop the "## Article N" line
        fids = [KEY2[l] for l in re.findall(r'\*\*(B\d{3})\*\*', qpart)]
        arts.append((body, fids))
assert sum(len(x[1]) for x in arts) == len(FC) and len(arts) == 81, (len(arts), sum(len(x[1]) for x in arts))

def qline(lab, fid):
    q = Q[FC[fid]['q']]; x = QF[q['id']]
    dec = '; '.join(x['deciders']) if x['deciders'] else 'none: results, measurements or findings decide'
    return (f"- **{lab}**: {q['question']}\n  Resolves: {q['criteria']} Closes: {q['closes']}.\n"
            f"  Deciders: {dec}.\n  Occasion: {x['occasion'] or 'none named'}.")

# ---------- instructions from the draft codebook ----------
m = lambda s: s.replace('−', '-')
R = {r['code']: r for r in CB['rules']}
instr = f"""# Coding instructions (codebook version {CB['version']})

You are an independent coder. Each packet in your batch file holds one news article from a German news site and one or more forecasting questions. For each question, decide what the article implies about the question's event and code it with the rules below. A script later turns your codes into probabilities; you never assign a probability yourself.

## Ground rules

- Use only the article text in the packet and the question lines (question, resolution, deciders, occasion). Do not use outside knowledge, and do not look up what happened later.
- The outlet's name and the authors are masked as [outlet] and [author]. Do not try to work out which outlet it is; it must not affect your coding.
- Code every question independently, even when several questions share an article.
- Read only INSTRUCTIONS.md and your own batch file. Do not open any other file on this computer.
- "Text available" says what was openly visible. Teaser-only and excerpt texts use the same rules; code what is there.

## Definitions

""" + '\n'.join(f"- **{d['term']}.** {d['text']}" for d in CB['definitions']) + """

## Procedure

""" + '\n'.join(f"{i}. {s}" for i, s in enumerate(CB['steps'], 1)) + """

For step 7 and the probability scale: not your task. Ignore them.

## Rules C: cues in the outlet's text (on the specific event)

""" + '\n'.join(f"- **{m(c)} {R[c]['label']}.** {R[c]['text']} Examples: {', '.join(R[c]['cues'])}." for c in R if R[c]['class'] == 'cue') + """

## Rules P: the step test, used only when no cue on the specific event applies

Rank of steps, from most to least advanced: a formal decision or completed act; a scheduled vote or session; a plan or a motion; a demand or a warning.

""" + '\n'.join(f"- **{m(c)} {R[c]['label']}.** {R[c]['text']}" for c in R if R[c]['class'] == 'pattern') + """

## Adjustments

""" + '\n'.join(f"- **{a['code']} {a['label']}.** {a['text']}" for a in CB['adjustments']) + """

## Output

Write one JSON array to the output file named in your task, one object per question item, in this form:

```json
[
  {
    "item": "K1234",
    "rule": "P+1",
    "about": "event",
    "voice": "own",
    "src": "body",
    "cue": "",
    "adjust": [],
    "steps_yes": ["a few words per step counted towards yes"],
    "steps_no": [],
    "presupposition": "",
    "statement": "One sentence in English, your own words: what the coded statement says.",
    "flag": "",
    "exclude_reason": ""
  }
]
```

- `rule`: one of C+3, C+2, C+1, C0, C-1, C-2, C-3, P+3, P+2, P+1, P0, P-1, P-2, P-3; or NONE if the article makes no statement on the question's event (procedure step 1). For NONE, give `exclude_reason` and leave the other fields empty.
- `exclude_reason`: for NONE only, one of: topic only; demands or opinions of non-deciders; single performance; threat without direction; other (say which).
- `about`: "event" if the statement is about the question's event, "complement" if it is about the opposite event (procedure step 5). Give the rule as written about the statement's own event; the mirroring is done by the script.
- `voice`: own, reported or quoted (procedure step 3).
- `src`: where the coded statement stands: headline, teaser or body.
- `cue`: the German cue phrase exactly as in the text for C rules; empty for P rules.
- `adjust`: any of "A1", "A2", "A3", in that order; never A2 and A3 together (A2 takes precedence); empty list if none.
- `steps_yes`, `steps_no`: for P rules, the steps you counted (step test); empty lists for C rules.
- `presupposition`: for a C+2 reading that rests on a presupposition, the presupposing phrase in a few German words; otherwise empty.
- `statement`: a short paraphrase in your own words, no quotation longer than the cue phrase.
- `flag`: optional; where you think the rule misreads the article, say why in one sentence. The rule's code still stands.

Use ASCII hyphen-minus in rule codes (C-1, not C−1).
"""

# ---------- one packet set per coder ----------
for coder, seed, prefix in (('A', 20261214, 'K'), ('B', 20261215, 'M')):
    out = SP / f'blind11_{coder}'
    out.mkdir(exist_ok=True)
    rng = random.Random(seed)
    order = list(range(len(arts)))
    rng.shuffle(order)
    items = [fid for i in order for fid in arts[i][1]]
    labels = [f'{prefix}{n:04d}' for n in rng.sample(range(1000, 10000), len(items))]
    lab = dict(zip(items, labels))
    sizes, batches = [0] * 4, [[] for _ in range(4)]
    for n, i in enumerate(order, 1):
        body, fids = arts[i]
        txt = (f"## Article {n}\n\n{body}\n\nQuestions to code for this article:\n\n" +
               '\n'.join(qline(lab[f], f) for f in fids) + "\n\n---\n")
        k = sizes.index(min(sizes)); batches[k].append(txt); sizes[k] += len(txt)
    for k, b in enumerate(batches, 1):
        (out / f'batch_{k}.md').write_text(f'# Batch {k}\n\n' + '\n'.join(b), encoding='utf-8')
    (out / 'INSTRUCTIONS.md').write_text(instr, encoding='utf-8')
    json.dump({'key': {l: f for f, l in lab.items()}, 'seed': seed}, open(SP / f'blind11_key_{coder}.json', 'w', encoding='utf-8'), indent=1)
    print(coder, 'articles', len(order), 'items', len(items), 'batch chars', sizes,
          'items per batch', [len(re.findall(r'\*\*' + prefix + r'\d{4}\*\*', '\n'.join(b))) for b in batches])
