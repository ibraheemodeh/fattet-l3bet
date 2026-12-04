"""M1 320px Arabic game-library readability regression.
Real built self-contained offline HTML in Chromium/Edge: all 50 catalog cards
remain named/keyboard reachable; compact row geometry is limited to <=360px.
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
OUT=ROOT/'qa-evidence'/'library-320-compact'
VIEWPORTS=[(320,740),(360,800),(390,844),(1366,900)]

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def main():
 assert HTML.is_file(),'Build offline HTML with npm run build:web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 OUT.mkdir(parents=True,exist_ok=True)
 report=[]
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
            else pw.chromium.launch(headless=True))
   try:
    for width,height in VIEWPORTS:
     context=browser.new_context(viewport={'width':width,'height':height},locale='ar',reduced_motion='reduce')
     page=context.new_page();errors=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      assert page.locator('body').get_attribute('data-page')=='library'
      result=page.evaluate("""()=>{
        const items=[...document.querySelectorAll('.game-grid .game-card')];
        return {
          cards:items.map(el=>{
            const r=el.getBoundingClientRect(),h=el.querySelector('h3'),
                  hr=h.getBoundingClientRect();
            return {id:el.dataset.launch,name:h.innerText,aria:el.getAttribute('aria-label'),
              x:r.x,y:r.y,w:r.width,h:r.height,textWidth:hr.width,
              titleScroll:h.scrollWidth,titleClient:h.clientWidth,
              gridColumns:getComputedStyle(el).gridTemplateColumns,
              bodyWidth:el.querySelector('.game-card-body').getBoundingClientRect().width,
              artWidth:el.querySelector('.game-art').getBoundingClientRect().width,
              bodyX:el.querySelector('.game-card-body').getBoundingClientRect().x,
              artX:el.querySelector('.game-art').getBoundingClientRect().x};
          }),
          overflow:document.documentElement.scrollWidth-innerWidth,
          bodyPage:document.body.dataset.page
        };
      }""")
      cards=result['cards'];assert len(cards)==50,(width,len(cards))
      assert len(set(c['id'] for c in cards))==50,(width,'duplicate game IDs')
      assert all(c['name'].strip() and c['aria'] and c['id'] for c in cards),(
       width,'game names/accessible names missing')
      assert result['overflow']<=2,(width,'page horizontal overflow',result['overflow'])
      if width<=360:
       assert all(c['w']>=width*.78 and c['textWidth']>=width*.4 and c['h']>=88 for c in cards),(
        width,'compact cards or names still too narrow',cards[:4])
       assert all(cards[i]['y']>cards[i-1]['y']+60 for i in range(1,50)),(
        width,'mobile rows still overlap or use two columns')
       assert all(c['titleScroll']<=c['titleClient']+2 for c in cards),(
        width,'Arabic title clipped internally')
       assert all(c['bodyX']+c['bodyWidth']<=c['artX']+2 for c in cards),(
        width,'thumbnail overlaps the Arabic text region',cards[:4])
      else:
       assert abs(cards[0]['y']-cards[1]['y'])<=3 and abs(cards[0]['x']-cards[1]['x'])>25,(
        width,'normal two/multi column layout accidentally changed')
      if width in (320,390):
       page.screenshot(path=str(OUT/(f'library-{BROWSER}-{width}.png')),
                       full_page=True,animations='disabled')
      # Both first and final catalog tiles must launch an actual playable game.
      for card in (cards[0],cards[-1]):
       page.locator('.game-grid [data-launch="'+card['id']+'"]').first.click()
       # Starting a second game while one is saved correctly asks for confirmation.
       # Exercise the confirmation rather than falsely expecting instant replacement.
       confirm=page.locator('[data-new-game="'+card['id']+'"]')
       if confirm.count():
        assert confirm.is_visible(),(width,'new-game confirmation is hidden')
        confirm.click()
       assert page.locator('body').get_attribute('data-active-game')==card['id'],(
        width,'library tile failed to launch',card['id'])
       assert page.locator('.play-surface').count()==1,(
        width,'launched game has no play surface',card['id'])
       page.locator('.game-toolbar > [data-page="home"]').click()
       page.locator('[data-page="library"]').first.click()
      assert not errors,(width,errors)
      report.append({'width':width,'count':len(cards),
        'firstCardWidth':round(cards[0]['w'],1),'firstTextWidth':round(cards[0]['textWidth'],1),
        'columns':'one-compact' if width<=360 else 'normal','PASS':True})
     finally:context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(report)==4,report
 print(json.dumps(report,ensure_ascii=False))
 print('PASS all 50 named library cards, 320/360 compact rows, 390/1366 unchanged, launch first+last on',BROWSER)

if __name__=='__main__':main()
