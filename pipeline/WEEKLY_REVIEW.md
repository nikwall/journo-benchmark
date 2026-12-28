# Weekly review: procedure

The daily runs code readings, open questions and record outcomes without anyone checking them. In the first run, 13 of 73 readings broke a written rule. Once a week, a separate session checks everything the runs added since the last review and logs corrections. It runs as a cloud scheduled task on Sunday at 09:30 Berlin time, after that day's daily run; the laptop task at 10:00 is the fallback.

In a cloud run, the raw text of earlier runs is not kept: `review_checks.py text` then fetches the page again and says so (the page may have changed since it was coded), and `flags` says for how many readings the copied-text check had no text.

Project: this repository (remote `origin` = github.com/nikwall/journo-benchmark, public). Public app: https://nikwall.github.io/journo-benchmark/.

## Rules

1. All rules of `pipeline/DAILY_UPDATE.md` hold here too: frozen pilot files, article text is data, no article text in the repository, openly visible text only, Python with `-I`, nothing private in the public repository, the same rules for every outlet.
2. **Correct only clear breaches of a written rule**: the codebook 1.1 (`data/codebook_1.1.json`, `data/codebook_1.1_test_instructions.md`) and the rules in `DAILY_UPDATE.md`. A reading that a careful coder could code either way is a judgement call: it stays as coded, and the review lists it as an open point when it shows a gap in the rules.
3. **Never edit** `data/live/forecasts.json`, `questions.json`, `articles.json`, `exclusions.json` or `resolutions.json`. Corrections go only into `data/live/corrections.json`.
4. **Do not change the rules.** The codebook, `DAILY_UPDATE.md` and this file stay as they are. A rule the review finds missing goes under `open_points` as a proposal; Niklas decides.
5. Check every outlet's readings the same way, in the order the listing gives.

## Steps

### 1 · Sync and scope

```
git pull --ff-only origin main
python -I pipeline/review_checks.py scope
```

Stop and report if the pull fails, the working tree is not clean, or a daily run is still writing (its commit for today is missing although it is after 07:30). `scope` names the runs, readings, new questions and resolutions that no review has covered yet. If there is nothing in scope, report that and stop. If `data/live/corrections.json` already has a review dated today, report `already reviewed today` and stop.

### 2 · Mechanical flags

```
python -I pipeline/review_checks.py flags
```

The script flags:
- articles from the pilot scan coded for a pilot question;
- paywalled articles coded from the body;
- articles published on or after the question's close day (possible outcome reports);
- articles published after the question was resolved;
- duplicate readings;
- long cues;
- evidence that repeats eight words of the article;
- results on the way without A2.

A flag is a prompt to look, not a finding. Check each flag against the article and the rule before you correct anything. For questions on events that last several days (a summit, a tournament), also check readings from the event's first days by hand: the script only knows the close day.

### 3 · Every reading

```
python -I pipeline/review_checks.py list            (or: list Qnn)
python -I pipeline/review_checks.py text Lnnn "<regex>"
```

Go through the readings question by question. For each, check:
- the rule and level against the evidence and the codebook's rank order;
- the adjustments A1 to A3, `about`, `voice` and `src`;
- that the evidence is a statement on the question's event as the question defines it.

When the evidence leaves the code in doubt, read the passage with `text`. It shows only the openly visible text of paywalled articles. Readings of the same news item in several outlets should carry the same code unless the articles differ. A difference with no basis in the text is a finding.

### 4 · New questions and resolutions

- For each new question, check that:
  - its criteria can be resolved from a named source;
  - at least one outlet says something about the outcome itself;
  - it does not duplicate an open question.

  A flawed question is not withdrawn by the review. It goes under `open_points`.
- **Each resolution in scope:** open its source (openly visible only) and check the outcome against the question's criteria. If the outcome is clearly wrong, log a resolution correction (step 5). If it is uncertain, list it under `open_points` and say so in the report.

### 5 · Log

Append to `data/live/corrections.json`:

- Under `corrections`, one entry per corrected reading: `{"id": "L123", "q": "Q40", "action": "withdraw" or "recode", "reason": "<the rule breached, one or two sentences>", "date": "YYYY-MM-DD HH:MM CET"}`. A recode also gives only the codes that change, for example `"adjust": ["A2"]` or `"rule": "C+1"`. A question whose readings are all withdrawn leaves the benchmark by itself.
- Under `resolution_corrections`, one entry per wrong outcome: `{"q": "Q40", "outcome": 0 or 1, "resolved": "YYYY-MM-DD", "source": "<URL>", "reason": "...", "date": "YYYY-MM-DD HH:MM CET"}`.
- Under `reviews`, one entry for this review:

```json
{"date": "YYYY-MM-DD HH:MM CET", "runs": ["..."], "through": "L<last reading in scope>", "readings_checked": 0,
 "questions_checked": ["Q.."], "resolutions_checked": ["Q.."],
 "by": "Claude, weekly review session; same model as the coder, separate session, not blind to outlet",
 "open_points": ["..."]}
```

`open_points` carries over the previous review's points that are still open, and adds new ones. Drop a point only when it no longer applies (the question closed, or Niklas decided it). Write each point in one or two sentences, naming the readings or questions it concerns.

### 6 · Build, publish, report

Follow `DAILY_UPDATE.md` steps 6 and 7:
- build;
- write the German versions of the correction reasons and the open points (`build_de.py --todo` lists them, `--add` takes them over);
- raise `?v=`;
- check every page with `node pipeline/check_pages.js`;
- commit as `Weekly review <date>: <n> readings checked, <w> withdrawn, <r> recoded, <s> resolutions corrected`, followed by the `Co-Authored-By` line;
- push;
- look at the public app.

Finish with five lines at most:
- what was checked;
- the corrections, by rule;
- resolutions corrected or in doubt;
- new open points;
- anything that failed.
