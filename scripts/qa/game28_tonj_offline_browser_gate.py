"""Game28 Tonj real Chromium/Edge offline UI gate against bots.

Official: https://blog.jawaker.com/tonj-rules/
Two complete matches through original UI buttons, native storage,
104 physical cards, shared eight ascending foundations, 13 viewports.
Live opponent-interruption (Tonj) must be exercised through the real button.
"""
import http.server, json, os, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'tonj-28'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def store(page):
 return page.evaluate("""k=>JSON.parse(localStorage.getItem(k)||'null')""",KEY)
def state(page):
 data=store(page)
 return data['active']['state'] if data and data.get('active') else None
def rank(c):
 return 1 if c['r']==14 else c['r']
def check(s):
 assert s and s['kind']=='tonj'
 assert len(s['reserves'])==2 and len(s['stocks'])==2 and len(s['wastes'])==2
 assert len(s['foundations'])==8 and len(s['houses'])==8
 cards=[*(c for v in s['reserves'] for c in v),
        *(c for v in s['stocks'] for c in v),
        *(c for v in s['wastes'] for c in v),
        *(c for v in s['houses'] for c in v),
        *(c for v in s['foundations'] for c in v),
        *(c for c in s['exposed'] if c)]
 assert len(cards)==104 and len(set(c['id'] for c in cards))==104
 for f in s['foundations']:
  for i,c in enumerate(f):
   assert rank(c)==1 if i==0 else c['s']==f[i-1]['s'] and rank(c)==rank(f[i-1])+1
 for h in s['houses']:
  for i,c in enumerate(h):
   if i:
    assert (c['s'] in ('H','D'))!=(h[i-1]['s'] in ('H','D'))
    assert rank(c)==rank(h[i-1])-1

def choose(options,human,st):
 required=[x for x in options if x.startswith('move:') and ':foundation:' in x]
 if required:return required[0]
 reserved=[x for x in options if x.startswith('move:reserve:0:')]
 if reserved:return reserved[0]
 expose=[x for x in options if x.startswith('move:exposed:0:')]
 if expose:return expose[0]
 house=[x for x in options if x.startswith('move:house:') and ':house:' in x
        and len(st['houses'][int(x.split(':')[2])])>1]
 if human>140 and human%7==0 and house:return house[(human//7)%len(house)]
 if 'draw' in options:return 'draw'
 if 'end' in options:return 'end'
 if house:return house[0]
 return options[0]

def run():
 assert HTML.is_file(),'standalone web HTML is required'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),
   lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 report={'sourceSha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True)
    if BROWSER=='edge' else pw.chromium.launch(headless=True))
   try:
    for number in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     # Real UI and engine, with reproducible source RNG instead of flaky default.
     seed=1007+number*10009
     page.add_init_script(
       "let __tonjSeed="+str(seed)+";"+
       "Math.random=()=>((__tonjSeed=(Math.imul(__tonjSeed,1664525)+1013904223)>>>0)/4294967296);"
     )
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda exc:errors.append(str(exc)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="tonj"]').first.click()
      s=state(page);check(s)
      assert [len(x) for x in s['reserves']]==[13,13]
      assert [len(x) for x in s['stocks']]==[35,35]
      assert [len(x) for x in s['houses']]==[1]*8
      if number==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        v=page.evaluate("""()=>({
          inner:innerWidth,width:document.documentElement.scrollWidth,
          tonj:document.querySelectorAll('.tonj-pile').length
        })""")
        assert v['width']-v['inner']<=2,('overflow',width,v)
        assert v['tonj']>=14,('Tonj piles missing',width,v)
        report['viewports'].append({'width':width,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-tonj-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-tonj-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=0;reloads=0;botTurns=0;tops=[];interrupts=0
      for step in range(15000):
       s=state(page);check(s)
       if s['phase']=='over':break
       if s['turn']==1:
        if interrupts==0:
         interrupt_button=page.locator('[data-more-action="tonj-interrupt"]')
         assert interrupt_button.count()==1,'Tonj official opponent-turn button must be visible'
         before=s['moves']
         interrupt_button.first.click()
         stolen=state(page)
         assert stolen['turn']==0 and stolen['interruptLocked'] is True
         assert stolen['moves']==before and stolen['lastInterrupt']['by']==0
         interrupts+=1
         continue
        page.clock.fast_forward(1600);botTurns+=1
        continue
       if human>5 and reloads<2 and human%29==6:
        before=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
        resume_saved_game(page)
        reloads+=1
        s=state(page)
       choices=page.locator('[data-game-choice]').evaluate_all(
        'nodes=>nodes.map(n=>n.dataset.gameChoice)')
       assert choices,('human Tonj turn has no legal DOM buttons',s)
       choice=choose(choices,human,s)
       before=s['moves']
       page.locator('[data-game-choice="%s"]'%choice).first.click()
       after=state(page);check(after)
       assert after['moves'] in (before,before+1)
       human+=1
       assert not errors,errors
      else:raise AssertionError('Tonj real browser match did not finish')
      s=state(page);check(s)
      assert s['phase']=='over'
      assert bool(s.get('draw')) or s.get('winners') in ([0],[1])
      assert len(store(page).get('records',[]))==1
      assert human>5 and botTurns>5 and reloads==2 and interrupts==1
      assert not errors
      report['matches'].append({'number':number,'humanActions':human,'botTurns':botTurns,
         'moves':s['moves'],'foundationCount':sum(len(f) for f in s['foundations']),
         'reloads':reloads,'interrupts':interrupts,'winner':s.get('winners',[]),'draw':s.get('draw',False),'PASS':True})
     finally:
      report['errors']+=errors
      ctx.close()
   finally:browser.close()
 finally:
  srv.shutdown();srv.server_close()
 assert len(report['matches'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game28 Tonj two real browser matches, official Tonj interrupt, 104 cards, 13 viewports, native storage')
if __name__=='__main__':run()
