"""Game49 Snakes and Ladders real offline HTML 2/4-seat local browser gate.
This tests original app UI and persisted state against the Jawaker public rule
categories, NOT undocumented official squares/maps or real multiplayer.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'snakes-49'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
  (560,850),(650,850),(651,850),(700,850),(768,900),
  (850,900),(1366,768),(1920,1080)]
POWER={'advance','shield','double','storm','reverse','swap','red'}
def saved(page):return page.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(page):
 d=saved(page)
 return d['active']['state'] if d and d.get('active') else None
def check(s,players):
 assert s and s['kind']=='snakes' and s['variant']=='jawaker-practice'
 assert s['phase'] in ('play','over')
 assert len(s['positions'])==players and len(s['held'])==players
 assert all(isinstance(x,int) and 0<=x<=100 for x in s['positions'])
 assert all(x is None or x in POWER for x in s['held'])
 assert 0<=s['turn']<players
 if s['phase']=='over':
  assert len(s['winners'])==1
  assert s['positions'][s['winners'][0]]==100
def main():
 assert HTML.is_file(),'run npm run build:web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 report={'game':49,'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[],
         'scope':'local board/power layout and human versus bots only'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for players in [2,4]:
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=49000+players*1061
     page.add_init_script("let __seed="+str(seed)+";Math.random=()=>((__seed=(Math.imul(__seed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[]
     page.on('pageerror',lambda error:errors.append(str(error)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="snakes"]').first.click()
      assert state(page)['variant']=='classic'
      page.locator('[data-action="snakes-mode"]').first.click()
      if players==2:page.locator('[data-action="snakes-players"]').first.click()
      initial=state(page)
      assert len(initial.get('startDiceRounds',[]))>=1,('missing automatic starting dice',players)
      assert initial['turn']==initial['startingPlayer']
      assert len(initial['startDiceRounds'][0])==players
      assert page.locator('.snake-start-order').count()==1
      if players==4:
       page.locator('[data-action="snakes-start-draw"]').first.click()
       assert page.locator('dialog').evaluate('(el)=>el.open')
       page.locator('[data-action="snakes-confirm-start-draw"]').first.click()
       start=state(page)
       assert start['turn']==start['startingPlayer']
       assert len(start['startDiceRounds'])>=1
       assert page.locator('.snake-start-order').count()==1
      check(state(page),players)
      assert page.locator('.snakes-board .snake-cell').count()==100
      assert page.locator('.snake-practice-disclaimer').count()==1
      if players==2:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        layout=page.evaluate("""()=>({
         documentWidth:document.documentElement.scrollWidth,
         windowWidth:innerWidth,
         cells:document.querySelectorAll('.snakes-board .snake-cell').length,
         pawns:document.querySelectorAll('.position-line .pawn').length
        })""")
        assert layout['cells']==100 and layout['pawns']==2,('incomplete board',w,layout)
        assert layout['documentWidth']-layout['windowWidth']<=2,('horizontal page overflow',w,layout)
        report['viewports'].append({'width':w,'height':h,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-snakes-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=bot=reloads=used=0
      for step in range(4000):
       s=state(page);check(s,players)
       if s['phase']=='over':break
       if s['turn']!=0:
        page.clock.fast_forward(2500)
        bot+=1
        assert not errors,errors
        continue
       if human>=4 and reloads<2:
        before=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==before
        resume_saved_game(page)
        reloads+=1
        s=state(page)
       if s['held'][0] and not s['usedPower']:
        power=s['held'][0]
        button=page.locator('[data-snake-power="'+power+'"]').first
        assert button.count()==1,'missing action card control '+power
        button.click();used+=1
        check(state(page),players)
        if state(page)['phase']=='over':continue
       page.locator('[data-action="roll"]:not([disabled])').first.click()
       human+=1
       assert not errors,errors
      else:raise AssertionError('Snakes match stalled in real browser')
      s=state(page);check(s,players)
      assert s['phase']=='over' and len(saved(page).get('records',[]))==1
      assert human>=4 and bot>=4 and reloads==2,(players,human,bot,reloads)
      assert not errors,errors
      report['matches'].append({'players':players,'humanRolls':human,'botCycles':bot,
        'cardActivations':used,'reloads':reloads,'winner':s['winners'][0],
        'diceStarter':s.get('startingPlayer'),'PASS':True})
     finally:
      report['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(report['matches'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game49 two complete local Snakes 2/4-seat HTML matches with native persistence on '+BROWSER)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
if __name__=='__main__':main()
