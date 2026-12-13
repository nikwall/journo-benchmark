# Codebook 1.1 (draft, not in force)

**Message:** The blind second coding traced most large disagreements to six gaps in codebook 1.0. Draft 1.1 closes them with explicit tests. It is adopted only if two fresh blind coders agree more under 1.1 than under 1.0. Codebook 1.0 governs every published reading until then.

Machine-readable draft: `data/codebook_1.1_draft.json`. Frozen rules: `data/codebook.json` (1.0).

## Why

The blind second coder agreed with the first coding at Krippendorff's α = 0.83 (`METHOD.md`, section 7a), but the coders parted in four places:
- fact-pattern readings: same level in 57 %, against 85 % for cue words;
- teasers: the first coder read more into them;
- the A2 cap: 73 % agreement;
- one question, Q10, the AfD ban application.

A third look at all 35 readings whose levels differ shows why. In most cases both coders applied 1.0 defensibly, and the rule did not decide the case.

## Changes

**R1 · What counts as a statement** (definitions, step 1)
- *1.0:* an article is coded if it makes "a statement about the event". Statement is not defined.
- *1.1:* a statement says or implies whether the event happens. It can be:
  - a cue;
  - a presupposition;
  - an expert's or a model's forecast;
  - a step by a decider.

  These are not statements: demands, warnings and opinions of people who can neither take nor block the decision, judgments on a single performance, topic mentions, and threats without a direction. Teasers follow the same test.
- *Cases:* demonstrators' demands (F054, F056), a threat without a direction (F061), one half of one match (F069), top of the table (F068).

**R2 · Deciders and occasions per question** (definitions, `questions.json`)
- *1.1:* each question lists its deciders, and the occasion it is tied to, if any: a convention, a summit or a session. A statement about the event at that occasion needs no date of its own.
- *Cases:* Schwesig as the coming chair without naming the January convention (F004, F005, F007), and the Trump–Xi meeting "next week at the summit" (F032).

**R3 · Timing first, voice breaks ties** (step 2, P−2)
- *1.0:* the most specific statement wins; ties go to the headline or lead.
- *1.1:*
  - A statement that places the event after the window wins first. P−2 then overrides cue words about the event in general.
  - The most specific statement comes next.
  - Remaining ties go to the outlet's own voice over a reported view over a quote.
- *Cases:* "perhaps an application at the end" in a piece that expects the process to take years (F057), and the meteorologist's forecast that names the region (F084).

**R4 · Cue lists are examples; timing hedges are not cues** (step 4)
- *1.1:* a phrase counts as the cue whose listed examples it means. New examples: "klar ist" and "fest steht" for C+3, "die Modelle sehen" for C+1, "vielleicht" for C−1. A hedge on the date of a step ("voraussichtlich am 18. Dezember") is not a hedge on the event.
- *Cases:* F003, F075.

**R5 · Presupposition test** (C+2)
- *1.0:* "an outcome the text takes for granted" counts as C+2.
- *1.1:* the sentence would be false or pointless unless the event happens, as in "who will lead alongside Schwesig" or "it is only about how far the target will be weakened". Conditionals and questions do not presuppose.
- *Cases:* F010, F079, F004.

**R6 · A dated plan facing a named obstacle is C+1** (C+2, C+1)
- *1.0:* C+2 covers a plan "reported without an obstacle"; a plan with an obstacle had no rule.
- *Cases:* the SPD wants the co-chair question settled by Wednesday while talks have failed and candidates decline (F024, F025).

**R7 · Step test for P+1, P0 and P−1; preparation counts as neither** (definitions, P rules)
- *1.0:* "the reported facts move towards yes" against "stress resistance". This was the largest source of disagreement.
- *1.1:* the coder lists the reported steps by deciders towards yes and towards no, and the level follows from them:

  | Steps reported | Level |
  |---|---|
  | Only towards yes | P+1 |
  | Only towards no | P−1 |
  | Both | The most advanced step wins (a decision beats a scheduled vote, which beats a plan or motion, which beats a demand or warning) |
  | Both, of equal rank; or only preparation | P0 |

  Preparation means a review, an examination, a working group or an investigation. The coder records the steps counted, so every P reading can be audited.
- *Cases:* the Q10 readings on Länder that want to examine a ban (F052, F053, F055), investigations against Trump (F087), the SPD's search for a co-chair (F016, F023), and Belgium after the government's resignation (F046).

