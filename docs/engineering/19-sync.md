# Updating the collections

Use the **Check museum updates** workflow for a report. Turn on **stage** for a candidate patch. This workflow cannot deploy or write to any museum. On a Mac use Python 3.10+, PyYAML, Node 22+, Git, curl and the GitHub CLI. Start with a clean branch.

1. Run `npm run sync`. Inspect .cache/sync/report.json for differences across the 15 museums and two shared engines pinned in upstreams.json.
2. Run `npm run sync -- --stage`. Only changed JSONL collections are re-read from public GitHub revisions. Their blobs must match Git. The script compares previous answers and recomputes the audit. Metadata-only changes advance citations without re-reading unchanged collections.
3. Review the patch in .cache/sync/candidate.patch. Check the owners' terms and citations, any place names, date precision and protected subjects. The staging build runs tests before offering a patch. Apply an approved candidate with `git apply .cache/sync/candidate.patch`, rebuild with `npm run build`, then run `npm test` and inspect the diff. Use a PR. Production stays on its previous pack until a separate release.
4. Review failures manually. A changed contract, a truncated change list, a changed Islam YAML dataset or a new upstream layout needs an adapter review. Check coverage/audit.py and harvest/select.py. The four Islam paths currently have explicit mappings. Never silently reuse a stale audit. Changes that remove a comparison require explicit review of case-ids.json. Keep historical cases separate from the selection pipeline.

Suggested prompt for the next update

> Sync Compare against all pinned museums. Report changes, stage a candidate, review source credits and missing answers, and test every case. Open a PR with the diff. Leave deployment separate.

To stage independent updates while a source is under review, add `--hold=morocco-museum` after `--stage`. Repeat the option for other repositories. The report retains each held repository’s pending status, and the patch preserves its original pin, selected examples and audit. A missing example in a refreshed collection stops staging. Check the new record for redirects, changed rights or restrictions before replacing the example.

## Stable addresses

Each pair uses the subjects and source IDs, or the question identifier for editorial examples. case-ids.json preserves the published selection when inputs grow. An edited itinerary is identified by its recipe. The scenario generator uses single changes and combinations of up to three distinct controls. Reordering the source itinerary or changing its meaning requires a new version and migration. The 2,000 archived exercises share one account and are excluded from the historical catalogue.

Do not infer an object's origin from the broad from_place relation. It can mean an association with a place. Resolve subjects with confirmed Wikidata IDs and the shared registry. Missing and conflicting identifiers require review.
After inspecting a flagged contract diff, the exact non-Islam revision may be acknowledged with `npm run sync -- --stage --reviewed=morocco-museum@FULL_COMMIT_ID`. This does not exempt truncated or divergent histories. The selector retains published examples by record ID ahead of new candidates and caps each selection at four.

## Historical library

The build reads history.json without network access. The first two comparison volumes preserve all 2,000 IDs in case-ids.json. The next two pair evidence within a topic. The four scenario volumes use 4,000 distinct sources. Earlier recipe links still open the journey editor and remain outside the active counts.

Treat historical evidence as a separate snapshot. Run tools/history.py from a staging directory with a parent checkout under parent, normalized country files in latest/data/SLUG/data and the matching commit in latest/SLUG-museum.sha. Prepare all.json as a mapping of event, invention, building, work, person, polity and journey to parsed records from sorted parent/data/CLASS/*.yaml. Store the place array separately as places.json. Supply met.ndjson with one public domain Met Open Access CSV row per line as JSON, ending by 1930. The published history.json remains the authoritative selection.

To refresh, update the parent revision in the generator to match the checkout. Compare candidate records by source and locator against the published selection. Update evidence in place, preserve order and check that country line numbers still resolve to the expected ID. Stage new subjects separately. Changing the order or topic can change the pairing. Compare generated IDs before publishing. Each entry needs a distinct subject, source URL, locator, recorded text, imagined question, possible effect and open question. Run npm run build and npm test, then test the Worker with the local release pack. The usual museum sync leaves this snapshot intact.

## Ten-volume release

The baseline above covers the first four volumes. The active build appends 6,000 records from additional.json and uses connections.json for relationships in the original sources. The script tools/relations.py consumes the same staging snapshot as tools/history.py. Run tools/expand.py with the snapshot directory containing the Pleiades places.csv and objects.jsonl, an array per line from the public domain Met CSV ordered by Object ID, Object Number, Title, Medium, Object Date, Object Begin Date, Country, City, Culture, Artist Display Name, Tags, Object Name, Is Highlight and Is Timeline Work. Only include public domain records ending by 1910 with titles 17–84 characters, medium up to 110 characters and a creator, country or culture. Keep the approved JSON in source control. Run candidate regeneration in a separate checkout and compare the full ID set against the last release before switching snapshots.

Branches are AI-written rules evaluated offline by tools/branches.cjs, with individual paths for the featured tour in tools/features.cjs. The 8 paths per case are combinations of three binary decisions. They are never counted as additional historical anchors. The network indexes references and shared entities. Its edges do not prove historical causation. Calculations are independent visitor assumptions. Personal writing enters the share URL only by opt-in. Run node tests/trials.cjs against a local release and set TEST_URL for live verification.

## Country comparison series

The first 30 country rows retain their original question indexes. The ten-country view filters to fully recorded rows. The other rows are available under All answers. The 100 added questions each generate 45 unordered country pairs across volumes 12–16. Published pair identifiers depend on the question wording, so preserve existing question strings when updating observations.

Run `npm run refresh:countries` to fetch the series listed in `harvest/countries/indicators.tsv` from World Development Indicators. The updater chooses the newest common year across all ten countries per series and retains the original numerical values alongside rounded text. It refuses incomplete, duplicate or non-finite observations for the selected year. Check for changed units, historical revisions and year changes in the diff. The data are dated snapshots and do not all describe a single year.

The 28 editorial rows in `harvest/countries/heritage.json` cite individual museum revisions, UNESCO site pages and archived World Factbook fields. Update these separately from the catalogue harvest. Morocco and Yemen retain earlier catalogue revisions for existing saved examples because newer revisions flag or replace records. The new histories cite the newer revisions directly.

Run `npm run build`, `npm test` and `TEST_URL=http://127.0.0.1:8793/ node tests/countries.cjs` against the local Worker. The browser test covers the ten-country table, source dialog, shared URL, export and final volume.
