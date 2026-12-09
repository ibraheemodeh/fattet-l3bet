"""15 responsive breakpoints × 2 room themes × all 50 live games (Chromium/Edge).

Separate from the screenshot-rich 390/1366 native-reload gate:
this exercises every intervening mobile/tablet/desktop breakpoint through the
visible UI and checks that styling cannot corrupt native saved game state.
"""
import json
import os
import pathlib
import threading
from http.server import ThreadingHTTPServer
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright
from all_50_dual_room_theme_browser_gate import (
    ROOT, HTML, CATALOG, OUT, QuietHandler, persisted, switch, check,
)

BREAKPOINTS = (320, 344, 360, 375, 390, 414, 430, 560, 650, 651, 768,
               1024, 1280, 1366, 1920)
SCREENSHOT_WIDTHS = {320, 1920}

def main():
    assert HTML.is_file(), 'Run npm run build:web first'
    assert len(CATALOG)==50 and len({g['id'] for g in CATALOG})==50
    OUT.mkdir(parents=True, exist_ok=True)
    browser_name=os.getenv('QA_BROWSER','chromium')
    assert browser_name in ('chromium','edge')
    result={'source':os.getenv('GITHUB_SHA','LOCAL'),'browser':browser_name,
            'breakpoints':list(BREAKPOINTS),'games':0,
            'themeChecks':0,'screenshots':0,'issues':[]}
    server=ThreadingHTTPServer(('127.0.0.1',0),
        lambda *a, **kw: QuietHandler(*a,directory=str(HTML.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%s/%s'%(server.server_address[1],HTML.name)
    try:
        with sync_playwright() as p:
            browser=(p.chromium.launch(channel='msedge',headless=True)
                     if browser_name=='edge' else p.chromium.launch(headless=True))
            try:
                context=browser.new_context(viewport={'width':1366,'height':900},
                                            locale='ar',reduced_motion='reduce')
                page=context.new_page()
                page.set_default_timeout(18000)
                page.clock.install()
                # Freeze autonomous computer turns during appearance-only QA.
                # A bot turn can otherwise fire between a theme click and the
                # snapshot, falsely reporting a card/score mutation (OONO Plus
                # at the 1920px Edge breakpoint in push run 47501254175).
                # Separate full-match gates test live computer progress.
                page.clock.pause_at(datetime.now(timezone.utc))
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                for index,game in enumerate(CATALOG,1):
                    try:
                        page.goto(url,wait_until='domcontentloaded')
                        page.evaluate('localStorage.clear()')
                        page.reload(wait_until='domcontentloaded')
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="'+game['id']+'"]').first.click()
                        page.locator('body[data-page="game"]').wait_for(state='visible')
                        before=persisted(page)
                        assert before['id']==game['id'] and before['key'], (
                            'Game startup did not create native saved session', game['id'])
                        for width in BREAKPOINTS:
                            height=844 if width<=768 else 900
                            page.set_viewport_size({'width':width,'height':height})
                            page.evaluate('window.scrollTo(0,0)')
                            for theme in ('2','1'):
                                switch(page,theme)
                                after=persisted(page)
                                check(after,before,game['id'],theme,
                                      'breakpoint %spx'%width)
                                assert page.evaluate('window.innerWidth')==width
                                # Ensure no accidentally hidden or 0-size in-game theme button.
                                btn=page.locator('.game-toolbar .room-theme-button')
                                rect=btn.bounding_box()
                                if not rect or rect['width']<28 or rect['height']<28:
                                    # The approved six's 20s clock may repaint the
                                    # entire toolbar just after a theme change.
                                    # Require a real, connected, visible hit target;
                                    # retry the measurement, never skip the check.
                                    page.wait_for_function("""() => {
                                      const b=document.querySelector('.game-toolbar .room-theme-button');
                                      if(!b || !b.isConnected)return false;
                                      const r=b.getBoundingClientRect();
                                      const cs=getComputedStyle(b);
                                      return r.width>=28 && r.height>=28
                                        && cs.display!=='none' && cs.visibility!=='hidden';
                                    }""", timeout=3500)
                                    rect=btn.bounding_box()
                                assert rect and rect['width']>=28 and rect['height']>=28, (
                                    'Theme button click area collapsed',game['id'],width,theme,rect)
                                result['themeChecks']+=1
                                if width in SCREENSHOT_WIDTHS:
                                    shot='%02d-%s-%s-%spx-theme%s.png'%(
                                        index,game['id'],browser_name,width,theme)
                                    page.screenshot(path=str(OUT/shot),
                                                    full_page=True,animations='disabled')
                                    result['screenshots']+=1
                        assert not errors,('Uncaught JavaScript error',errors[:3])
                        result['games']+=1
                        print('BREAKPOINTS',browser_name,index,'/ 50',game['id'],
                              result['themeChecks'],flush=True)
                    except Exception as e:
                        result['issues'].append({'game':game['id'],'error':str(e)})
                        print('BREAKPOINT FAIL',browser_name,game['id'],str(e),
                              flush=True)
                        errors.clear()
                context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        (OUT/('breakpoints-'+browser_name+'.json')).write_text(
            json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Responsive dual-theme results:',json.dumps(result,ensure_ascii=False))
    assert not result['issues'], 'At least one real game has a breakpoint/theme failure'
    assert result['games']==50 and result['themeChecks']==50*len(BREAKPOINTS)*2
    assert result['screenshots']==50*len(SCREENSHOT_WIDTHS)*2
    print('PASS 50 games × 15 widths × 2 themes: 1500 UI checks/browser',flush=True)

if __name__=='__main__':
    main()
