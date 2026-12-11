# Iwe

**The ajo book that can't be quietly edited.** Iwe reads your transfer receipts and group chat, gets both sides to confirm every entry, and seals the record in a hash chain anyone can verify - without ever holding a naira.

**Live app:** https://iwe.kiter0211.workers.dev · **Track:** Fintech and payments · **Built at Zura Hack: Beta Edition (7-20 Dec 2026)**

## Try it in 60 seconds

1. Open the live demo: **https://iwe.kiter0211.workers.dev/demo** - it opens the labeled demo book with a 4-step judge tour.
2. In **Tray**, paste the demo chat and press **Read**; stamp a matched payment. A receipt that says FAILED is refused on purpose.
3. Follow tour step 3 to the member page (the round's beneficiary) and confirm what arrived. Then open the public record **https://iwe.kiter0211.workers.dev/v/demo** and run the verifier on the downloaded proof.

## Proof you can check without trusting us

- **Public verify page:** https://iwe.kiter0211.workers.dev/v/demo (no login) - recomputes the chain on every load.
- **Proof JSON:** https://iwe.kiter0211.workers.dev/api/public/circles/demo/proof - every event with its canonical payload, previous hash and hash.
- **Offline verifier:** [`scripts/verify.mjs`](scripts/verify.mjs) - `node scripts/verify.mjs proof.json` prints `OK n entries` or `BROKEN at seq n`.
- **Tamper test:** changing one stored amount makes the public page show `Broken at 1` and the verifier exit 1 (done during the build).

---

## Product

**What it is.** A custody-free shared ledger for ajo/esusu savings circles. Members keep their money in their own bank accounts; Iwe keeps the record.

**Who it is for.** Small rotating savings circles in Nigeria - friends, coworkers, market associations, family - typically 5-15 people contributing ₦5k-₦50k weekly or monthly, run by a coordinator with a notebook and a WhatsApp group.

**The problem.** The group's book is a notebook plus a chat scroll. When someone says "I already paid", there is no neutral record. A collector can hold the pot and disappear. Digital alternatives either ask members to move money to a startup (custody) or are admin-first tools that require manual entry.

**The value proposition.** A neutral, receipt-backed, two-sided record in minutes: no custody, no manual bookkeeping, no argument.

**Why now.** Informal groups remain huge (EFInA 2023: 10% of adults - about 14M - rely on informal savings groups as their only financial channel; an NBS brief puts 17% of adults in informal savings groups), transfers are digital, and multimodal AI can finally read messy receipts and Pidgin chat.

**The key insight.** In an ajo, the person collecting the pot is the natural auditor of who paid. So confirmation is bilateral - payer evidence plus payee confirmation - not an admin's approval.

## User experience

- **Primary workflow:** create a circle → share invite links → add evidence (chat text or receipt images) → the AI proposes entries → a human accepts → the round beneficiary confirms receipt → the round settles → the next member collects.
- **Activation moment:** the first batch comes back "8 payments found, 7 matched, 1 needs you" and the book fills itself.
- **Important interactions:** proposal review with source quote and confidence; confirm/dispute from the member's own page; public verify; printable statement.
- **Differentiation:** evidence-native ingestion, bilateral confirmation, and a tamper-evident public record - not another wallet.

## Innovation

What is genuinely novel here is not "AI" - it is that the evidence that already exists (chat messages, transfer screenshots) becomes a verifiable record with almost no work, and that the record's integrity is provable by a stranger with a JSON file and a 40-line script.

The technology that enables it: multimodal extraction (SandBase models), deterministic matching against members and rounds, and an append-only SHA-256 chain with optimistic concurrency. It is not a thin wrapper: the product encodes ajo mechanics (rounds, rotation, partial payments, duplicates, failed transfers, two-sided confirmation) and the proof is generated from the data, not from a prompt.

## Hackathon relevance

- **Track:** Fintech and payments.
- **Partner prizes:** none exist in this edition (no sponsors are listed), so no partner integration is claimed.
- **Impact (25%):** a real, widespread Nigerian money problem with named users.
- **Execution (25%):** live end-to-end flow, deployed, real extraction and real chain verification.
- **Design (25%):** a savings-book interface built for this product, not a template dashboard.
- **Pitch (25%):** one sentence - "the ajo book that can't be quietly edited" - demonstrated with a failed receipt being refused.

## Provenance

- **Built during Zura Hack: Beta Edition** (7-20 Dec 2026). No project code existed before the event; discovery notes and plans did.
- **Reused:** open-source libraries (React, Vite, Tailwind, Hono, zod, TanStack Query, React Router, Instrument Sans/Serif, IBM Plex Mono via Fontsource). No starter kit or template.
- **AI tools used:** the OpenCode coding agent (SubQ Savant 1.4) for research, planning, design, code and review; SandBase models for extraction at build/test time. The planning artifacts live in the team's discovery package; they are not required by this event and are not in this repo.
- **External services:** Cloudflare (Workers, D1, R2) and SandBase (LLM API).

## Architecture

![Architecture](docs/diagrams/architecture.svg)

![Trust flow](docs/diagrams/trust-flow.svg)

- **System overview:** a React SPA served as static assets by one Cloudflare Worker; a Hono API in the same Worker; D1 for relational state; R2 for receipt images; SandBase for extraction.
- **Major components:** `src/app` (SPA), `src/worker/routes` (HTTP), `src/worker/services` (chain, matching, rounds, ledger, member view, seed, redaction), `src/worker/llm` (client, prompts, extraction), `src/shared` (contracts and pure helpers).
- **Data flow:** evidence → redaction → model → schema validation → matching → human acceptance → chained event → beneficiary confirmation → public projection.
- **Important technical decisions:** one Worker deploy; the chain is the only chained table; payload JSON is canonical and is what gets hashed; optimistic head update instead of a transaction; no custody.
- **External services:** Cloudflare, SandBase.
- **Frontend/backend boundary:** the browser never sees the LLM key or the database; the Worker is the only writer.

## Running

Prerequisites: Node 22, pnpm 11, a Cloudflare account (for deploy), a SandBase API key (for extraction).

```
pnpm install
cp .env.example .env         # for reference only; Worker config lives in wrangler.jsonc
cp .dev.vars.example .dev.vars  # fill SANDBASE_API_KEY, SESSION_SECRET, SEED_TOKEN
pnpm exec wrangler d1 migrations apply iwe-db --local
pnpm dev                    # SPA on http://localhost:5173 (proxies /api to 8787)
pnpm worker                 # Worker on http://127.0.0.1:8787
pnpm test                   # vitest
pnpm build                  # typecheck + production build
pnpm deploy                 # build + wrangler deploy
pnpm seed -- --url http://127.0.0.1:8787   # with SEED_TOKEN set
```

Environment variables: `LLM_BASE_URL`, `LLM_TEXT_MODEL`, `LLM_VISION_MODEL`, `APP_BASE_URL` (vars); `SANDBASE_API_KEY`, `SESSION_SECRET`, `SEED_TOKEN` (secrets). Names only in `.env.example`.

## Demo

- Deployed app: https://iwe.kiter0211.workers.dev · judge tour: https://iwe.kiter0211.workers.dev/demo
- Demo flow: open the demo book → Tray → paste the demo chat → Read → inspect a failed receipt (refused) → accept a good one → open a member link → confirm receipt → verify page → download proof → run the verifier.
- Required setup: none.
- Try first: the failed receipt. It is the honest core - the book refuses money it cannot see arrive.

![The book](docs/screens/book-desktop.png)

![The member page, on a phone](docs/screens/member-mobile.png)

![The public record](docs/screens/verify-desktop.png)

## Verification

| What | Status |
|---|---|
| Core ajo ledger, rounds, rotation | implemented, real |
| AI extraction from chat text | implemented, real (SandBase text model) |
| AI extraction from receipt images | implemented, real (SandBase vision model, checked against fixtures) |
| Matching, duplicates, failed-transfer rule | implemented, real, unit-tested |
| Two-sided confirmation | implemented, real |
| Hash chain + public verify + offline verifier | implemented, real, tamper-tested |
| Deployed live app | live at the URL above |
| Demo circle | seeded fixture, clearly labeled "Demo circle" in the UI |
| Bank verification of receipts | **not implemented** - Iwe records evidence, it does not check your bank |
| Money movement/custody | **not implemented by design** |

No mocked behavior is presented as real.

## Security and reliability

- 32-byte invite/admin tokens, stored only as SHA-256 hashes; HMAC-signed HttpOnly session cookies.
- Circle-scoped authorization on every resource; admin-only acceptance and deletion.
- Uploads capped at 8 MB, PNG/JPEG magic-byte checked, stored privately in R2, served with `nosniff`.
- PII masked before LLM calls; no evidence text in logs; prompt injection treated as untrusted data and schema-constrained.
- Rate limits on extraction and circle creation.
- Append-only chain with optimistic concurrency; a public verify page and offline verifier.
- Known limits: invite links are bearer tokens; the chain is not externally anchored; receipt images reach the model unredacted; the public page deliberately shows names and amounts. Full list in [SECURITY.md](SECURITY.md).

## Limitations and roadmap

- No bank or payment integration: evidence is what the circle supplies.
- No WhatsApp bot: chat text is pasted.
- No target-savings mode, multi-currency or native apps.
- Roadmap: external chain anchoring (OpenTimestamps), passkey login, per-member rotation swaps, target savings, WhatsApp ingestion, and a portable savings record for lenders.
