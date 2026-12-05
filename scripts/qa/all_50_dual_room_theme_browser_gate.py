"""Real Chromium/Edge gate for BOTH room themes in all 50 offline games.

The test toggles theme 1/2 via visible game controls at desktop and mobile
sizes and asserts the same live game ID, key, all cards, scores, records and
active game state after every switch and real browser reload. Chess naturally
advances the active player's real clock; its board and rules remain immutable. Visual
screenshots are evidence, not human design approval.
"""
import json
import os
import pathlib
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / 'dist' / 'Fattet-L3bet.html'
OUT = ROOT / 'qa-evidence' / 'room-themes-50'
KEY = 'fattet-l3bet-v1'
CATALOG = json.loads(subprocess.check_output(
    ['node', '-e',
     'console.log(JSON.stringify(require("./src/catalog.js").map(g=>({id:g.id,name:g.name}))))'],
    cwd=ROOT, text=True))
SIZES = [('desktop', 1366, 900), ('mobile', 390, 844)]

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def persisted(page):
    return page.evaluate("""() => {
      const d=JSON.parse(localStorage.getItem('fattet-l3bet-v1')||'null');
      return {
        id:d?.active?.id, key:d?.active?.key,
        state:JSON.stringify(d?.active?.state),
        records:JSON.stringify(d?.records),
        roomTheme:d?.profile?.roomTheme,
        bodyTheme:document.body.dataset.roomTheme,
        page:document.body.dataset.page,
        overflow:Math.max(0,document.documentElement.scrollWidth-window.innerWidth),
        surfaceVisible:!!document.querySelector('.play-surface')?.getClientRects().length
      };
    }""")

def switch(page, theme):
    btn=page.locator('.game-toolbar .room-theme-button')
    assert btn.count()==1 and btn.is_visible(), 'Theme switch unreachable on this viewport'
    btn.click()
    choice=page.locator('.room-theme-option[data-room-theme="'+theme+'"]')
    assert choice.count()==1 and choice.is_visible(), 'Requested theme option hidden'
    choice.click()
    page.locator('body[data-room-theme="'+theme+'"]').wait_for(state='visible')
    assert page.locator('.game-toolbar .room-theme-button').get_attribute('aria-label').endswith('ثيم '+theme)

def check(after, before, game, theme, view):
    assert after['id']==game and after['key']==before['key'], (
        'Saved match identity changed', game, view, theme, before, after)
    if game=='chess':
        # Chess has a real wall-clock timer. Closing the theme dialog resumes
        # schedule(), which correctly advances the ACTIVE player's clock.
        # Require every NON-CLOCK field (FEN, turn, moves, result, etc.) to be
        # byte-for-byte identical, and validate clock accounting separately.
        former=json.loads(before['state'])
        latter=json.loads(after['state'])
        old_clock=former.pop('clock',None)
        new_clock=latter.pop('clock',None)
        assert latter==former, (
            'Theme changed chess board, moves, turn or outcome', view, theme)
        assert isinstance(old_clock,dict) and isinstance(new_clock,dict), (
            'Chess clock missing',view,theme)
        old_remaining=old_clock.get('remaining')
        new_remaining=new_clock.get('remaining')
        assert isinstance(old_remaining,list) and len(old_remaining)==2
        assert isinstance(new_remaining,list) and len(new_remaining)==2
        turn=former['turn']
        assert turn in (0,1)
        assert new_remaining[1-turn]==old_remaining[1-turn], (
            'Opponent clock changed while it was not their turn',view,theme)
        assert 0<=new_remaining[turn]<=old_remaining[turn], (
            'Active chess clock increased',view,theme)
        old_at=old_clock.get('lastAt')
        new_at=new_clock.get('lastAt')
        assert isinstance(old_at,(int,float)) and isinstance(new_at,(int,float))
        assert new_at>=old_at,('Chess clock moved backward',view,theme)
        assert old_remaining[turn]-new_remaining[turn]<=new_at-old_at+1000, (
            'Theme dialog consumed more chess time than elapsed',view,theme)
    else:
        assert after['state']==before['state'], (
            'Theme changed game rules/state/cards/scores', game, view, theme)
    assert after['records']==before['records'], (
        'Theme changed match history', game, view, theme)
    assert after['roomTheme']==theme and after['bodyTheme']==theme, (
        'Selected theme not persisted/rendered', game, view, theme, after)
    assert after['page']=='game' and after['surfaceVisible'], (
        'Game surface lost after theme switch', game, view, theme)
    assert after['overflow']<=2, (
        'Horizontal viewport overflow', game, view, theme, after['overflow'])

