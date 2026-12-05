"""Trix Complex: real browser UI QA for the built web app.
Run: npm run build:web && QA_BROWSER=firefox python scripts/qa/trix_real_chromium.py
QA_BROWSER: chromium (default), firefox, webkit or edge (installed Microsoft Edge).
Install the chosen Playwright browser with: python -m playwright install firefox
Requires a browser allowed to load localhost; uses NATIVE localStorage and reload.
PLAYWRIGHT_CHROMIUM optionally selects a custom Chromium binary for QA_BROWSER=chromium.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGE = ROOT / 'dist' / 'Fattet-L3bet.html'
KEY = 'fattet-l3bet-v1'
VIEWPORTS = [(320,740),(375,812),(768,900),(1366,900),(1920,1080)]

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def game_state(page):
    return page.evaluate("""key => {
        const v = JSON.parse(localStorage.getItem(key)||'null');
        return v && v.active && v.active.state;
    }""", KEY)

def main():
    if not PAGE.is_file():
        raise RuntimeError('Build missing: run npm run build:web first')
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(('127.0.0.1', 0),
      lambda *args, **kw: Handler(*args,directory=str(PAGE.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url = f'http://127.0.0.1:{server.server_address[1]}/{PAGE.name}'
    report = {'viewports':[],'steps':0,'human_actions':0,'reloads':0,'js_errors':[], 'native_localStorage': True}
    try:
        with sync_playwright() as p:
            browser_choice = os.environ.get('QA_BROWSER', 'chromium').strip().lower()
            if browser_choice not in ('chromium', 'firefox', 'webkit', 'edge'):
                raise ValueError('QA_BROWSER must be chromium, firefox, webkit or edge')
            report['browser'] = browser_choice
            launch = {'headless': True}
            if browser_choice == 'edge':
                browser = p.chromium.launch(channel='msedge', **launch)
            elif browser_choice == 'chromium':
                chrome = os.environ.get('PLAYWRIGHT_CHROMIUM')
                if chrome:
                    launch['executable_path'] = chrome
                browser = p.chromium.launch(**launch)
            else:
                browser = getattr(p, browser_choice).launch(**launch)
            try:
                page = browser.new_page(viewport={'width':1366,'height':900})
                page.on('pageerror',lambda err:report['js_errors'].append(str(err)))
                page.clock.install()
                page.goto(url,wait_until='domcontentloaded',timeout=12000)
                page.locator('[data-page="library"]').first.click()
                page.locator('[data-launch="trix-complex"]').click()
                assert game_state(page)['variant']=='trix-complex'
                for width,height in VIEWPORTS:
                    page.set_viewport_size({'width':width,'height':height})
                    metrics = page.evaluate("""() => ({
                        overflow: document.documentElement.scrollWidth-innerWidth,
                        game:!!document.querySelector('.game-toolbar')
                    })""")
                    assert metrics['game'],f'Missing game UI at {width}px'
                    assert metrics['overflow']<=2,f'Horizontal overflow at {width}px: {metrics}'
                    report['viewports'].append({'width':width,'height':height,'status':'PASS'})
                page.set_viewport_size({'width':1366,'height':900})
                reloaded = set()
                for step in range(1,7001):
                    report['steps']=step
                    state=game_state(page)
                    assert state, 'Active Trix Complex state vanished from real localStorage'
                    if state['phase']=='over':break
                    phase=state['phase']
                    if phase in ('contract','play','sequence') and phase not in reloaded:
                        before=json.dumps(state,sort_keys=True,ensure_ascii=False)
                        page.reload(wait_until='domcontentloaded')
                        after=json.dumps(game_state(page),sort_keys=True,ensure_ascii=False)
                        assert after==before,f'Reload changed phase {phase}'
                        resume_saved_game(page)
                        reloaded.add(phase)
                        report['reloads']+=1
                        state=game_state(page)
                    if phase=='roundEnd':
                        page.locator('[data-action="next-round"]').first.click()
                        report['human_actions']+=1
                    elif state['turn']==0 and phase=='contract':
                        page.locator(f'[data-contract="{state["remaining"][0]}"]').first.click()
                        report['human_actions']+=1
                    elif state['turn']==0 and phase=='double':
                        page.locator('[data-action="double"]').first.click()
                        report['human_actions']+=1
                    elif state['turn']==0 and phase in ('play','sequence'):
                        legal=page.locator('.hand [data-card]:not([disabled])')
                        if legal.count():legal.first.click()
                        else:
                            assert phase=='sequence','No playable trick card'
                            page.locator('[data-action="pass"]').first.click()
                        report['human_actions']+=1
                    else:page.clock.fast_forward(1500)
                    assert not report['js_errors'],report['js_errors']
                last=game_state(page)
                assert last['phase']=='over','Original browser match stalled'
                assert len(last['history'])==8,'Expected 8 contracts'
                assert sum(last['scores'])==0,'Scoring balance failed'
                assert {'contract','play','sequence'}<=reloaded,'Missing reload coverage'
                report['match']='PASS'
            finally:browser.close()
    finally:
        server.shutdown()
        server.server_close()
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__=='__main__':
    main()
