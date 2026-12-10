# Accessibility and failure-state checklist

Reviewed by code inspection on 10 Dec 2026. The keyboard-only browser walkthrough happens at the T26 rehearsal (no browser automation in this build by decision D19).

## Accessibility

- [x] Every interactive element is a native link, button, input, select or textarea (keyboard reachable).
- [x] `:focus-visible` has a visible 2px `--focus` outline with offset.
- [x] Every form control has a label (wrapping `<label>` or aria-label for icon buttons).
- [x] Decorative icons are `aria-hidden`; the seal is text-labelled.
- [x] Status is never colour-only: stamps and chips carry text (`confirmed`, `failed`, `open`…).
- [x] Text colours meet 4.5:1 on paper (muted #5f665c ≈ 5.3:1; oxblood, brass, amber, leaf darkened for small text).
- [x] Motion respects `prefers-reduced-motion`.
- [x] Error messages use `role="alert"`.
- [x] Headings descend in order (h1 → h2 → h3) per page.
- [x] Tabs are a labelled `<nav>` of links, not a fake ARIA tab widget.
- [x] Tables/grids keep their labels visible at mobile widths (rows collapse, labels stay in the entry text).
- [x] Language is set on `<html>`.
- [ ] Keyboard-only run completes the demo flow - to be checked in a real browser at T26.

## Failure and empty states

- [x] LLM error/timeout: the tray shows the message with a retry action; manual evidence entry stays available.
- [x] Invalid extraction: typed error message tells the user to add it manually.
- [x] Low confidence: proposal card shows `low`/`medium`/`high` chips and anomaly flags.
- [x] Oversized or unsupported file: server returns a clear 413/415 message shown inline.
- [x] Failed/pending receipt: the proposal warns and the accept action is hidden; the API also refuses with 422.
- [x] Chain broken: the seal turns oxblood with "Broken at N"; the verify page explains it.
- [x] Invalid or expired link: the session bootstrap shows "That link is not valid".
- [x] Empty book: "The book is open. Nothing recorded yet." on the ledger.
- [x] Empty verify page: "No entries have been sealed yet."
- [x] 404 route exists for unknown paths.
- [x] Loading states exist for the book (skeleton), tray and member page.
