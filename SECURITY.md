# Security and reliability

## Assets

1. Evidence (transfer receipts, chat text) - personal financial data.
2. Invite/admin tokens and sessions.
3. The integrity of the hash chain and its head.
4. The LLM API key.

## Trust boundaries

- Browser (untrusted input) → Worker (validates, authorizes).
- Worker → D1 / R2 (only the Worker writes; no public bucket).
- Worker → SandBase LLM (evidence leaves the system; redacted text, raw images).
- Public verify page (unauthenticated) → a projection with no images, phones or account numbers.

## Abuse cases and controls

| Abuse case | Control |
|---|---|
| Guess an invite/admin token | 32-byte random tokens, SHA-256 stored, constant-time comparisons |
| Forge or fixate a session | HMAC-SHA256 signed cookie, HttpOnly, SameSite=Lax, Secure in production, 30-day expiry |
| Read another circle's evidence | Every circle resource checks the session circle id; R2 has no public access |
| Member escalates to admin | `requireAdmin` on proposal acceptance, manual events, evidence deletion, member management |
| Upload a malicious file | 8 MB cap, PNG/JPEG magic-byte sniffing, no SVG, random R2 keys, allowlisted content type + `nosniff` |
| Prompt-inject the extraction | Evidence is declared untrusted data in the system prompt; output is schema-validated and extra fields are dropped; no tool use in the extraction call |
| Burn LLM spend | 20 text / 10 image extractions per circle per day; 20 circle creations per IP per day; 6000-char chunks |
| Leak PII to the LLM | 10+ digit runs masked to last 4; non-bank links removed before the call |
| Leak PII in logs | Error handler logs only `name: message`; no evidence text is logged |
| XSS | React escaping only, no `dangerouslySetInnerHTML`; CSP on API responses |
| CSRF | SameSite=Lax cookie + JSON content type + no CORS |
| SQL injection | Every query is parameterized |
| Silent ledger rewrite | Append-only chain, optimistic head update, public verify + offline verifier; see limitations |
| Seed endpoint abuse | Disabled unless `SEED_TOKEN` is set; constant-time token check |

## Known limitations (also stated in the README and verify page)

- Invite links are bearer tokens: whoever has the link can act as that member. There is no second factor.
- The chain is not externally anchored: an operator with full database access could rebuild it. Members should keep the head hash they saw (`head` on the verify page / statement). Roadmap: OpenTimestamps/Bitcoin anchoring.
- The LLM receives receipt images unredacted (PII inside an image cannot be reliably masked). Text evidence is redacted.
- The public verify page intentionally reveals member names, amounts, dates and statuses - by design for a shared record.
- No bank verification: a receipt screenshot can be faked. Iwe records evidence and confirmations; it does not prove a transfer.
- No logout or session revocation beyond rotating `SESSION_SECRET`.
- The demo seed endpoint exists only when `SEED_TOKEN` is configured.

## Review checklist

- [x] Authentication and authorization on every route
- [x] Input validation (zod) on every request body
- [x] Secret handling: `.dev.vars` gitignored, `.env.example` names only, no key in code
- [x] Dependency risk checked with `pnpm audit`
- [x] Data integrity: hash chain + optimistic concurrency
- [x] Abuse cases: token guessing, upload, LLM spend, seed endpoint
- [x] Financial loss: the product never moves money
- [x] Wallet/transaction safety: n/a (no wallet, no transaction)
- [x] External integration failure: LLM error/timeout mapped to typed errors with retry UI
- [x] Failure handling: documented states in `docs/A11Y-CHECKLIST.md`

## Verification

```
pnpm audit --prod
git grep -nE "sk-[A-Za-z0-9]{20,}" || echo "no secrets"
pnpm test
```
