"""Chromium audit and screenshot evidence for Tarneeb photo-reference themes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import http.server, socketserver, threading

ROOT=Path(__file__).resolve().parents[2]
DIST=ROOT/'dist'
HTML=DIST/'Fattet-L3bet.html'
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def main():
 source=HTML.read_text(encoding='utf-8')
 needle='const $=s=>document.querySelector(s)'
 assert source.count(needle)==1
 probe=r"""
window.__photoDetailed={
 start:()=>createGame('tarneeb',{randomDealer:false}),
 setTheme:(theme)=>{data.profile.roomTheme=theme;render();},
 sample:()=>{
  const rect=(s)=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10)};
  return {
   theme:document.body.dataset.roomTheme,
   clock:active.turnClock.durationMs,
   remaining:approvedClockRemaining(),
   bidCount:active.state.auction.length,
   handCounts:active.state.hands.map(h=>h.length),
   backCount:document.querySelectorAll('.felt-table .mobile-fan-card').length,
   sidebar:getComputedStyle(document.querySelector('.sidebar')).display,
   bodyBg:getComputedStyle(document.body).backgroundImage,
   feltBg:getComputedStyle(document.querySelector('.felt-table')).backgroundImage,
   felt:rect('.felt-table'),
   hand:rect('.play-surface>div>.hand'),
   cards:rect('.play-surface>div>.hand>.playing-card'),
   seats:[0,1,2,3].map(i=>rect('.felt-table>.player-'+i)),
   score:rect('[data-approved-six-scoreboard]'),
   last:rect('.trix-empty-last-trick')||rect('.last-trick-panel'),
   ring:document.querySelectorAll('[data-turn-timer-seat]').length
  }
 }
};
"""
 fixture=DIST/'_qa_reference_theme34.html'
 fixture.write_text(source.replace(needle,probe+'\n'+needle,1),encoding='utf-8')
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(DIST),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_address[1]}'
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(headless=True)
   try:
    for width,height in [(390,844),(1366,900),(1680,940)]:
     ctx=browser.new_context(viewport={'width':width,'height':height},locale='ar')
     page=ctx.new_page()
     errors=[]
     page.on('pageerror',lambda err:errors.append(str(err)))
     page.goto(base+'/'+fixture.name,wait_until='domcontentloaded')
     page.evaluate('() => window.__photoDetailed.start()')
     collected={}
     for theme in ['1','2','3','4']:
      page.evaluate('(t)=>window.__photoDetailed.setTheme(t)',theme)
      s=page.evaluate('() => window.__photoDetailed.sample()')
      assert s['theme']==theme,s
      assert s['clock']==30000 and s['remaining']>27000,s
      assert s['handCounts']==[13]*4 and s['backCount']==39,s
      assert s['ring']==1 and s['bidCount']==0,s
      collected[theme]=s
      if theme in ['3','4']:
       page.screenshot(path=str(DIST/f'_fidelity_theme{theme}_{width}.png'),full_page=True)
       assert s['sidebar']=='none',s
       assert s['felt'][2]>width*.79,('table too small',width,s['felt'])
       assert s['hand'][1]>s['felt'][1] and s['hand'][1]<s['felt'][1]+s['felt'][3],('hand outside felt',width,s)
       assert s['score'] and s['last'],('score / last trick missing',s)
     for name in ['felt','hand','cards']:
      a,b=collected['3'][name],collected['4'][name]
      assert all(abs(x-y)<1.5 for x,y in zip(a,b)),('new themes mismatch',name,a,b)
     assert collected['3']['feltBg']!=collected['4']['feltBg'],('two colors identical',collected)
     assert not errors,errors
     print('PASS detailed reference UI',width,'green=',collected['3']['felt'],'blue=',collected['4']['felt'],'hand=',collected['3']['hand'],flush=True)
     ctx.close()
   finally:browser.close()
 finally:
  server.shutdown();server.server_close();fixture.unlink(missing_ok=True)

if __name__=='__main__':main()
