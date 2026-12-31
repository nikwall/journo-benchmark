# Method

Every probability in the benchmark is the output of a fixed rule applied to one statement in one article. The rules are the same for every outlet and are published, so a single reading can be wrong, but the method gives the coder no room to favour one outlet. Whether the coder applies the rules evenly is tested by the checks in section 7. A blind second coder, who saw the articles without outlet and byline, agrees with the first coding at Krippendorff's α = 0.83 and shows no tilt by outlet. Both coders are instances of the same language model, so a human coder on a sample is still needed.

## 1 Scan

On 12 Dec 2026 the pilot read the homepages of ten outlets and fetched the linked article pages where each site allowed it.

**Round 1 (about 20:40 CET):** DIE ZEIT, DER SPIEGEL, BILD, FAZ, Süddeutsche Zeitung.
- Spiegel and Bild: fetched over plain HTTP; metadata from the JSON-LD NewsArticle block. A Spiegel article counts as paywalled when the page shows the purchase button, because Spiegel's `isAccessibleForFree` flag is unreliable.
- Zeit and FAZ: read in the in-app browser, because plain HTTP was refused (Zeit 403; FAZ behind bot protection).
- SZ: 14 article pages were fetched before the site began answering 403 and showing a "press and hold" bot check. That check was not bypassed. SZ is covered through its official RSS feeds (headline and teaser) and its open agency pages.

**Round 2 (about 21:30 CET):** WELT, as requested, and four more outlets chosen by a stated rule:
- the two German news sites with the largest reach: t-online and FOCUS online;
- the public broadcaster's news site: tagesschau.de;
- taz, so that the left end of the political spectrum is covered (WELT and BILD cover the right, FAZ the centre-right).
- n-tv.de was the runner-up.

**Added on 29 Dec 2026:** ZDFheute, Berliner Zeitung, n-tv and Junge Freiheit. 18 further outlets were checked that day. An outlet was added if it met all four conditions:
- an RSS feed that reaches back at least one day, so that one run a day misses little;
- article pages that open without a login or a bot check (single paid articles are allowed, as with the other outlets);
- no rule of the site against this kind of reading, in robots.txt or in its notices. A ban on collecting data to train AI models is no obstacle, because nothing is trained here;
- enough articles a day to appear on several questions (Cicero, with 6, was left out).

n-tv and Junge Freiheit were left out at first, because their robots.txt names AI bots. A closer reading the same day showed that both bar only bots that collect training data.

Eight outlets have rules against this kind of reading and can join only with their permission:
- Handelsblatt, WirtschaftsWoche, nd and manager magazin bar Claude's readers beyond training;
- Tagesspiegel, DW and manager magazin allow automated access or data mining only with permission;
- Frankfurter Rundschau and Merkur let AI agents read for one user's own information, but not for publication.

Of the others, stern, RND and Kicker refused the page request; Deutschlandfunk's news feed reaches back one hour; no feed was found for Capital.

- **Start:** all four count from 29 Dec 2026. Older articles are not read back in.
- **ZDFheute:** videos are left out, and so are the two Bundesliga sections that the site closes to several AI readers.
- **Berliner Zeitung:** pages are fetched one after the other with a pause, because the site limits fast requests.
- **n-tv:** videos and paid content are left out.
- **Terms:** ZDFheute, Berliner Zeitung and Junge Freiheit allow private, non-commercial use only; n-tv reserves all rights. A commercial edition needs their permission.
- **Known limit:** scores compare outlets on the questions each has written about. The four later outlets have fewer and newer questions, so their scores are not comparable with the others' until enough questions they covered are decided.

