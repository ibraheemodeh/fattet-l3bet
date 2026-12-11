# Game04 — تركس كمبلكس: قبول نهائي من المالك (ويب محلي)

**Owner decision date:** 2026-12-06  
**State:** OWNER_ACCEPTED_OFFLINE_WEB / FINAL_OFFLINE_UX_APPROVED  
**Scope:** Solo Trix Complex against three local computer players in an offline HTML game. This is not networked multiplayer, native mobile publication, or whole-project final acceptance.

## Decision

The project owner explicitly approved **تركس كمبلكس** in the 2026-12-06 conversation ("يلا اعتمد تركس كوملكس"). This acceptance follows the owner's approvals of the clean single playing-card design, no-shadow natural Trix stacking, removal of artificial board guides, all four seats' real remaining-card counts and anonymous opponent backs, two responsive table themes, and only publicly announced doubles beside the declaring player's seat.

## Verified implementation and QA

- Unified card-table GUI integrated into the 50-game development branch via PR [#136](https://github.com/ibraheemodeh/fattet-l3bet/pull/136), merge commit `41cd6e95c138da42d09f81ee5aec045e69933537`.
- **23/23 matching-source GitHub Actions workflow runs passed** on integration head `3fbf0885cf7de1c70966ca65c92b6ee45c632934` (including rules, browsers, privacy, save/resume, both themes and screen widths).
- [Game04 independent Trix + Chromium + Edge latest-UI checks](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47697871495).
- [General Node shards and dependency audit](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47697871573).
- [Web preview source commit](https://github.com/ibraheemodeh/fattet-l3bet/commit/9551cb923f36c18923d2a3435e2401aa5a595a41) builds from the merged source without gameplay changes; [full Web preview verification](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47698784673) and [isolated card-table preview](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47698784780) both succeeded.
- Existing historical independent scoring/engine tests cover the four kingdoms, eight contracts, closed declarations and tie results.

## Acceptance count and boundaries

**4 of 50 games have explicit owner UX sign-off:** 01 Tarneeb, 02 Syrian Tarneeb 41, 03 400, 04 Trix Complex. This differs from 50/50 historical offline engineering acceptance. It does not imply all 50 games have owner sign-off, or that network/production quality gates are complete.

Game04 may now be treated as closed for **local offline Web owner UAT**. Keep regression checks; do not silently change accepted rules or design. Proceed to Game05 Trix Complex Partner for owner UAT while keeping the no-networking-until-later decision. **Do not merge the 50-game project to `main` solely on this approval.**
