# Game 04/50 — Trix Complex: scoped partial technical approval (29 Nov 2026)

**Approval:** `PARTIALLY_APPROVED_LOGIC_ONLY` — **not** `PARTIALLY_APPROVED_OFFLINE`, **not** `FINAL_ACCEPTED`, and **not** 100% Jawaker parity.

## Exact artifact
- Single-file latest-source HTML: [Fattet_L3bet_Offline_Latest_Game04_20261129.html](../gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html)
- Immutable pinned application source snapshot: `370bbadf70379fa7eced7630184243b7ae814731`.
- HTML Git blob: `75beb068a68a870322d427e01a656b6fc462b6f8`.
- All 50 catalog entries present, 22 inline classic scripts + one application module, CSS inlined, current closed doubling and corrected final-draw UI.

## Verified evidence
1. **Original bundled-HTML app:** a fresh V8 run parsed the **actual committed HTML** and executed its original game engines and `app.js` against a mocked DOM and `localStorage`. **25/25 complete human/bot Trix Complex matches**, **200/200 contracts**, **3,188 simulated human UI callbacks**, **321 mock-storage restarts/resumes**, **13,652 event steps**, **0 JavaScript console errors**. Each game finished with eight contracts, balanced final scores, and exactly one result record. Closed doubling remained private before the reveal; no opponent card was exposed as a human hand button. This test is reproducible in [`test/trix-complex-pinned-html-25-playthroughs.test.cjs`](../test/trix-complex-pinned-html-25-playthroughs.test.cjs), commit `45d1e5bcfaaecb80c8e90f51af7aaf20a428e91b`; the committed test itself **PASS 1/1** via V8 shim.
2. **Independent game-rules oracle:** separately re-executed 500 fully randomized matches from the current `test/trix-complex-50-seeded-independent-trick-oracle.test.cjs` with patched `src/engines/trix.js`, plus five win/draw regression cases: **6/6 PASS** under V8 Node API adapters; 0 failures. This is **not** a native `node --test` run in the present verification.
3. **Previously documented native Node tests:** source-SHA verified Node v22.16.0 `node --test` oracle/draw subset was **6/6 PASS** on the same Trix engine blob; details in [TRIX_COMPLEX_NODE_CHROMIUM_QA_20261129.md](TRIX_COMPLEX_NODE_CHROMIUM_QA_20261129.md).

## Explicit exclusions and blockers
- **No real browser pass** against the exact latest HTML is claimed: Chromium in this environment rejects localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; Firefox, WebKit and Edge executables were unavailable. Publicizing the repository does not remove this local browser policy.
- **Native localStorage, real reload and persistence** remain unverified in the original browser.
- **13 responsive viewport checks, visual quality and interactive DOM in a real browser** remain unverified on this latest snapshot.
- GitHub Actions `test`/`audit` failed before executing steps (no usable runners); not a test-assertion failure, but CI still unverified.
- No final/complete conformance to Jawaker rules, no mobile or Windows release, no `main` merge.

## Native-browser gate necessary to upgrade to prior-games-equivalent local approval

```sh
python -m playwright install chromium
python scripts/qa/trix_latest_html_browser_gate.py
```

This targeted test is authored to run **3 complete games, 13 viewports, native localStorage + reload in contract/double/play/sequence, UI card privacy and saved records**. It has **not** passed yet. After a verified success, update to `PARTIALLY_APPROVED_OFFLINE` using the same evidence standard as games 01–03. Until then the approval is **only for the verified logic and offline bundle's simulated app behavior**.

Branch: `feature/rules-audit-50-20261126`. No changes to `main`, Windows or merge. Game 05 can be developed independently while the browser-only gate for 04 stays open, but must not inherit an approval.
