# JournalMark

**Message:** Open articles from fourteen German outlets imply checkable forecasts: 98 on 32 questions in the pilot of 12 Dec 2026 (ten outlets), more with each daily update since. Each probability follows from a published rule. Until enough questions resolve, the app ranks nobody.

**App:** https://nikwall.github.io/journo-benchmark/ (updated daily by `pipeline/DAILY_UPDATE.md`; outcomes also by a resolve run, `pipeline/RESOLVE.md`, weekly and by hand; each week a separate session reviews the runs by `pipeline/WEEKLY_REVIEW.md` and logs corrections in `data/live/corrections.json`).

The idea: scan every openly published article of a set of outlets, derive the forecasting questions each article implies, and score outlets and journalists once the questions resolve. Scoring uses a log score scaled to +100 for a confident hit, 0 for 50/50 and about −900 for a confident miss. A relative score compares each forecaster with the consensus of all outlets on the same question.

## Two editions

The app has two tabs. **Germany** (`app/`, `data/`) reads 14 outlets. **USA** (`app/us/`, `data/us/`) reads 40: 20 national, 10 from the Boston region, 10 from Missouri. Both use the same rules, scores and scripts (`--edition us`), but questions, readings and rankings are never mixed.

- `data/us/OUTLETS.md`: every US outlet considered, and why it is read or not. Most of the best-known US newsrooms bar automated or AI reading and are missing.
- `data/us/feeds.json`: feeds, and the outlets of which only the feed is read.
- `data/us/codebook.json`: codebook 1.1 with English cue words, fixed before the first article was read.
- `pipeline/site_rules.py`: asks each site's `robots.txt` before anything else is requested.
- `pipeline/check_outlets.py`: one look at each outlet before it is taken in.
- `pipeline/DAILY_UPDATE_US.md`: the daily US run (13:00 Berlin time, 07:00 ET) and how it differs from the German one.

## The pilot (scans of 12 Dec 2026)

| Outlet | Round | Pages read | Readings | Questions | Covered via |
|---|---|---|---|---|---|
| DIE ZEIT | 1 | 96 | 8 | 8 | full text in the in-app browser |
| DER SPIEGEL | 1 | 199 | 12 | 12 | full text over HTTP; Spiegel+ only headline and teaser |
| BILD | 1 | 124 | 12 | 10 | full text over HTTP |
| FAZ | 1 | 77 | 11 | 11 | full text in the in-app browser |
| Süddeutsche Zeitung | 1 | 14 + 121 RSS teasers | 10 | 8 | mostly teasers: article pages are blocked by a bot check |
| WELT | 2 | 114 | 10 | 7 | full text over HTTP; WELTplus only headline and teaser |
| t-online | 2 | 159 | 10 | 6 | full text over HTTP |
| FOCUS online | 2 | 109 | 8 | 6 | full text over HTTP; access not flagged by the site |
| tagesschau.de | 2 | 47 | 11 | 10 | full text over HTTP |
| taz | 2 | 64 | 6 | 6 | full text over HTTP |

Round 1 ran at about 20:40 CET, round 2 at about 21:30 CET. ZDFheute, Berliner Zeitung, n-tv and Junge Freiheit joined on 29 Dec 2026 and count from that day (rule in `METHOD.md`).

