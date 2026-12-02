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
                }""")
                page.set_content(html,wait_until="load")
                page.locator('[data-launch="tarneeb"]').first.click()
                result=page.evaluate("""() => ({
                  pageWidth:document.documentElement.scrollWidth,
                  bodyWidth:document.body.scrollWidth,
                  viewportWidth:window.innerWidth,
                  cardCount:document.querySelectorAll('.hand [data-card]').length,
                  seats:document.querySelectorAll('.felt-table .player').length,
                  seatBounds:[...document.querySelectorAll('.felt-table .player')].map(el=>({
                    left:el.getBoundingClientRect().left,
                    right:el.getBoundingClientRect().right,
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
                assert all(seat["left"]>=-0.5 and seat["right"]<=width+0.5
                           and seat["width"]>0 and seat["height"]>0 and seat["visible"]
                           for seat in result["seatBounds"]), f"Player seat hidden or clipped at {width}: {result}"
                assert all(card["left"]>=-0.5 and card["right"]<=width+0.5
                           and card["width"]>0 and card["height"]>0 and card["visible"]
                           for card in result["cardBounds"]), f"Card hidden or clipped at {width}: {result}"
                assert not errors, f"JavaScript errors at {width}: {errors}"
                if (width,height) in ((390,844),(1366,768)):
                    out=Path("artifacts/tarneeb-gui")
                    out.mkdir(parents=True,exist_ok=True)
                    page.screenshot(path=str(out/f"{channel}-{width}x{height}.png"),full_page=True)
                findings.append({"viewport":f"{width}x{height}","result":"PASS"})
                page.close()
        finally:
            browser.close()
    print(json.dumps({"Tarneeb responsive UI":"PASS","browser":channel,"viewport_count":len(findings),
                      "results":findings},ensure_ascii=False))

if __name__=="__main__":
    main()
