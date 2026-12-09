# CHG-20261209-GAME01-LAST-TRICK-V2 — Brian review record

**Direct owner feedback:** `لسى ما تعدلت` (“It still hasn't changed”).
**Prior direct change order:** `اخر لمه نسقها منيح`.

## Root cause
The previous patch polished only the rendered last-trick card panel, while Game01 initially renders a different `trix-empty-last-trick` placeholder until the first trick is completed. The placeholder therefore still looked old upon entering the game, and the prior card grid remained substantially the same.

## Owner-authorized visual-only corrections
1. Game01 Tarneeb only: replace the previous 3×3 compass layout inside the completed last-trick panel with four distinct, compact 2×2 player tiles; each displays the **real player name and their real played card**. Tiles: top-left player 2 (top seat), top-right player 1 (right seat), bottom-left player 3 (left seat), bottom-right player 0 (self).
2. Subtly distinguish the real trick winner using gold border; retain the real winner name in the panel.
3. Game01 only: make the pre-first-trick placeholder match the polished visual, and clearly say `الأوراق تظهر هنا بعد أول لمّة`; no fake cards.
4. Responsive sizing for phones and desktop; preserve Theme 1 and Theme 2 distinction.
5. Keep last trick upper right, scoreboard upper left and the same live actual-trick logic. No changes to any scoring, bidding, 30s name ring, other games, card art, or main.

## Implementation
- Review branch: `feature/game01-last-trick-visible-v2-20261209` branched from `feature/game01-last-trick-polish-20261209`.
- Source change, CSS: `src/game01-owner-layout.css` at `26b8bec92a931cf6144f3c04e436fc1d2df5f7cf`.
- Source change, Tarneeb-only pre-first-trick markup: `src/app.js` at `c81f45c3569ab3ab17691c5a1d0f769adfb3c17f`.
- Public review-only file: `gh-pages/preview/Tarneeb-Last-Trick-Layout-V2-20261209.html`, commit `b725422fd3819aa7aeb22ebc7dfe4df0c8eb37ac`.
- Review URL: https://ibraheemodeh.github.io/fattet-l3bet/preview/Tarneeb-Last-Trick-Layout-V2-20261209.html
- Static test: extracted and executed changed placeholder expression: Tarneeb receives the revised placeholder; Trix retained its original markup; unrelated game receives empty string.
- Browser visual prototype: two cases (pre-first-trick, post-first-trick), checked at 390px and 1280px using local Chromium **in a synthetic representative layout**, not a complete live full-game E2E run. 390px tile panel width 150px with no local overflow.
- GitHub Pages deployment: `48292438780` reported success for the exact review preview commit.
- **Owner visual acceptance: PENDING**. Existing Tarneeb's game approval and freeze remain in force. No main merge.

Do not reinterpret the preview as a new approval. Only this specified last-trick UI change is permitted.