- 21 of the 32 questions are implied by two or more outlets. On those, outlets' standing forecasts differ by a median of 15 percentage points. The widest gap is 55 points (Q03, whether the SPD names a co-chair candidate by 17 Dec).
- The first questions close on 13 Dec (snow in the north-east; Urbig missing Bayern's game) and 16–17 Dec (Trump–Xi meeting, ECB rate hike, SPD co-chair nomination).
- A blind second coder (a second instance of the same language model, outlet and bylines masked) recoded all 98 readings. Agreement on the levels: Krippendorff's α = 0.83 (95 % interval 0.73–0.90); 92 % of readings within one level. No outlet stands out in direction or confidence (permutation tests, p = 0.55 and 0.53). Disagreements concentrate in fact-pattern rules, teasers, the weak-inference cap and one question (Q10). Details in `METHOD.md`, section 7a.
- The readings are a test of the measurement, not evidence about any outlet or journalist.

## How a probability is derived

Every reading applies the codebook in `data/codebook.json`. The coder picks one statement per article and question, names the rule (a cue word such as „dürfte“, or a fact pattern such as "decided, routine step left") and any adjustment. The build script then computes the level (−3 to +3), and a fixed scale maps it to a probability (5/15/30/50/70/85/95 %). The coder never types a probability. Each question page shows its derivation note and, for every reading, the rule, the cue, the adjustments and the coder's paraphrase of the statement. `METHOD.md` has the full rules and their sources.

## Open the app

Serve the folder and open http://localhost:8805:

```
python -m http.server 8805 --directory app
```

The app has these pages:
- **Overview:** Top 10 outlets and journalists, filterable by beat and switchable between absolute and relative scores and between the three probability scales. Below that: current forecasts (new questions, implicit updates, questions resolving soon) and a chart that compares the outlets on every shared question, with each outlet shown by its logo.
- **Questions, Outlets, Journalists, Beats:** history pages that list open and resolved questions.
- **Question page:** resolution criteria; each outlet's implied probability; the matching judgement; "How the probabilities were derived", with the derivation note, every reading, and the articles considered but not coded; and the points each forecaster stands to gain under either outcome.
- **Scan log:** every article read, with its access status.
- **Method:** the codebook, rendered from `data/codebook.json`.
- **Period:** the ratings count articles since 13 Dec 2026 by default, the span in which the outlets were read the same way; another period can be chosen (rule in `METHOD.md`). A click on the points in a ranking lists the questions behind them.
- **Bias checks:** each outlet's coding profile; codebook versus the round-1 free estimates; consensus under three scales, with and without the noisiest readings; whether rankings hold across those six variants; the coding freeze; the selection log.

On a question page, "Resolve (local test)" sets an outcome in your browser only, so you can try the scoring. These outcomes are labelled as unverified throughout.

## Resolve a question for real

Set `"outcome": 1` (YES) or `0` (NO) and `"resolved_on": "YYYY-MM-DD"` for the question in `data/questions.json`, then rebuild:

```
python -I pipeline/build_app_data.py
```

## Coding freeze

The build records the SHA-256 hashes of `codebook.json`, `questions.json`, `forecasts.json` and `exclusions.json`, and the time any of them last changed (currently 12 Dec 2026, 21:59 CET). It also records the hash of `second_coder.json` (second coding of 13 Dec, before any question closed). The freeze becomes verifiable only once these hashes are stored outside this folder before the first question closes, for example in a dated email to yourself or a public commit. Resolving a question changes `questions.json` and therefore its hash; the freeze record from before resolution is the one to keep.

## Folder

```
app/        index.html, app.js, styles.css, de.js (German interface), data.js + data_de.js (generated),
            logos/ (the outlets' own app icons), fonts/ (Newsreader), arq/ (logo)
data/       codebook.json       rules, scales and sources (1.0, frozen)
            codebook_1.1_draft.json   draft 1.1, not in force
            questions.json      questions with resolution criteria, matching and derivation notes
            forecasts.json      coded readings: rule, voice, source, cue, adjustments, paraphrase
            exclusions.json     articles considered and not coded, with reasons (round 2)
            second_coder.json   blind second coding: codes per reading, first-pass codes where re-coded, agreement statistics
            second_coder_instructions.md   what the blind coder received besides the article packets
            outlets.json, beats.json, articles.json + scan_stats.json (scan log: metadata only)
            live/               what the daily runs add: articles, readings, questions, outcomes, corrections;
                                outlets.json: outlets added after the pilot
            de/                 German versions of questions, statements and labels
pipeline/   fetch_articles.py   fetch article pages and extract JSON-LD + paragraphs (HTTP outlets)
            digest.py           list the forward-looking sentences per article (for reading)
            find.py             search the collected metadata across outlets
            build_scanlog.py    raw scan -> data/articles.json, data/scan_stats.json (times in CET)
            blind_build.py      blinded, shuffled article packets for the second coder (needs the raw text)
            blind_compare.py    second coding vs first: Krippendorff's α, outlet tilt tests -> data/second_coder.json
            build_app_data.py   data/*.json -> app/data.js; computes levels, checks every reading
                                and exclusion joins one article, writes the freeze record
            build_de.py         data/de/ -> app/data_de.js; lists every text that has no German version yet
            check_pages.js      draws every page in German and English without a browser; both must show the same numbers
METHOD.md   codebook, matching, scores, bias checks and limits
CODEBOOK_1.1_DRAFT.md   draft rules from the blind second coding, case-by-case third look, adoption test (not in force)
```

The raw scan data (article text) was kept in a temporary folder and is not part of the project, because the outlets hold copyright to it. The project stores titles, links, bylines and the coder's own paraphrases. The logos are the outlets' own app icons, used only to identify them.

The app's only font, Newsreader, is served with the app (`app/fonts/`, SIL Open Font License), so opening the page sends no request to Google: a German court has held that embedding Google Fonts from Google's servers passes visitors' IP addresses to Google without a legal basis (LG München I, 20 Jan 2022, 3 O 17493/20).

## Next steps

1. Store the freeze hashes outside this folder before 13 Dec, when Q21 and Q31 close.
2. Resolve Q21 and Q31 (13 Dec), then Q05, Q03 and Q04 (16–17 Dec), to test the full loop.
3. Test the draft codebook 1.1 (`CODEBOOK_1.1_DRAFT.md`): add deciders and occasions to the 32 questions, have two fresh blind coders code the 98 packets under 1.1, and adopt it only if the criteria fixed in the draft hold. Then a human coder, blind to the outlet, on a sample.
4. Switch to time-weighted scoring, so that late forecasts do not gain from information that arrived after earlier ones.
5. Automate the daily scan and coding, with a log of when each question and reading was created.
6. Reach SZ and paywalled content through a licensed feed or an agreement with the outlet, not through teasers.
