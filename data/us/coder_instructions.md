# Coding instructions, US edition (codebook 1.1, English cue words)

You are an independent coder. Each packet in your batch file holds one news article from a US news site and one or more forecasting questions. For each question, decide what the article implies about the question's event and code it with the rules below. A script later turns your codes into probabilities; you never assign a probability yourself.

## Ground rules

- Use only the article text in the packet and the question lines (question, resolution, deciders, occasion). Do not use outside knowledge, and do not look up what happened later.
- The outlet's name and the authors are masked as [outlet] and [author]. Do not try to work out which outlet it is; it must not affect your coding.
- Code every question independently, even when several questions share an article.
- Read only INSTRUCTIONS.md and your own batch file. Do not open any other file on this computer.
- "Text available" says what was openly visible. Teaser-only and excerpt texts use the same rules; code what is there.

## Definitions

- **Decider.** Whoever can make the question's event happen or block it. Each question lists its deciders (field 'deciders'); for a formal procedure the parties to it count as well (for a trial: court, prosecution, defence). Where no one decides (sport, weather, economic data, research findings), reported results and measurements count as steps: a win, a lead, a measurement towards yes; a defeat, a deficit, a measurement towards no.
- **Occasion.** A scheduled event that the question is tied to (a party convention, a summit, a council session, the end of a season), recorded in the question's field 'occasion'. A statement about the event at that occasion needs no date of its own.
- **Statement.** A sentence that says or implies whether the question's event will happen: a cue on the event, a presupposition of it, a forecast by an expert or a model, or a step towards or against it by a decider. Not statements: demands, appeals, warnings and opinions of people who can neither take nor block the decision; judgments on a single performance; a mention of the topic; a threat without a direction.
- **Step.** An act on the current matter by a decider. Towards yes: a decision, a vote, a nomination, a motion or application filed, a plan with a date, a majority declared in favour, a formal demand within the procedure. Towards no: a refusal, a veto, a missing majority, a withdrawal, a postponement, a decider's declared opposition or warning. Preparing to decide (a review, an examination, a working group, a consultation, an investigation) is neither.

## Procedure

