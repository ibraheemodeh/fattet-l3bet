# Brian's UI lifecycle lesson — 7 Dec 2026: auto-next and four rotating Trix kingdoms

## Owner need
A doubled playing card must not physically rise above the other 12 cards and mask their values; selection should be an unobtrusive blue glow. Trix Complex Partner should transition from a completed contract to the next contract automatically. The user needs the actual owners and outcomes of all four kingdoms in a compact, persistent top-left panel, with the previous complete trick above-right.

## Implementation reference
PR #140, head `912cd9a98b4967203f44f0d879721d01671a728a`.
- The CSS keeps selected eligible cards in the same `transform:none` row and hides visual `×٢` chips **only inside the player's hand**; other seat and played-card indication must remain truthful.
- The browser schedules a guarded one-shot `Trix.next(s)` at `roundEnd`, preserving history and saved scores. Never auto-advance the `over` phase. Guard session identity, current page, pause state and dialogs, and reschedule on resumed rendering.
- Kingdom owner is computed from engine rotating king: `(s.king + targetKingdom - s.kingdom + 4) % 4` (with non-negative normalization). Do not store fake owner guesses.
- Group completed contracts only from `history`, in contract-order chunks of 2 (complex), 5 (regular Trix) or 4 (Kasra), with existing official scoring `delta`. Team value sums opposite seats 0+2 and 1+3; personal values remain per-seat. No display access to `pendingDoubles`.
- Do not let inherited `.finished-surface {opacity:.3}` fade essential results at the end.

## QA checkpoints for future games
1. Real card hand remains tappable with all 13 cards present and in the same position, under both themes.
2. Zero private doubles shown before public reveal.
3. Four kingdom owners match rotation across all transitions, score deltas are not fabricated, and prior kingdom records persist after transition and reload.
4. Automatic transition must survive save/resume while never advancing during pause or after final match.
5. Responsive at 320/390px, panels left/right above felt with no visual overlap. Maintain existing last-trick seat mapping.
6. Isolated UAT HTML can be published after specific tests pass, but PR must wait for full CI. Do not equate owner approval with an automated test.

## Verified
Isolated UAT compile/test/publish succeeded on exact head: https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47717129972 .
Game05 owner signoff still pending in https://github.com/ibraheemodeh/fattet-l3bet/issues/138 .
