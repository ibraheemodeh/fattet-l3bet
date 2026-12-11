#!/usr/bin/env python3
"""Offline Chromium acceptance smoke for the bundled Tarneeb HTML.

Usage:
  npm run build:web
  python -m pip install playwright
  python -m playwright install chromium
  python test/e2e/tarneeb_chromium_smoke.py dist/Fattet-L3bet.html

For local system Chromium, set CHROMIUM_BIN=/usr/bin/chromium.
No network or external server is used. The script accelerates UI animation
timers in memory; the saved HTML file and production logic are not modified.
"""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(cond, message):
    if not cond:
        raise AssertionError(message)


def test_browser(browser, raw_html, width, height, finish_match=False):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(5000)
    page.evaluate("""() => {
      let storage = new Map();
      Object.defineProperty(window, 'localStorage', {
        configurable:true,
        value:{
          getItem:key=>storage.get(key)||null,
          setItem:(key,value)=>storage.set(key,value),
          removeItem:key=>storage.delete(key)
        }
      });
      let seed=99999;  // Dealer 3: human is first to bid, preventing timer races in UI setup
      window.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    }""")
    # UI speeds only: no card, bid or scoring logic is patched.
    html = raw_html.replace("Math.max(1000,data.profile.speed)", "1")
    html = html.replace("data.profile.speed);", "1);")
    page.set_content(html, wait_until="load")
    check("فتة لعبت" in page.title(), "Missing application title")
    page.locator('[data-launch="tarneeb"]').first.click()

    def state():
        return page.evaluate(
            "() => JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state"
        )

    first = state()
    check(first["phase"] == "bid", "Tarneeb did not start at bidding")
    check(first.get("randomDealer") is True, "First dealer is not random")
    check(first["turn"] == (first["dealer"] + 1) % 4, "Bad opening turn")
    check(len(first["hands"]) == 4 and all(len(h) == 13 for h in first["hands"]), "Invalid deal")

    # A valid 13-card hand per seat is not enough: duplicated or missing cards
    # can pass that check and invalidate an entire Tarneeb match.
    dealt = [card for hand in first["hands"] for card in hand]
    expected_ids = {suit + str(rank) for suit in "SHDC" for rank in range(2, 15)}
    actual_ids = [card.get("id") for card in dealt]
    check(len(dealt) == 52, "Tarneeb deal does not contain 52 cards")
    check(len(set(actual_ids)) == 52, "Duplicate card IDs in Tarneeb deal")
    check(set(actual_ids) == expected_ids, "Missing or invalid cards in Tarneeb deal")
    check(all(card.get("id") == str(card.get("s")) + str(card.get("r"))
              and card.get("s") in "SHDC"
              and type(card.get("r")) is int and 2 <= card["r"] <= 14
              for card in dealt), "Card metadata disagrees with card ID")

    check(page.locator(".felt-table .player").count() == 4, "Missing table seats")
    check(page.locator(".hand [data-card]").count() == 13, "Missing player's cards")
    check(page.locator('.tarneeb-targets button').count() == 3 or
          page.locator('[data-tarneeb-target]').count() == 3, "Missing 31/41/61 targets")

    # Cancel must not discard the match.
    page.locator('[data-tarneeb-target="41"]').first.click()
    check(page.locator('[data-new-tarneeb-target="41"]').count() > 0, "No score-target confirmation")
    page.locator('[data-action="close-dialog"]').last.click()
    check(state() == first, "Target-change cancellation discarded saved game")

    page.locator('[data-tarneeb-target="61"]').first.click()
    page.locator('[data-new-tarneeb-target="61"]').first.click()
    check(state()["target"] == 61, "61-point configuration failed")
    page.locator('[data-tarneeb-target="31"]').first.click()
    page.locator('[data-new-tarneeb-target="31"]').first.click()
    check(state()["target"] == 31, "31-point configuration failed")

    if finish_match:
        steps = 0
        for steps in range(3000):
            if page.locator(".result-panel").count():
                if page.locator('[data-action="next-round"]').count():
                    page.locator('[data-action="next-round"]').first.click()
                    continue
                break
            if page.locator('.tarneeb-bid-options [data-bid]:not([disabled])').count():
                page.locator('.tarneeb-bid-options [data-bid]:not([disabled])').first.click()
            elif page.locator('[data-action="bid-pass"]').count():
                page.locator('[data-action="bid-pass"]').first.click()
            elif page.locator('[data-trump]').count():
                page.locator('[data-trump]').first.click()
            elif page.locator('.hand [data-card]:not([disabled])').count():
                page.locator('.hand [data-card]:not([disabled])').first.click()
            else:
                page.wait_for_timeout(3)
        else:
            raise AssertionError("Human-browser Tarneeb match stalled")
        finished = state()
        check(finished["phase"] == "over", "Not in terminal state")
        check(bool(finished.get("winners")), "No winning team")
        check(len(finished.get("history", [])) > 0, "No scored rounds")
        running_scores = [0, 0]
        # A four-player all-pass auction triggers a fresh deal without a
        # scored round. Deal identifiers may therefore skip in history.
        # Require strict chronological order, not consecutive numbers.
        last_scored_round = 0
        for entry in finished["history"]:
            check(type(entry["round"]) is int
                  and last_scored_round < entry["round"] <= finished["round"],
                  "Scored deal identifiers are repeated, out of order, or out of range")
            last_scored_round = entry["round"]
            check(type(entry["bid"]) is int and 7 <= entry["bid"] <= 13,
                  "Illegal winning auction bid")
            check(type(entry["bidder"]) is int and 0 <= entry["bidder"] < 4,
                  "Illegal winning bidder seat")
            check(len(entry["tricks"]) == 2 and
                  all(type(n) is int and 0 <= n <= 13 for n in entry["tricks"]),
                  "Invalid team trick counts")
            check(sum(entry["tricks"]) == 13, "Round did not use thirteen tricks")
            # Game01 v4 preserves solo +26 / partner-shared +16 sweeps.
            # The latest owner decision uses published Jawaker -16 on a
            # failed bid of 13; old v3 -13 saves remain independently valid.
            check(entry.get("scoringRule") == "individual-13-v4",
                  "Newly played browser round must use scoring v4")
            personal = entry.get("personalTricks")
            check(isinstance(personal, list) and len(personal) == 4
                  and all(type(n) is int and 0 <= n <= 13 for n in personal),
                  "Missing or invalid individual trick totals")
            check(personal[0] + personal[2] == entry["tricks"][0]
                  and personal[1] + personal[3] == entry["tricks"][1],
                  "Individual trick totals do not reconcile with team totals")
            def sweep_or_tricks(t):
                taken = entry["tricks"][t]
                if taken != 13:
                    return taken
                return 26 if any(personal[p] == 13 for p in range(t, 4, 2)) else 16

            team = entry["bidder"] % 2
            other = 1 - team
            won = entry["tricks"][team]
            expected = [0, 0]
            if won >= entry["bid"]:
                expected[team] = sweep_or_tricks(team)
            else:
                expected[team] = -16 if entry["bid"] == 13 else -entry["bid"]
                expected[other] = sweep_or_tricks(other)
            check(entry["delta"] == expected, "Owner-approved Tarneeb scoring oracle mismatch")
            running_scores = [running_scores[i] + expected[i] for i in range(2)]
            check(entry["scores"] == running_scores,
                  "Recorded cumulative score does not equal round deltas")
            check("auction" in entry, "Missing preserved auction transcript")
        check(finished["scores"] == running_scores,
              "Final match scores do not reconcile with round history")
        check(any(score >= finished["target"] for score in running_scores),
              "Match ended before a team reached the score target")
        expected_winners = [0, 2] if running_scores[0] > running_scores[1] else [1, 3]
        check(finished["winners"] == expected_winners,
              "Winner seats do not match final team scores")
    else:
        # Check that saved session survives re-initializing the HTML view.
        snapshot = state()
        page.set_content(html, wait_until="load")
        check(page.locator('[data-action="resume"]').count() > 0, "Resume button missing")
        page.locator('[data-action="resume"]').first.click()
        check(state() == snapshot, "Save/resume corrupted Tarneeb state")

    check(not errors, "Browser JavaScript errors: " + repr(errors))
    summary = {
        "viewport": f"{width}x{height}",
        "finished_full_match": finish_match,
        "scores": state()["scores"],
        "scored_rounds": len(state().get("history", [])),
        "javascript_errors": len(errors),
    }
    page.close()
    return summary


def main():
    filename = Path(sys.argv[1] if len(sys.argv) > 1 else "dist/Fattet-L3bet.html")
    if not filename.is_file():
        raise SystemExit("Cannot find standalone HTML: " + str(filename))
    html = filename.read_text(encoding="utf-8")
    with sync_playwright() as p:
        chromium = os.environ.get("CHROMIUM_BIN")
        args = {"headless": True, "args": ["--no-sandbox"]}
        if chromium:
            args["executable_path"] = chromium
        channel = os.environ.get("TARNEEB_BROWSER_CHANNEL", "chromium")
        if channel not in ("chromium", "msedge"):
            raise SystemExit("Unsupported TARNEEB_BROWSER_CHANNEL: " + channel)
        if channel == "msedge":
            args.pop("executable_path", None)
            args["channel"] = "msedge"
        browser = p.chromium.launch(**args)
        try:
            result = [
                test_browser(browser, html, 1366, 768, finish_match=True),
                test_browser(browser, html, 1920, 1080, finish_match=False),
            ]
        finally:
            browser.close()
    print(json.dumps({"Tarneeb browser QA": "PASS", "browser": channel, "results": result}, ensure_ascii=False))


if __name__ == "__main__":
    main()
