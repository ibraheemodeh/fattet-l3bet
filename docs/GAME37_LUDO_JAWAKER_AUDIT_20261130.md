# Game 37 — Ludo | Jawaker published rules audit (in progress)

Reference Arabic: https://blog.jawaker.com/ludo-rules/
Reference English: https://blog.jawaker.com/en/ludo-rules-en/

Supported offline scope (not network acceptance):
- 2, 3 or 4 independent player seats; two-player seating uses opposite corners.
- Normal mode: four pieces per player must finish; exact die count to finish.
- Quick mode: one piece starts outside each active base; first to bring a piece home wins.
- Six to enter a piece; six keeps the same turn, third consecutive six forfeits the turn.
- Safe squares prevent captures; an opposing pair in the same square blocks passage or landing.
- Browser saves current match (including quick mode and player count) in localStorage.

Expected verification:
- New Game 37 test file runs 500 seeded full four-player quick games and 120 seeded full 2/3 player quick games.
- Test build via npm run build:web, full npm test, and actual Chromium and Edge match flows.
- No FINAL_ACCEPTED_OFFLINE_WEB claim until same-SHA CI evidence for changes.

Deferred: offline 2/3-player real-browser full-match automation, network play, unpublished Jawaker logic and visual details, explicit human UX review.
