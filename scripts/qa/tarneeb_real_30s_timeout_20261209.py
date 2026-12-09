"""Real Chromium 30-second Tarneeb countdown: verify legal action and next seat."""
import http.server, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    assert HTML.exists(), 'Run npm run build:web first'
    source=HTML.read_text(encoding='utf-8')
    marker='<script type="module">'
    assert marker in source, 'Standalone game script missing'
    shim="""window.__tarneebClockQA={
      start:()=>{createGame('tarneeb',{randomDealer:false});return active.state.turn;},
      state:()=>({phase:active?.state?.phase,turn:active?.state?.turn,
        auctionLength:active?.state?.auction?.length||0,
        clockLeft:approvedClockRemaining(),step:active?.turnClockStep||0})
    };"""
    fixture=HTML.with_name('_qa_tarneeb_30s_20261209.html')
    fixture.write_text(source.replace(marker,marker+shim,1),encoding='utf-8')
    class Server(socketserver.ThreadingTCPServer): allow_reuse_address=True
    server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/{fixture.name}'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            try:
                for width,height in [(390,844),(1366,900)]:
                    ctx=browser.new_context(viewport={'width':width,'height':height},locale='ar')
                    page=ctx.new_page()
                    errors=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    page.clock.install()
                    page.goto(url,wait_until='domcontentloaded')
                    page.evaluate("() => window.__tarneebClockQA.start()")
                    before=page.evaluate("() => window.__tarneebClockQA.state()")
                    assert before['turn']==0 and before['phase']=='bid' and before['auctionLength']==0,before
                    initial=page.locator('[data-turn-seconds-seat="0"]')
                    assert initial.count()==1 and initial.inner_text()=='30',(width,'initial timer')
                    page.clock.run_for(29000)
                    pre=page.evaluate("() => window.__tarneebClockQA.state()")
                    assert pre['turn']==0 and pre['auctionLength']==0,(width,'premature move',pre)
                    assert page.locator('[data-turn-seconds-seat="0"]').count()==1,(width,'missing countdown')
                    page.clock.run_for(1100)
                    post=page.evaluate("() => window.__tarneebClockQA.state()")
                    assert post['auctionLength']==1 and post['turn']!=0,(width,'no legal turn after 30s',post)
                    assert post['clockLeft']>=27500,(width,'new turn must start a fresh 30s',post)
                    assert not errors,(width,errors)
                    print('PASS Tarneeb real 30s timeout',width,post)
                    ctx.close()
            finally: browser.close()
    finally:
        server.shutdown();server.server_close()
        fixture.unlink(missing_ok=True)

if __name__=='__main__':main()
