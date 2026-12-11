"""Game 27 Dama Jawaker independent real Chromium + Microsoft Edge GUI gate.
https://blog.jawaker.com/dama-rules/
Two complete actual 64-square bot matches, original mouse square selection
and original move-path button, original localStorage, 13 viewport widths.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'dama-27'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def stored(p):
 return p.evaluate("""k=>JSON.parse(localStorage.getItem(k)||'null')""",KEY)
def state(p):
 d=stored(p)
 return d['active']['state'] if d and d.get('active') else None
def valid(s):
 assert s and s['kind']=='dama' and s['phase'] in ('play','over')
 assert len(s['board'])==64
 pieces=[c for c in s['board'] if c is not None]
 assert len([c for c in pieces if c['p']==0])<=16
 assert len([c for c in pieces if c['p']==1])<=16
 assert all(c['p'] in (0,1) and isinstance(c['king'],bool) for c in pieces)
 assert s['turn'] in (0,1)
def choose_human_move(page,s):
 # Work through live board surface: click a legal own stone, then press an
 # original game-choice for a specific capture path. No engine injection.
 mine=[i for i,c in enumerate(s['board']) if c and c['p']==0]
 for index in mine:
  page.locator('[data-dama-square="%d"]'%index).first.click()
  paths=page.locator('.dama-layout [data-game-choice]')
  if paths.count():
   chosen=paths.first.get_attribute('data-game-choice')
   paths.first.click()
   return {'from':index,'choice':chosen}
  targets=page.locator('.dama-board .legal-square[data-dama-square]')
  if targets.count():
   destination=int(targets.first.get_attribute('data-dama-square'))
   targets.first.click()
   if state(page)['moves']==s['moves']+1:
    return {'from':index,'to':destination}
 raise AssertionError('No legal human square was clickable on live Dama board')

def main():
 assert HTML.is_file(),'Build HTML before browser testing'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),
  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 report={'sha':SHA,'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
    else pw.chromium.launch(headless=True))
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="dama"]').first.click()
      s=state(page);valid(s)
      assert s['phase']=='play' and len([c for c in s['board'] if c])==32
      assert page.locator('[data-dama-square]').count()==64
      if match==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        size=page.evaluate("""()=>({
          width:document.documentElement.scrollWidth, viewport:innerWidth,
          board:document.querySelectorAll('.dama-board [data-dama-square]').length
        })""")
        assert size['width']-size['viewport']<=2,('Dama horizontal overflow',width,size)
        assert size['board']==64,('Original 64-square Dama board',width,size)
        report['viewports'].append({'width':width,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-dama-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-dama-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=0
      reloads=0
      total_captures=0
      kings_seen=False
      for step in range(2200):
       s=state(page);valid(s)
       if s['phase']=='over':break
       if s['turn']==1:
        page.clock.fast_forward(1600)
        continue
       if human>2 and reloads<2 and human%11==3:
        before=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
        resume_saved_game(page)
        reloads+=1
        s=state(page)
       before=s['moves']
       old=[sum(1 for c in s['board'] if c and c['p']==p) for p in (0,1)]
       move=choose_human_move(page,s)
       after=state(page);valid(after)
       assert after['moves']==before+1,('Dama action did not commit',move)
       now=[sum(1 for c in after['board'] if c and c['p']==p) for p in (0,1)]
       assert now[0]==old[0]
       assert now[1]<=old[1]
       assert after['turn']==1,('Turn must alternate after live move',move)
       total_captures+=old[1]-now[1]
       kings_seen=kings_seen or any(c and c['king'] for c in after['board'])
       human+=1
       assert not errors,errors
      else:raise AssertionError('Dama 64-square live match stalled')
      s=state(page);valid(s)
      assert s['phase']=='over'
      assert s.get('draw') is True or s.get('winners') in ([0],[1]),s
      assert len(stored(page).get('records',[]))==1
      assert human>4 and reloads==2 and not errors
      report['games'].append({'number':match,'moves':s['moves'],
       'humanClicks':human,'nativeReloads':reloads,'capturedByHuman':total_captures,
       'kingsObserved':kings_seen,'draw':s.get('draw',False),'winners':s.get('winners',[]),'PASS':True})
     finally:
      report['errors']+=errors
      ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(report['games'])==2
 assert len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game27 Dama: two complete native 64-square GUI matches on original DOM with browser save and 13 widths')
if __name__=='__main__':main()
