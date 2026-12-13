# Coding instructions (codebook version 1.0)

You are an independent coder. Each packet in your batch file holds one news article from a German news site and one or more forecasting questions. For each question, decide what the article implies about the question's event and code it with the rules below. A script later turns your codes into probabilities; you never assign a probability yourself.

## Ground rules

- Use only the article text in the packet. Do not use outside knowledge, and do not look up what happened later.
- The outlet's name and the authors are masked as [outlet] and [author]. Do not try to work out which outlet it is; it must not affect your coding.
- Code every question independently, even when several questions share an article.
- Read only INSTRUCTIONS.md and your own batch file. Do not open any other file on this computer.
- "Text available" says what was openly visible. Teaser-only and excerpt texts use the same rules; code what is there.

## Procedure

1. Selection: every scanned article whose text makes a statement about the event of an open question is coded. Articles that mention the topic without a statement on the event are logged as excluded, with the reason.
2. Statement: if an article contains several statements about the event, the most specific one is coded (it names the event, its time window and the decider). Ties go to the headline or lead.
3. Voice: own (the outlet's narrative), reported (the outlet reports a decider's plan or an expert expectation without distance) or quoted (one party's claim).
4. Base level: a cue word on the specific event sets the level (rules C). Without a cue word, the reported facts set it (rules P).
5. Opposite event: if the statement is about the opposite event (for example 'will probably accept' for a question about renouncing), the level is mirrored.
6. Adjustments, in this order: A1, then A2. The level is computed by the build script from the rule code and the adjustments, never typed by hand.
7. Probability: the level is mapped to a fixed scale. Teaser readings (headline and teaser only, because of a paywall or a blocked page) use the same rules and are flagged.
8. Coder flag: where the coder thinks the rule misreads an article, the reading keeps the rule's level and carries a visible flag. The coder never overrides the rule.

For step 7 and the probability scale: not your task. Ignore them.

## Rules C: cue words in the outlet's text (on the specific event)

- **C+3 Settled.** The outlet states the outcome as certain or decided. Cues: steht fest, ist sicher, ist beschlossen, Entscheidung ist gefallen, gilt als sicher.
- **C+2 Will.** Unhedged future, or the decider's own plan reported without an obstacle. An outcome the text takes for granted (presupposition) counts here. Cues: wird, kommt, bevorstehend, the decider's own plan: 'will', 'soll', 'geplant' with a date.
- **C+1 Probably.** Hedged but leaning yes. Cues: dürfte, wohl, wahrscheinlich, voraussichtlich, zeichnet sich ab, gute Chancen, gilt als Favorit, steht kurz vor, Experten erwarten.
- **C0 Open.** The outlet says the specific outcome is open. 'Open who wins' among several candidates is not a cue for any one of them. Cues: ist offen, unklar, ungewiss.
- **C-1 Could.** Possibility without a lean. The noisiest class: German news writing also uses 'könnte' for scheduled events that await a formal step. Cues: könnte, möglich, möglicherweise, nicht ausgeschlossen, denkbar.
- **C-2 Unlikely.** Hedged but leaning no. Cues: unwahrscheinlich, dürfte nicht, kaum zu erwarten, eher nicht.
- **C-3 Excluded.** The outlet states the outcome is practically excluded. Cues: ausgeschlossen, kaum noch Chancen, keine Chance.

## Rules P: fact patterns, used only when no cue word on the specific event applies

- **P+3 Done in effect.** A completed formal act locks in the outcome; only the calendar has to pass.
- **P+2 Decided, routine step left.** The decider has formally decided, nominated or scheduled it; only a routine step remains (a vote with no rival, a second chamber with an assured majority).
- **P+1 Momentum.** The reported facts move towards yes, but the decision is still open or obstacles are named.
- **P0 No tilt.** Facts for and against are reported without a lean, or the article only explains the procedure.
- **P-1 Obstacles dominate.** The reported facts stress resistance or missing support; yes needs something not yet in sight.
- **P-2 Early step missing.** A necessary earlier step has not started or is planned to take longer than the question window.
- **P-3 Decider committed to no.** The decider has publicly committed to the opposite.

## Adjustments

- **A1 Single interested source.** The only basis is the claim of one party to the event that the outlet does not corroborate. Move one level towards 0.
- **A2 Weak inference.** The statement does not name the question's event or its time window, so the coder needs an extra step to reach it. Cap at level ±1 (30–70 %) and mark the reading as weak.

## Output

Write one JSON array to the output file named in your task, one object per question item, in this form:

```json
[
  {
    "item": "B734",
    "rule": "C+2",
    "about": "event",
    "voice": "own",
    "src": "body",
    "cue": "wird",
    "adjust": [],
    "statement": "One sentence in English, your own words: what the coded statement says.",
    "flag": ""
  }
]
```

- `rule`: one of C+3, C+2, C+1, C0, C-1, C-2, C-3, P+3, P+2, P+1, P0, P-1, P-2, P-3; or NONE if the article makes no statement about the question's event (procedure step 1). For NONE, leave the other fields empty.
- `about`: "event" if the statement is about the question's event, "complement" if it is about the opposite event (procedure step 5). Give the rule as written about the statement's own event; the mirroring is done by the script.
- `voice`: own, reported or quoted (procedure step 3).
- `src`: where the coded statement stands: headline, teaser or body.
- `cue`: the German cue word(s) exactly as in the text for C rules; empty for P rules.
- `adjust`: any of "A1", "A2", in that order; empty list if none.
- `statement`: a short paraphrase in your own words, no quotation longer than the cue word.
- `flag`: optional; where you think the rule misreads the article, say why in one sentence. The rule's code still stands.

Use ASCII hyphen-minus in rule codes (C-1, not C−1).