**R8 · A2 split into "other event" and "no timing"** (adjustments)
- *1.0:* A2 caps at ±1 when the statement "does not name the question's event or its time window". The first coder applied it mainly to other events, the blind coder also whenever no date was given.
- *1.1:*
  - **A2, other event:** a league position for a title, a poll lead for an election, an investigation for an impeachment. Cap at ±1, marked weak.
  - **A3, no timing:** the event is named, but there is no date, no schedule in the article and no occasion. Cap at ±2. A lean without a date supports "eventually", not "by the deadline", so A3 removes only the top level.
- *Cases:* "certain to be watered down", with a schedule in the article (F080); "hardly any chance left", with the court date in April 2027 (F085). Also F042, F074, F079, F035, F072 and F073.

**R9 · A1: who is interested, what corroborates** (adjustments)
- *1.1:* interested parties include mediators and governments announcing their own diplomatic success. A claim is corroborated when another party to the event confirms the same terms. One side's support for a plan does not corroborate the other side's agreement.
- *Cases:* Trump's account of Putin's agreement is uncorroborated (F035, F037, F038), while the Kremlin's own dates for the exchange corroborate it (F040).

**R10 · P−3 needs a commitment on record** (P−3)
- *1.1:* the decider's own public words, or a formal act. A commitment reported second-hand is a plan for the opposite event, coded C+2 mirrored (−2).
- *Case:* F048.

**Procedure, not rules**
- Store the text that was coded for every reading, privately and outside the project, so that a second coder sees the same input. The Zeit and FAZ excerpts caused one "no statement" (F031) and may have weakened two more comparisons (F053, F087).
- Add three fields to the coder output: `steps_yes`, `steps_no` and `presupposition`.

## Third look: all 35 readings whose levels differ

This assessment is by the first coder, made after seeing both codings and while writing the rules, so it is not independent. It shows what each rule is meant to do. Whether the rules work is decided by the test below. Levels are computed from the draft's adjustment effects; the same effects reproduce all 98 frozen 1.0 levels.

Tally: the draft sides with the first coder in 16 readings, with the blind coder in 15, and with neither in 3; one disagreement comes from missing input. Under 1.1, Q10's consensus would move from 24 % (first coder) and 51 % (blind coder) to about 32 %. Two readings are excluded there, and the review readings move to 50 %.

