# Deploy

Target: Cloudflare Workers (one Worker), D1 database `iwe-db`, R2 bucket `iwe-evidence`.
Live: https://iwe.kiter0211.workers.dev

## One-time setup (done)

```
pnpm exec wrangler d1 create iwe-db          # id recorded in wrangler.jsonc
pnpm exec wrangler r2 bucket create iwe-evidence
pnpm exec wrangler d1 migrations apply iwe-db --remote
pnpm exec wrangler secret put SESSION_SECRET
pnpm exec wrangler secret put SEED_TOKEN
pnpm exec wrangler secret put SANDBASE_API_KEY
```

## Every deploy

```
pnpm deploy
```

## Demo reset

```
SEED_TOKEN=... pnpm seed -- --url https://iwe.kiter0211.workers.dev
```

The seed is idempotent for the demo circle (it deletes and recreates `is_demo = 1` rows) and prints the current owner and member links. Rotate or remove `SEED_TOKEN` when the demo no longer needs resetting.

## Notes

- `wrangler.jsonc` holds the D1 id and R2 binding; secrets are never in the repo.
- The machine's global Wrangler 4.95 crashes with this workerd build; use the project-local Wrangler (`pnpm exec wrangler`, 4.172).
- The Worker serves the SPA and the API; navigation requests fall back to `index.html` in the Worker's 404 handler.
