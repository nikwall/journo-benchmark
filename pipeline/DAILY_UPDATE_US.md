# US edition: procedure

The scheduled task "JournalMark: daily US update" follows this file, once a day at 13:00 Berlin time (07:00 ET), when the US outlets' previous day is complete.

A US run follows `pipeline/DAILY_UPDATE.md` step by step, with the differences below. Everything not named here is the same: the rules that hold in every step, codebook 1.1, the limits on new questions, the run record, the checks and the publication. Where the two files differ, this one wins.

The two editions never share a question, a reading or a ranking.

| | Germany | US |
|---|---|---|
| Scripts | as written | the same scripts with `--edition us` |
| Working copy | the folder `journo_benchmark` | its own folder `journo_benchmark_us` beside it |
| Files a run writes | `data/live/`, `data/de/`, `app/data.js`, `app/data_de.js` | `data/us/live/`, `data/us/de/`, `app/us/data.js`, `app/us/data_de.js` |
| Page whose `?v=` goes up | `app/index.html` | `app/us/index.html` |
| Raw text | `../journo_benchmark_raw/<date>/` | `../journo_benchmark_raw/us/<date>/` |
| Rules and cue words | `data/codebook_1.1.json` | `data/us/codebook.json`: the same rules and levels, English cue words |
| Deciders and occasion | `data/questions_1.1_fields.json` for pilot questions | always in the question itself; there is no US pilot |
| Coder instruction | `data/codebook_1.1_test_instructions.md` | `data/us/coder_instructions.md` |
| German question texts | end of `data/de/questions_b.txt` | end of `data/us/de/questions_a.txt` |
| Question ids | Q33, Q34, … | U01, U02, … |
| Times | CET | ET (Eastern time): `coded`, `started`, `finished` and every date |

## Start, in place of step 0

1. Work only in the folder `journo_benchmark_us`. A German run may be at work in `journo_benchmark` for hours, because the laptop can fall asleep in the middle of it. Do not read from, write to or clean up that folder. The raw text folder `../journo_benchmark_raw/` is shared; a US run writes only to `us/` in it.
2. Run `git status --short`. If it lists anything, an earlier US run was cut short: stop and report, change nothing.
3. Run `git pull --ff-only origin main`. Stop and report if it fails.
4. Run `python -I pipeline/us_time.py`. It prints the day and time in ET; use them in every record.
5. If `data/us/live/runs.json` has an entry with this day's date, report `already ran today` and stop.

## Resolve

`python -I pipeline/review_checks.py due --edition us` lists the open questions. No other run resolves US questions, so check every question past its close date in each run until its outcome is certain, and look at open questions whose event the day's news reports as happened or ruled out. Outcomes go to `data/us/live/resolutions.json`.

## Which sites may be read

1. `data/us/feeds.json` lists the outlets with their feeds and the day from which each counts. `data/us/OUTLETS.md` gives the reason for every outlet considered.
2. The scanner reads each site's `robots.txt` before anything else (`pipeline/site_rules.py`). If it bars automated readers or the readers AI assistants send for a person, nothing more is requested from that site. The scan prints `not read` with the reason, and the run report names the outlet.
3. The scanner uses one plain reader's name for every site. Never change the name, the pace or the route to get past a refusal, a bot check or a paywall.
4. An outlet marked `teaser_only` is coded from the headline and teaser in its feed. Its article pages are not requested.
5. A run does not add outlets. A new one needs an entry in `OUTLETS.md` first: its terms of use, its `robots.txt`, its feed, and why it is taken.

## Scan

```
python -I pipeline/daily_scan.py scan ../journo_benchmark_raw --edition us
python -I pipeline/daily_scan.py digest ../journo_benchmark_raw/us/<date>/items.json ../journo_benchmark_raw/us/<date>/digest.md --edition us
python -I pipeline/daily_scan.py find ../journo_benchmark_raw/us/<date>/items.json "<regex>" --body --edition us
```