def main():
    assert HTML.is_file(), 'Build offline HTML first'
    assert len(CATALOG)==50 and len({g['id'] for g in CATALOG})==50
    OUT.mkdir(parents=True, exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1', 0),
       lambda *a, **kw: QuietHandler(*a, directory=str(HTML.parent), **kw))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url='http://127.0.0.1:%d/%s' % (server.server_address[1], HTML.name)
    browser_name=os.getenv('QA_BROWSER', 'chromium')
    report={'browser':browser_name,'source':os.getenv('GITHUB_SHA','LOCAL'),
            'tested':0,'screenshots':0,'themeChecks':0,'issues':[]}
    errors=[]
    try:
        with sync_playwright() as p:
            browser=(p.chromium.launch(channel='msedge', headless=True)
                     if browser_name=='edge' else p.chromium.launch(headless=True))
            try:
                context=browser.new_context(viewport={'width':1366,'height':900},
                                            locale='ar', reduced_motion='reduce',
                                            device_scale_factor=1)
                page=context.new_page()
                page.set_default_timeout(16000)
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.clock.install()
                # Visual/theme invariants must not race against delayed AI turns.
                # Freeze timers only in this QA runner, never in production.
                page.clock.pause_at(datetime.now(timezone.utc))
                for i,g in enumerate(CATALOG,1):
                    try:
                        page.goto(url,wait_until='domcontentloaded')
                        page.evaluate('localStorage.clear()')
                        page.reload(wait_until='domcontentloaded')
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="'+g['id']+'"]').first.click()
                        page.locator('body[data-page="game"]').wait_for(state='visible')
                        initial=persisted(page)
                        assert initial['id']==g['id'] and initial['key'], (
                            'Game not started or saved',g['id'],initial)
                        assert initial['state'] and initial['records'], (
                            'Missing native saved state',g['id'])
                        for view,w,h in SIZES:
                            page.set_viewport_size({'width':w,'height':h})
                            page.evaluate('window.scrollTo(0,0)')
                            for theme in ('2','1'):
                                switch(page,theme)
                                current=persisted(page)
                                check(current,initial,g['id'],theme,view)
                                report['themeChecks']+=1
                                file='%02d-%s-%s-theme%s.png'%(i,g['id'],view,theme)
                                page.screenshot(path=str(OUT/file),full_page=True,
                                                animations='disabled')
                                report['screenshots']+=1
                                if theme=='2':
                                    # Native reload must preserve alternate visual theme
                                    # AND all saved cards, scores and records.
                                    page.reload(wait_until='domcontentloaded')
                                    page.locator('body[data-page="game"]').wait_for(state='visible')
                                    reloaded=persisted(page)
                                    check(reloaded,initial,g['id'],'2',view+' reload')
                        assert not errors,('Uncaught browser JavaScript',errors[:5])
                        report['tested']+=1
                        print('THEMES',browser_name,i,'/',len(CATALOG),g['id'],
                              report['themeChecks'],'checks',flush=True)
                    except Exception as exc:
                        report['issues'].append({'game':g['id'],'error':str(exc)})
                        print('THEMES FAIL',browser_name,g['id'],str(exc),flush=True)
                        errors.clear()
                context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        (OUT/('summary-'+browser_name+'.json')).write_text(
            json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Dual-theme QA:',report,flush=True)
    assert not report['issues'], 'Theme QA issues; review summaries/screenshots'
    assert report['tested']==50 and report['themeChecks']==200
    assert report['screenshots']==200
    print('PASS all 50 games, two room themes, mobile + desktop, 200 screenshots, 100 native reloads, unchanged game state',flush=True)

if __name__=='__main__':
    main()
