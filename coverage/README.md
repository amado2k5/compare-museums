# Repeating the collection audit

Run from this directory with Python 3.10 or later, PyYAML and Git. The audit is standalone. It never runs in a museum build.

To inspect a single checked-out museum, run `python3 audit.py /path/to/iraq-museum/data`. The parent directory supplies the museum name. The source repository for Islam should be named `islam-museum`. The command prints one unpinned JSON result and does not change the checkout.

For the full report, obtain local Git repositories named `<subject>-museum` beneath one directory with the commits listed in `audit.json` available. Run the following commands from this folder.

```sh
python3 replay.py /path/to/repositories
python3 render.py
```

The first command compares a fresh audit against the saved one. It does not change the pins or update any source repository. The second rebuilds the HTML from the saved JSON. The original build read 14 downloaded trees and checked each included JSONL file against its Git blob ID. It read the Islam revision directly from a local Git object store. To repeat this route with the original intermediate files, run `python3 audit.py ../../../work /path/to/islam-museum 38754d837174634c4d308d555c40fd4126449305`. This overwrites audit.json after all inputs have been read.

## Interpreting the fields

The denominator is the number of eligible record rows. All percentages round down. A record needs a nonempty source list and an ID plus either a Wikidata Q identifier or an islam.museum identifier to count as named. An identifier does not prove two objects correspond. A museum with one such record has evidence for the first level only. A level of zero means no example met this minimum. A date field need not contain an exact date. Precision checks look for both calendar and precision on the same date object. Missing coordinates, calendar defaults and text embedded in prose receive no inferred precision. Counts use the prefix before the slash in the record ID. Incoming links are a within-collection prioritization heuristic, with ties broken by ID. Public examples are limited to three short unflagged place IDs per museum. The priority metric does not estimate how many successful comparisons will result.

The draft schema describes a normalized evidence packet for a historical comparison, distinct from the raw museum formats. A level 2 packet adds spatial and temporal context and a state-period reference. Level 3 identifies a question, voice, evidence type and citation. Level 4 adds typed links with evidence. Conflicting positions belong in separate answers or links. A chronological sequence does not qualify as causal evidence. The checker does not issue levels 2–4. These require review of the crosswalk, sources, period boundaries and attribution. This proposal has not been adopted by the museums.

The per-museum entries in the report are suggested next steps. Existing work orders and their current status have not been fully reviewed. No changes were made in other repositories. No common state-year registry, country denominators, nightly updates or owner notifications are included. Never infer a historical rate from these counts.
