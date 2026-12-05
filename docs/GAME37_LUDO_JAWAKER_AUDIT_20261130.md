# Game 37 — Ludo | FINAL_ACCEPTED_OFFLINE_WEB (published Jawaker rules, offline only)

Reference Arabic: https://blog.jawaker.com/ludo-rules/
Reference English: https://blog.jawaker.com/en/ludo-rules-en/

Supported offline scope (not network acceptance):
- 2, 3 or 4 independent player seats; two-player seating uses opposite corners.
- Normal mode: four pieces per player must finish; exact die count to finish.
- Quick mode: one piece starts outside each active base; first to bring a piece home wins.
- Six to enter a piece; six keeps the same turn, third consecutive six forfeits the turn.
- Safe squares prevent captures; an opposing pair in the same square blocks passage or landing.
- Browser saves current match (including quick mode and player count) in localStorage.

Verification on source SHA `8b4a0ad3339face7091df6788dd17c0e997e98d7`:
- Game37 oracle: 11/11 PASS, 500 four-player quick matches, 120 2/3-player quick matches, and separate 150-match independent oracle.
- npm run build:web PASS, full npm test 949/949 PASS in both PR and preview workflows.
- Chromium and Edge each completed 2/3/4-player GUI quick matches plus 13 viewport and localStorage gates.
- Self-contained HTML published via workflow 46423400924; no remote runtime resources.
- Independent source-level exercise: 500 complete normal 2/3/4-player matches, not a GitHub CI gate.
- Detailed source-pinned acceptance: [GAME37_LUDO_FINAL_OFFLINE_ACCEPTANCE_20261130.md](GAME37_LUDO_FINAL_OFFLINE_ACCEPTANCE_20261130.md).

Deferred: real online players, hosted HTTPS, physical touch-device signoff, undocumented Jawaker rules, and Windows; `fullAccepted=false`.