All five were fetched over plain HTTP. WELTplus articles count as paywalled (from WELT's own access flag); FOCUS does not flag access, so its articles are listed as "not flagged".

Only openly visible text is used: the full text of free articles, and the headline and teaser of paywalled ones. The scan log (`data/articles.json`) holds 840 articles from 9–12 Dec with metadata only; times are Berlin time.

## 1a The US edition

- **Same method.** Rules, levels, adjustments, scales and scores are those of codebook 1.1. Only the cue words are English (`data/us/codebook.json`); they follow the German lists word class by word class and were fixed on 30 Dec 2026, before the first US article was read.
- **Not tested in English yet.** The test behind codebook 1.1 used German articles. The US readings need a blind second coder of their own before the two editions can be compared.
- **Selection.** `data/us/OUTLETS.md` lists the criteria, the 40 outlets, the reserves and everyone turned down, each with the reason. The choice rests on search results; each site's `robots.txt` and feed are checked before the first reading.
- **What the selection does to the results.** Many large newsrooms bar this kind of reading. What remains holds more nonprofits, more public radio and more openly partisan outlets. The US pages describe these outlets, not US journalism, and the two editions never share a ranking.
- **Feed only.** Of Fox News, Fox Sports, The Christian Science Monitor and The Washington Times only the feed is read, because their terms or a limit on free articles leave no room for reading article pages. Their readings rest on less text.
- **Bylines.** Agency copy (AP, Reuters, AFP, CNN and others) and stories from partner newsrooms count for the outlet, not for a journalist.

## 2 From an article to a probability (codebook v1.0, `data/codebook.json`)

1. **Selection.** Every scanned article whose text makes a statement about the event of an open question is coded. Articles that mention the topic without a statement on the event are logged in `data/exclusions.json`, with the reason (round 2 only; round 1 kept no such log).
2. **Statement.** If an article contains several statements about the event, the most specific one is coded: it names the event, its time window and the decider. Ties go to the headline or lead.
3. **Voice.** own (the outlet's narrative), reported (the outlet reports a decider's plan or an expert expectation without distance) or quoted (one party's claim).
4. **Base level.** A cue word on the specific event sets the level (rules C). Without a cue word, the reported facts set it (rules P).
5. **Opposite event.** If the statement is about the opposite event ("will probably accept" for a question about renouncing), the level is mirrored.
6. **Adjustments,** in this order:
   - A1, single interested source: the only basis is one party's uncorroborated claim; move one level towards 0.
   - A2, weak inference: the statement does not name the question's event or its time window; cap at ±1 and mark the reading as weak.
7. **Probability.** The build script computes the level from the rule and the adjustments; the coder never types a level or a probability. The level maps to a fixed scale. Teaser readings use the same rules and are flagged.
8. **Coder flag.** Where the coder thinks the rule misreads an article, the reading keeps the rule's value and carries a visible flag.

| Rule | Level | Meaning | Typical cues | Standard | Compressed | Extended |
|---|---|---|---|---|---|---|
| C+3 | +3 | settled | steht fest, ist sicher, ist beschlossen, Entscheidung ist gefallen | 95 % | 90 % | 98 % |
| C+2 | +2 | will | wird, kommt, bevorstehend; the decider's own plan with a date; presupposition | 85 % | 75 % | 92 % |
| C+1 | +1 | probably | dürfte, wohl, wahrscheinlich, voraussichtlich, zeichnet sich ab, gute Chancen, steht kurz vor | 70 % | 60 % | 75 % |
| C0 | 0 | open | ist offen, unklar, ungewiss (for the specific outcome) | 50 % | 50 % | 50 % |
| C−1 | −1 | could | könnte, möglich, möglicherweise, nicht ausgeschlossen, denkbar | 30 % | 40 % | 25 % |
| C−2 | −2 | unlikely | unwahrscheinlich, dürfte nicht, kaum zu erwarten | 15 % | 25 % | 8 % |
| C−3 | −3 | excluded | ausgeschlossen, kaum noch Chancen, keine Chance | 5 % | 10 % | 2 % |
| P+3 | +3 | done in effect | a completed formal act locks in the outcome | 95 % | 90 % | 98 % |
| P+2 | +2 | decided, routine step left | nominated or scheduled; only a vote with no rival or similar remains | 85 % | 75 % | 92 % |
| P+1 | +1 | momentum | facts move towards yes; decision still open | 70 % | 60 % | 75 % |
| P0 | 0 | no tilt | facts for and against, or procedure only | 50 % | 50 % | 50 % |
| P−1 | −1 | obstacles dominate | resistance or missing support | 30 % | 40 % | 25 % |
| P−2 | −2 | early step missing | a necessary step has not started or takes longer than the window | 15 % | 25 % | 8 % |
| P−3 | −3 | decider committed to no | | 5 % | 10 % | 2 % |

The standard scale is used for every published number; the other two are robustness checks.

**Sources for the scale.** People read verbal probability words in fairly stable, roughly linear ways, but with wide individual spread.
- Kent (1964), *Words of Estimative Probability*: almost certain 93 %, probable 75 %, chances about even 50 %, probably not 30 %, almost certainly not 7 %.
- ODNI (2015), Intelligence Community Directive 203: seven bands from "almost no chance" (1–5 %) to "almost certain" (95–99 %).
- Vogel et al. (2022), meta-analysis of 21 studies on 35 expressions: mean readings from about 7 % to about 95 %, roughly linear, high spread between people. This supports capping at 5 and 95 %.
- Mauboussin & Mauboussin (2018), 1,700 respondents: "likely" read anywhere between 55 and 90 %. This is the reason for the robustness scales.

## 3 Same question?

Statements are mapped to one question when they bear on the same event with the same resolution, however they phrase it. Close neighbours stay separate when they can resolve differently:

- Heil elected co-chair (Q02) vs. a co-chair nominated by 17 Dec (Q03);
- the holiday ceasefire (Q06) vs. a prisoner exchange (Q07).

Each question stores the matching judgement in `match` and a per-question derivation note in `derivation`.

## 4 Scores

Take p as the forecaster's probability of the outcome that occurred, clamped to [0.001, 0.999]:

- score = 100 × (1 + log₂ p). A confident hit earns about +100, 50 % earns 0, and a confident miss earns about −897 (−332 at the codebook's 95 % cap). The rule is symmetric, so phrasing a question as YES or NO does not change anyone's score.
- relative = 100 × (log₂ p − log₂ p̄). p̄ is the consensus: the mean of the outlets' standing forecasts on the same question, one vote per outlet. The consensus therefore earns 0: five articles averaging 25 % make 25 % worth 0 points. A relative score exists only where at least two outlets forecast the question.
- **Standing forecast:** a journalist's standing forecast is their latest reading. An outlet's is the mean, over its bylines (a journalist, a team, or the desk), of each byline's latest reading. Earlier readings are shown as implicit updates.
- **Period:** points, hit rate, confidence and vagueness count only articles published in a chosen period. The default starts on the day from which the reading and the set of outlets stayed the same. The candidates are the first daily run (13 Dec 2026) and each later day on which outlets joined (29 Dec 2026). The default is the latest of these days for which at least 20 decided questions have an article; until 20 is reached, it stays at the earlier day. The pilot (9 to 12 Dec 2026) is left out by default because it read the homepages once and used codebook 1.0; the daily runs read feeds and use codebook 1.1. The period can be changed in the app. Forecasts on open questions are always shown from all articles.
- **Leaderboards:** each entity's mean over its resolved questions; ties on the whole point share a rank. A rank needs at least 5 resolved questions (in the relative view: 5 with a consensus), and an outlet must have been read during the whole period. The others follow without a rank. The app lists, for every mean, the questions behind it with the chance given to the outcome and the points.
- **Confidence and vagueness of an outlet or journalist:** both average over articles in the period, on open and decided questions; several readings in one article are averaged first. Confidence is the mean of max(p, 1 − p). Vagueness is the share of readings coded C0 (open), C−1 (could) or P0 (no tilt), the three rules under which a statement leaves the outcome open. The strict setting does not change them. Both depend on the questions an outlet writes about. On 29 Dec 2026, comparing outlets only within the same questions, the differences were no larger than chance (confidence p = 0.16, vagueness p = 0.61, permutation of outlets within questions).
- **Hit rate and confidence (start page):** the unit is an article with at least one reading on a decided question; several readings in one article are averaged. Hit rate: the share of articles that gave more than 50 % to what happened; an article at exactly 50 % is not a hit. Confidence: the mean of max(p, 1 − p). The headline claims a gap between the two only if it exceeds two standard errors clustered by question. A smaller gap is called a rough match below 10 points, and possible chance from 10 points on.
- **Calibration chart:** articles grouped by confidence (below 77.5 %, 77.5 to 90 %, 90 % and above), leaving out those at exactly 50 %; a group is shown from 3 questions on. The intervals are Wilson 95 % intervals with the number of questions, not of articles, as sample size, because articles on one question share its outcome. This is cautious where articles on one question disagree.
- **Hit rate over time:** both headline numbers over all articles whose questions were decided by that day, from the fifth question on, with the same interval. Single questions with many articles move the line; the caption names those that pulled it down by 10 points or more in a day.
- **Known limit:** nearly all decided questions so far ended YES. The charts pool both directions, so they do not show that articles leaning towards NO were right much less often (28 Dec 2026, all articles: 9 of 33 readings on 6 questions, against 160 of 184 readings on 25 questions leaning towards YES).

## 5 Attribution

Named authors are credited as journalists, every co-author in full. Agency credits (dpa, AFP, Reuters, epd, KNA, SID) and desk credits ("DER SPIEGEL", "WELT", "tagesschau.de", "ZDFheute", "n-tv NACHRICHTEN", "FOCUS-online-Redaktion", ARD studios) count for the outlet only. Datelines that appear in bylines, such as "Berlin" or "New York", are dropped.

## 6 Coding freeze

The build writes SHA-256 hashes of the four coded files and the time any of them last changed. Stored outside the project before a question closes, they prove that the coding did not change after outcomes became known.

## 7 Bias checks (page "Bias checks" in the app)

- **Coding profile by outlet:** share of cue-word readings, teaser readings, weak readings (A2), single-source readings (A1) and 'könnte' readings (C−1); coder flags; mean level; mean distance from 50 %; level histogram. An outlet coded mostly from teasers, weak inferences or 'könnte' carries more measurement noise. Mean level and confidence also reflect which questions an outlet writes about, so they are not a bias by themselves.
- **Codebook versus round-1 free estimates:** round 1 used free estimates by the same coder. The mean change per outlet shows whether recoding moved one outlet more than others (mean absolute change 7.4 points; three readings moved by 20 points or more).
- **Consensus under other assumptions:** every shared question under the three scales, each with all readings and with strict readings only (no teaser, no weak, no C−1), and under the blind second coder's readings.
- **Do rankings hold?** Once questions resolve, outlets are ranked under all eight variants: three scales with all or strict readings for the first coder, and the blind second coder with all or strict readings on the standard scale. A ranking is reported only if it holds in all eight.
- **Selection log** and **freeze** (sections 2 and 6).
- **Blind second coder** (section 7a).

## 7a Blind second coder (coded in the night of 12 to 13 Dec 2026, before any question closed)

**Design.** A second instance of the same language model (Claude), in separate sessions, received only the codebook instructions and one packet per article: headline, teaser and the stored body text, with outlet names, bylines and links masked as `[outlet]` and `[author]`, and outlet promotion, navigation and subscription text removed. The 81 articles were shuffled with a fixed seed, and each of the 98 items got a random label. The coder did not see the first coder's codes, paraphrases or notes, and coded each item as a rule code (or NONE if the article makes no statement on the question's event), an about-field and adjustments. The build computes the level from these with the same function as for the first coding. The instructions the coder received are in `data/second_coder_instructions.md`, the codes in `data/second_coder.json`, and the packet builder and comparison in `pipeline/blind_build.py` and `pipeline/blind_compare.py`. The packets themselves contain article text and stayed in the temporary folder.

**Inputs.** Of the 92 readings both coders coded, 66 rest on full text, 8 on headline and teaser (the first coder had no more), and 18 on excerpts for Zeit and FAZ: their full text was read in the in-app browser in round 1 and not stored, so the second coder saw only the forward-looking sentences and dates. The excerpt readings are not a clean comparison.

**A defect found and fixed.** The first pass gave "no statement" on seven readings. Checking them showed that the packet filter had dropped text from 15 articles, in 13 of them paragraphs of the article itself: taz ticker items start with an agency tag such as "rtr |", the filter took "|" and semicolons as signs of page code, and some promotion phrases also matched ordinary sentences. The filter was corrected, every newly kept paragraph was checked for outlet hints, and the 19 items in those articles were coded again, blind, from the corrected packets. The first-pass codes stay in the file. α was 0.83 before and after.

**Results** (92 readings that both coders coded; 6 coded NONE by the second coder).

| Measure | Value |
|---|---|
| Krippendorff's α, interval, on levels −3…+3 | 0.83 (bootstrap 95 % interval 0.73–0.90) |
| α where both coders had the same text (74 full-text and teaser readings) | 0.85 |
| α, ordinal | 0.81 (0.72–0.88) |
| Same level / within one level | 69 % / 92 % |
| Mean gap in probability, standard scale | 6.7 points |
| Same rule code / same rule class | 73 % / 85 % |
| Agreement on A1 / on A2 | 97 % / 73 % |

Krippendorff's bar for reliable data is α ≥ 0.80 and the floor for tentative conclusions 0.667. The estimate clears the bar, but the interval reaches below it, so 92 readings do not establish it.

**Outlet tilt.** The first coder saw the outlet; the second did not. Favouring an outlet could show as reading its articles further towards YES or NO, or as reading them more confidently (further from 50 %), which the log score rewards when right and punishes when wrong. For each, a permutation test (20,000 shuffles of the outlet labels) asks whether the gap between the coders differs between outlets more than chance would make it. Direction: p = 0.55. Confidence: p = 0.53. Neither shows a tilt. With 6 to 12 readings per outlet, a tilt of up to about ±0.8 levels for a single outlet could still go unnoticed.

**Effect on the consensus.** On the 21 questions with two or more outlets, the consensus under the blind coder's readings differs from the first coder's by 5.7 points on average (median 3.3). Four questions move by 15 points or more: Q03 (55 → 75 %), Q10 (24 → 51 %), Q16 (85 → 70 %) and Q19 (90 → 70 %).

**Where the coders part.**
- *Fact patterns more than cue words:* same level in 85 % of cue-word readings, 57 % of fact-pattern readings. Whether reported facts lean towards YES (P+1) or stress obstacles (P−1) leaves more room than recognising a word.
- *Teasers:* on the 8 readings from headline and teaser the first coder read 0.63 levels more towards YES; on 4 more teaser readings the second coder found no statement. The strict variant leaves teaser readings out.
- *A2 (weak inference):* the least consistent decision (73 % agreement).
- *Q10 (AfD ban application before 2028):* 3 of the 7 readings that differ by two levels or more, and 2 of the 6 NONE. Reports that Länder want to examine a ban were read by the first coder as a missing earlier step (P−1/P−2) and by the blind coder as momentum (P+1). Codebook 1.0 does not say how to code steps that only prepare a decision.

**What follows.** A third look at all 35 readings whose levels differ led to a draft codebook 1.1 (`CODEBOOK_1.1_DRAFT.md`, `data/codebook_1.1_draft.json`). It defines what counts as a statement and who counts as a decider, adds a step test for P+1, P0 and P−1 in which preparation (reviews, examinations) counts as neither, splits A2 into "other event" (cap ±1) and "no timing" (A3, cap ±2), and sharpens A1, the presupposition test and plans facing obstacles. 1.1 is adopted only if two fresh blind coders agree more under it, by criteria fixed in the draft. Codebook 1.0 and its readings stay as frozen; 1.1 readings would get their own freeze and count only for questions that close after it. The app shows both codings: the switch "Coder: first / second, blind" on every page with forecasts, the second coder's code next to each reading on question pages, and the full comparison on the checks page.

## 8 Limits

- **Coding:** both coders are instances of the same language model. Their agreement (α = 0.83) shows the codebook is applied consistently by that model; it does not show that human readers would read the articles the same way, and shared misreadings stay invisible. Blinding is imperfect: house style (for example "[outlet] knows", or ages in brackets) can still hint at the outlet. Before anything is ranked in public, a human coder, blind to the outlet, should code a sample.
- **Cue words:** German news writing uses „könnte“ both for open possibilities and for scheduled events that await a formal step. Q27 shows the cost: tagesschau's „könnte“ and FOCUS's „voraussichtlich“ on the same fact give 30 % and 70 %. The strict variant drops C−1 readings for this reason.
- **Plans:** the codebook does not discount official deadlines for typical slippage, a known source of over-confidence for plan-type readings (C+2).
- **Selection:** questions come from what the articles bear on. Outlets that write fewer forward-looking statements get fewer questions, not worse scores. Ranking needs a minimum number of resolved questions per outlet.
- **Timing:** later articles know more. A fair comparison needs time-weighted scoring, where the score is averaged over the time a question is open. The pilot does not do this.
- **Coverage:** SZ enters mostly through teasers, and paywalled pieces from every outlet only through headline and teaser. Agency copy counts for the outlet that runs it, so outlets share some readings.
- **Evidence:** one evening of articles, and no question has resolved. The structure works; the data are not evidence about any outlet or journalist.

## Sources

- Kent, S. (1964). Words of Estimative Probability. *Studies in Intelligence*. Values as widely reported; not checked against the original in this pilot.
- Office of the Director of National Intelligence (2015). Intelligence Community Directive 203, Analytic Standards. Bands as widely reported; not checked against the original in this pilot.
- Vogel, H., Appelbaum, S., Haller, H., Ostermann, T. (2022). The Interpretation of Verbal Probabilities: A Systematic Literature Review and Meta-Analysis. *Studies in Health Technology and Informatics*. https://ebooks.iospress.nl/volumearticle/60430 ; repository record: https://fis.uni-bamberg.de/handle/uniba/110762
- Mauboussin, A., Mauboussin, M. J. (2018). If You Say Something Is "Likely," How Likely Do People Think It Is? *Harvard Business Review*. Record: https://repository.chds.hsph.harvard.edu/repository/collection/resource-pack-probability/resource/3677/ ; summary: https://www.jasoncollins.blog/posts/how-likely-is-likely
