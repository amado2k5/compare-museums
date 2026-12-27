# Compare · islam.museum

[Explore](https://compare.islam.museum/) · [API](https://compare.islam.museum/api/) · [Read-only MCP](https://compare.islam.museum/v1/graph/mcp)

This site compares selected museum records and sourced faith examples. An absent entry is a gap in this selection. The imagined itinerary is a separate model of date and route constraints. AI agents prepared this edition. Independent historical, theological, accessibility and rights reviews remain open.

Use Node 22 or newer and Python 3. Run `npm run build`, `npm test` and `python3 serve.py` for the static site at http://127.0.0.1:4173/. To test the Worker, run `npm ci`, then `node tools/release.mjs local` and `npx wrangler dev --local`. Browser tests need Chrome installed. Never publish the development server.

The deployment workflow is manual. Validate the build and review a plan before publishing from main. See [release notes](docs/engineering/18-release.md) and [the engineering index](docs/engineering/README.md). Check source licences before reuse. No underlying source archives or private notes are distributed.

[10,748 sourced pairs](https://compare.islam.museum/comparisons/) · [10,000 imagined historical scenarios](https://compare.islam.museum/scenarios/) · [Sync instructions](docs/engineering/19-sync.md)