| Reading | Q | Outlet | Text seen by 2nd coder | First coder (1.0) | Second coder (1.0, blind) | Under 1.1 draft | Rule | Sides with | Why |
|---|---|---|---|---|---|---|---|---|---|
| F024 | Q03 | Bild | full | P−1 A2 · 30 % | P+1 · 70 % | C+1 · 70 % | R6 | second | Plan to settle the question by Wednesday, with failed talks and a rival candidacy named. |
| F031 | Q05 | FAZ | excerpt | C+2 · 85 % | no statement | input gap | — | input | The excerpt lacks the sentence the first coder read in the full article. Not a codebook question. |
| F052 | Q10 | Bild | full | P−1 · 30 % | P+1 A2 · 70 % | P−1 · 30 % | R7 | first | The review initiative is preparation; Hesse's premier warns against a ban procedure, a decider's step towards no. |
| F053 | Q10 | Zeit | excerpt | P−2 · 15 % | P+1 A2 · 70 % | P0 · 50 % | R7 | neither | Ten Länder want an open-ended review: preparation, no step either way. |
| F054 | Q10 | SZ | teaser | P−1 A2 · 30 % | no statement | excluded | R1 | second | Demonstrators demand a review: not deciders. |
| F055 | Q10 | Focus | full | P−1 · 30 % | P+1 A2 · 70 % | P0 · 50 % | R1, R7 | neither | Lower Saxony's push for a review is preparation; the expert's warning is not a decider's step. |
| F056 | Q10 | tagesschau | full | P−1 A2 · 30 % | no statement | excluded | R1 | second | Tens of thousands demand a review: not deciders; no step reported. |
| F061 | Q12 | SZ | teaser | P0 A2 · 50 % | no statement | excluded | R1 | second | A threat to the new government without a direction. |
| F068 | Q14 | SZ | teaser | P+1 A2 · 70 % | no statement | P+1 A2 · 70 % | R1, R8 | first | Top of the table is a statement on the title through another event (A2). |
| F069 | Q14 | Spiegel | teaser | P−1 A2 · 30 % | no statement | excluded | R1 | second | A judgment on one half of one match. |
| F080 | Q19 | taz | full | C+3 · 95 % | C+3 A2 · 70 % | C+3 · 95 % | R8 | first | The article gives a schedule inside the window (Parliament vote 15 Dec, final talks early 2027): no A3. |
| F085 | Q22 | FAZ | excerpt | C−3 · 5 % | C−3 A2 · 30 % | C−3 · 5 % | R8 | first | The court hearing in April 2027 falls inside the window; "hardly any chance" concerns the permit itself. |
| F087 | Q24 | FAZ | excerpt | P−1 A2 · 30 % | P+1 A2 · 70 % | P0 A2 · 50 % | R7, R8 | neither | Investigations are preparation; majorities and the author's doubts are not steps; an investigation points to impeachment (A2). |
| | | | | | | | | | *one level apart* |
| F003 | Q01 | Bild | full | P+2 · 85 % | C+3 · 95 % | C+3 · 95 % | R4 | second | "Klar ist" states certainty. |
| F004 | Q01 | SZ | teaser | C+2 · 85 % | C+2 A2 · 70 % | C+2 · 85 % | R2, R5 | first, if the headline presupposes | "als SPD-Chefin" may be conditional; if so, no presupposition. The occasion makes a date unnecessary. |
| F005 | Q01 | SZ | teaser | P+2 · 85 % | P+2 A2 · 70 % | P+2 · 85 % | R2 | first | The question is tied to the January convention: no timing cap. |
| F007 | Q01 | Welt | teaser | P+2 · 85 % | C+2 A2 · 70 % | C+2 · 85 % | R2, R5 | first | "Wrangling over the remaining posts" presupposes her own post; the occasion is set. |
| F010 | Q01 | t-online | full | P+1 · 70 % | C+2 · 85 % | C+2 · 85 % | R5 | second | "Who will lead alongside Schwesig" presupposes her election; a cue beats the facts. |
| F016 | Q02 | Spiegel | teaser | P0 · 50 % | P−1 · 30 % | P−1 · 30 % | R7 | second | The NRW leadership's declared opposition is a step towards no; Schwesig's esteem is not a step. |
| F023 | Q03 | Bild | full | P0 A2 · 50 % | P−1 · 30 % | P−1 · 30 % | R7 | second | Failed talks and declined candidates are steps towards no; a meeting date without a planned decision is not a step. |
| F025 | Q03 | Zeit | excerpt | P0 A2 · 50 % | C+2 A2 · 70 % | C+1 A2 · 70 % | R6, R8 | second | A dated plan and a declined candidate; the cut-off sentence does not name the nomination (A2). |
| F032 | Q05 | tagesschau | full | C+2 · 85 % | C+2 A2 · 70 % | C+2 · 85 % | R2 | first | The statement refers to the summit, the question's occasion; "next week" falls inside the window. |
| F035 | Q06 | SZ | teaser | P+2 A1 · 70 % | P+1 A1+A2 · 50 % | P+2 A1+A3 · 70 % | R8, R9 | first | Russia's agreement only per Trump (A1); no date (A3 caps at ±2, no effect). |
| F037 | Q06 | Welt | full | P+2 A1 · 70 % | P+2 · 85 % | P+2 A1 · 70 % | R9 | first | Ukraine's support does not corroborate Russia's agreement. |
| F038 | Q06 | tagesschau | full | P+2 A1 · 70 % | P+2 · 85 % | P+2 A1 · 70 % | R9 | first | The Kremlin confirmed the call, not the terms. |
| F040 | Q07 | Spiegel | full | P+2 A1 · 70 % | P+2 · 85 % | P+2 · 85 % | R9 | second | Putin's adviser proposed dates for the exchange: corroborated by the other party. |
| F042 | Q07 | tagesschau | full | P+2 · 85 % | C+2 A2 · 70 % | P+2 A3 · 85 % | R8 | first | No date: A3 caps at ±2, no effect. |
| F046 | Q08 | SZ | full | P0 · 50 % | P+1 · 70 % | P+1 · 70 % | R7 | second | The government's resignation is a step towards elections; the king's refusal concerned an earlier offer. |
| F048 | Q09 | Bild | full | P−3 · 5 % | C+2 mirrored · 15 % | C+2 mirrored · 15 % | R10 | second, if the commitment is second-hand | Siegmund's words reach the article through meeting participants and the teaser. |
| F057 | Q10 | taz | full | P−2 · 15 % | C−1 A2 · 30 % | P−2 · 15 % | R3 | first | The article expects the process to take years: timing first. |
| F067 | Q14 | Bild | full | P0 A2 · 50 % | C−1 · 30 % | C−1 · 30 % | 1.0, step 4 | second | 'könnte' on the title sets the level under 1.0 already; the first coder deviated. |
| F074 | Q16 | Zeit | excerpt | P+2 · 85 % | P+1 A2 · 70 % | P+2 A3 · 85 % | R8 | first | No Bundesrat date: A3 caps at ±2, no effect. |
| F075 | Q16 | tagesschau | full | P+2 · 85 % | C+1 · 70 % | P+2 · 85 % | R4 | first | 'voraussichtlich' hedges the session date, not the approval. |
| F079 | Q19 | Spiegel | full | C+2 · 85 % | C+2 A2 · 70 % | C+2 A3 · 85 % | R5, R8 | first | "Only how far it will be weakened" presupposes the weakening; no date (A3, no effect). |
| F084 | Q21 | Bild | full | C+2 · 85 % | C+1 · 70 % | C+1 · 70 % | R3, R4 | second | The meteorologist names region and day; the outlet's own line does not name the region. Most specific wins, as under 1.0. |

