"""M1 Solitaire internal-card clipping at 320px (and responsive regression).
Actual standalone HTML in Chromium+Edge. Tests classic and timed modes, all
seven visible tableau cards, draw controls, and no horizontal overflow.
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
BROWSER=os.getenv('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'solitaire-seven-columns'
SIZES=[(320,740),(390,844),(560,850),(1366,900)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass

def measure(page):
 return page.evaluate("""()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const board=document.querySelector('.solitaire-board'),
        piles=[...document.querySelectorAll('.sol-columns .sol-pile')],
        cards=[...document.querySelectorAll('.sol-columns .sol-pile .playing-card,.sol-columns .sol-pile .card-back')],
        stock=document.querySelector('[data-action="sol-draw"]');
  return {board:rect(board),piles:piles.map(rect),cards:cards.map(rect),
      stock:rect(stock),scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,
      visibleCardCount:cards.length,sevenColumns:piles.length};
 }""")

def valid(game,width,layout,phase):
 assert layout['sevenColumns']==7,(game,width,'seven tableau piles missing',layout)
 assert layout['visibleCardCount']>=28,(game,width,'tableau cards missing',layout)
 assert layout['scrollWidth']<=width+2,(game,width,'body overflow',layout)
 br=layout['board']
 assert br['x']>=-5 and br['right']<=width+5,(game,width,'solitaire board outside viewport',br)
 for col in layout['piles']:
  assert col['x']>=br['x']+2 and col['right']<=br['right']-2,(game,width,phase,'tableau column clipped',col,br)
 for c in layout['cards']:
  assert c['w']>=19,(game,width,'cards too narrow',c)
  assert c['x']>=br['x']+1 and c['right']<=br['right']-2,(game,width,phase,'tableau card clipped',c,br)

def main():
 assert HTML.is_file(),'npm run build:web required'
 OUT.mkdir(parents=True,exist_ok=True)
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_address[1]}/{HTML.name}'
 results=[]
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else p.chromium.launch(headless=True)
   try:
    for mode in ('classic','timed'):
     ctx=browser.new_context(viewport={'width':390,'height':844},locale='ar',reduced_motion='reduce')
     page=ctx.new_page()
     errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="solitaire"]').first.click()
      if mode=='timed':
       page.locator('[data-action="sol-mode"]').first.click()
       page.locator('[data-new-sol-mode="timed"]').first.click()
      assert page.locator('body').get_attribute('data-active-game')=='solitaire'
      for width,height in SIZES:
       page.set_viewport_size({'width':width,'height':height})
       page.evaluate("window.scrollTo(0,0)")
       layout=measure(page)
       valid(mode,width,layout,'starting-layout')
       if width in (320,390):
        page.screenshot(path=str(OUT/f'solitaire-{mode}-{BROWSER}-{width}.png'),full_page=True,animations='disabled')
       results.append({'mode':mode,'width':width,'lastCardRight':round(max(c['right'] for c in layout['cards']),1),
                       'boardRight':round(layout['board']['right'],1),'PASS':True})
      page.set_viewport_size({'width':320,'height':740})
      stock=page.locator('[data-action="sol-draw"]')
      assert stock.is_visible() and stock.is_enabled()
      stock.click()
      after=measure(page);valid(mode,320,after,'after-draw')
      assert page.locator('.sol-waste .playing-card').count()>=1,(mode,'draw did not reveal waste cards')
      assert page.locator('.sol-pile .playing-card[data-sol-type="tableau"]').count()>=7,(mode,'no playable tableau cards')
      page.screenshot(path=str(OUT/f'solitaire-{mode}-{BROWSER}-320-after-draw.png'),full_page=True,animations='disabled')
      assert not errs,(mode,errs)
     finally:ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(results)==8,results
 print(json.dumps(results,ensure_ascii=False))
 print('PASS Solitaire seven tableau columns classic/timed at 320/390/560/1366, post-draw,',BROWSER)

if __name__=='__main__':main()
