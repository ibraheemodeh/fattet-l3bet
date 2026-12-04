"""Browser regression for Game50 local duel after restoring a partial save.
This validates UI-only handling; it does not certify official Jawaker rules.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / "dist" / "Fattet-L3bet.html"
KEY = "fattet-l3bet-v1"
BROWSER = os.environ.get("QA_BROWSER", "chromium")

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def game_state(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key)).active.state", KEY)

def run():
    assert HTML.is_file(), "Build standalone HTML first"
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(("127.0.0.1", 0),
                    lambda *args, **kwargs: Quiet(*args, directory=str(HTML.parent), **kwargs))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_address[1]}/{HTML.name}"
    report = []
    try:
        with sync_playwright() as playwright:
            browser = (playwright.chromium.launch(channel="msedge", headless=True)
                       if BROWSER == "edge" else playwright.chromium.launch(headless=True))
            try:
                for width, height in ((1366, 900), (390, 844)):
                    context = browser.new_context(viewport={"width": width, "height": height}, locale="ar")
                    page = context.new_page()
                    errors = []
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    try:
                        page.goto(url, wait_until="domcontentloaded")
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="mines"]').first.click()
                        page.locator('[data-action="mines-duel"]').click()
                        page.locator('[data-action="mines-confirm-duel"]').click()
                        fixture = page.evaluate("""(key) => {
                          const saved=JSON.parse(localStorage.getItem(key));
                          const around=i=>MinesDuel.adjacent(i);
                          let chosen=null;
                          for(let seed=1;seed<=40 && !chosen;seed++){
                            let value=seed>>>0;
                            const rand=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
                            const s=MinesDuel.create({now:Date.now(),rand});
                            const cells=s.boards[0].cells;
                            const clue=cells.findIndex((c,i)=>c.open&&c.n>0&&
                              around(i).some(j=>!cells[j].open&&!cells[j].mine));
                            if(clue<0)continue;
                            for(const j of around(clue))if(cells[j].mine)cells[j].flag=true;
                            const opponent=JSON.stringify(s.boards[1]);
                            const opened=s.boards[0].opened;
                            delete s.cells;
                            saved.active.state=s;
                            localStorage.setItem(key,JSON.stringify(saved));
                            chosen={clue,opened,opponent};
                          }
                          if(!chosen)throw Error('No numbered border cell in seeded fixtures');
                          return chosen;
                        }""", KEY)
                        page.reload(wait_until="domcontentloaded")
                        page.locator('body[data-page="game"][data-active-game="mines"]').wait_for()
                        assert page.evaluate("location.hash") == "#game", "Direct game reload must retain the route"
                        page.goto(url + "#library", wait_until="domcontentloaded")
                        page.locator('body[data-page="library"]').wait_for()
                        page.locator('[data-action="resume"]').first.click()
                        page.locator('body[data-page="game"][data-active-game="mines"]').wait_for()
                        before = game_state(page)
                        assert "cells" not in before, "Precondition: redundant mirror is absent"
                        assert before["boards"][0]["cells"][fixture["clue"]]["open"]
                        # Dispatch an actual bubbling dblclick event to the restored DOM.
                        page.locator(f'[data-mine="{fixture["clue"]}"]').dispatch_event("dblclick")
                        after = game_state(page)
                        a = after["boards"][0]
                        assert a["opened"] > fixture["opened"], "Double-click must reveal safe neighbors"
                        assert a["score"] == 10 * (a["opened"] - a["initialOpened"])
                        assert json.dumps(after["boards"][1], separators=(",", ":")) == fixture["opponent"]
                        assert not errors, errors
                        report.append({"browser": BROWSER, "width": width, "clue": fixture["clue"],
                                       "opened_before": fixture["opened"], "opened_after": a["opened"],
                                       "errors": errors, "passed": True})
                    finally:
                        context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    assert len(report) == 2
    print(json.dumps(report, ensure_ascii=False))
    print(f"PASS Game50 restored-duel chord in {BROWSER}")

if __name__ == "__main__":
    run()
