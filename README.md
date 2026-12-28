# Compare · islam.museum

[Explore](https://compare.islam.museum/) · [API](https://compare.islam.museum/api/) · [Read-only MCP](https://compare.islam.museum/v1/graph/mcp)

This site compares selected museum records and sourced faith examples. An absent entry is a gap in this selection. The imagined itinerary is a separate model of date and route constraints. AI agents prepared this edition. Independent historical, theological, accessibility and rights reviews remain open.

Use Node 22 or newer and Python 3. Run `npm run build`, `npm test` and `python3 serve.py` for the static site at http://127.0.0.1:4173/. To test the Worker, run `npm ci`, then `node tools/release.mjs local` and `npx wrangler dev --local`. Browser tests need Chrome installed. Never publish the development server.

The deployment workflow is manual. Validate the build and review a plan before publishing from main. See [release notes](docs/engineering/18-release.md) and [the engineering index](docs/engineering/README.md). Check source licences before reuse. No underlying source archives or private notes are distributed.

[15,248 sourced pairs](https://compare.islam.museum/comparisons/) · [10,000 imagined historical scenarios](https://compare.islam.museum/scenarios/) · [Sync instructions](docs/engineering/19-sync.md)

### Extending shared comparisons

Append one JSON object per line in `harvest/studies/countries.jsonl` or `harvest/studies/faiths.jsonl`. Keep the order stable because links may refer to a question by index. Use a permanent unique study ID, section, topic and question. Include a sourced answer for each subject, with a locator, URL and attribution. Align numeric units and years within a row. For a reading prompt, choose a distinct excerpt from each edition, include the literal focus word and check its sense in context. A passage invites interpretation and cannot establish a whole tradition’s position.

These files are curated snapshots separate from the museum sync. Update existing records in place when sources change. Saved links reopen the selection against current data. Run `npm run build` and `npm test` and include the generated pages, API and study-data.js in the release. Run `node tests/studies.cjs` with TEST_URL set to the running site for pagination, sharing and export checks.

### Neo4j projection

The [Neo4j workflow](.github/workflows/neo4j-sync.yml) runs on main every Monday at 05:37 UTC. The repository owner can run it manually. Leave dry run enabled to inspect the plan or clear it to apply changes. Set the four Actions secrets NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD and NEO4J_DATABASE. Use a TLS-verified Aura URI.

Run `node tools/pack.cjs --neo4j` followed by `python3 tools/neo4j_sync.py --offline` to validate the graph without credentials. The export uses the public question and case records, including citations and explicit hypothetical labels. Archived journeys are excluded. The sync compares record and relationship hashes, retries unfinished records and verifies node and relationship counts. It manages only the Compare projection. The public API and MCP read from the deployed site pack.

Use the museum update report to review changes to schemas, licences and selected records before advancing source revisions. A truncated change list requires a complete source-tree review.
