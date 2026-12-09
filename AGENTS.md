# BRIAN AGENT INSTRUCTIONS — FATTET L3BET

> **READ THIS FIRST before any coding, test changes, UI edits, merges, or cleanup.**

1. Read `docs/BRIAN_GAME_MASTER_V1_1.md` fully, then `docs/BRIAN_GAME_REGISTRY_V1_1.json`. These are the mandatory owner-governance references for **all 50 games**. When present, read the latest owner's direct change order and any newer explicit decisions. Do not trust old conversations / GAMES.md as acceptance evidence.
2. **Only GAME-01 (Tarneeb) currently has final owner approval and is LOCKED.** All GAME-02..GAME-50 currently have no active game approval, even if accepted historically or coded and tested. Historical rule decisions remain informative, not release approval.
3. **Owner-express-permission-only:** never change a locked game's behavior, UI, timing, scoring, artwork, results, layouts, themes, assets, or shared engine in ways that affect it without a **direct, specific owner instruction**. Inform owner in advance of locked-game change scope and impact. Change ONLY the expressly identified item, never any adjacent behavior.
4. Protect `main`; work on a separate branch, test, record changed paths and screenshots, compare pre/post baseline, report CHG-ID and exact owner instruction. Never merge/publish without owner approval. CI passing is not an owner's game approval.
5. Shared presentation rules for relevant card games: 30-second indicator around active player name begins at 30 (not 20), results upper-left, last trick upper-right, no collision with player names or card backs, both Theme 1 and Theme 2 functional. Apply only where the game category warrants it; don't mutate locked Tarneeb inadvertently.
6. If specifications conflict or a rule is ambiguous, mark `BLOCKED_RULE_CONFLICT` and seek owner decision for that exact rule. Do not copy online/Jawaker assumptions silently.
7. The original owner-issued Word/Markdown/JSON bundle v1.1 is archived in the owner's ChatGPT Library at `/Fattet_L3bet/Brian_Master/`. Brian's GitHub-readable canonical index and detailed baseline are in this branch. Library is not automatically available to GitHub agents.

Owner-control documents are administrative safeguards. **No automatic CI guard or GitHub branch protection is claimed to be installed.**
