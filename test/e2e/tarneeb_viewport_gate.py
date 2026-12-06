#!/usr/bin/env python3
"""Tarneeb offline responsive acceptance, Chromium/Playwright.

Build first: npm run build:web
Install: python -m pip install playwright && python -m playwright install chromium
Run: python test/e2e/tarneeb_viewport_gate.py dist/Fattet-L3bet.html
This gate intentionally does not replace the full match/score browser gate.
"""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

SIZES = [(320,700),(360,780),(375,812),(390,844),(414,896),
         (560,800),(650,800),(651,800),(700,900),(768,900),
         (850,900),(1366,768),(1920,1080)]

def main():
    filename=Path(sys.argv[1] if len(sys.argv)>1 else "dist/Fattet-L3bet.html")
    html=filename.read_text(encoding="utf-8")
    findings=[]
    with sync_playwright() as p:
        options={"headless":True,"args":["--no-sandbox"]}
        if os.environ.get("CHROMIUM_BIN"):
            options["executable_path"]=os.environ["CHROMIUM_BIN"]
        channel=os.environ.get("TARNEEB_BROWSER_CHANNEL","chromium")
        if channel not in ("chromium","msedge"):
            raise SystemExit("Unsupported TARNEEB_BROWSER_CHANNEL: "+channel)
        if channel=="msedge":
            options.pop("executable_path",None)
            options["channel"]="msedge"
        browser=p.chromium.launch(**options)
        try:
            for width,height in SIZES:
                page=browser.new_page(viewport={"width":width,"height":height})
                errors=[]
                page.on("pageerror",lambda ex:errors.append(str(ex)))
                # In-memory replacement only, no changes to the distributable.
                page.evaluate("""() => {
                  const cache=new Map();
                  Object.defineProperty(window,"localStorage",{
                    configurable:true,
                    value:{
                      getItem:k=>cache.get(k)||null,
                      setItem:(k,v)=>cache.set(k,String(v))
                    }
                  });
                  // Keep the human at the first auction turn for geometry QA.
                  let seed=99999;
                  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
                }""")
                page.set_content(html,wait_until="load")
                page.locator('[data-launch="tarneeb"]').first.click()
                # The site's fixed bottom navigation covered the Tarneeb felt
                # and trick cards on phones. The in-game toolbar has its own
                # return-to-lobby button, so hide the dock only for Game01.
                sidebar=page.locator(".sidebar")
                if width<=650:
                    assert sidebar.is_hidden(), (
                        f"Fixed mobile dock overlays Tarneeb gameplay at {width}")
                    assert page.locator(
                        '.game-toolbar [data-page="home"]').count()==1, (
                        f"Game01 lost its return-to-lobby control at {width}")
                else:
                    assert sidebar.is_visible(), (
                        f"Desktop side navigation unexpectedly hidden at {width}")
                result=page.evaluate("""() => ({
                  pageWidth:document.documentElement.scrollWidth,
                  bodyWidth:document.body.scrollWidth,
                  viewportWidth:window.innerWidth,
                  cardCount:document.querySelectorAll('.hand [data-card]').length,
                  seats:document.querySelectorAll('.felt-table .player').length,
                  seatBounds:[...document.querySelectorAll('.felt-table .player')].map(el=>({
                    left:el.getBoundingClientRect().left,
                    right:el.getBoundingClientRect().right,
                    top:el.getBoundingClientRect().top,
                    bottom:el.getBoundingClientRect().bottom,
                    width:el.getBoundingClientRect().width,
                    height:el.getBoundingClientRect().height,
                    visible:getComputedStyle(el).visibility!=="hidden" && getComputedStyle(el).display!=="none" && Number(getComputedStyle(el).opacity)>0
                  })),
                  cardBounds:[...document.querySelectorAll('.hand [data-card]')].map(el=>({
                    left:el.getBoundingClientRect().left,
                    right:el.getBoundingClientRect().right,
                    width:el.getBoundingClientRect().width,
                    height:el.getBoundingClientRect().height,
                    visible:getComputedStyle(el).visibility!=="hidden" && getComputedStyle(el).display!=="none" && Number(getComputedStyle(el).opacity)>0
                  }))
                })""")
                assert result["viewportWidth"]==width, f"Unexpected browser viewport at {width}: {result}"
                assert result["pageWidth"]<=width and result["bodyWidth"]<=width, f"Horizontal overflow at {width}: {result}"
                assert result["cardCount"]==13, f"Missing cards at {width}: {result}"
                assert result["seats"]==4, f"Missing players at {width}: {result}"
                # The smallest phones previously wrapped only target 61 below
                # targets 31/41, creating a confusing stray button.
                if width<=360:
                    target_controls=page.evaluate("""() => [31,41,61].map(n=>{
                      const el=document.querySelector('[data-tarneeb-target="'+n+'"]');
                      if(!el) return null;
                      const r=el.getBoundingClientRect();
                      return {n,left:r.left,right:r.right,top:r.top,
                              width:r.width,height:r.height};
                    })""")
                    assert all(target_controls), f"Target-score controls absent at {width}"
                    assert all(r["width"]>=44 and r["height"]>=44 and
                               r["left"]>=-0.5 and r["right"]<=width+0.5
                               for r in target_controls), (
                        f"Target-score control too small/clipped at {width}: {target_controls}")
                    assert max(r["top"] for r in target_controls)-min(
                        r["top"] for r in target_controls)<1, (
                        f"Target scores must be on one row at {width}: {target_controls}")
                assert page.locator(".tarneeb-round-hud [data-tarneeb-hud]").count()==5, (
                    f"Five round summary fields missing at {width}")
                assert "المزايدة" in page.locator('[data-tarneeb-hud="phase"]').inner_text(), (
                    f"Auction phase not shown in round summary at {width}")
                assert all(seat["left"]>=-0.5 and seat["right"]<=width+0.5
                           and seat["width"]>0 and seat["height"]>0 and seat["visible"]
                           for seat in result["seatBounds"]), f"Player seat hidden or clipped at {width}: {result}"
                if width<=650:
                    # On mobile the 13 cards are intentionally reachable via an
                    # internal horizontal hand scroller, not by overlapping.
                    hand_info=page.evaluate("""() => {
                      const el=document.querySelector('.hand');
                      const r=el.getBoundingClientRect();
                      return {scroll:el.scrollWidth,client:el.clientWidth,
                        left:r.left,right:r.right};
                    }""")
                    assert hand_info["scroll"]>hand_info["client"] and (
                        hand_info["left"]>=-0.5 and hand_info["right"]<=width+0.5
                    ), f"Mobile hand must scroll internally at {width}: {hand_info}"
                    assert all(card["width"]>=44 and card["height"]>=44
                               and card["visible"] for card in result["cardBounds"]), (
                        f"Mobile card hit areas too small at {width}: {result}")
                else:
                    assert all(card["left"]>=-0.5 and card["right"]<=width+0.5
                               and card["width"]>0 and card["height"]>0 and card["visible"]
                               for card in result["cardBounds"]), (
                        f"Card hidden or clipped at {width}: {result}")
                # The general page-overflow check used to miss tiny, difficult-to-tap
                # bids on phones. Verify all seven auction buttons are on-screen,
                # distinct, and usable with a finger before leaving the bid stage.
                bid_rects=page.evaluate("""() => [...document.querySelectorAll(
                  '.tarneeb-bid-options [data-bid]')].map(el=>{
                    const r=el.getBoundingClientRect();
                    return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,
                            width:r.width,height:r.height,disabled:el.disabled};
                  })""")
                # Snapshot the smallest phone BEFORE overlap assertions. On a
                # failure this image survives via actions/upload-artifact(always).
                if (width,height)==(320,700):
                    out=Path("artifacts/tarneeb-gui")
                    out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(out/f"{channel}-auction-{width}x{height}.png"),
                                    full_page=True)
                assert len(bid_rects)==7, f"Expected seven Tarneeb bids at {width}: {bid_rects}"
                # Owner-approved direct bid values. Do not regress to the 1–7
                # presentation (the engine has always used seven through 13).
                bid_ui=page.evaluate("""() => [...document.querySelectorAll(
                  '.tarneeb-bid-options [data-bid]')].map(el=>({
                    id:el.dataset.bid,
                    shown:el.querySelector('strong')?.textContent.trim(),
                    aria:el.getAttribute('aria-label')
                  }))""")
                expected=[str(n) for n in range(7,14)]
                assert [v["id"] for v in bid_ui]==expected, (
                    f"Tarneeb bid data values changed at {width}: {bid_ui}")
                assert [v["shown"] for v in bid_ui]==expected, (
                    f"Tarneeb visible bids must be 7–13, not 1–7, at {width}: {bid_ui}")
                assert all(("طلب "+v["id"]) in (v["aria"] or "")
                           for v in bid_ui), f"Accessible bid names mismatch at {width}"
                assert "كبّوت" in (bid_ui[-1]["aria"] or ""), (
                    f"13 must be announced as Kabbout at {width}")
                assert all(r["width"]>=43.5 and r["height"]>=44 and
                           r["left"]>=-0.5 and r["right"]<=width+0.5 and
                           r["bottom"]>r["top"] for r in bid_rects), (
                    f"Tarneeb auction controls too small or clipped at {width}: {bid_rects}")
                # The 390px screenshot caught bid buttons physically underneath
                # player badges. Zero document overflow cannot detect this.
                for bid_button in bid_rects:
                    for seat in result["seatBounds"]:
                        overlap_x=min(bid_button["right"],seat["right"])-max(
                            bid_button["left"],seat["left"])
                        overlap_y=min(bid_button["bottom"],seat["bottom"])-max(
                            bid_button["top"],seat["top"])
                        assert overlap_x<0.5 or overlap_y<0.5, (
                            f"Bid button overlaps player seat at {width}: {bid_button} / {seat}")
                assert page.locator('.session-status[role="status"]').count()==1, (
                    f"Current-turn status absent at {width}")
                for i,a in enumerate(bid_rects):
                    for b in bid_rects[i+1:]:
                        overlap_x=min(a["right"],b["right"])-max(a["left"],b["left"])
                        overlap_y=min(a["bottom"],b["bottom"])-max(a["top"],b["top"])
                        assert overlap_x<0.5 or overlap_y<0.5, (
                            f"Overlapping Tarneeb bid buttons at {width}: {a} / {b}")
                if (width,height) in ((390,844),(1366,768)):
                    out=Path("artifacts/tarneeb-gui")
                    out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(out/f"{channel}-auction-{width}x{height}.png"),
                                    full_page=True)
                # Verify that a keyboard-only player can submit the owner-approved
                # 13 Kabbout bid; pointer tests still cover the other viewports.
                if (width,height)==(390,844):
                    keyboard_bid=page.locator('.tarneeb-bid-options [data-bid="13"]').first
                    keyboard_bid.focus()
                    assert keyboard_bid.evaluate('(el) => document.activeElement === el'), (
                        'Tarneeb Kabbout bid cannot receive keyboard focus')
                    page.keyboard.press('Enter')
                else:
                    page.locator('.tarneeb-bid-options [data-bid="13"]').first.click()
                check_phase=page.evaluate("""() => {
                  const saved=localStorage.getItem('fattet-l3bet-v1');
                  return saved?JSON.parse(saved).active.state.phase:null;
                }""")
                assert check_phase=="trump", f"Kabbout did not open trump choice at {width}: {check_phase}"
                assert "اختيار الطرنيب" in page.locator('[data-tarneeb-hud="phase"]').inner_text(), (
                    f"Trump selection phase missing in HUD at {width}")
                assert "13 لمات" in page.locator('[data-tarneeb-hud="bid"]').inner_text(), (
                    f"Kabbout bid missing in HUD at {width}")
                trump_rects=page.evaluate("""() => [...document.querySelectorAll(
                  '.suit-options [data-trump]')].map(el=>{
                    const r=el.getBoundingClientRect();
                    return {left:r.left,right:r.right,width:r.width,height:r.height};
                  })""")
                assert len(trump_rects)==4 and all(
                    r["width"]>=44 and r["height"]>=44 and
                    r["left"]>=-0.5 and r["right"]<=width+0.5
                    for r in trump_rects), f"Trump choice clipped or too small at {width}: {trump_rects}"
                if (width,height) in ((320,700),(390,844),(1366,768)):
                    page.screenshot(path=str(out/f"{channel}-trump-{width}x{height}.png"),
                                    full_page=True)
                # Complete the third real interaction: choose trump and reveal
                # the playable hand without changing any game-engine functions.
                page.locator('.suit-options [data-trump="S"]').first.click()
                play_state=page.evaluate("""() => JSON.parse(
                  localStorage.getItem('fattet-l3bet-v1')).active.state""")
                assert play_state["phase"]=="play" and play_state["trump"]=="S", (
                    f"Tarneeb trump confirmation failed at {width}: {play_state['phase']}")
                assert page.locator('.hand [data-card]').count()==13, (
                    f"Playable hand missing after trump at {width}")
                assert "لعب الأوراق" in page.locator('[data-tarneeb-hud="phase"]').inner_text(), (
                    f"Play phase missing from HUD at {width}")
                assert "♠" in page.locator('[data-tarneeb-hud="trump"]').inner_text(), (
                    f"Selected spade trump not shown in HUD at {width}")
                if width<=650:
                    # Trial clicks perform native Playwright hit testing and
                    # horizontal scrolling without changing the match.
                    # The previous overlapped fan failed this gate at 390px.
                    for ix in (0,6,12):
                        card=page.locator('.hand [data-card]').nth(ix)
                        assert card.is_enabled(), (
                            f"New-round card unexpectedly disabled at {width}, card {ix}")
                        card.click(trial=True,timeout=4000)
                    page.locator('.hand [data-card]').first.click(timeout=4000)
                    updated=page.evaluate("""() => JSON.parse(
                      localStorage.getItem('fattet-l3bet-v1')).active.state""")
                    assert len(updated["trick"])==1 and len(updated["hands"][0])==12, (
                        f"Touchable card failed to play at {width}")
                if (width,height) in ((320,700),(390,844),(1366,768)):
                    page.screenshot(path=str(out/f"{channel}-play-{width}x{height}.png"),
                                    full_page=True)
                assert not errors, f"JavaScript errors at {width}: {errors}"
                findings.append({"viewport":f"{width}x{height}","result":"PASS",
                                 "auction_buttons":7,"trump_buttons":4})
                page.close()
        finally:
            browser.close()
    print(json.dumps({"Tarneeb responsive UI":"PASS","browser":channel,"viewport_count":len(findings),
                      "results":findings},ensure_ascii=False))

if __name__=="__main__":
    main()
