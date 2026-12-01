# Consolidated November evidence update

Prepared November 30, 2026 against commit `f6296a49f932931aa49dc2b3e0a8326f59fd58a6` (November 10). No repository writes, pull requests or deployment were performed.

## Result and scope

96 observations: 76 unchanged records plus 20 new observations from 17 source families. The 24 reference entries in the November 25 Compact resolve to 17 newly registered source families, four already represented families and three author-commentary references excluded as independent evidence. Seven added observations concern November publications; thirteen concern earlier evidence newly registered. This is a purposive Compact reconciliation, not a systematic search of everything published in November.

New York Fed, ISE, Stanford Canaries and the ILO youth overview are retained without duplicate rows. The earlier Milburn diagnosis remains; the final November recommendations receive a distinct policy entry. The earlier Burning Glass report and earlier Indeed releases remain separate. BGI’s reuse of Census graduate findings is not registered as another independent Census result. Multiple rows from BGI and Indeed/Glassdoor represent different measures in the same research family.

## Measurement and source issues

The BGI employment number is an all-age shortfall relative to an extrapolated trend, not an observed AI-loss total. The 98-bridge webpage claim is retained with an explicit qualification: the linked PDF describes a broader inventory of 2,741 step-ups and a subset of 232 rising routes. No undocumented claim about version chronology or numerical equivalence is made. The PDF hash and locators are in the source manifest. The files are not bundled third-party report redistributions.

Indeed job advertisements, profile-based underemployment and worker reviews occupy separate rows. The underemployment definition uses a strict fewer-than-20% advertised bachelor's-requirement threshold, following the detailed methodology. It is not the New York Fed measure. Milburn and the Jobs Guarantee announcement are policy records, not impact evaluations. Earlier programme evaluations, the review, implementation audit and institutional designs are explicitly typed in the metadata file. Existing tier labels are retained for compatibility: they describe source classes, not a universal hierarchy of causal strength. All new research, synthesis, policy and design records use Tier 3 except the platform/BGI analyses, which use Tier 2. The `signal` field remains directional/contextual, never an effect size.

The current Milburn page is updated November 26; its history identifies added annex links. The November 26 survey was not separately imported because it was outside the Compact's source list. Findings were checked through the source access level stated in each metadata row. Some records rely on publisher abstracts or official summaries. No proprietary microdata or study code was independently replicated, and the inherited 76 records were preserved rather than represented as newly re-verified.

## Data contract and validation

`data/evidence.json` and `data/evidence.csv` retain the original 15-column contract and original record order. The first 76 JSON objects and CSV rows match the baseline field for field. JSON preserves their original serialized content up to the closing array delimiter. The new metadata sidecar adds publication and observation dates, source family, evidence kind, access level and related IDs without altering the inherited records.

The unchanged files are checked against hashes from the pinned GitHub tree, including the hero asset and every trend/recovery file. Historical audit notes and research sections are retained. The CSV is UTF-8 with proper quoted fields; import it as UTF-8 in spreadsheet software. All fields remain strings, including dates and display metrics.

Run `python3 tools/validate_november_update.py` from the extracted website root. It validates schema, unique IDs, preserved records, JSON/CSV parity, metadata linkage, reconciliation counts, release counts, unchanged file hashes and internal HTML links. It does not call GitHub, deploy or modify data.

## Files

- `index.html`: existing website with a new consolidated lead section.
- `november-2026-synthesis.html` and `NOVEMBER_2026_EDITORIAL_SYNTHESIS.md`: updated interpretation.
- `data/evidence.json` and `.csv`: complete 96-row ledger.
- `data/november_2026_additions.json` and `.csv`: 20-row additions only.
- `data/november_2026_metadata.json`: classifications and provenance for additions.
- `NOVEMBER_2026_CONSOLIDATED_RECONCILIATION.csv`: all 24 Compact references and decisions.
- `NOVEMBER_2026_CONSOLIDATED_SOURCE_MANIFEST.json`: sources and version issues.
- `NOVEMBER_2026_CONSOLIDATED_VALIDATION.json`: machine checks and browser verification status.
- `audit/2026-11-30/`: baseline ledger snapshots and original file hashes.
- `tools/validate_november_update.py` and `data/evidence.schema.json`: reproducible checks.

## Reviewing and applying the package later

The ZIP is a complete root-level static website snapshot, not an instruction to publish now. Extract into a separate local folder for review; open the standalone synthesis directly or serve the website over HTTP so its JSON fetches work. Do not upload the ZIP itself to the website.

If applying it later, first compare the then-current repository with the pinned baseline. If it has changed, merge the 20 additions by ID and review the editorial changes instead of overwriting newer work. If it still matches, the site files are ready for a reviewed root-level update. No secrets, Git history, dependencies or primary-report PDFs are included.
