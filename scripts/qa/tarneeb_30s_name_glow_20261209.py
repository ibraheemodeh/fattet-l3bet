"""Real Chromium regression for the owner's Tarneeb-only 30-second name glow."""
import http.server
import pathlib
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / 'dist' / 'Fattet-L3bet.html'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    assert HTML.exists(), 'Run npm run build:web first'
    source = HTML.read_text(encoding='utf-8')
    marker = '<script type="module">'
    assert marker in source
    shim = """window.__tarneebRingQA={
      start:()=>createGame('tarneeb',{randomDealer:false}),
      state:()=>({
        phase:active.state.phase,turn:active.state.turn,
        auctionLength:active.state.auction.length,
        left:approvedClockRemaining(),
        seat:document.querySelector('[data-turn-timer-seat]')?.getAttribute('data-turn-timer-seat'),
        label:document.querySelector('[data-turn-seconds-seat]')?.textContent,
        offset:Number(document.querySelector('.approved-turn-arc')?.style.strokeDashoffset),
        animation:getComputedStyle(document.querySelector('.approved-turn-arc')).animationName
      })
    };"""
    temp = HTML.with_name('_qa_tarneeb_30s_ring_20261209.html')
    temp.write_text(source.replace(marker,marker + shim,1),encoding='utf-8')
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/{temp.name}'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            try:
                for width,height in [(320,700),(390,844),(1366,900)]:
                    ctx=browser.new_context(viewport={'width':width,'height':height},locale='ar')
                    page=ctx.new_page()
                    errors=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    page.clock.install()
                    page.goto(url,wait_until='domcontentloaded',timeout=30000)
                    page.evaluate('() => window.__tarneebRingQA.start()')
                    start=page.evaluate('() => window.__tarneebRingQA.state()')
                    assert start['seat']=='0' and start['label']=='30',(width,'initial ring',start)
                    assert start['animation']=='none',(width,'legacy ring keyframe still active',start)
                    assert start['offset']<=1,(width,'initial perimeter already consumed',start)
                    for elapsed,step,expected,min_off,max_off in [
                        (10000,10000,20,32,35),
                        (20000,10000,10,65,69),
                        (29000,9000,1,95,99)
                    ]:
                        page.clock.run_for(step)
                        now=page.evaluate('() => window.__tarneebRingQA.state()')
                        assert now['turn']==0 and now['auctionLength']==0,(width,elapsed,'early move',now)
                        assert min_off<=now['offset']<=max_off,(width,elapsed,'ring visual not synchronized',now)
                        assert int(now['label']) in [expected,expected-1],(width,elapsed,'label drift',now)
                    page.clock.run_for(1200)
                    end=page.evaluate('() => window.__tarneebRingQA.state()')
                    assert end['auctionLength']==1 and end['turn']!=0,(width,'30 seconds did not advance',end)
                    assert end['offset']<7 and int(end['label'])>=28,(width,'next turn ring did not reset',end)
                    assert not errors,(width,errors)
                    print('PASS Tarneeb 30-second ring',width,'0s/10s/20s/29s/30s')
                    ctx.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        temp.unlink(missing_ok=True)

if __name__=='__main__':
    main()
