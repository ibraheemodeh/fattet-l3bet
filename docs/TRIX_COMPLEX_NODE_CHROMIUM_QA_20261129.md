# Trix Complex 04/50 — local Node and standalone Chromium QA evidence (2026-11-29)

Status: **IN_PROGRESS**, not PARTIALLY_APPROVED_OFFLINE. Game 05 not started.
Branch: `feature/rules-audit-50-20261126`.

## Exact source integrity

The local test workspace could not clone the private repository because github.com DNS was unavailable. Files were instead obtained through the connected GitHub API and manually reconstructed locally, **then verified byte-for-byte with Git blob hashes**:

| File | Verified Git blob SHA |
| --- | --- |
| `src/engines/cards.js` | `a2bf3e179f8a7f6b3b9d44133bab663321dcb487` |
| `src/engines/trix.js` | `8af974b013053f9c4f9794a3353ac942e1fd4df8` |
| `test/trix-complex-50-seeded-all-doubles-conservation.test.cjs` | `4f8ba7573c1c8ae6e1a08f77460e9e89853a9982` |
| `test/trix-complex-50-seeded-independent-trick-oracle.test.cjs` | `977942d8189b845331070cbc8c52a39031ba2875` |
| `test/trix-complex-50-seeded-save-resume-parity.test.cjs` | `431af0505cd55893f8d7cfe116a46e029e2e2ad5` |

## Node.js 22.16.0 — actually executed locally

Command: `node --test test/trix-complex-50-seeded-*.test.cjs`

**PASS: 3 tests, FAIL: 0, duration approximately 0.6 seconds.**

- 50 complete matches doubling every eligible K♥ and Q: all eight contracts, all expected 20 doubles per match, balance.
- 50 complete randomized matches with independently computed legal moves, trick winners, scoring bonuses/penalties, sequence placing and passes.
- 50 complete matches with repeated serialized JSON state interruptions, matching uninterrupted scores, results and winners. This tests the **engine's JSON persistence parity**, not actual browser storage.

These tests used exact verified GitHub source blobs, not modified source, and are now proven under Node, rather than only the earlier V8 alternate runner.

## Chromium interactive standalone QA harness

A separate self-contained HTML QA preview was assembled using the same two verified engine source files, with an independently authored small demo UI. The original `src/app.js` UI was **not** bundled or exercised.

Chromium Playwright via `page.set_content`: 320×740, 375×812, 768×900, 1366×900, 1920×1080. Per viewport: 3 manual interface clicks, simulated save/reload state restoration into a fresh page, one full eight-contract browser match, zero JavaScript page errors, zero document horizontal overflow. **5/5 viewport runs passed on this standalone harness only**.

Important limitations: file:// and localhost navigation are blocked by the browser sandbox. QA used an **injected in-memory localStorage shim** in the fresh test page instead of native persistent browser storage. This is **not** evidence that `src/app.js` save/restore or native `localStorage` worked. Chromium also did not test the full product UI, its normal build, responsive styles or screenshot against Jawaker. The HTML artifact and screenshots were created in the local task workspace, not checked into the repository.

## Remaining before partial approval

- Build and exercise actual `src/index.html` + `src/app.js` + CSS and dependencies in Chromium (or equivalent tested preview) on the correct SHA.
- Verify real localStorage persistence across browser reload with actual application, full human/bot game, controls, console errors, 320–1920 layouts, responsive card privacy.
- Assess exact Jawaker parity beyond published rules and resolve any remaining edge cases.
- Separate final gate: issue #33 GitHub Actions runner availability, npm test/build and Edge on the **latest commit**.

No changes to `main`, Windows, or merges. No final acceptance claim.
