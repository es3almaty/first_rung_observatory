# First Rung Observatory: statistical update, 2 December 2026

This complete replacement website is based on commit `6b84bd7a165c289f9b3b77ff1a28f6e583c7c5dd`, the December 1 restoration. It was prepared locally without committing, pushing, publishing or changing the live repository. The evidence ledger remains exactly 96 observations; both ledger formats and the restored November quarterly PDF are byte-identical to that commit.

## Changes and interpretation

| Panel | Updated observation | Interpretation |
|---|---|---|
| UK vacancies | 690,000, August–October 2026; ONS release 17 November | Broad demand remains weak. The bulletin reports −5.0% annually. The chart uses the complete selected range from the November AP2Y table. |
| US recent graduates | Q3 unemployment 5.2%; underemployment 42.5%; released 2 November | Improved unemployment coexists with worsening underemployment. Different denominators; neither measures an AI effect. |
| Young workers, ages 22–25 | October annual employment growth: high AI exposure −4.2%; least exposed −1.3%; released 18 November | Both groups contracted. High minus low exposure growth was −2.9 percentage points, compared with −3.9 in September. A narrower annual differential is not a cumulative recovery or a causal estimate. |
| Stanford historical comparison | 15% to 19% kept-pace shortfall through June 2026 | Preserved separately. No compatible later estimate was verified; ADP annual growth rates cannot extend this measure. |
| UK relative recovery | Recovery unconfirmed; relative test unresolved | Official vacancies and October placements weakened. REC and Indeed postings give mixed signals. ISE graduate hiring is broadly stable, while work-experience opportunities face pressure. |

The revised interpretation withdraws the presumption that the wider UK market is steadily stabilizing while first-rung routes uniformly lag. The prerequisite of sustained broad recovery is not established. Equally, the evidence does not justify declaring that recovery has disappeared everywhere: Indeed's more recent November posting pickup and the ISE graduate-hiring counter-signal remain visible. Annual recruitment, monthly postings, rolling vacancy stocks and survey placement directions cannot be combined into a numerical relative-recovery index. The two ISE cards draw on the same recruitment survey family.

## Historical values and revisions

The original `trends.json`, `trends.csv` and `recovery.json` are preserved in `audit/2026-12-02/`. The JSON and public CSV retain separate vintage identifiers. UK chart users can switch between the current AP2Y table and the original August chart. The original recovery assessment is available in an expandable historical panel, including the former summer-jobs and five-country LinkedIn observations. These are not presented as new UK evidence.

The current UK line uses AP2Y throughout, rather than appending new releases to older estimates. Selected differences are documented in `data/trend_revisions.csv`: May–July 2026 changes from the inherited 707k to 711k, and the initial October bulletin's July–September estimate of 691k is 697k in the current table. June–August's initial 702k is 708k. Differences from inherited values are described as such; without the original downloaded August source, they are not all attributed solely to official statistical revisions.

There is also an unresolved discrepancy between two current ONS products. The November bulletin reports a quarterly fall of 22k and annual fall of 37k from its 690k latest level, implying comparison levels of 712k and 727k. AP2Y displays 711k and 726k. The plotted table therefore implies falls of 21k and 36k. Both routes round to −3.0% quarterly and −5.0% annually. The website discloses this difference and does not alter a source to force agreement. ONS HTML tables and bulletins were verified; the XLSX/CSV download returned HTTP 403, so workbook verification is not claimed. Overlapping rolling averages and sampling uncertainty also limit small-change interpretation.

The New York Fed download contains monthly, seasonally adjusted, three-month moving averages. The quarterly display takes March, June and September observations; it does not average three already-smoothed rows. In the November download, Q1 rounds to 5.6% and 41.4%, compared with the inherited chart's 5.7% and 41.5%. Q2 is unchanged at displayed precision. The original values are retained in the panel and CSV. The downloaded CSVs and release metadata are included in the audit directory.

The new ADP panel contains July, August, September and October annual growth rates, each linked to its own release. It is an explicitly as-released series, not a claim that all months have been retrospectively re-estimated to one common vintage. No interpolation, index conversion or splicing with the Stanford cumulative comparison is performed.

## Scope and verification

`STATISTICAL_UPDATE_SOURCES.json` records primary sources, publication dates, observation periods, locators and limits. The existing 96-record ledger and November PDF remain historical publications, not silently revised December products. Current statistical sources have their own visible register and do not increase the ledger count.

Run `python3 tools/validate_december_update.py` for preservation, internal links, source dates, data/CSV agreement, numerical checks and JavaScript syntax. Run `python3 tools/validate_november_update.py` for the inherited ledger contract; its preservation check now recognizes the expressly authorized December chart changes. Read `STATISTICAL_UPDATE_VALIDATION.json` for the completed checks and browser QA record. Prior November validation files describe their dated packages and are not new validation reports.

## Replacement instructions

Unzip the complete archive. Copy its contents to the repository root, replacing files when you decide to publish. `index.html`, `app.js`, `styles.css`, `data/`, `assets/`, `downloads/`, and `netlify.toml` belong at the root. Keep the existing Netlify configuration: no build command, publish directory `.`. The included old November ZIP is a preserved repository asset, not the replacement to unpack.

This is a static HTTP-served site. Opening `index.html` directly with a `file://` URL may block JSON loading. No new dependencies, server-side code, tracking services or credentials are required. This package itself has not been deployed.
