"""M1 Chess clock/action visual/accessibility regression in real Chromium and Edge.
Runs against independently built standalone local HTML, not published Pages.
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
OUT=ROOT/'qa-evidence'/'chess-clock-mobile'
SIZES=[(320,740),(390,844),(560,850),(1366,900)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def main():
 assert HTML.is_file(),'Build standalone offline web HTML first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *args,**kw:Quiet(*args,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 OUT.mkdir(parents=True,exist_ok=True)
 report=[]
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else p.chromium.launch(headless=True)
   try:
    context=browser.new_context(viewport={'width':390,'height':844},locale='ar',reduced_motion='reduce')
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded')
    page.locator('[data-page="library"]').first.click()
    page.locator('[data-launch="chess"]').first.click()
    assert page.locator('body').get_attribute('data-active-game')=='chess'
    for width,height in SIZES:
     page.set_viewport_size({'width':width,'height':height})
     val=page.evaluate("""()=>{
       const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
       const clocks=[...document.querySelectorAll('.chess-clocks>span')];
       const actions=[...document.querySelectorAll('.chess-actions>button')];
       const panel=document.querySelector('.chess-info');
       const board=document.querySelector('.chess-board');
       const squares=[...board.querySelectorAll('[data-square]')];
       const squareRects=squares.map(rect);
       const pieces=[...board.querySelectorAll('.square>span')];
       const pieceOverflow=pieces.filter(el=>{
         const r=el.getBoundingClientRect(),c=el.parentElement.getBoundingClientRect();
         return r.width>c.width+2||r.x<c.x-2||r.right>c.right+2;
       }).length;
       return {clocks:clocks.map(rect),actions:actions.map(rect),panel:rect(panel),
        board:rect(board),
        squareMinLeft:Math.min(...squareRects.map(x=>x.x)),
        squareMaxRight:Math.max(...squareRects.map(x=>x.right)),
        squareMinWidth:Math.min(...squareRects.map(x=>x.w)),
        pieceOverflow,
        active:clocks.map(e=>e.classList.contains('active-clock')),
        labels:clocks.map(e=>e.getAttribute('aria-label')),
        colors:clocks.map(e=>getComputedStyle(e).backgroundColor),
        timerRole:document.querySelector('.chess-clocks').getAttribute('role'),
        boardCells:document.querySelectorAll('.chess-board [data-square]').length,
        scrollWidth:document.documentElement.scrollWidth,inner:innerWidth};
     }""")
     assert len(val['clocks'])==2 and val['timerRole']=='timer',(width,val)
     assert val['labels']==['الوقت المتبقي للأبيض','الوقت المتبقي للأسود'],(width,val)
     assert val['active']==[True,False],(width,'incorrect highlighted player',val)
     assert val['colors'][0]!=val['colors'][1],(width,'active running clock indistinguishable',val)
     assert val['boardCells']==64,(width,'board not rendered')
     assert val['squareMinWidth']>=20,(width,'tiny file squares',val)
     assert val['squareMinLeft']>=val['board']['x']+3,(width,'first chess file clipped',val)
     assert val['squareMaxRight']<=val['board']['right']-3,(width,'last chess file clipped by board',val)
     assert val['pieceOverflow']==0,(width,'pieces spill beyond cell boundaries',val)
     assert len(val['actions'])==2,(width,'chess action buttons missing')
     assert val['scrollWidth']<=width+2,(width,'horizontal overflow',val)
     for c in val['clocks']:
      assert c['w']>55 and c['h']>=38,(width,'tiny unreadable clock',val)
     assert abs(val['clocks'][0]['y']-val['clocks'][1]['y'])<3,(width,'clocks not aligned',val)
     assert val['clocks'][0]['bottom']<val['actions'][0]['y'],(width,'timer overlaps action buttons',val)
     for action in val['actions']:
      assert action['h']>=44 and action['w']>=85,(width,'small chess touch target',val)
     assert abs(val['actions'][0]['y']-val['actions'][1]['y'])<3,(width,'actions not aligned',val)
     if width<=560:
      assert val['clocks'][0]['x']>=-2 and val['clocks'][1]['x']>=-2,(width,'clock outside mobile view',val)
     if width in (320,390,1366):
      page.evaluate("""()=>{document.activeElement?.blur?.();window.scrollTo(0,0);
        document.documentElement.scrollTop=0;document.body.scrollTop=0;}""")
      page.wait_for_timeout(120)
      page.screenshot(path=str(OUT/f'chess-{BROWSER}-{width}.png'),full_page=True,animations='disabled')
     report.append({'width':width,'clockWidths':[round(x['w']) for x in val['clocks']],
                    'touchButtonHeights':[round(x['h']) for x in val['actions']],
                    'minSquareWidth':round(val['squareMinWidth'],1),
                    'maxSquareRight':round(val['squareMaxRight'],1),
                    'active':val['active'],'PASS':True})
    page.set_viewport_size({'width':390,'height':844})
    page.locator('[data-action="chess-resign"]').first.click()
    assert page.locator('#dialog').evaluate('(e)=>e.open')==True,'resignation confirmation not opened'
    page.keyboard.press('Escape')
    assert page.locator('#dialog').evaluate('(e)=>e.open')==False,'Escape did not close Chess confirmation'
    assert page.locator('.chess-clocks .active-clock').count()==1,'active clock lost after cancelling'
    assert not errors,errors
    context.close()
   finally:
    browser.close()
 finally:
  server.shutdown();server.server_close()
 assert len(report)==4,report
 print(json.dumps(report,ensure_ascii=False))
 print('PASS 64 unclipped Chess squares + timer/action UX at 320/390/560/1366, Escape modal, browser:',BROWSER)

if __name__=='__main__':main()