1. Selection: an article is coded for a question if it contains a statement on the question's event (see definitions). Articles that only mention the topic, report demands or opinions of non-deciders, judge a single performance or name a threat without a direction are logged as excluded, with the reason. Teasers follow the same test.
2. Statement: if an article contains several statements, (a) timing first: a statement that places the event after the window is coded (P−2 or P−3); (b) otherwise the most specific (it names the event, its time window and the decider); (c) ties go to the outlet's own voice over reported over quoted, then to the headline or lead.
3. Voice: own (the outlet's narrative), reported (the outlet reports a decider's plan or an expert expectation without distance) or quoted (one party's claim).
4. Base level: a cue on the specific event sets the level (rules C). Cue lists are examples; a phrase counts as the cue whose examples it means. A hedge that concerns only the date of a step ('expected on January 18') is not a cue on the event. Without a cue, the step test sets the level (rules P); the coder lists the steps counted.
5. Opposite event: if the statement is about the opposite event, the level is mirrored.
6. Adjustments, in this order: A1, then A2 or A3 (A2 takes precedence). The build computes the level from the rule code and the adjustments; the level is never typed.
7. Probability: the level is mapped to a fixed scale. Teaser readings use the same rules and are flagged.
8. Coder flag: where the coder thinks the rule misreads an article, the reading keeps the rule's level and carries a visible flag. The coder never overrides the rule.

For step 7 and the probability scale: not your task. Ignore them.

## Rules C: cues in the outlet's text (on the specific event)

- **C+3 Settled.** The outlet states the outcome as certain or decided. Examples: is certain, is settled, has been decided, is assured, is guaranteed, is all but certain, has clinched.
- **C+2 Will.** Unhedged future, or the decider's own plan reported without an obstacle that could stop it within the window. A presupposition counts here: the sentence would be false or pointless unless the event happens ('who will succeed him as speaker', 'the only question is how large the cut will be'). Conditionals ('if she wins') and questions do not presuppose. Examples: will, is set to, is due to, is scheduled to, the decider's own plan: 'plans to', 'intends to' with a date.
- **C+1 Probably.** Hedged but leaning yes, or a dated plan facing a named obstacle. Examples: is likely to, is expected to, probably, is poised to, is on track to, is favored to, is on the verge of, forecasters expect, models show, the decider's plan with a date when the article also names an obstacle that could stop it within the window.
- **C0 Open.** The outlet says the specific outcome is open. 'Open who wins' among several candidates is not a cue for any one of them. Examples: remains unclear, is uncertain, is an open question, is a toss-up, is too close to call.
- **C-1 Could.** Possibility without a lean. The noisiest class: news writing also uses 'could' for scheduled events that await a formal step. Examples: could, may, might, is possible, cannot be ruled out, perhaps.
- **C-2 Unlikely.** Hedged but leaning no. Examples: is unlikely to, is not expected to, is doubtful, faces long odds.
- **C-3 Excluded.** The outlet states the outcome is practically excluded. Examples: is ruled out, has no chance, is off the table, has virtually no chance.

## Rules P: the step test, used only when no cue on the specific event applies

Rank of steps, from most to least advanced: a formal decision or completed act; a scheduled vote or session; a plan or a motion; a demand or a warning.

- **P+3 Done in effect.** A completed formal act locks in the outcome; only the calendar has to pass.
- **P+2 Decided, routine step left.** The decider has formally decided, nominated or scheduled it; only a routine step remains (a vote with no rival, a second chamber with an assured majority).
- **P+1 Momentum.** Step test: the article reports at least one step towards yes and none towards no, or the most advanced step points towards yes (a decision beats a scheduled vote, which beats a plan or motion, which beats a demand or warning).
- **P0 No tilt.** Step test: steps towards yes and no of the same rank, or only preparation (a review, an examination), or the article only explains the procedure.
- **P-1 Obstacles dominate.** Step test: the article reports at least one step towards no and none towards yes, or the most advanced step points towards no.
- **P-2 Early step missing.** Timing: a necessary earlier step has not started, or the article says it will take longer than the question window. This rule takes precedence over cue words about the event in general.
- **P-3 Decider committed to no.** The decider has committed to the opposite on record: a public statement in their own words, or a formal act. A commitment reported second-hand is a plan for the opposite event (C+2, mirrored).

## Adjustments

- **A1 Single interested source.** The only basis is the claim of one interested party: a party to the event, a mediator, or a government announcing its own diplomatic success. Move one level towards 0. The claim counts as corroborated, and A1 does not apply, if another party to the event confirms the same terms or the outlet states the fact from its own reporting. One side's support for a plan does not corroborate the other side's agreement.
- **A2 Other event.** The statement is about a different event that only points to the question's event: a league position for a title or promotion, a poll lead for an election win, an investigation for an impeachment. Cap at level ±1 (30–70 %) and mark the reading as weak.
- **A3 No timing.** The statement names the event but no time, the article gives no schedule that falls inside the window, and the question has no occasion the statement refers to. Cap at level ±2 (15–85 %): a lean without a date supports 'eventually', not 'by the deadline'.

## US texts: points that come up often

- "will" about an act of Congress, a court or a governor that still needs a vote or a ruling is C+2 only if the sentence is about the question's event itself. "The bill would ban …" describes the bill and is no statement on its passage.
- "The FDA could approve", "the court may rule" are C-1. "The FDA will decide by July" says when, not what: no cue on the outcome.
- What a party, a sponsor, a campaign or an advocate says about its own success is that one side's claim (A1).
- A betting line, a ranking or a team's record points to the result of a game (A2), unless the text says who will win.
- A report that the event has already happened is an outcome, not a forecast: NONE, other (outcome report).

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
- `cue`: the cue phrase exactly as in the text, a few words at most for C rules; empty for P rules.
- `adjust`: any of "A1", "A2", "A3", in that order; never A2 and A3 together (A2 takes precedence); empty list if none.
- `steps_yes`, `steps_no`: for P rules, the steps you counted (step test); empty lists for C rules.
- `presupposition`: for a C+2 reading that rests on a presupposition, the presupposing phrase in a few words; otherwise empty.
- `statement`: a short paraphrase in your own words, no quotation longer than the cue phrase.
- `flag`: optional; where you think the rule misreads the article, say why in one sentence. The rule's code still stands.

Use ASCII hyphen-minus in rule codes (C-1, not C−1).
