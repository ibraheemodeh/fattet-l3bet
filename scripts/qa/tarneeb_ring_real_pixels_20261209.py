"""Pixel-level investigation of user's reported Tarneeb ring not draining until 20s.

This does not change game code; runs the exact production bundle in Chromium,
including inside a sandboxed iframe similar to ChatGPT visualization.
"""
import http.server
import io
import pathlib
import socketserver
import threading
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
DIST=ROOT/'dist'
HTML=DIST/'Fattet-L3bet.html'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def diff_pixels(a,b):
    assert a.size==b.size,(a.size,b.size)
    diff=ImageChops.difference(a.convert('RGB'),b.convert('RGB'))
    return sum(1 for p in diff.getdata() if max(p)>22)

def main():
    assert HTML.exists(),'Build web first'
    source=HTML.read_text(encoding='utf-8')
    token='<script type="module">'
    assert token in source
    code="""window.__ringPixels={
      start:()=>createGame('tarneeb',{randomDealer:false}),
      state:()=>{
        const arc=document.querySelector('[data-turn-timer-seat] .approved-turn-arc');
        const svg=document.querySelector('[data-turn-timer-seat]');
        const a=arc?.getAnimations()?.[0],style=arc?getComputedStyle(arc):null;
        return {t:document.querySelector('[data-turn-seconds-seat]')?.textContent,
          svg:!!svg,svgBox:svg?.getBoundingClientRect().toJSON(),
          arcBox:arc?.getBoundingClientRect().toJSON(),
          visible:style?.visibility,display:style?.display,
          opacity:style?.opacity,stroke:style?.stroke,strokeWidth:style?.strokeWidth,
          dashOffset:style?.strokeDashoffset,dashArray:style?.strokeDasharray,
          animationName:style?.animationName,animationDuration:style?.animationDuration,
          animationState:a?.playState,animationTime:a?.currentTime,
          clockLeft:approvedClockRemaining(),turn:active?.state?.turn};
      },
      setAnimationTime:(ms)=>{
        const arc=document.querySelector('[data-turn-timer-seat] .approved-turn-arc');
        const animation=arc.getAnimations()[0];
        animation.pause();animation.currentTime=ms;
      },
      disableTicks:()=>{clearTimeout(turnTicker);turnTicker=null;}
    };"""
    fixture=DIST/'_qa_tarneeb_ring_pixels_20261209.html'
    wrapper=DIST/'_qa_tarneeb_ring_pixels_iframe_20261209.html'
    fixture.write_text(source.replace(token,token+code,1),encoding='utf-8')
    wrapper.write_text("""<!doctype html><html><body style="margin:0">
      <iframe sandbox="allow-scripts allow-same-origin" src="/_qa_tarneeb_ring_pixels_20261209.html"
      style="width:100vw;height:100vh;border:0"></iframe></body></html>""",encoding='utf-8')
    class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
    server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(DIST),**kw))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_address[1]}'
    try:
      with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        try:
          for embedded in (False,True):
            for width,height in [(390,844),(1366,900)]:
              ctx=browser.new_context(viewport={'width':width,'height':height},locale='ar')
              pg=ctx.new_page();errs=[]
              pg.on('pageerror',lambda e:errs.append(str(e)))
              pg.goto(base+('/'+wrapper.name if embedded else '/'+fixture.name),wait_until='domcontentloaded')
              frame=pg.frame_locator('iframe') if embedded else pg
              frame.locator('#app').wait_for()
              frame.evaluate('() => window.__ringPixels.start()')
              start=frame.evaluate('() => window.__ringPixels.state()')
              assert start['animationName']=='tarneeb-name-glow-full-30s',(embedded,width,start)
              assert start['svgBox']['width']>25,(embedded,width,start)
              frame.evaluate('() => window.__ringPixels.disableTicks()')
              shots=[]
              for ms in [0,1000,5000,10000,20000,30000]:
                frame.evaluate('(ms)=>window.__ringPixels.setAnimationTime(ms)',ms)
                image=Image.open(io.BytesIO(frame.locator('[data-turn-timer-seat="0"]').screenshot())).convert('RGB')
                state=frame.evaluate('() => window.__ringPixels.state()')
                shots.append((ms,image,state))
              baseim=shots[0][1]
              metrics={str(ms):{'diffPixels':diff_pixels(baseim,im),
                                 'cssOffset':st['dashOffset'],
                                 'animationName':st['animationName']}
                       for ms,im,st in shots}
              print('PIXEL_DIAGNOSTIC iframe=',embedded,'width=',width,metrics,flush=True)
              if not embedded and width==390:
                probes={}
                for shift in [0,-50,-100,-150,-200,50,100,150,200]:
                  frame.evaluate('(v)=>{document.querySelector(".approved-turn-arc").style.strokeDashoffset=String(v)}',shift)
                  frame.evaluate('(ms)=>window.__ringPixels.setAnimationTime(ms)',0)
                  basepic=Image.open(io.BytesIO(frame.locator('[data-turn-timer-seat="0"]').screenshot())).convert('RGB')
                  frame.evaluate('(ms)=>window.__ringPixels.setAnimationTime(ms)',5000)
                  nextpic=Image.open(io.BytesIO(frame.locator('[data-turn-timer-seat="0"]').screenshot())).convert('RGB')
                  probes[shift]=diff_pixels(basepic,nextpic)
                print('DASH_ORIGIN_PROBES',probes,flush=True)
                paths={
                  'top':'M 50 2 H 80 A 18 18 0 0 1 80 38 H 20 A 18 18 0 0 1 20 2 H 50 Z',
                  'bottom':'M 50 38 H 20 A 18 18 0 0 1 20 2 H 80 A 18 18 0 0 1 80 38 H 50 Z',
                  'right':'M 98 20 A 18 18 0 0 1 80 38 H 20 A 18 18 0 0 1 20 2 H 80 A 18 18 0 0 1 98 20 Z',
                  'left':'M 2 20 A 18 18 0 0 1 20 2 H 80 A 18 18 0 0 1 80 38 H 20 A 18 18 0 0 1 2 20 Z'
                }
                path_probes={}
                for spot,d in paths.items():
                  frame.evaluate("""(d)=>{
                    const arc=document.querySelector('.approved-turn-arc');
                    const p=document.createElementNS('http://www.w3.org/2000/svg','path');
                    p.setAttribute('d',d);p.setAttribute('class','approved-turn-arc');
                    p.setAttribute('style',arc.getAttribute('style'));
                    p.style.strokeDashoffset='0';arc.replaceWith(p);
                    window.__arcPathAnimation=p.getAnimations()[0];
                    window.__arcPathAnimation.pause();
                  }""",d)
                  frame.evaluate('(ms)=>window.__arcPathAnimation.currentTime=ms',0)
                  pic0=Image.open(io.BytesIO(frame.locator('[data-turn-timer-seat="0"]').screenshot())).convert('RGB')
                  frame.evaluate('(ms)=>window.__arcPathAnimation.currentTime=ms',5000)
                  pic5=Image.open(io.BytesIO(frame.locator('[data-turn-timer-seat="0"]').screenshot())).convert('RGB')
                  path_probes[spot]=diff_pixels(pic0,pic5)
                print('PATH_START_PROBES',path_probes,flush=True)


              assert metrics['1000']['diffPixels']>0,(embedded,width,'no visual loss during FIRST second',metrics)
              assert metrics['5000']['diffPixels']>15,(embedded,width,'no visual loss during first five seconds',metrics)
              assert metrics['10000']['diffPixels']>metrics['5000']['diffPixels'],(embedded,width,'visual progression stalled',metrics)
              assert not errs,(embedded,width,errs)
              ctx.close()
        finally:browser.close()
    finally:
      server.shutdown();server.server_close()
      fixture.unlink(missing_ok=True);wrapper.unlink(missing_ok=True)
if __name__=='__main__':main()
