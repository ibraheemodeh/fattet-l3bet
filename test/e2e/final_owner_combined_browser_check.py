#!/usr/bin/env python3
"""Real-browser QA for final single-file preview: Tarneeb #1 and Syrian41 #2.
May run against local HTTP test server or PUBLIC_REVIEW_URL. No game code edits.
"""
import os
import threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright

PATH="preview/Game01-Game02-50-Games-Final-Review-20261209.html"
OUTPUT=Path("artifacts/owner-combined-review")
OUTPUT.mkdir(parents=True,exist_ok=True)
server=None
if os.environ.get("PUBLIC_REVIEW_URL"):
    url=os.environ["PUBLIC_REVIEW_URL"]
else:
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(Path.cwd())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/{PATH}"

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    try:
        for width,height in ((390,844),(1366,768)):
            for game in ("tarneeb","syrian"):
                page=browser.new_page(viewport={"width":width,"height":height})
                errors=[]
                page.on("pageerror",lambda error:errors.append(str(error)))
                response=page.goto(url,wait_until="domcontentloaded",timeout=45000)
                assert response and response.status==200,f"HTTP failure {response.status if response else 'none'}"
                page.locator('body[data-page="library"]').wait_for(timeout=15000)
                assert page.locator(".game-card").count()==50, "Not all 50 games visible in library"
                page.locator(f'[data-launch="{game}"]').first.click()
                page.evaluate(f"createGame('{game}',{{randomDealer:false}})")
                page.locator('body[data-active-game="'+game+'"]').wait_for(timeout=10000)
                assert page.locator(".felt-table .player").count()==4, f"{game}: 4 players missing"
                assert page.locator(".hand .playing-card").count()==13,f"{game}: 13 cards missing"
                assert page.locator(".approved-turn-arc").count()==1,f"{game}: name ring missing"
                arc=page.locator(".approved-turn-arc").first
                style=arc.get_attribute("style") or ""
                assert "--tarneeb-ring-ms:" in style,f"{game}: initial 30sec duration not set"
                assert page.evaluate("(node)=>getComputedStyle(node).animationName",arc.element_handle())=="tarneeb-name-glow-full-30s",f"{game}: CSS animation not running"
                assert page.locator(".approved-six-score-panel").count()==1,f"{game}: top-left scoreboard missing"
                if game=="tarneeb":
                    assert page.locator(".tarneeb-auction-log").count()==0,"Tarneeb auction log should be empty initially"
                    page.locator('[data-bid="7"]').first.click()
                    log=page.locator('.tarneeb-auction-log')
                    assert log.count()==1,"bid transcript absent after actual bid"
                    assert "طلب 7" in log.inner_text(),"first bid not in transcript"
                    assert log.get_attribute("role")=="log"
                    assert page.locator('[data-tarneeb-hud="bid"]').count()==1
                    assert page.locator('[data-tarneeb-hud="tricks"]').count()==1
                    page.screenshot(path=str(OUTPUT/f"tarneeb-auction-{width}.png"),full_page=True)
                    page.evaluate("createGame('tarneeb',{randomDealer:false})")
                    page.locator('[data-bid="13"]').first.click()
                    page.locator('[data-trump="S"]').first.click()
                    assert "طلب 13 لمات" in page.locator('[data-tarneeb-hud="bid"]').inner_text()
                    assert "0 : 0" in page.locator('[data-tarneeb-hud="tricks"]').inner_text()
                    assert "الطرنيب" in page.locator(".round-label").inner_text()
                else:
                    assert page.locator(".syrian-seat").count()==4,"Syrian seat clusters missing"
                    assert page.locator(".syrian-trick-badge").count()==4,"Syrian personal trick counters missing"
                    assert page.locator(".syrian41-round-hud").count()==0,"Syrian verbose HUD tiles were not removed"
                    assert page.locator(".syrian-dealer-trump").count()==1,"Syrian revealed trump icon missing"
                    assert page.locator(".tarneeb-bidder-trump").count()==0,"Tarneeb-only contract icon leaked"
                    assert page.locator(".trix-empty-last-trick, .last-trick-panel").count()==1,"Syrian upper-right last trick missing"
                    page.screenshot(path=str(OUTPUT/f"syrian41-table-{width}.png"),full_page=True)
                assert not errors,f"JS runtime errors ({game} {width}px): {errors}"
                print(f"PASS {game}, {width}px, 50-game catalog, 30s CSS ring, owner scoreboard; game-specific UI checks.")
                page.close()
    finally:
        browser.close()
        if server:server.shutdown()
