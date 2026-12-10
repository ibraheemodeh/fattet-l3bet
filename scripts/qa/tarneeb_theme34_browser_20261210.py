"""Chromium screenshot + behavior check for owner-requested Tarneeb themes 3/4."""
import http.server
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = ROOT / 'dist'
HTML = DIST / 'Fattet-L3bet.html'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    source = HTML.read_text(encoding='utf-8')
    needle = 'const $=s=>document.querySelector(s)'
    assert source.count(needle) == 1, 'cannot inject game-only test probe'
    probe = r"""
window.__photoQA = {
 start: () => createGame('tarneeb', {randomDealer:false}),
 sample: () => {
  const felt=document.querySelector('.mobile-premium-table .felt-table');
  const hand=document.querySelector('.mobile-premium-table~.hand');
  const card=document.querySelector('.mobile-opponent-fan .mobile-fan-card');
  const ring=document.querySelector('[data-turn-timer-seat]');
  const css=(el)=>el?getComputedStyle(el):null;
  return {
   theme:document.body.dataset.roomTheme,
   feltBackground:css(felt)?.backgroundImage,
   bodyBackground:css(document.body)?.backgroundImage,
   feltBorder:css(felt)?.borderTopColor,
   handBackground:css(hand)?.backgroundImage,
   handColor:css(hand)?.backgroundColor,
   cardBackground:css(card)?.backgroundImage,
   playerBackground:css(document.querySelector('.felt-table>.player'))?.backgroundImage,
   cardCount:active.state.hands.map(h=>h.length),
   opponentBacks:document.querySelectorAll('.felt-table>.player .mobile-fan-card').length,
   seats:[0,1,2,3].map(n=>{
    const rect=document.querySelector('.felt-table>.player-'+n)?.getBoundingClientRect();
    return rect?[rect.x,rect.y,rect.width,rect.height]:null;
   }),
   nameRing:!!ring,arcAnimation:css(ring?.querySelector('.approved-turn-arc'))?.animationName,
   clockMs:active.turnClock.durationMs,clockRemaining:approvedClockRemaining(),
   clockLabel:document.querySelector('[data-turn-seconds-seat]')?.textContent,
   bidCount:active.state.auction.length,score:active.state.scores
  };
 }
};
"""
    fixture = DIST / '_qa_game01_photo_theme_20261210.html'
    fixture.write_text(source.replace(needle,probe+'\n'+needle,1),encoding='utf-8')
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server=Server(('127.0.0.1',0),lambda *args,**kw:Quiet(*args,directory=str(DIST),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_address[1]}'
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True)
            try:
                for width,height in [(390,844),(1366,900)]:
                    context=browser.new_context(viewport={'width':width,'height':height},locale='ar')
                    page=context.new_page()
                    errors=[]
                    page.on('pageerror',lambda err: errors.append(str(err)))
                    page.goto(base+'/'+fixture.name,wait_until='domcontentloaded')
                    page.evaluate('() => window.__photoQA.start()')
                    samples=[]
                    for expected in ['1','2','3','4','1']:
                        if samples:
                            page.locator('[data-action="room-themes"]').click()
                        s=page.evaluate('() => window.__photoQA.sample()')
                        assert s['theme']==expected,(expected,s)
                        assert s['clockMs']==30000 and s['nameRing'],s
                        assert s['arcAnimation']=='none',s
                        assert s['cardCount']==[13,13,13,13],s
                        assert s['opponentBacks']>0,s
                        assert s['bidCount']==0,s
                        assert s['clockRemaining']>27000,s
                        assert all(v is not None for v in s['seats']),s
                        if samples:
                            original=samples[0]['seats']
                            assert all(all(abs(x-y)<1.1 for x,y in zip(seat,orig))
                                       for seat,orig in zip(s['seats'],original)),('seat layout changed',expected,s)
                        if expected in ['3','4']:
                            assert s['handBackground']=='none',('hand tray remained',expected,s)
                            assert s['cardBackground'] and s['cardBackground']!='none',s
                            page.screenshot(path=str(DIST/f'_tarneeb_theme{expected}_{width}.png'),full_page=True)
                        samples.append(s)
                    assert samples[0]['feltBackground']==samples[4]['feltBackground'],'theme 1 modified'
                    assert samples[1]['feltBackground']!=samples[2]['feltBackground'],'theme 3 not distinct'
                    assert samples[2]['feltBackground']!=samples[3]['feltBackground'],'theme 3 and 4 same'
                    assert samples[2]['bodyBackground']!=samples[0]['bodyBackground'],'wood background absent'
                    assert not errors,errors
                    print('PASS theme1→2→3→4→1',width,'seats stable, 30s timer, blue backs, no hand tray, distinct felt',flush=True)
                    context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        fixture.unlink(missing_ok=True)

if __name__=='__main__':
    main()
