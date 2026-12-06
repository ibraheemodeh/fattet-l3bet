# Jawaker rules parity — mandatory acceptance gate (50 games)

Scope: feature/rules-audit-50-20261126 only. Do not change main or Windows.

## Source hierarchy
1. Jawaker's published game-specific rules, with exact URL and access date.
2. Verified observation of the corresponding Jawaker game, recording the scenario and observed outcome (never infer inaccessible behavior).
3. Other reputable sources for background only, clearly labeled NOT proof of Jawaker parity.

For each game in src/catalog.js order, record separately:
- Jawaker source URLs and verbatim rule *identifiers* / concise paraphrases; mark unaddressed or ambiguous rules UNVERIFIED.
- Current implementation files, rule-by-rule differences and fix commits.
- Executed engine tests: deterministic seeds, complete matches, bidding, trick legality, scoring, special cases; exact command, SHA, date and PASS/FAIL logs.
- Executed HTML DOM/browser playthrough, persistence/reload and locally built preview from same tested SHA.
- Remaining CI/browser limitations and explicit non-claims.

Statuses: IN_PROGRESS until local acceptance evidence is complete; PARTIALLY_APPROVED_OFFLINE only after verified local engine + UI + persistence acceptance, with precise exclusions; ACCEPTED only after latest SHA CI/browser checks and all Jawaker-specific rule ambiguities resolved.

Do not substitute generic game rules for Jawaker rules. Do not claim tests passed if they were not run. Do not merge without explicit user approval and sufficient tests.

## Game 01 — Tarneeb
PARTIALLY_APPROVED_OFFLINE per owner decision; pending latest-SHA CI/browser verification and unresolved Jawaker all-pass behavior. Track runner issue #33 and game issue #35.

## Game 02 — Syrian Tarneeb 41
IN_PROGRESS; issue #37. Existing test file: test/syrian-41-scoring-and-redeal.test.cjs; execution not established in this update. Verify Jawaker-specific rules for bid minimum, redeal, trump selection, score, simultaneous qualification, and ending conditions before parity approval. Continue games in src/catalog.js order.
