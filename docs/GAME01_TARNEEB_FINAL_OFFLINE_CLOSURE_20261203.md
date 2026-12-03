# Game01 Tarneeb — final offline Web closure (3 December 2026)

**Closure scope: APPROVED / CLOSED for browser and standalone offline HTML (local AI opponents).**
**Does not claim live network multiplayer, production hardening, or strict 100% Jawaker parity.**

## Owner approval and source
- Owner explicitly said **«تم الاعتماد»** on 3 Dec 2026 after reviewing the Game01 offline playable version.
- Owner-approved behavior baseline: `5d95acd69938f137298dc24300fff94e903c4ba9`.
- Post-acceptance source after bounded modularization: `c15d33e6a9748bb7f0f3c34359ce88a27825788c`.
- Rule of failed bid 13 (كبّوت): **-16 points**, as in the latest owner decision. Scoring history v4 records -16; older historical v3 -13 is preserved without rewriting saved records.
- Owner-chosen 7–13 auction labels and solo +26 / partner-shared +16 sweep scoring remain intentional project rules. These and the all-pass rule are not asserted to be a literal match to every currently published Jawaker rule. No Jawaker graphics or protected assets copied.

## Final evidence: same immutable source SHA
- **Node tests:** [full general CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053329300) — **1,371 passed, 0 failed, 0 skipped**; dependency security audit success. Windows job was skipped and is **not** evidence for a Windows release.
- **Browser:** [Tarneeb Chromium/Edge acceptance](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053329201) — **SUCCESS** on `c15d33e6a9748bb7f0f3c34359ce88a27825788c`. [Additional browser run](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053321988) — **SUCCESS**.
- **Offline HTML build and publish:** [tested Web preview CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053322024) — **SUCCESS** on `c15d33e6a9748bb7f0f3c34359ce88a27825788c`.
- **Save/resume regression across the 50-game shell:** [offline DOM run](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47053322131) — **SUCCESS** on `c15d33e6a9748bb7f0f3c34359ce88a27825788c`.
- **Publish equivalence:** `rules-audit-preview/Fattet-L3bet.html` and `gh-pages/index.html` are identical Git blob `0310ba093440d7f75f260fe63bb647ef70e7c330`; preview README pins exact source `c15d33e6a9748bb7f0f3c34359ce88a27825788c`. This confirms matching published content, **not** independent HTTP reachability from the user's network.
- **Baseline/refactor equivalence check (direct V8, separate from CI):** 60 seeded full matches, 495 scored rounds, 35,639 exact state/save checkpoints and **0 differences** between accepted and refactored engines. Public Tarneeb API is unchanged. 120 round-HUD comparisons across six phases, five trump states, and four bid values were **byte-identical**.

## Post-acceptance code audit disposition
- Isolated unchanged `fullSweepPoints` and `scoreRound` in `src/engines/tarneeb-scoring.js`; `Tarneeb.scoreRound` remains the public facade.
- Isolated unchanged `tarneebRoundHud` markup in `src/views/tarneeb-hud.js`, retaining `esc` sanitization and shared card assets. No CSS or shared card engine changes.
- Validated save-history v2/v3/v4, malformed-save rejection, bid/dealer and trick provenance, scores, browser fresh-page restore, edge case auctions, last-trick integrity, bot legality, and round/target transitions using the full automated acceptance suite. No reproducible P0/P1 failure remains in this offline scope from the final tests.
- **Result: Game01 post-acceptance code audit complete and offline browser game CLOSED.** Large additional rewrites were deliberately not introduced into a behaviorally accepted game.

## Boundaries and next stage
- `humanUXSignoff=true` for Game01, `offlineWebClosed=true`, `postAcceptanceAuditComplete=true`.
- `fullAccepted=false` is retained **only because that tracker is defined for broader production/Jawaker/network gates**, including external four-client staging, production/load/abuse tests, HTTPS serving and multiplayer, which the owner explicitly postponed until the 50 offline games are completed. The value does **not** mean Game01 offline work remains open.
- The next **offline game** may be audited. Preserve this accepted Game01 baseline. Do not merge `main`; PR #23 stays draft pending owner authorization.
