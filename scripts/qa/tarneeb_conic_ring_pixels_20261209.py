"""Tarneeb: actual visible conic name border drains from 30, not 20 seconds.

Screenshots of NAME border (not CSS values), mobile/desktop and iframe.
"""
import http.server, io, pathlib, socketserver, threading
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
DIST=ROOT/'dist';HTML=DIST/'Fattet-L3bet.html'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def pixel_delta(x,y):
 a=Image.open(io.BytesIO(x)).convert('RGB')
 b=Image.open(io.BytesIO(y)).convert('RGB')
 assert a.size==b.size,(a.size,b.size)
 return sum(1 for p in ImageChops.difference(a,b).getdata() if max(p)>22)

def main():
 src=HTML.read_text(encoding='utf-8');marker='<script type="module">'
 assert marker in src
 shim="""window.__glowQA={
   start:()=>createGame('tarneeb',{randomDealer:false}),
   inspect:()=>{
    const n=document.querySelector('b.approved-timed-name');
    const a=n?.getAnimations({subtree:true}).find(x=>x.animationName==='tarneeb-name-conic-30s');
    const css=n?getComputedStyle(n,'::after'):null;
    return {name:css?.animationName,progress:css?.getPropertyValue('--tarneeb-arc-progress'),
     animationCount:n?.getAnimations({subtree:true}).length,
     duration:a?.effect?.getTiming().duration,ms:a?.currentTime,
     text:document.querySelector('[data-turn-seconds-seat="0"]')?.textContent,
     turn:active.state.turn,auction:active.state.auction.length};
   },
   pauseAndSet:(ms)=>{
    const n=document.querySelector('b.approved-timed-name');
    const a=n.getAnimations({subtree:true}).find(x=>x.animationName==='tarneeb-name-conic-30s');
    if(!a)throw Error('30s conic animation missing');
    a.pause();a.currentTime=ms;
    clearTimeout(turnTicker);turnTicker=null;
   }
  };"""
 fixture=DIST/'_qa_tarneeb_conic_20261209.html'
 wrapper=DIST/'_qa_tarneeb_conic_iframe_20261209.html'
 fixture.write_text(src.replace(marker,marker+shim,1),encoding='utf-8')
 wrapper.write_text('<!doctype html><html><body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin" src="/'+fixture.name+'" style="width:100vw;height:100vh;border:0"></iframe></body></html>',encoding='utf-8')
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(DIST),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 root=f'http://127.0.0.1:{server.server_address[1]}'
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(headless=True)
   try:
    for iframe in (False,True):
     for width,height in [(390,844),(1366,900)]:
      context=browser.new_context(viewport={'width':width,'height':height},locale='ar')
      pg=context.new_page();errs=[]
      pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.goto(root+'/'+(wrapper.name if iframe else fixture.name),wait_until='domcontentloaded')
      frame=pg.frames[1] if iframe else pg
      frame.locator('#app').wait_for()
      frame.evaluate('() => window.__glowQA.start()')
      start=frame.evaluate('() => window.__glowQA.inspect()')
      assert start['name']=='tarneeb-name-conic-30s',(iframe,width,start)
      assert start['text']=='30' and start['turn']==0 and start['auction']==0,(iframe,width,start)
      assert 29500<=start['duration']<=30000,(iframe,width,start)
      samples={}
      for ms in [0,1000,5000,10000,20000,30000]:
       frame.evaluate('(ms)=>window.__glowQA.pauseAndSet(ms)',ms)
       shot=frame.locator('b.approved-timed-name').screenshot()
       state=frame.evaluate('() => window.__glowQA.inspect()')
       samples[ms]=(shot,state)
      first=samples[0][0]
      d={ms:pixel_delta(first,v[0]) for ms,v in samples.items()}
      progress={ms:v[1]['progress'] for ms,v in samples.items()}
      print('CONIC_PIXELS','iframe',iframe,'width',width,'diffs',d,'progress',progress,flush=True)
      assert d[1000]>=3,(iframe,width,'ring did not change during FIRST second',d)
      assert d[5000]>d[1000],(iframe,width,'no visible progress in first 5s',d)
      assert d[10000]>d[5000],(iframe,width,'ring stuck before 20s',d)
      assert d[20000]>d[10000],(iframe,width,'ring stuck at 20s',d)
      assert d[30000]>d[20000],(iframe,width,'ring never finishes',d)
      assert not errs,(iframe,width,errs)
      print('PASS TARNEEB ONE VISIBLE RING: seconds 30→29→25→20→10→0',iframe,width,flush=True)
      context.close()
   finally:browser.close()
 finally:
  server.shutdown();server.server_close()
  fixture.unlink(missing_ok=True);wrapper.unlink(missing_ok=True)
if __name__=='__main__':main()
