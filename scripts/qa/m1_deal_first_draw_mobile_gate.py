"""Public-capture-motivated mobile UX regression: first Deal draw CTA above the fold.
Tests actual built offline Web in a 390x844 Chromium/Edge viewport. Not Jawaker
full-rules acceptance or a physical-phone human UAT substitute.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
FILE=ROOT/'dist'/'Fattet-L3bet.html'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'deal-first-draw-cta'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run():
    assert FILE.is_file(),'Build the single offline HTML first'
    class Server(socketserver.ThreadingTCPServer): allow_reuse_address=True
    server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(FILE.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/{FILE.name}'
    OUT.mkdir(parents=True,exist_ok=True)
    results=[]
    try:
        with sync_playwright() as pw:
            browser=(pw.chromium.launch(channel='msedge',headless=True)
                     if BROWSER=='edge' else pw.chromium.launch(headless=True))
            try:
                for game in ('saudi-deal','monopo-deal','bank'):
                    ctx=browser.new_context(viewport={'width':390,'height':844},
                                            device_scale_factor=1,locale='ar',reduced_motion='reduce')
                    page=ctx.new_page()
                    errors=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    try:
                        # Deal/Bank dealers are randomized. Force only the
                        # opening player; this is a test fixture, not gameplay.
                        rng='0' if game=='saudi-deal' else '0.75'
                        page.add_init_script('Math.random=()=>'+rng)
                        page.goto(url,wait_until='domcontentloaded')
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="'+game+'"]').first.click()
                        saved=page.evaluate("""()=>{
                          const s=JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state;
                          return {kind:s.kind,variant:s.variant,phase:s.phase,turn:s.turn};
                        }""")
                        assert saved['kind']=='deal' and saved['phase']=='draw' and saved['turn']==0, (game,saved)
                        page.evaluate("window.scrollTo(0,0)")
                        action=page.locator('[data-game-choice="draw"]')
                        assert action.count()==1 and action.is_visible(),(game,'draw CTA missing')
                        box=action.bounding_box()
                        panels=page.locator('.property-tables').bounding_box()
                        assert box and panels and box['y']>=0 and box['y']+box['height']<=844,(
                            game,'first draw action is below the initial phone viewport',box)
                        assert box['y']<panels['y'],(game,'draw action still below property panels',box,panels)
                        page.screenshot(path=str(OUT/f'{game}-{BROWSER}-mobile.png'),
                                        full_page=True,animations='disabled')
                        action.click() # must succeed without forced/scroll-target workaround
                        phase=page.evaluate("""()=>{
                          const s=JSON.parse(localStorage.getItem('fattet-l3bet-v1')).active.state;
                          return s.phase;
                        }""")
                        assert phase=='action',(game,'draw control did not start turn',phase)
                        assert page.locator('[data-game-choice="draw"]').count()==0
                        assert not errors,(game,errors)
                        results.append({'game':game,'topY':round(box['y']),
                                        'viewport':390,'browser':BROWSER,'PASS':True})
                    finally:
                        ctx.close()
            finally:
                browser.close()
    finally:
        server.shutdown();server.server_close()
    assert len(results)==3,results
    print(json.dumps(results,ensure_ascii=False))
    print('PASS 3 Deal variants early first-draw CTA, browser:',BROWSER)

if __name__=='__main__':run()
