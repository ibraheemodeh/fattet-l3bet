# Game 04/50 — Trix Complex: verified offline browser partial acceptance

**Decision: `PARTIALLY_APPROVED_OFFLINE`**, approved on **2026-11-29** from actual GitHub-hosted Chromium test evidence. **Not** `FINAL_ACCEPTED`, not 100% Jawaker parity, no Edge/Windows/mobile app claim.

## Immutable test target

- Browser test run: [GitHub Actions run 46233812332](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/46233812332), **completed SUCCESS**.
- Workflow: [`.github/workflows/trix-complex-real-browser-acceptance.yml`](../.github/workflows/trix-complex-real-browser-acceptance.yml); triggered on commit `308aabf648afa0bbce74e84d450b5e5a40d8f87c`.
- Exact original application source snapshot: `370bbadf70379fa7eced7630184243b7ae814731`. No `src/` changes between that commit and workflow execution.
- Standalone offline package: [`gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html`](../gh-pages/Fattet_L3bet_Offline_Latest_Game04_20261129.html), Git blob SHA `75beb068a68a870322d427e01a656b6fc462b6f8`.
- `node scripts/qa/check_trix_latest_html.cjs` **PASS_SOURCE_BUNDLE_EXACT_MATCH** against checked-out source on GitHub runner; 23 inline JS scripts and inline CSS.
- `node --test` targeted original HTML, independent game oracle, draw outcome, original app result tests: **11 tests PASS; 0 FAIL**, `duration_ms 3411.347689`.

## Actual browser gate (not mocks)

Environment: GitHub Actions `ubuntu-latest`, Python Playwright, **real Chromium Headless Shell 159.0.8154.6**, served over HTTP on `127.0.0.1`, browser-native `localStorage`. Actual rendered DOM interactions through Playwright locators with document reload, not engine-only simulation.

| Gate | Observed outcome |
| --- | --- |
| Three separate complete human-vs-bots matches | **3/3 PASS** |
| Four kingdoms × two contracts per match | **8 per match / 24 total** |
| Human UI interactions through real buttons | **386 total**: 124, 129, 133 |
| Event loop / automated-play steps | **1,664**: 533, 560, 571 |
| Native `localStorage` persistence across `page.reload()` | **PASS** in contract, double, play, sequence for each match (**12 verified reload phases**) |
| Closed doubling secrecy before reveal | **PASS** |
| Opponent card leakage to human clickable hand | **NONE** |
| Complete original result record | **One per match**, proper draw classification |
| Final score sum | **0 in every match** |
| JavaScript page errors | **0** |

### Actual responsive viewport gate

All 13 dimensions were **PASS**: 320×740, 360×800, 375×812, 390×844, 414×896, 560×850, 650×850, 651×850, 700×850, 768×900, 850×900, 1366×768 and 1920×1080. Each had visible game toolbar, 13 human cards, and **no horizontal document overflow over 2 pixels**.

### Recorded final match scores

- Match 1: `[-170, 80, -60, 150]`
- Match 2: `[-405, 10, 170, 225]`
- Match 3: `[-100, 15, 235, -150]`

All summed to zero. The Playwright run printed `PASS: 3 complete matches, 13 viewports, native browser storage/reload`.

## Limitations and next gates

This is the **same scope as previous games' partial local HTML approvals**, now with a real browser and native storage evidence on the exact source snapshot. It is **not** comprehensive final parity with Jawaker. Still open: formal review of all exceptional official-rule cases, Edge testing, visual human sign-off (pixel-level), broader bot strategy and user testing, CI on later source modifications, Windows/mobile distribution, and future `main` merge.

**Acceptance rule:** If `src/` or the offline HTML changes, this approval remains bound to the pinned source/artifact and the affected tests must run again for a newer candidate.

Only feature branch is changed. No `main` merge, no Windows artifact modification.