## Readings both coders agreed on that 1.1 would change

1.1 does not only settle disagreements; it also moves some readings both coders agreed on. Examples found in this look:
- **Belgium (F045, P0 → P+1):** the government's resignation is a step towards elections.
- **Wirecard (F058, P+1 → P0):** the prosecution's and the defence's demands are steps of the same rank.
- **Hertha (F072, F073):** gain A2. Their level stays the same, but they become weak readings.

The other agreed readings have not been checked. Only a full recoding shows the net effect.

## What 1.1 does not fix

- **'könnte' (C−1):** German news writing uses it both for open possibilities and for scheduled steps (Q27, F067). The strict variant still leaves C−1 out.
- **Plans slip:** C+2 and P+2 do not discount official deadlines for typical delays.
- **Same model:** both coders are instances of one language model. A human coder on a sample remains the stronger test.
- **Base rates:** the codebook reads the article, not the world. A trial in its final week with symmetric demands gets P0, however often such trials end in conviction.

## Adoption test (fixed before it is run)

The test plan was recorded at 03:27 CET on 13 Dec 2026, before either coder started (`data/codebook_1.1_test_plan.json`). The record holds SHA-256 hashes of:
- the draft;
- the deciders file;
- the coder instructions;
- the packet builder and the comparison script;
- all eight batch files.

1. Two fresh coders, A and B, code the same 98 corrected packets under 1.1. Both are instances of the same language model, run as four separate sessions each, one per batch. They are blind to outlet, byline, each other and all earlier codings, and each gets its own article order and labels. The first coder does not take part. The two are compared with each other.
2. Inputs:
   - the deciders and occasions for all 32 questions are in `data/questions_1.1_fields.json`, kept apart from the frozen `questions.json`;
   - occasions are given only where the question itself names a scheduled event;
   - one amendment was made before the test: for questions no one decides (sport, weather, data), results and measurements count as steps.
3. Definitions (`pipeline/blind11_compare.py`):
   - a *pair* is a reading both coders code;
   - *fact-pattern readings* are pairs where at least one coder used a P rule;
   - *A2 and A3 agreement* is the share of pairs where both coders apply the adjustment or both do not;
   - *inclusion agreement* is the share of all 98 readings where both coders code or both exclude.
4. 1.1 is adopted if all five criteria hold:
   - **C1:** Krippendorff's α on levels is at least 0.83, with the lower end of its 95 % bootstrap interval above 0.667;
   - **C2:** fact-pattern readings get the same level in at least 70 %;
   - **C3:** agreement on A2 and on A3 is at least 85 % each;
   - **C4:** no outlet tilt shows between the coders (permutation tests on direction and confidence, p ≥ 0.05);
   - **C5:** inclusion agreement is at least 85 %. This criterion was added before the test, because 1.1 widens exclusion and a coder could otherwise raise α by excluding hard cases.
5. The same script, run on the two 1.0 codings, gives the baseline:
   - α 0.8255 (0.73–0.90);
   - fact-pattern readings 58 % of 55;
   - A2 73 %;
   - inclusion 94 %.

   C1 as written (0.83) is slightly stricter than 1.0's own value.
6. If adopted, 1.1 readings get their own freeze. They are scored only for questions that close after that freeze; for questions that closed earlier, the frozen 1.0 readings stand.
