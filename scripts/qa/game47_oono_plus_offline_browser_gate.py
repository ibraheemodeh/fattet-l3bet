"""Game47 Jawaker OONO Plus 2/3/4-seat Chromium/Edge acceptance.
https://blog.jawaker.com/oonoplus-rules/
https://blog.jawaker.com/en/oonoplus-rules-en/
Three complete original DOM matches (4, 2 and 3 seats) in both browsers, 108 cards,
7 cards each, announce, color picker, native localStorage, 13 viewports.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'oono-plus-47'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
COLORS={'red','yellow','green','blue'}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(p):
 return p.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)
def state(p):
 d=saved(p)
 return d['active']['state'] if d and d.get('active') else None
def score(c):
 v=c['value']
 return int(v) if v.isdigit() else 50 if c['color']=='wild' else 20
def check(s):
 assert s and s['kind']=='oono' and s['variant']=='oono-plus'
 assert len(s['hands']) in (2,3,4) and 0<=s['turn']<len(s['hands'])
 assert 0<=s['dealer']<len(s['hands']) and 0<=s['turn']<len(s['hands'])
 assert s['phase'] in ('play','color','over')
 assert s['color'] in COLORS and s['direction'] in (-1,1)
 assert s['debt']>=0 and s['debt']%2==0
 cards=[*s['stock'],*s['discard'],*(c for hand in s['hands'] for c in hand)]
 assert len(cards)==108 and len({c['id'] for c in cards})==108
 assert all(c['color'] in (*COLORS,'wild') for c in cards)
 if s['phase']=='over':
  assert s['scores']==[sum(score(c) for c in hand) for hand in s['hands']]
  assert len(s['winners'])==1 and not s.get('draw')
  assert len(s['hands'][s['winners'][0]])==0
def main():
 assert HTML.is_file(),'offline HTML must be built'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 result={'sha':SHA,'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match,part,players in ((1,7,4),(2,13,2),(3,17,3)):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=4701+part*1009
     page.add_init_script("let __oonoSeed="+str(seed)+";Math.random=()=>((__oonoSeed=(Math.imul(__oonoSeed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="oono-plus"]').first.click()
      s=state(page);check(s)
      assert len(s['hands'])==4, 'default still four seats'
      if players!=4:
       # Change seats using actual visible UI and explicit confirmation.
       page.locator('[data-oono-players="%d"]'%players).click()
       assert page.locator('#dialog').is_visible()
       assert len(state(page)['hands'])==4, 'confirmation bypassed active match preservation'
       page.locator('[data-new-oono-players="%d"]'%players).click()
       s=state(page);check(s)
       assert page.locator('[data-oono-players="%d"]'%players).get_attribute('aria-pressed')=='true'
      assert s['phase']=='play' and s['turn']==(s['dealer']+1)%players
      assert [len(h) for h in s['hands']]==[7]*players
      assert len(s['stock'])==108-7*players-1 and len(s['discard'])==1
      assert s['discard'][0]['color']!='wild'
      if match==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        layout=page.evaluate("""()=>({
         width:document.documentElement.scrollWidth,inner:innerWidth,
         hand:document.querySelectorAll('.expanded-game .uno-card[data-card]').length,
         fire:document.querySelectorAll('.uno-center').length
        })""")
        assert layout['width']-layout['inner']<=2,('OONO overflow',w,layout)
        assert layout['hand']==7 and layout['fire']==1,('OONO hand/table missing',w,layout)
        result['viewports'].append({'width':w,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-oono-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-oono-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=0;botTurns=0;reloads=0;announces=0;draws=0;colorPickers=0;challenges=0
      for step in range(9000):
       s=state(page)
       if step%17==0:check(s)
       if s['phase']=='over':break
       if s['turn']!=0:
        page.clock.fast_forward(1600);botTurns+=1
        continue
       if human>=1 and reloads<2:
        before=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==before
        resume_saved_game(page)
        reloads+=1;s=state(page)
       ids=page.locator('[data-game-choice]').evaluate_all(
        'nodes=>nodes.map(e=>e.dataset.gameChoice)')
       if s['phase']=='color':
        choice=next((x for x in ids if x.startswith('color:')),None)
        assert choice,'wild color choice has no visible DOM control'
        old=s['moves']
        page.locator('[data-game-choice="%s"]'%choice).first.click()
        new=state(page);check(new)
        assert new['moves']==old+1 or new['phase']=='over'
        colorPickers+=1;human+=1
        continue
       if 'challenge' in ids:
        page.locator('[data-game-choice="challenge"]').first.click()
        challenges+=1;human+=1
        continue
       if s['hands'][0] and len(s['hands'][0])==2 and not s['announced']:
        assert 'announce' in ids
        page.locator('[data-game-choice="announce"]').first.click()
        assert state(page)['announced'] is True
        announces+=1;human+=1
        continue
       legal=page.locator('.expanded-game .uno-card[data-card]:not([disabled])')
       if legal.count():
        chosen=legal.first.get_attribute('data-card')
        assert chosen in {c['id'] for c in s['hands'][0]}
        old=s['moves']
        legal.first.click()
        new=state(page)
        assert new['moves'] in (old,old+1)
       else:
        choice='pass' if s.get('drawn') else 'draw'
        assert choice in ids,('cannot draw/pass OONO card',s)
        page.locator('[data-game-choice="%s"]'%choice).first.click()
        if choice=='draw':draws+=1
       human+=1
       assert not errors,errors
      else:raise AssertionError('OONO complete original browser match stalled')
      s=state(page);check(s)
      assert s['phase']=='over' and len(saved(page).get('records',[]))==1
      assert human>=3 and botTurns>=3 and reloads==2,(human,botTurns,reloads,match)
      assert not errors,errors
      result['games'].append({'match':match,'players':players,'humanClicks':human,'botTurns':botTurns,
       'announced':announces,'draws':draws,'wildColorPicks':colorPickers,
       'challenges':challenges,'reloads':reloads,'scores':s['scores'],
       'winners':s['winners'],'PASS':True})
     finally:
      result['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(result['games'])==3 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game47 OONO Plus 4/2/3-seat Chromium Edge 108-card games with 13 viewports and native save')
if __name__=='__main__':main()
