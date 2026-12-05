"""Game37 Ludo official published-rule browser gate: Chromium / Edge.
https://blog.jawaker.com/ludo-rules/
https://blog.jawaker.com/en/ludo-rules-en/
Run after npm run build:web. Offline-only, no network multiplayer claim.
"""
import http.server, json, os, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'ludo-37'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
           (560,850),(650,850),(651,850),(700,850),(768,900),
           (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(page):
 return page.evaluate("key=>JSON.parse(localStorage.getItem(key)||'null')",KEY)
def state(page):
 data=saved(page)
 return data['active']['state'] if data and data.get('active') else None
def seats(n):return [0,2] if n==2 else [0,1,2] if n==3 else [0,1,2,3]
def verify(s,n):
 assert s and s['kind']=='race' and s['variant']=='ludo',s
 assert s['quick'] is True and s['players']==n
 assert s['turn'] in seats(n),('inactive player took a turn',s['turn'],n)
 assert s['phase'] in ('roll','move','over'),s['phase']
 assert len(s['positions'])==4
 for p,a in enumerate(s['positions']):
  assert len(a)==4 and all(isinstance(v,int) and -1<=v<=56 for v in a)
  if p not in seats(n):assert a==[-1]*4,('inactive pawn moved',n,p,a)
 if s['phase']=='over':
  assert len(s['winners'])==1 and s['winners'][0] in seats(n)
  assert 56 in s['positions'][s['winners'][0]],'quick winner lacks finished pawn'
def main():
 assert HTML.is_file(),'run npm run build:web before browser gate'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *args,**kwargs:Quiet(*args,directory=str(HTML.parent),**kwargs))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 report={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as playwright:
   browser=playwright.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else playwright.chromium.launch(headless=True)
   try:
    for n in (2,3,4):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     seed=37000+n*109
     page.add_init_script("let __ludoSeed="+str(seed)+";Math.random=()=>((__ludoSeed=(Math.imul(__ludoSeed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[]
     page.on('pageerror',lambda error:errors.append(str(error)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-launch="ludo"]').first.click()
      page.locator('[data-ludo-mode="quick"]').first.click()
      page.locator('[data-new-ludo-mode="quick"]').first.click()
      assert state(page)['quick'] is True
      if n!=4:
       page.locator('[data-ludo-players="%d"]'%n).first.click()
       page.locator('[data-new-ludo-players="%d"]'%n).first.click()
      s=state(page);verify(s,n)
      assert all(s['positions'][p][0]==0 for p in seats(n))
      if n==2:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        view=page.evaluate("""()=>({width:document.documentElement.scrollWidth,inner:innerWidth,
          board:document.querySelectorAll('.ludo-board').length,
          cells:document.querySelectorAll('.ludo-board .ludo-cell').length,
          players:document.querySelectorAll('.expanded-game .seat-chip').length})""")
        assert view['board']==1 and view['cells']>=52 and view['players']==n,('Ludo board disappeared',view,n)
        assert view['width']-view['inner']<=2,('Ludo mobile horizontal overflow',width,view)
        report['viewports'].append({'width':width,'height':height,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       page.set_viewport_size({'width':1366,'height':900})
       page.screenshot(path=str(OUT/(BROWSER+'-ludo-desktop.png')),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/(BROWSER+'-ludo-mobile.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=bot=reloads=0
      for tick in range(5000):
       s=state(page)
       if tick%23==0:verify(s,n)
       if s['phase']=='over':break
       if s['turn']!=0:
        page.clock.fast_forward(1600)
        bot+=1
        continue
       if human in (4,12) and reloads<2:
        before=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before,'native localStorage mismatch after reload'
        resume_saved_game(page)
        reloads+=1
       options=page.locator('[data-game-choice]').evaluate_all('els=>els.filter(e=>!e.disabled).map(e=>e.dataset.gameChoice)')
       if s['phase']=='roll':
        assert 'roll' in options,('missing dice roll DOM action',n,s)
        choice='roll'
       else:
        choice=next((v for v in options if v.startswith('move:')),None)
        if choice is None:
         assert 'pass' in options,('no legal move/pass',n,s,options)
         choice='pass'
       page.locator('[data-game-choice="%s"]'%choice).first.click()
       human+=1
       assert not errors,errors
      else:raise AssertionError('Ludo DOM match stalled for %d players'%n)
      s=state(page);verify(s,n)
      assert s['phase']=='over' and human>=8 and bot>=8 and reloads==2,('incomplete Ludo actual DOM match',n,human,bot,reloads)
      assert len(saved(page).get('records',[]))==1,'Ludo winner not recorded'
      report['matches'].append({'players':n,'humanClicks':human,'botSteps':bot,'reloads':reloads,'winner':s['winners'][0],'PASS':True})
     finally:
      report['errors']+=errors
      context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(report['matches'])==3 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Ludo 37 real Chromium/Edge offline GUI: 2/3/4 players, quick games, 13 screens, localStorage')
if __name__=='__main__':main()
