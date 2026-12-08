"""Real-browser 30-second clock acceptance for all six owner-approved card tables.

Runs only on the current built standalone HTML, not a historical preview.
Real DOM, timers, layout, pause, saved state and legal engine timeout.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = (ROOT / os.environ.get('QA_HTML_PATH', 'dist/Fattet-L3bet.html')).resolve()
KEY = 'fattet-l3bet-v1'
SIX = ('tarneeb', 'syrian', '400', 'trix-complex', 'trix-complex-partner', 'trix-partner')
SHOTS = ROOT / 'qa-evidence' / 'approved-six-timer'


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        return


def saved(page):
    return page.evaluate("""key => JSON.parse(localStorage.getItem(key))""", KEY)


def remaining(page):
    # The running deadline lives in RAM by design. Native localStorage stays
    # unchanged until pause/pagehide; the live SVG data is the correct clock.
    return page.evaluate("""() => {
      const ring=document.querySelector('[data-turn-timer-seat]');
      if(!ring)throw new Error('active-seat clock is missing');
      return Number(ring.getAttribute('data-turn-timer-left-ms'));
    }""")


def main():
    assert HTML.is_file(), f'Missing built standalone HTML: {HTML}'
    source = HTML.read_text(encoding='utf-8')
    assert 'APPROVED_SIX_CLOCK_IDS' in source, 'Built HTML missing six-game clock implementation'
    assert 'approved-turn-seconds' in source, 'Built HTML missing visible countdown'
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(('127.0.0.1', 0),
                    lambda *a, **kw: QuietHandler(*a, directory=str(HTML.parent), **kw))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
    browser_name = os.environ.get('QA_BROWSER', 'chromium')
    report = {'browser': browser_name, 'six_game_results': []}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='msedge', headless=True) if browser_name == 'edge' else p.chromium.launch(headless=True)
            try:
                for game in SIX:
                    ctx = browser.new_context(locale='ar', viewport={'width': 390, 'height': 844})
                    page = ctx.new_page()
                    errors = []
                    page.on('pageerror', lambda e: errors.append(str(e)))
                    page.clock.install()
                    try:
                        page.goto(url + '?play=' + quote(game), wait_until='domcontentloaded', timeout=20000)
                        page.locator('body[data-page="game"]').wait_for()
                        assert page.locator('body').get_attribute('data-active-game') == game
                        # Review a deterministic *human* turn. Playwright's installed
                        # clock holds bot timers; on reload use an init script to
                        # rewrite only the fixture's active seat and clear its
                        # previous countdown after pagehide has saved the old state.
                        page.add_init_script("""(() => {
                          const key='fattet-l3bet-v1',raw=localStorage.getItem(key);
                          if(!raw)return;
                          const data=JSON.parse(raw);
                          if(!data.active)return;
                          const s=data.active.state;
                          // Individual engine validates dealer/bid order on restore.
                          // Make the prefix of legal minimum bids leading up to
                          // human seat 0 instead of forging an impossible turn.
                          if(s.kind==='individual'&&s.phase==='bid'){
                            s.bids=[null,null,null,null];
                            let p=(s.dealer+1)%4;
                            while(p!==0){s.bids[p]=2;p=(p+1)%4;}
                          }
                          if(s.kind==='tarneeb'&&s.phase==='bid'){
                            // The Tarneeb saved-state validator replays every
                            // auction entry and rejects a forged seat order.
                            s.bid=6;s.bidder=null;s.passed=[];s.auction=[];
                            let p=(s.dealer+1)%4;
                            while(p!==0){
                              s.passed.push(p);
                              s.auction.push({p,bid:null});
                              p=(p+1)%4;
                            }
                          }
                          s.turn=0;
                          if(s.kind==='trix'&&s.phase==='contract')s.king=0;
                          delete data.active.turnClock;
                          localStorage.setItem(key,JSON.stringify(data));
                        })()""")
                        page.reload(wait_until='domcontentloaded')
                        page.locator('body[data-page="game"]').wait_for()
                        state_before = saved(page)['active']['state']
                        assert state_before['turn'] == 0, f'{game}: test setup failed'
                        assert page.locator('[data-seat-counter]').count() == 4
                        assert page.locator('[data-approved-six-scoreboard]').count() == 1
                        assert page.locator('[data-turn-timer-seat]').count() == 1
                        assert page.locator('[data-turn-timer-seat="0"]').is_visible()
                        assert page.locator('[data-turn-seconds-seat="0"]').inner_text() == '30'
                        assert page.locator('.approved-timed-name [data-turn-timer-seat="0"]').count() == 1
                        start_ms = remaining(page)
                        assert 29500 <= start_ms <= 30000, f'{game}: initial 30-second ring {start_ms}ms'

                        for width,height in ((320,740),(390,844),(768,900),(1366,900)):
                            page.set_viewport_size({'width': width, 'height': height})
                            overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
                            assert overflow <= 2, f'{game}: horizontal page overflow of {overflow}px at {width}px'
                            assert page.locator('[data-turn-timer-seat="0"]').is_visible(), (
                              f'{game}: active player timer is invisible at {width}px'
                            )
                            if width in (390,1366):
                                SHOTS.mkdir(parents=True, exist_ok=True)
                                page.screenshot(path=str(SHOTS / f'{game}-{width}.png'),
                                                full_page=True)

                        page.clock.run_for(4200)
                        mid_ms=remaining(page)
                        assert 25000 <= mid_ms <= 26500, f'{game}: timer did not count down: {mid_ms}'
                        shown=int(page.locator('[data-turn-seconds-seat="0"]').inner_text())
                        assert 25 <= shown <= 27, f'{game}: seconds indicator stuck: {shown}'

                        page.locator('.game-toolbar [data-action="pause"]').click()
                        paused_ms=remaining(page)
                        frozen_state=saved(page)['active']['state']
                        page.clock.run_for(30000)
                        assert abs(remaining(page)-paused_ms) < 150, (
                          f'{game}: paused turn leaked elapsed time'
                        )
                        assert saved(page)['active']['state']==frozen_state, (
                          f'{game}: paused game progressed anyway'
                        )
                        page.locator('.game-toolbar [data-action="pause"]').click()
                        assert remaining(page)<=paused_ms+200, f'{game}: resume reset clock'
                        assert saved(page)['active']['state']==frozen_state, (
                          f'{game}: resume changed cards, kingdom or score'
                        )

                        page.clock.run_for(27000)
                        assert saved(page)['active']['state'] != frozen_state, (
                          f'{game}: expired clock made no legal engine move'
                        )
                        assert not errors, f'{game}: browser JavaScript errors: {errors}'
                        report['six_game_results'].append({
                            'game':game, 'status':'PASS',
                            'clock_seconds':30, 'live_seconds':True,
                            'pause_resume':'PASS', 'legal_timeout':'PASS',
                            'viewports':[320,390,768,1366]
                        })
                    finally:
                        ctx.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()
