# US edition: procedure

A US run follows `pipeline/DAILY_UPDATE.md` step by step, with the differences below. Everything not named here is the same: the rules that hold in every step, codebook 1.1, the limits on new questions, the run record, the checks and the publication.

The two editions never share a question, a reading or a ranking.

| | Germany | US |
|---|---|---|
| Scripts | as written | the same scripts with `--edition us` |
| Files a run writes | `data/live/`, `data/de/`, `app/data.js`, `app/data_de.js` | `data/us/live/`, `data/us/de/`, `app/us/data.js`, `app/us/data_de.js` |
| Page whose `?v=` goes up | `app/index.html` | both `app/index.html` and `app/us/index.html`, to the same number |
| Raw text | `../journo_benchmark_raw/<date>/` | `../journo_benchmark_raw/us/<date>/` |
| Rules and cue words | `data/codebook_1.1.json` | `data/us/codebook.json`: the same rules and levels, English cue words |
| Question ids | Q33, Q34, … | U01, U02, … |
| Times | CET | ET (Eastern time) |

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
node pipeline/check_pages.js
```

Both page checks must report 0 problems. Then, in place of the commit command of the German run:

```
git add -A data/us app
```

Commit message: `US update <date>: +<n> readings, +<m> questions, <k> resolved`.
