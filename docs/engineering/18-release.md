# Production and discovery

The main museum selects a built commit, verifies shared artifacts and publishes its Worker. Egypt builds and tests on main, checks bucket boundaries, publishes content, then deploys its Worker and smoke-tests the routes. This site follows that order with a separate private R2 bucket, compare-islam-museum. It never writes to a sibling bucket.

The packer concatenates allowlisted public resources in a deterministic order. The Worker bundle contains the exact release key and the byte range of each path. It never interpolates visitor input into a bucket key. Publishing writes a single immutable object, downloads it for byte verification, then deploys the Worker. A failed write leaves the previous version serving its original pack. Revert via Worker version rollback while retaining the corresponding pack. No object deletion runs here.

Run npm ci, npm run build, npm test and node tools/release.mjs plan. Publish only from a clean checkout of origin/main with node tools/release.mjs publish. Run node tests/live.mjs https://compare.islam.museum. Local Wrangler uses its existing authenticated session. Manual Actions publication requires CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN with R2, Worker and domain permissions. No secret values are stored here.

The catalogue, OpenAPI, robots, sitemap and llms.txt are generated together in tools/pack.cjs. The MCP endpoint accepts stateless JSON-RPC POSTs. Its only operations read existing examples. Errors do not disclose internals. Keep tools, documentation and tests/live.mjs in step.

References include [Egypt's API design](https://github.com/amado2k5/egypt-museum/blob/main/docs/engineering/21-open-api.md), [Egypt's release](https://github.com/amado2k5/egypt-museum/blob/main/.github/workflows/deploy.yml) and [shared publishing](https://github.com/amado2k5/islam-museum/blob/main/.github/workflows/deploy-shared-env.yml).
