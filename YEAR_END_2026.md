# How many of those were first jobs?

First Rung Observatory | December 30, 2026

The [year-end review](december-2026-synthesis.html) asks how many people progress into sustained paid work, how they acquire experience and how employers organize training. The new evidence strengthens the case for tracking recruitment and supervision together. It does not establish a common decline in every market or a causal share attributable to AI.

## 31 December addendum

The [Reed commentary](index.html#reed) records a single media claim as Tier 3 context. The underlying data and counting method were inaccessible. The potential influence on recruitment decisions warrants attention. The statistical series are unchanged.

## What changed

The [ledger](data/evidence.csv) keeps all 96 previous observations in their original order and adds [35 observations](data/december_2026_additions.csv). Of these, 25 have a December publication or manuscript date. Ten incorporate earlier evidence, including findings previously visible only in the charts. The 95 source labels across the complete register are display labels. An individual organization may appear under different labels. Neither the number of entries nor the number of labels is a measure of independent replication.

The [metadata](data/december_2026_metadata.json) specify the observation period, publication date, population, method, locator, source links and checks for each addition. Dates retain month precision where needed. The 27 study families group related sources among the additions. Separate groups may still overlap. Five observations use the US Current Population Survey. The OECD aggregates also draw on national statistics. Interpret the evidence by design and population rather than by counting positive and negative entries.

We carried the September Fairlie and Wu paper once despite its December listing. The Swiss paper uses the December 11 manuscript inside a series cover dated November. The [decision record](DECEMBER_2026_RECONCILIATION.csv) includes [five additional checks](data/december_review.json) outside the 34. They cover two denominators in a single hiring survey, Reed’s graduate adverts, a German project summary, an existing US employment projection comparison and a Korean age breakdown. No figure for the effects of AI from a demographic scenario enters the ledger. Kazakhstan’s published 15–34 rate cannot stand in for an estimate for 16–24-year-olds.

## How to reproduce the comparisons

[English apprenticeships](data/england_apprenticeships.csv) use the Department for Education’s 2025/26 release. Add the under-19 and 19–24 starts within the same academic year. The change from 2024/25 to 2025/26 is 170,940 minus 172,230, or −1,290. The change for people aged 25 and over is +26,210. Together they account for +24,920, equivalent to 7.0% of the prior total. Relative to 2017/18 the under-25 change is −49,340, or −22.4%. Counts are rounded to tens. Funding rules changed. Starts include people already working for the employer.

[Country comparisons](data/oecd_age_gaps.csv) use Table 4 of the OECD’s December 10 release. Subtract the unemployment rate for ages 25 and over from the rate for ages 15–24, then compare the two gaps. Rates use each group’s labor force. Missing rates leave gaps blank. Count only countries with complete seasonally adjusted pairs. Exclude four aggregates and unadjusted Israeli data. Do not interpolate. Q2 to Q3 yields 19 wider, 14 narrower and two unchanged gaps in 35 countries. September to October yields 12 wider, 13 narrower and three unchanged gaps in 28 countries. These are unweighted counts at published precision. The monthly and quarterly samples differ. Check the notes on rolling quarters and repeated quarterly estimates. No significance tests are implied.

The [trend data](data/trends.csv) keep earlier chart values. November ADP payroll growth at ages 22–25 was −4.2% in high-exposure occupations and −1.3% in the least exposed. The two endpoints match October to one decimal. The New York Fed Q3 graduate estimates and the historical Stanford benchmark remain separate. The [recovery panel](data/recovery.json) distinguishes UK outcomes, England-only training starts and sector surveys. A rate among labor force participants, a population share, vacancies, filled jobs and applications answer different questions.

The [revision register](data/trend_revisions.csv) records changes including September OECD youth unemployment from 11.5% to 11.6%, revised US September hires, and ONS estimates by release. UK vacancies were 704,000 in September–November. Against June–August in the December table, that is a fall of 3,000. The December bulletin gives an annual fall of 27,000 or 3.7%. Rounded AP2Y endpoints imply 28,000 or 3.8%. The headline follows the bulletin and the chart follows AP2Y. Never subtract one month’s initial release from a different vintage to infer a change in demand.

## Files and checks

The [statistical source register](STATISTICAL_UPDATE_SOURCES.json) accompanies the December metadata. The [previous data](audit/2026-12-30/baseline_evidence.json) and related files are preserved under `audit/2026-12-30/`. The November briefing and review remain historical publications. All earlier validation reports apply only to their named releases.

Run `python3 tools/validate_year_end.py` from a complete checkout with Python 3.10 or later and Node.js. See the [validation record](YEAR_END_VALIDATION.json) and [file checksums](PACKAGE_SHA256.json). These checks cover data integrity, calculations, internal references and script syntax. They do not retest external sites, independently replicate the source research or certify a production deployment.
