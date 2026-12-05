#!/usr/bin/env python3
"""Tarneeb: save, close page, resume a mid-trick match and verify bot progression.

Run with a built self-contained dist/Fattet-L3bet.html. No network or
file:// navigation is required; each page gets a separate JS context and
the saved localStorage payload is reinserted before application bootstrap.
"""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

SEED_STORAGE = """(saved) => {
  const cache=new Map();
  if(saved!==null)cache.set('fattet-l3bet-v1',saved);
  Object.defineProperty(window,'localStorage',{
    configurable:true,value:{
      getItem:key=>cache.get(key)||null,
      setItem:(key,value)=>cache.set(key,String(value)),
      removeItem:key=>cache.delete(key)
    }
  });
  // Dealer=3 ensures player 0 is first in the auction.
  let seed=99999;
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                    return seed/4294967296;};
}"""
GET_SAVED = "localStorage.getItem('fattet-l3bet-v1')"
GET_STATE = "() => JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state"

def check(condition, message):
    if not condition:
        raise AssertionError(message)

def open_page(browser, html, saved=None):
    page=browser.new_page(viewport={"width":390,"height":844})
    page.set_default_timeout(7000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.evaluate(SEED_STORAGE,saved)
    page.set_content(html,wait_until="load")
    return page,errors

def main():
    filename=Path(sys.argv[1] if len(sys.argv)>1 else "dist/Fattet-L3bet.html")
    check(filename.is_file(), "Built HTML not found: "+str(filename))
    html=filename.read_text(encoding="utf-8")
    channel=os.environ.get("TARNEEB_BROWSER_CHANNEL","chromium")
    check(channel in ("chromium","msedge"),"Unexpected browser channel")
    with sync_playwright() as pw:
        opts={"headless":True,"args":["--no-sandbox"]}
        if channel=="msedge":
            opts["channel"]="msedge"
        elif os.environ.get("CHROMIUM_BIN"):
            opts["executable_path"]=os.environ["CHROMIUM_BIN"]
        browser=pw.chromium.launch(**opts)
        try:
            page,errors=open_page(browser,html)
            page.locator('[data-launch="tarneeb"]').first.click()
            check(page.evaluate(GET_STATE) ["phase"]=="bid","Game did not begin in auction")
            page.locator('[data-bid="13"]').first.click()
            check(page.evaluate(GET_STATE)["phase"]=="trump","Bid 13 did not open trump")
            page.locator('[data-trump="S"]').first.click()
            check(page.evaluate(GET_STATE)["phase"]=="play","Spade trump not selected")
            check(page.locator('.hand [data-card]').count()==13,"Hand is not 13 cards")
            # A real pointer click, not DOM dispatch or force, must be possible.
            page.locator('.hand [data-card]:not([disabled])').first.click()
            saved=page.evaluate(GET_SAVED)
            before=json.loads(saved)["active"]["state"]
            check(len(before["trick"])==1 and len(before["hands"][0])==12,
                  "One human card not persisted in partial trick")
            check(before["turn"]==1,"Turn did not advance to first computer")
            check(not errors,"JavaScript errors before closing: "+repr(errors))
            page.close()  # Destroys pending timers, unlike set_content on same page.

            page,errors=open_page(browser,html,saved)
            check(page.locator('[data-action="resume"]').count()>0,
                  "No resume control after browser context re-creation")
            page.locator('[data-action="resume"]').first.click()
            restored=page.evaluate(GET_STATE)
            check(restored==before,"Partial trick, hands or turn changed on resume")
            check(page.locator('.trick-pos').count()==1,
                  "Saved played card not visible at resumed table")
            # The three bots must finish the trick; polling permits both the
            # temporary collect phase and the subsequently collected state.
            page.wait_for_function("""() => {
              const raw=localStorage.getItem('fattet-l3bet-v1');
              if(!raw)return false;
              const s=JSON.parse(raw).active.state;
              return s.tricks[0]+s.tricks[1]>=1;
            }""",timeout=18000)
            after=page.evaluate(GET_STATE)
            check(after["tricks"][0]+after["tricks"][1]==1,
                  "Resumed first trick was not scored exactly once")
            check(len(after["hands"][0])==12,
                  "Resume/bot activity altered human's remaining hand")
            check(not errors,"JavaScript errors after resume: "+repr(errors))
            page.close()

            # Malformed imported/localStorage data must never enter the bot
            # loop or discard previously earned match results. Test it in a
            # fresh browser context through the real app's restoreData.
            for corruption in ("missing_hand","malformed_auction"):
                damaged=json.loads(saved)
                damaged["records"]=[{
                    "id":"tarneeb","key":"previous-result",
                    "at":"2026-12-01T12:00:00.000Z","won":True,
                    "draw":False,"summary":"7 / 0"
                }]
                if corruption=="missing_hand":
                    damaged["active"]["state"]["hands"][1]=None
                else:
                    # Formerly accepted by the restore guard and caused
                    # s.auction.map() to throw during a bidding render.
                    damaged["active"]["state"]["auction"]={"length":1}
                bad_json=json.dumps(damaged,ensure_ascii=False)
                page,errors=open_page(browser,html,bad_json)
                check(page.locator('[data-action="resume"]').count()==0,
                      "Corrupt Tarneeb session offered as resumable: "+corruption)
                page.locator('[data-page="records"]').first.click()
                check(page.locator('.records-list .record').count()==1,
                      "Corrupted session wiped historical results: "+corruption)
                check(not errors,"JavaScript errors with "+corruption+": "+repr(errors))
                page.close()

            print(json.dumps({"Tarneeb mid-trick resume":"PASS",
                              "browser":channel,"saved_phase":before["phase"],
                              "saved_turn":before["turn"],
                              "cards_after_resume":len(after["hands"][0]),
                              "completed_tricks":sum(after["tricks"]),
                              "corrupted_save_rejected":True,
                              "prior_records_preserved":True},
                             ensure_ascii=False))
        finally:
            browser.close()

if __name__=="__main__":
    main()
