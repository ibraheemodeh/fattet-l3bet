# Brian independent memory — 2026-12-05 CI/browser routing postmortem

## Scope and evidence
- Project: Fattet L3bet; production development branch: `feature/rules-audit-50-20261126`.
- Main remains untouched. Windows and multiplayer publishing stay deferred by owner decision.
- Merge [PR #82](https://github.com/ibraheemodeh/fattet-l3bet/pull/82): `578e061314780f20c5245f39277af969ce4827c2`.
- Candidate QA SHA: `1cb862897a09ea9f1ec30a197e07ae01c52f2c55`.
- Candidate general CI [47454140844](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47454140844): SUCCESS.
- Candidate 50-game public browser visual [47454140855](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47454140855): SUCCESS.
- Post-merge 50-game visual [47496378537](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47496378537): SUCCESS on the merged SHA.
- Specialist full-match Chromium/Edge acceptance workflows on the merged SHA are a **separate** requirement; do not infer their outcome from the visual suite. At this record, most were queued or in progress.

## BL-010: Obsolete in-game Resume selector
**Signature:** `browser-resume-selector-on-game-route`  
**Observed failure:** 30-second Playwright timeout on `[data-action="resume"]` after `page.reload()` at `#game`.  
**Cause:** Redesigned Web routing resumes active sessions directly on `#game`. The Resume button lives on Home/Library; the game screen does not include it.  
**Fix:** Shared `scripts/qa/resume_flow.py` performs visible Game→Home→Resume→Game navigation and verifies exact native `localStorage` and URL. Updated current-version browser scripts in PR #82.  
**Regression rule:** Do not translate old selectors mechanically. Verify page, active route, real control visibility, state invariants, and legitimate alternate navigation. Keep the archived HTML and the in-memory `about:blank` harness separate; never label storage shims as real browser persistence.

## BL-011: Wrong visibility assumption in mobile test
**Signature:** `mobile-felt-table-intentionally-hidden-sidebar`  
**Observed failure:** 13 visual QA exceptions that asserted Settings nav was visible within a mobile felt-table game.  
**Cause:** Mobile UI intentionally hides the sidebar for premium felt tables. Real visible exit is `.game-toolbar > [data-page="home"]`.  
**Fix:** Public 50-game browser suite navigates Game→Home→Settings when the sidebar is hidden, then reload→Home→Resume, preserving active save.  
**Regression rule:** A hidden button is not automatically a UI bug; check whether the design provides a visible, accessible alternate path. Never use force-click to make a test green.

## BL-012: Release provenance is not a selector failure
**Signature:** `current-source-vs-older-pages-release`  
**Observed failure:** The public visual job's source-provenance guard rejected source/build diffs when Pages had a previously tested version.  
**Cause:** Comparing a fresh runtime commit against a public release built from older source.  
**Fix strategy:** Keep the provenance guard enforced. Test the candidate built from its exact SHA, then publish/verify matching public bytes only after release gates pass. Never disable the guard for a green check.

## Brian checklist for each future game
1. Record latest source SHA, the official documented rule, owner decisions, and unsupported claims separately.
2. Test the engine with independent oracle, legal moves, special cases, terminal result, and save integrity.
3. Test real bundled HTML, keyboard/visible DOM actions, native storage/reload, Chromium and Edge, and 320–1920px layouts.
4. Distinguish a gameplay failure from stale test navigation; inspect the **first** failed step and its log.
5. Require tests on the **same SHA** as the candidate; cancelled, historical, and queued jobs are not PASS.
6. Avoid touching `main`, Windows, or deferred network deployments for local Web acceptance.
7. Record actual evidence links and remaining unknowns. Never increase `fullAccepted` on the basis of a visual-only gate.

This is operational memory and reproducible process learning, **not** modification of the model's weights or an autonomous agent running in perpetuity.
