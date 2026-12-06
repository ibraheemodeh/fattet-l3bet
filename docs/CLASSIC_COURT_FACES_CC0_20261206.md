# Original-style card faces — CC0 provenance and scope

Date: 2026-12-06. Owner selected visual option **1: familiar traditional English-pattern face cards**.

## Source and license
- The twelve SVG files `src/assets/classic-courts/{H,D,C,S}{11,12,13}.svg` are from [AustinGabriel/Public-Domain-and-CC0-Playing-Cards](https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards), `svg cards/card fronts/{hearts,diamonds,clubs,spades}/{jack,queen,king} of {suit}.svg`.
- The source README and LICENSE identify these assets as **CC0 / public domain**, including use in commercial video games. The local copies only remove the XML declaration and network DTD so there is no DTD fetch; the drawing content is otherwise unchanged.
- This is **not** artwork copied from the trademarked Bicycle Rider Back design or the Bicycle brand. Don't use their product names/logos as assets in the game. The adjective "classic" describes the appearance, not a brand endorsement.
- Upstream reference: https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards/blob/main/README.md

## Product acceptance boundary
- Existing style `classic`: the **12 court faces** (J, Q, K in four suits) now show actual illustrated faces. Numeric cards and aces retain their current clear pips.
- Existing `luxury` and `minimal` styles retain their original, nonillustrated face design.
- The same illustrations work in both room themes and on desktop/phone sizes.
- The Web bundle embeds the 12 SVGs as data URLs to remain fully offline. The desktop reads the local copies.
- No scoring, game rules, multiplayer, avatar, save data or `main` branch behavior is changed.

## Technical validation
- `node --test test/classic-court-art-assets.test.cjs`
- `npm test`
- `npm run build:web`
- Visual owner review is still required before declaring the art fully accepted.
