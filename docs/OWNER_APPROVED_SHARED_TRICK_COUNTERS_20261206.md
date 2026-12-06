# Owner acceptance — shared table trick counters

**Date:** 2026-12-06  
**Source:** Owner approval in ChatGPT immediately after reviewing the actual desktop and mobile screenshots and the playable offline HTML: «اعتمد واكمل بالكامل».  
**Status:** **Visual design accepted by owner; implementation merged and CI validated; follow-up QA maintenance recorded separately.**

## Approved scope

- Display each player's completed tricks beside their seat, **not inside the player name**, in the four-seat playing tables, respecting both room themes and mobile/desktop layouts.
- Keep the existing Tarneeb and 400 visual language. Preserve individual bids and show green only when the contract has been met under the implemented rules.
- Tarneeb: real per-player tricks; the bidder also sees the team total versus the bid.
- Syrian 41 and 400: the active player's real tricks and contract.
- Trix and Trix Complex: preserve signed round points as the primary badge, with a distinct **real personal trick count** on trick-taking contracts; on a sequence contract show remaining cards rather than pretend there are tricks.
- Baloot and Tito: separate player trick totals from team trick totals; do not invent individual totals for old saves that lack the data.
- Kout and other auction trick-taking tables: preserve team and per-player numbers as separate quantities.
- Where a game has **no tricks**, report the real applicable metric (cards, stones, arrived pieces, etc.); never display fabricated tricks.
- Retain responsive layout at 320 and 390 pixels and desktop and the two selectable visual themes.

## Evidence / source of truth

- Original implementation: [PR #118](https://github.com/ibraheemodeh/fattet-l3bet/pull/118), **merged** into `feature/rules-audit-50-20261126`.
- Verified implementation merge commit: `9719c84edb3612d32b17956efbb50af8b13e100f`.
- [Desktop/Node CI](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47587051656), [Game04 Trix QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47587047902), [Game03 400 QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47587047751), [mobile 320/390 QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47587047795), [dual room themes QA](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47587047807).
- [Standalone tested web build](https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47587047789) recorded `9719c84edb3612d32b17956efbb50af8b13e100f` as its tested source SHA.
- A post-merge Syrian41 **browser test harness** initially rejected the new safe deep-link bootstrap because it assumed `render();` was the **last** statement in the app module. The rules job passed and the harness is corrected in the follow-up QA PR; this is **not** evidence of a scoring regression.

## Limits of this acceptance

This approval covers **table counter presentation**, not full official Jawaker parity, all fifty game rules, network play, multiplayer services, or production publication. It **does not authorize changes to `main`**, and the original user-approved game acceptance process remains in effect. New game features must obtain their own approval.
