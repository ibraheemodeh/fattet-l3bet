"""M1 real browser regression for compact mobile Saudi/Monopo/Bank property summaries.
One-column safety at 320px, two columns at 390/560px, original wide layout.
No engine changes; verifies game draw/action and no clipped property labels.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'deal-compact-mobile'
SIZES=[(320,740),(390,844),(560,850),(1366,900)]

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass

def main():
 assert HTML.is_file(),'Run npm run build:web before QA'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *args,**kw:Quiet(*args,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 OUT.mkdir(parents=True,exist_ok=True)
 report=[]
 try:
  with sync_playwright() as p:
   browser=(p.chromium.launch(channel='msedge',headless=True)
            if BROWSER=='edge' else p.chromium.launch(headless=True))
   try:
    for game in ('saudi-deal','monopo-deal','bank'):
     context=browser.new_context(viewport={'width':390,'height':844},locale='ar',reduced_motion='reduce')
     page=context.new_page()
     errors=[]
     page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      # Put the human on the opening draw step, without changing any engine code.
      page.add_init_script('Math.random=()=>'+('0' if game=='saudi-deal' else '0.75'))
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="'+game+'"]').first.click()
      assert page.locator('body').get_attribute('data-active-game')==game
      for width,height in SIZES:
       page.set_viewport_size({'width':width,'height':height})
       info=page.evaluate("""()=>{
         const panels=[...document.querySelectorAll('.property-player')];
         const rect=p=>{const r=p.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
         const grids=document.querySelector('.property-tables');
         return {panels:panels.map(rect),columns:getComputedStyle(grids).gridTemplateColumns,
           overall:rect(grids),labels:panels.map(x=>x.innerText),
           scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,
           docHeight:document.documentElement.scrollHeight};
       }""")
       assert len(info['panels'])==4,(game,width,'four players not rendered',info)
       assert all(x['w']>70 and x['h']>30 for x in info['panels']), (game,width,info)
       assert all(label.strip() for label in info['labels']), (game,width,'missing player/bank status')
       assert info['scrollWidth']<=width+2,(game,width,'horizontal page overflow',info)
       a,b,c,d=info['panels']
       if width==320:
        assert b['y']>a['y']+25 and c['y']>b['y']+25,(game,'320px lost single-column safety',info)
       else:
        assert abs(a['y']-b['y'])<3 and abs(c['y']-d['y'])<3 and c['y']>a['y']+30,(
          game,width,'expected compact two-row/two-column summary',info)
       if width==390:
        # At 390px the property summaries should no longer consume four rows.
        assert info['overall']['h']<300,(game,'summary still unnecessarily tall',info)
        page.screenshot(path=str(OUT/(game+'-'+BROWSER+'-compact-mobile.png')),
                        full_page=True,animations='disabled')
       report.append({'game':game,'width':width,'columns':info['columns'],
                      'summaryHeight':round(info['overall']['h'],1),'PASS':True})
      page.set_viewport_size({'width':390,'height':844})
      action=page.locator('[data-game-choice="draw"]')
      assert action.count()==1 and action.is_visible(),(game,'no first draw action')
      action.click()
      phase=page.evaluate("""()=>{
       const a=JSON.parse(localStorage.getItem('fattet-l3bet-v1')||'null');
       return a?.active?.state?.phase;
      }""")
      assert phase=='action',(game,'draw action failed',phase)
      assert page.locator('.more-cards .deal-card').count()>=5,(game,'player hand missing')
      assert not errors,(game,errors)
     finally:
      context.close()
   finally:
    browser.close()
 finally:
  server.shutdown();server.server_close()
 assert len(report)==12,report
 print(json.dumps(report,ensure_ascii=False))
 print('PASS 3 Deal variants compact 2x2 mobile assets; 320px legibility; real draw/hand; no overflow in',BROWSER)

if __name__=='__main__':main()
