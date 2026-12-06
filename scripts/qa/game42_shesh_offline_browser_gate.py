"""Game42 Shesh official Jawaker offline acceptance on real Chromium or Microsoft Edge.
Published https://blog.jawaker.com/sheeshbeesh-rules/ and official mandatory higher-die correction.
Two complete original HTML human-vs-bot matches, 13 mobile/desktop viewports, native localStorage.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'shesh-42'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def stored(page):return page.evaluate("key=>JSON.parse(localStorage.getItem(key)||'null')",KEY)
def state(page):
 d=stored(page)
 return d['active']['state'] if d and d.get('active') else None
def valid(s):
 assert s and s['kind']=='backgammon' and s['variant']=='shesh',s
 assert s['phase'] in ('roll','move','over') and s['turn'] in (0,1)
 assert s['startTurn'] in (0,1) and s['openingRolls']
 for pair in s['openingRolls'][:-1]:assert pair[0]==pair[1]
 last=s['openingRolls'][-1]
 assert last[0]!=last[1] and s['startTurn']==(0 if last[0]>last[1] else 1)
 assert len(s['points'])==24 and len(s['off'])==2 and len(s['bar'])==2
 for a in s['points']:assert not (0 in a and 1 in a),'Shesh cannot keep mixed checkers on any point'
 assert all(isinstance(x,int) and x>=0 for x in s['bar']),'Shesh hits opponent onto bar'
 assert sum(len(a) for a in s['points'])+sum(s['off'])+sum(s['bar'])==30
 for p in (0,1):
  assert sum(a.count(p) for a in s['points'])+s['off'][p]+s['bar'][p]==15
 if s['phase']=='over':
  assert s.get('draw') or len(s['winners'])==1
  if not s.get('draw'):
   assert s['off'][s['winners'][0]]==15,'winner should bear off all 15 unless holding start'
def choose(ids,s):
 if s['phase']=='roll':
  assert ids==['roll'];return 'roll'
 assert s['phase']=='move',('wrong phase for human action',s['phase'])
 assert ids,'missing legal move choices'
 return next((x for x in ids if ':24:' in x),ids[0])
def main():
 assert HTML.is_file(),'build standalone HTML first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 results={'sha':SHA,'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     page.clock.install()
     seed=42000+match*1109
     page.add_init_script("let __sheshSeed="+str(seed)+";Math.random=()=>((__sheshSeed=(Math.imul(__sheshSeed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="shesh"]').first.click()
      s=state(page);valid(s)
      assert s['phase']=='roll' and s['off']==[0,0] and s['bar']==[0,0] and len(s['openingRolls'])>=1
      assert page.locator('.shesh-opening').count()==1
      assert page.locator('.bg-board .bg-point').count()==24
      if match==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        layout=page.evaluate("""()=>({
         width:document.documentElement.scrollWidth,inner:innerWidth,
         board:document.querySelectorAll('.bg-board').length,
         points:document.querySelectorAll('.bg-board .bg-point').length,
         initiative:document.querySelectorAll('.shesh-opening').length})""")
        assert layout['width']-layout['inner']<=2,('Shesh mobile overflow',width,layout)
        assert layout['board']==1 and layout['points']==24 and layout['initiative']==1
        results['viewports'].append({'width':width,'height':height,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       page.set_viewport_size({'width':1366,'height':900})
       page.screenshot(path=str(OUT/(BROWSER+'-shesh-desktop.png')),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/(BROWSER+'-shesh-mobile.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      clicks=botSteps=reloads=0
      for step in range(7000):
       s=state(page)
       if step%17==0:valid(s)
       if s['phase']=='over':break
       if s['turn']!=0:
        page.clock.fast_forward(1600);botSteps+=1
        assert not errors,errors
        continue
       if clicks in (4,12) and reloads<2:
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap,'Shesh localStorage lost state'
        resume_saved_game(page)
        reloads+=1
        s=state(page);valid(s)
       ids=page.locator('[data-game-choice]').evaluate_all('nodes=>nodes.filter(n=>!n.disabled).map(n=>n.dataset.gameChoice)')
       chosen=choose(ids,s)
       old=s['moves']
       page.locator('[data-game-choice="%s"]'%chosen).first.click()
       next=state(page);valid(next)
       if chosen=='roll':assert next['moves']==old
       else:assert next['moves']==old+1
       clicks+=1
       assert not errors,errors
      else:raise AssertionError('Shesh DOM game did not reach terminal state')
      s=state(page);valid(s)
      assert s['phase']=='over' and clicks>=10 and botSteps>=10 and reloads==2
      assert len(stored(page).get('records',[]))==1
      assert not errors,errors
      results['games'].append({'match':match,'opening':s['openingRolls'],
       'humanActions':clicks,'botSteps':botSteps,'nativeReloads':reloads,
       'winner':s.get('winners',[]),'heldStart':s.get('heldStart'),'draw':s.get('draw',False),'PASS':True})
     finally:
      results['errors']+=errors
      ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(results['games'])==2 and len(results['viewports'])==13 and not results['errors']
 print(json.dumps(results,ensure_ascii=False,indent=2))
 print('PASS Game42 Shesh actual HTML Chromium Edge full games, 24 points, 30 conserved stones, 13 screens, localStorage')
if __name__=='__main__':main()
