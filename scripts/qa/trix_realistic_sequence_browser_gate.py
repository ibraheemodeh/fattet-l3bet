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
   # The app saves its in-memory clock on pagehide. Visual-only test fixtures
   # are restored once on the next load to remain independent of this save.
   page.add_init_script("""(() => {
     const mark='qa-sequence-next-reload',fixture=sessionStorage.getItem(mark);
     if(!fixture)return;
     localStorage.setItem('fattet-l3bet-v1',fixture);
     sessionStorage.removeItem(mark);
   })()""")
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
     state.hands=state.hands.map((hand,i)=>hand.slice(0,[10,10,10,9][i]));
     localStorage.setItem(key,JSON.stringify(data));
     sessionStorage.setItem('qa-sequence-next-reload',JSON.stringify(data));
   }""",KEY)
   page.reload(wait_until='domcontentloaded')
   if not page.locator('.trix-sequence-board').count() and page.locator('[data-action="resume"]').count():
    page.locator('[data-action="resume"]').click()
   assert page.locator('.trix-sequence-board').count()==1, 'Trix board not restored'
   assert page.locator('.trix-seq-lane').count()==4
   assert page.locator('.trix-seq-card.is-played').count()==13
   assert page.locator('[data-trix-hand-count-seat]').count()==4
   assert page.locator('[data-fan-seat]').count()==3
   for seat,count in enumerate([10,10,10,9]):
    assert page.locator(f'[data-trix-hand-count-seat="{seat}"]').get_attribute('data-trix-hand-count')==str(count)
   for seat,count in [(1,10),(2,10),(3,9)]:
    assert page.locator(f'[data-fan-seat="{seat}"] .mobile-fan-card').count()==count
   assert page.locator('.trix-seq-card.is-target').count()==0
   assert page.locator('.trix-sequence-heading, .trix-seq-lane-head').count()==0
   assert page.locator('.trix-seq-next-mark').count()==0
   assert page.locator('[data-trix-seq-card="H11"].is-played').count()==1
   assert page.locator('.trix-seq-card.is-played .trix-seq-corner-rear').count()==13
   assert page.locator('.trix-seq-empty').count()==0
   assert page.locator('.trix-seq-empty, .trix-seq-next-mark').count()==0
   assert page.locator('.trix-seq-card.is-played').count()==13
   assert page.locator('.trix-seq-card.is-target, .trix-seq-next-mark, .trix-sequence-heading').count()==0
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
       tableShadow:getComputedStyle(document.querySelector('.felt-table.wide-center')).boxShadow,
       table:{left:table.left,right:table.right,top:table.top,bottom:table.bottom},
       board:{left:board.left,right:board.right,top:board.top,bottom:board.bottom},
       cards};
    }""")
    assert geometry['overflow']<=3, f'Horizontal overflow {width}: {geometry["overflow"]}'
    assert geometry['tableShadow']=='none',f'Shadow on table at {width}: {geometry["tableShadow"]}'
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
    # Opponent backs must be visible on desktop AND phone, with accurate
    # seat-local public hand counts.
    for seat in [1,2,3]:
     display=page.locator(f'[data-fan-seat="{seat}"]').evaluate("(e) => getComputedStyle(e).display")
     assert display!='none',f'Opponent card backs hidden at {width}, seat {seat}'
     first=page.locator(f'[data-fan-seat="{seat}"] .mobile-fan-card').first.bounding_box()
     assert first and first['width']>=25 and first['height']>=42,f'Back card invisible at {width}, seat {seat}'
    for seat in [0,1,2,3]:
     badge=page.locator(f'[data-trix-hand-count-seat="{seat}"]')
     assert badge.is_visible(),f'Seat count hidden at {width}, seat {seat}'
    for card in geometry['cards']:
     assert card['width']>=35 and card['height']>=60, f'Unreadably small paper at {width}'
     assert card['left']>=table['left']-5 and card['right']<=table['right']+5, f'Card off table horizontally: {width}'
     assert card['top']>=table['top']-5 and card['bottom']<=table['bottom']+5, f'Card off table vertically: {width}'
     assert card['transform']!='none', 'Missing stable hand-laid offset'
     assert card['shadow']=='none',f'Shadow on card at {width}: {card["shadow"]}'
    report['pages'].append({'width':width,'height':height,'cards':len(geometry['cards'])})
    if width in (320,390,768,1366):
     page.screenshot(path=str(ARTIFACTS/f'{name}-{width}.png'),full_page=True)
   saved=json.loads(page.evaluate("key => localStorage.getItem(key)",KEY))
   assert saved['active']['state']['board']['H']=={'lo':9,'hi':13}
   page.reload(wait_until='domcontentloaded')
   assert page.locator('.trix-seq-lane').count()==4
   report['state_persists']=True
   # In closed doubling, an incomplete announcement is SECRET. No seat may
   # show the pending card identity until the phase is over.
   page.evaluate("""key => {
     const d=JSON.parse(localStorage.getItem(key));
     const s=d.active.state;
     s.phase='double';s.contract='complex';s.closedDoubling=true;
     s.pendingDoubles={H13:2};s.doubles={};
     localStorage.setItem(key,JSON.stringify(d));
     sessionStorage.setItem('qa-sequence-next-reload',JSON.stringify(d));
   }""",KEY)
   page.reload(wait_until='domcontentloaded')
   assert page.locator('.trix-seat-doubles [data-doubled-card]').count()==0, 'Secret doubles revealed prematurely'
   page.evaluate("""key => {
     const d=JSON.parse(localStorage.getItem(key));
     const s=d.active.state;
     s.phase='play';s.contract='complex';
     s.pendingDoubles={C12:0};
     s.doubles={H13:2,D12:1,S12:3};
     localStorage.setItem(key,JSON.stringify(d));
     sessionStorage.setItem('qa-sequence-next-reload',JSON.stringify(d));
   }""",KEY)
   page.reload(wait_until='domcontentloaded')
   for card,seat in [('H13',2),('D12',1),('S12',3)]:
    target=page.locator(f'.felt-table>.player-{seat} .trix-seat-doubles [data-doubled-card="{card}"]')
    assert target.count()==1, f'Public doubled card {card} missing at player {seat}'
    assert target.is_visible(), f'Public doubled card {card} hidden at player {seat}'
   assert page.locator('[data-doubled-card="C12"]').count()==0, 'Pending choice leaked'
   page.screenshot(path=str(ARTIFACTS/f'{name}-doubles.png'),full_page=True)
   report['doubles_seat_local']=True
   # The separate comparison gallery must be available instantly, without
   # playing through several contracts to reach the Trix sequence.
   gallery=ROOT/'dist'/'trix-layout-showcase.html'
   if gallery.is_file():
    page.goto(url.replace(HTML.name,gallery.name),wait_until='domcontentloaded')
    assert page.locator('.visual-stage').count()==4
    assert page.locator('.trix-seq-lane').count()==12
    assert page.locator('[data-trix-hand-count-seat]').count()==16
    assert page.locator('[data-fan-seat]').count()==12
    assert page.locator('[data-doubled-card]').count()==3
    assert page.locator('.visual-stage h2, .visual-stage p, .visual-header').count()==0
    for gallery_width in (320,390,1366):
     page.set_viewport_size({'width':gallery_width,'height':844})
     overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
     if overflow>3:
      offenders=page.evaluate("""() => [...document.querySelectorAll('body *')].map(e=>{
        const b=e.getBoundingClientRect();
        return {tag:e.tagName,cls:String(e.className).slice(0,90),left:Math.round(b.left),right:Math.round(b.right),width:Math.round(b.width)};
       }).filter(x=>x.right>innerWidth+3||x.left< -3).slice(0,30)""")
      print('GALLERY_OVERFLOW',gallery_width,overflow,offenders,flush=True)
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