The scan takes a few minutes: start it in the background and wait for its end. Do not run it twice at the same time.

## Coding

- The coder instruction is `data/us/coder_instructions.md`: codebook 1.1 with the English cue words and a list of points that come up often in US texts.
- "is expected to" is C+1, like "voraussichtlich". "will" and "is set to" are C+2. "could", "may" and "might" are C−1.
- **Copy from agencies and partners.** Many US sites carry stories by AP, States Newsroom, Stateline, KFF Health News or The Conversation. Such a story counts for the outlet that printed it, not for a journalist there. If the same story appears at several outlets, code it once per outlet and write `same text as <outlet>` in `flag`.
- **National copy on local sites.** National NPR stories at KCUR, KBIA, KSMU and WBUR, and national or world agency copy at any local site, are left out: they are not the outlet's own reporting.
- **Analysts and guests.** As in the German edition: the forecast of an independent expert that the outlet passes on without distance has `voice` set to `reported` and no A1. If the person has a stake in the outcome (a company on its own shares, a campaign on its own win), it is one interested party's claim: `quoted` and A1.
- **Guest pieces by people involved.** A piece written by an office holder, a candidate or a party to the case counts for the outlet only: leave `authors` empty, set `voice` to `quoted` and say in `flag` who wrote it.
- **Under consideration.** "Trump weighs new strikes" or "is considering" is a possibility without a lean (C-1), as in the German edition.
- **Commentary.** Code it only if it states an expectation about the question's event. A wish or a demand ("Congress must") is not a forecast.
- **Votes and courts.** The deciders are the chamber, the court, the governor or the voters. A sponsor's announcement is one interested party's claim (A1), not the decider's plan.

- **Second look.** No weekly review covers the US edition. Before the build, go through this run's readings once more with the article text beside them: does the article make a statement on this question's event, and do rule, cue, `voice` and adjustments follow the written rules? Correct them now; after the commit a change needs an entry in `data/us/live/corrections.json`.

## Questions

- At most five new questions per run; at most 20 in the first run.
- Aim for questions that several outlets write about. Boston and Missouri get questions of their own (beats `massachusetts` and `missouri`), best where at least two outlets of the region say something.
- Outcomes come from official sources (congress.gov, courts, state election offices, legislatures, agencies, leagues) or from two of AP, Reuters and AFP.

- No question and no reading about criminal cases of private persons. Trials of public figures, companies and authorities are fine.

## Build, check, publish

```
python -I pipeline/build_app_data.py --edition us
python -I -X utf8 pipeline/build_de.py --edition us --todo ../journo_benchmark_raw/us/todo_de.json
python -I -X utf8 pipeline/build_de.py --edition us --add ../journo_benchmark_raw/us/todo_de.json
node pipeline/check_pages.js us
```

1. The page check must report 0 problems. Do not publish otherwise.
2. Raise `?v=` by one in `app/us/index.html` only (all occurrences). The two pages need not carry the same number. Only when a file both pages load changes (`app.js`, `de.js`, `styles.css`), which a daily run never does, both go to one above the higher number.
3. `git status --short` may list only files in `data/us/` and `app/us/`. Anything else: stop and report.
4. Commit and push:

   ```
   git add -A data/us app/us
   git commit -m "US update <date>: +<n> readings, +<m> questions, <k> resolved"
   git push origin main
   ```

   End the commit message with `Co-Authored-By: Claude <noreply@anthropic.com>`. If the push is rejected because a German run pushed in the meantime, run `git pull --rebase origin main`, repeat `node pipeline/check_pages.js us` and push again. The two runs change different files, so a conflict means something is wrong: run `git rebase --abort` and report.
5. About a minute after the push, open https://nikwall.github.io/journo-benchmark/us/index.html and check that it carries the new `?v=` number.

A day without a new reading is still a run: record it and publish the run record.
