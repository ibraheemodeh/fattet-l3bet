"""M1 mobile Ludo board legibility regression, based on live public screenshot.
Checks rendered board rectangles, grid tiles, overflow and 2/3/4-player boards
in actual Chromium and Edge; does not claim official Jawaker parity.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
FILE=ROOT/'dist'/'Fattet-L3bet.html'
BROWSER=os.getenv('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'ludo-mobile-board'
VIEWPORTS=[(320,740),(390,844),(560,850),(1366,900)]

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def run():
 assert FILE.is_file(), 'build HTML before running QA'
 class Server(socketserver.ThreadingTCPServer): allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(FILE.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_address[1]}/{FILE.name}'
 OUT.mkdir(parents=True,exist_ok=True)
 report=[]
 try:
  with sync_playwright() as p:
   browser=(p.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
            else p.chromium.launch(headless=True))
   try:
    for players in (2,3,4):
     context=browser.new_context(viewport={'width':390,'height':844},locale='ar',reduced_motion='reduce')
     page=context.new_page();errors=[]
     page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="ludo"]').first.click()
      assert page.locator('.ludo-board').count()==1
      if players!=4:
       page.locator('[data-ludo-players="'+str(players)+'"]').first.click()
       page.locator('[data-new-ludo-players="'+str(players)+'"]').first.click()
      assert page.locator('body').get_attribute('data-active-game')=='ludo'
      for width,height in VIEWPORTS:
       page.set_viewport_size({'width':width,'height':height})
       rect=page.evaluate("""()=>{
        const e=document.querySelector('.ludo-board');
        const b=e.getBoundingClientRect();
        const parent=e.parentElement.getBoundingClientRect();
        return {boardWidth:b.width,boardHeight:b.height,parentWidth:parent.width,
           x:b.x,cells:e.querySelectorAll('.ludo-cell').length,
           scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth};
       }""")
       assert rect['cells']>=52,(players,width,'board missing tiles',rect)
       assert rect['scrollWidth']<=width+2,(players,width,'horizontal overflow',rect)
       assert rect['boardWidth']<=width-8,(players,width,'board outside mobile viewport',rect)
       if width<=650:
        assert rect['boardWidth']>=width*.77,(players,width,'Ludo grid still tiny compared to screen',rect)
        assert abs(rect['boardWidth']-rect['boardHeight'])<=3,(players,width,'Ludo grid no longer square',rect)
       report.append({'players':players,'width':width,'boardWidth':round(rect['boardWidth'],1),
                      'parentWidth':round(rect['parentWidth'],1),'PASS':True})
       if players==4 and width in (320,390,560,1366):
        page.screenshot(path=str(OUT/f'ludo-{players}-{BROWSER}-{width}.png'),
                        full_page=True,animations='disabled')
      assert not errors,(players,errors)
     finally:context.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(report)==12,report
 print(json.dumps(report,ensure_ascii=False))
 print('PASS M1 Ludo square board uses mobile viewport in',BROWSER,
       '; 2/3/4 seats; no horizontal overflow or page errors')

if __name__=='__main__':run()
