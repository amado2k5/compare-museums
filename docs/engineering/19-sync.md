# Updating the collections

Use the **Check museum updates** workflow for a report. Turn on **stage** for a candidate patch. This workflow cannot deploy or write to any museum. On a Mac use Python 3.10+, PyYAML, Node 22+, Git, curl and the GitHub CLI. Start with a clean branch.

1. Run `npm run sync`. Inspect .cache/sync/report.json for differences across the 15 museums and two shared engines pinned in upstreams.json.
2. Run `npm run sync -- --stage`. Only changed JSONL collections are re-read from public GitHub revisions. Their blobs must match Git. The script compares previous answers and recomputes the audit. Metadata-only changes advance citations without re-reading unchanged collections.
3. Review the patch in .cache/sync/candidate.patch. Check the owners' terms and citations, any place names, date precision and protected subjects. The staging build runs tests before offering a patch. Apply an approved candidate with `git apply .cache/sync/candidate.patch`, rebuild with `npm run build`, then run `npm test` and inspect the diff. Use a PR. Production stays on its previous pack until a separate release.
4. Review failures manually. A changed contract, a truncated change list, a changed Islam YAML dataset or a new upstream layout needs an adapter review. Check coverage/audit.py and harvest/select.py. The four Islam paths currently have explicit mappings. Never silently reuse a stale audit. Changes that remove a comparison require explicit review of case-ids.json. Keep historical cases separate from the selection pipeline.

Suggested prompt for the next update

> Sync Compare against all pinned museums. Report changes, stage a candidate, review source credits and missing answers, and test every case. Open a PR with the diff. Leave deployment separate.

## Stable addresses

Each pair uses the subjects and source IDs, or the question identifier for editorial examples. case-ids.json preserves the published selection when inputs grow. An edited itinerary is identified by its recipe. The scenario generator uses single changes and combinations of up to three distinct controls. Reordering the source itinerary or changing its meaning requires a new version and migration. This is one account with 2,000 conditional exercises.

Do not infer an object's origin from the broad from_place relation. It can mean an association with a place. Resolve subjects with confirmed Wikidata IDs and the shared registry. Missing and conflicting identifiers require review.
After inspecting a flagged contract diff, the exact non-Islam revision may be acknowledged with `npm run sync -- --stage --reviewed=morocco-museum@FULL_COMMIT_ID`. This does not exempt truncated or divergent histories. The selector retains published examples by record ID ahead of new candidates and caps each selection at four.

## Second edition

Each catalogue has two batches of 1,000. Every batch of comparisons contains every pair of countries and every pair of faiths. After retaining previously selected IDs, the builder draws from each subject pair in turn. The first edition remains at its original URLs. For scenarios the second batch samples unused recipes with up to three independent controls. A new topic or record does not silently replace an earlier case. Change the curated ID lists and accompanying checks deliberately to grow them. A source revision can refresh the text behind a stable ID only through review.
