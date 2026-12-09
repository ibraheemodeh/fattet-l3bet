"""Verify REAL computed Tarneeb name glow begins at 30 seconds, not 20."""
import http.server
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def main():
    assert HTML.exists(),'Build web before testing'
    src=HTML.read_text(encoding='utf-8')
    marker='<script type="module">'
    assert marker in src
    shim="""window.__tarneebGlowUAT={
      start:()=>createGame('tarneeb',{randomDealer:false}),
      inspect:()=>{const arc=document.querySelector('.approved-turn-arc');
       const a=arc?.getAnimations()?.[0],c=arc?getComputedStyle(arc):null;
       return {name:c?.animationName,duration:a?.effect?.getTiming()?.duration,
        offset:c?.strokeDashoffset,dashArray:c?.strokeDasharray,stroke:c?.stroke,
        label:document.querySelector('[data-turn-seconds-seat="0"]')?.textContent,
        activeAnimationCount:arc?.getAnimations().length||0,
        inline:arc?.getAttribute('style'),turn:active?.state?.turn};
      },
      disableJsTicker:()=>{clearTimeout(turnTicker);turnTicker=null}
    };"""
    temp=HTML.with_name('_qa_tarneeb_css_30s_20261209.html')
    temp.write_text(src.replace(marker,marker+shim,1),encoding='utf-8')
    class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
    server=Server(('127.0.0.1',0),lambda *a,**k:Quiet(*a,directory=str(HTML.parent),**k))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/{temp.name}'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            try:
                for width,height in [(320,700),(390,844),(1366,900)]:
                    context=browser.new_context(viewport={'width':width,'height':height},locale='ar')
                    page=context.new_page();errors=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    page.goto(url,wait_until='domcontentloaded')
                    page.evaluate('() => window.__tarneebGlowUAT.start()')
                    start=page.evaluate('() => window.__tarneebGlowUAT.inspect()')
                    assert start['label']=='30' and start['turn']==0,(width,'initial label/turn',start)
                    assert start['name']=='tarneeb-name-glow-full-30s',(width,'legacy animation wins',start)
                    assert start['activeAnimationCount']==1,(width,'duplicate name ring animations',start)
                    assert 29500<=start['duration']<=30000,(width,'animation length',start)
                    # Stop JS updates to imitate throttled ChatGPT iframe; the
                    # CSS perimeter must animate on its own, from second 30.
                    page.evaluate('() => window.__tarneebGlowUAT.disableJsTicker()')
                    page.evaluate("""async()=>{const arc=document.querySelector('.approved-turn-arc');
                     const a=arc.getAnimations()[0];await a.ready;a.pause();
                     window.__glowAnimation=a;}""")
                    for millis,low,high in [(0,230,236),(1000,224,227),(5000,192,197),
                        (10000,153,158),(20000,76,80),(29000,7,9),(30000,-0.5,1)]:
                        page.evaluate('(ms)=>{window.__glowAnimation.currentTime=ms}',millis)
                        sampled=page.evaluate('() => window.__tarneebGlowUAT.inspect()')
                        value=float(sampled['dashArray'].split(',')[0].strip().replace('px',''))
                        assert low<=value<=high,(width,millis,'VISUAL glow must deplete immediately over 30s',value,sampled)
                    assert not errors,(width,errors)
                    print('PASS full 30s CSS perimeter glow',width,'0ms/1s/5s/10s/20s/29s/30s')
                    context.close()
            finally:browser.close()
    finally:
        server.shutdown();server.server_close()
        temp.unlink(missing_ok=True)
if __name__=='__main__':main()
