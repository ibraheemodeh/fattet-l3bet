"""Real-browser screenshot and geometry gate for realistic Game04 Trex piles.

Uses an actual saved Trix Complex game plus a deterministic visual-only public
sequence state; never changes engine rules, player scores or the main branch.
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
ARTIFACTS=ROOT/'qa-evidence'/'trix-realistic'
KEY='fattet-l3bet-v1'
VIEWPORTS=[
 (320,740),(360,800),(375,812),(390,844),(414,896),(560,850),
 (650,850),(651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)
]

class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def main():
 if not HTML.is_file():
  raise RuntimeError('Build standalone HTML first')
 class Server(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=Server(('127.0.0.1',0),
  lambda *args,**kwargs:Handler(*args,directory=str(HTML.parent),**kwargs))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 name=os.environ.get('QA_BROWSER','chromium')
 report={'browser':name,'pages':[],'state_persists':False}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(headless=True,channel='msedge') if name=='edge'
            else pw.chromium.launch(headless=True))
   context=browser.new_context(viewport={'width':390,'height':844},locale='ar')
   page=context.new_page()
   errors=[]
   page.on('pageerror',lambda err:errors.append(str(err)))
   page.goto(url+'?play=trix-complex',wait_until='domcontentloaded',timeout=20000)
   assert page.locator('body').get_attribute('data-active-game')=='trix-complex'
   # The following fixture is solely for the visual acceptance screenshot.
   # Rank bounds are PUBLIC data. We never reveal held opponent cards.
   page.evaluate("""key => {
     const data=JSON.parse(localStorage.getItem(key));
     const state=data.active.state;
     state.phase='sequence';
     state.contract='sequence';
     state.turn=0;
     state.board={
       S:{lo:8,hi:12},
       H:{lo:9,hi:13},
       D:{lo:10,hi:11},
       C:{lo:11,hi:11}
     };
     state.finished=[];
     state.trick=[];
     localStorage.setItem(key,JSON.stringify(data));
   }""",KEY)
   page.reload(wait_until='domcontentloaded')
   if not page.locator('.trix-sequence-board').count() and page.locator('[data-action="resume"]').count():
    page.locator('[data-action="resume"]').click()
   assert page.locator('.trix-sequence-board').count()==1, 'Trix board not restored'
   assert page.locator('.trix-seq-lane').count()==4
   assert page.locator('.trix-seq-card.is-played').count()==13
   assert page.locator('.trix-seq-card.is-target').count()==8
   assert page.locator('[data-trix-seq-card="H14"].is-target').count()==1
   assert page.locator('[data-trix-seq-card="H8"].is-target').count()==1
   assert page.locator('[data-trix-seq-card="H11"].is-played').count()==1
   assert page.locator('.trix-seq-card.is-target .trix-seq-next-mark').count()==8
   assert page.locator('.trix-seq-card.is-played .trix-seq-corner-rear').count()==13
   # Empty placements stay BEHIND real paper, rather than hiding the latest
   # played card. The downwards opening shows its rank at the bottom edge.
   layer=page.evaluate("""() => ({
    played:getComputedStyle(document.querySelector('[data-trix-seq-card="H11"]')).zIndex,
    next:getComputedStyle(document.querySelector('[data-trix-seq-card="H8"]')).zIndex,
    downTop:getComputedStyle(document.querySelector(
     '[data-trix-seq-card="H8"] .trix-seq-card-index')).top,
    downBottom:getComputedStyle(document.querySelector(
     '[data-trix-seq-card="H8"] .trix-seq-card-index')).bottom
   })""")
   assert int(layer['played'])>int(layer['next']),layer
   assert layer['next']=='0',layer
   assert layer['downBottom']=='2px',layer
   assert not errors,errors
   ARTIFACTS.mkdir(parents=True,exist_ok=True)
   for width,height in VIEWPORTS:
    page.set_viewport_size({'width':width,'height':height})
    geometry=page.evaluate("""() => {
      const table=document.querySelector('.felt-table.wide-center').getBoundingClientRect();
      const board=document.querySelector('.trix-sequence-board').getBoundingClientRect();
      const cards=[...document.querySelectorAll('.trix-seq-card')].map(e=>{
       const r=e.getBoundingClientRect();
       const cs=getComputedStyle(e);
       return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,
         width:r.width,height:r.height,shadow:cs.boxShadow,transform:cs.transform};
      });
      return {overflow:document.documentElement.scrollWidth-innerWidth,
       table:{left:table.left,right:table.right,top:table.top,bottom:table.bottom},
       board:{left:board.left,right:board.right,top:board.top,bottom:board.bottom},
       cards};
    }""")
    assert geometry['overflow']<=3, f'Horizontal overflow {width}: {geometry["overflow"]}'
    table=geometry['table']
    board=geometry['board']
    assert board['left']>=table['left']-4 and board['right']<=table['right']+4, f'Board exceeds table width at {width}'
    assert board['top']>=table['top']-4 and board['bottom']<=table['bottom']+4, f'Board exceeds table height at {width}'
    # Actual rank positions must be vertically separated, not collapsed by
    # unsupported CSS arithmetic or overridden by mobile media rules.
    h12=page.locator('[data-trix-seq-card="H12"]').bounding_box()
    h11=page.locator('[data-trix-seq-card="H11"]').bounding_box()
    h10=page.locator('[data-trix-seq-card="H10"]').bounding_box()
    assert h12 and h11 and h10
    assert h12['y']+5 < h11['y'] < h10['y']-5, (
     f'Trix sequence cascade collapsed at {width}: '
     f'{h12["y"]}, {h11["y"]}, {h10["y"]}'
    )
    for card in geometry['cards']:
     assert card['width']>=35 and card['height']>=60, f'Unreadably small paper at {width}'
     assert card['left']>=table['left']-5 and card['right']<=table['right']+5, f'Card off table horizontally: {width}'
     assert card['top']>=table['top']-5 and card['bottom']<=table['bottom']+5, f'Card off table vertically: {width}'
     assert card['transform']!='none', 'Missing stable hand-laid offset'
    report['pages'].append({'width':width,'height':height,'cards':len(geometry['cards'])})
    if width in (320,390,768,1366):
     page.screenshot(path=str(ARTIFACTS/f'{name}-{width}.png'),full_page=True)
   saved=json.loads(page.evaluate("key => localStorage.getItem(key)",KEY))
   assert saved['active']['state']['board']['H']=={'lo':9,'hi':13}
   page.reload(wait_until='domcontentloaded')
   assert page.locator('.trix-seq-lane').count()==4
   report['state_persists']=True
   # The separate comparison gallery must be available instantly, without
   # playing through several contracts to reach the Trix sequence.
   gallery=ROOT/'dist'/'trix-layout-showcase.html'
   if gallery.is_file():
    page.goto(url.replace(HTML.name,gallery.name),wait_until='domcontentloaded')
    assert page.locator('.visual-stage').count()==4
    assert page.locator('.trix-seq-lane').count()==16
    for gallery_width in (320,390,1366):
     page.set_viewport_size({'width':gallery_width,'height':844})
     overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
     assert overflow<=3,f'Gallery overflow at {gallery_width}: {overflow}'
     page.screenshot(path=str(ARTIFACTS/f'{name}-gallery-{gallery_width}.png'),full_page=True)
    report['gallery_screenshots']=3
   assert not errors,errors
   context.close()
   browser.close()
 finally:
  server.shutdown()
 ARTIFACTS.mkdir(parents=True,exist_ok=True)
 (ARTIFACTS/f'{name}-geometry.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__=='__main__':
 main()
