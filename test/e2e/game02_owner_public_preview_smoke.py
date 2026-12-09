#!/usr/bin/env python3
"""Independent real-Chromium smoke of exact game02 public preview. No engine modifications."""
from pathlib import Path
from playwright.sync_api import sync_playwright
URL="https://ibraheemodeh.github.io/fattet-l3bet/preview/game02-syrian41-owner-five-review-20261209.html"
artifact=Path("artifacts/game02-syrian41-preview")
artifact.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
  browser=p.chromium.launch()
  for width,height in ((1366,768),(390,844)):
    page=browser.new_page(viewport={"width":width,"height":height})
    errors=[]
    page.on("pageerror", lambda err:errors.append(str(err)))
    response=page.goto(URL,wait_until="domcontentloaded",timeout=30000)
    assert response is not None and response.status==200, f"public URL HTTP failure: {response.status if response else 'None'}"
    page.locator("body[data-active-game='syrian']").wait_for(timeout=15000)
    assert page.locator(".syrian-seat").count()==4, "four Syrian seat clusters missing"
    assert page.locator(".syrian-seat .syrian-trick-badge").count()==4, "four separate trick counters missing"
    assert page.locator(".syrian41-round-hud").count()==0, "verbose HUD returned"
    assert page.locator(".syrian-dealer-trump").count()==1, "Syrian dealer trump must be visible once"
    assert page.locator(".tarneeb-bidder-trump").count()==0, "Tarneeb-only bidder marker leaked"
    assert page.locator(".approved-turn-arc").count()==1, "30s ring missing"
    assert "--tarneeb-ring-ms:" in page.locator(".approved-turn-arc").get_attribute("style")
    assert page.locator(".trix-empty-last-trick, .last-trick-panel").count()==1, "right last trick area missing"
    assert page.locator(".approved-six-score-panel").count()==1, "scoreboard missing"
    assert page.locator(".hand .playing-card").count()==13, "starting 13 cards missing"
    page.screenshot(path=str(artifact/f"syrian41-{width}.png"),full_page=True)
    # Collect one authentic completed trick, then assert public records and last trick panel.
    outcome=page.evaluate("""() => {
      const s=active.state;
      for(let i=0;i<4;i++) Individual.bid(s,s.turn,3);
      if(s.phase!=='play') throw Error('Expected Syrian play after four legal bids');
      for(let i=0;i<4;i++) Individual.play(s,s.turn,Individual.legal(s)[0]);
      if(s.phase!=='collect') throw Error('First trick was not collectable');
      Individual.collect(s);render();
      return {phase:s.phase,last:s.lastTrick.length,turn:s.turn};
    }""")
    assert outcome["last"]==4, "No actual last trick recorded by engine"
    assert page.locator(".last-trick-panel").count()==1
    assert page.locator(".last-trick-play").count()==4
    assert not errors, "runtime errors: "+repr(errors)
    page.screenshot(path=str(artifact/f"syrian41-last-trick-{width}.png"),full_page=True)
    print(f"PASS width={width}, real HTTP 200, seats/13 cards/30s ring/dealer trump/last trick/scoreboard.")
    page.close()
  browser.close()
