"""Game33 Saudi Deal — real Chromium/Edge four-player property card acceptance.
Published Jawaker rules:
https://blog.jawaker.com/saudi-deal-rules/
https://blog.jawaker.com/en/saudi-deal-rules-en/
Two complete actual HTML matches per browser, genuine human draw/action/
bank/pay/response, native localStorage, 13 viewport widths, card preservation.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'saudi-deal-33'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
NEED={'brown':2,'sky':3,'pink':3,'orange':3,'red':3,'yellow':3,
 'green':3,'blue':2,'rail':4,'utility':2}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(page):
 return page.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)
def state(page):
 d=saved(page)
 return d['active']['state'] if d and d.get('active') else None
def check(s):
 assert s and s['kind']=='deal' and s['variant']=='saudi-deal'
 assert len(s['hands'])==4 and len(s['plots'])==4 and len(s['banks'])==4
 assert 0<=s['turn']<4 and 0<=s['actor']<4 and 0<=s['left']<=3
 assert s['phase'] in ('draw','action','discard','respond','pay','placePayment','over')
 cards=[*s['stock'],*s['discard'],*(c for h in s['hands'] for c in h),
  *(c for h in s['banks'] for c in h)]
 for p in range(4):
  for col,h in s['plots'][p].items():
   cards.extend(h)
   assert all(col in c['colors'] for c in h)
  for h in s['buildings'][p].values():cards.extend(h)
 assert len(cards)==106,('Saudi Deal 106 cards',len(cards))
 assert len({c['id'] for c in cards})==106,'duplicate cards during payment/steal'
 score=[sum(len(s['plots'][p][col])>=need for col,need in NEED.items()) for p in range(4)]
 assert s['scores']==score,('three distinct land-set score not synchronized',score,s['scores'])
 if s['phase']=='over' and not s.get('draw'):
  assert len(s['winners'])==1
  assert score[s['winners'][0]]>=3
def choose(ids,s):
 phase=s['phase']
 if phase=='draw':
  assert ids==['draw'];return 'draw'
 if phase=='respond':
  assert 'accept' in ids
  return 'accept'
 if phase=='pay':
  return next((x for x in ids if x.startswith('pay:bank:')),ids[0])
 if phase=='placePayment':
  assert len(ids)==2 and all(x.startswith('place:') for x in ids)
  return ids[0]
 if phase=='discard':
  return ids[0]
 if phase!='action':raise AssertionError('illegal turn phase '+phase)
 # Never prioritize endless free property-color reassignments over end.
 order=['property:','breaker:','sly:','go:','rent:','birthday:',
        'debt:','bank:','build:','swap:','end']
 return next((x for prefix in order for x in ids if x.startswith(prefix)),ids[0])
def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'sha':SHA,'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=3301+match*1009
     page.add_init_script("let __saudiSeed="+str(seed)+";Math.random=()=>((__saudiSeed=(Math.imul(__saudiSeed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="saudi-deal"]').first.click()
      s=state(page);check(s)
      assert s['phase']=='draw' and s['left']==3 and s['turn'] in (0,1,2,3)
      assert [len(h) for h in s['hands']]==[5]*4 and len(s['stock'])==86
      if match==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        layout=page.evaluate("""()=>({
         inner:innerWidth,width:document.documentElement.scrollWidth,
         players:document.querySelectorAll('.property-player').length,
         cards:document.querySelectorAll('.expanded-game .deal-card').length
        })""")
        assert layout['width']-layout['inner']<=2,('Saudi Deal overflow',w,layout)
        assert layout['players']==4 and layout['cards']==5,('Saudi Deal players/hand missing',w,layout)
        result['viewports'].append({'width':w,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-saudi-deal-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-saudi-deal-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      clicks=0;bots=0;reloads=0;draws=0;pays=0
      for step in range(9000):
       s=state(page)
       if step%23==0:check(s)
       if s['phase']=='over':break
       if s['turn']!=0:
        page.clock.fast_forward(1600)
        bots+=1
        continue
       if clicks>=3 and reloads<2 and clicks%8==3:
        before=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
        resume_saved_game(page)
        reloads+=1;s=state(page)
       ids=page.locator('[data-game-choice]').evaluate_all(
        'nodes=>nodes.map(n=>n.dataset.gameChoice)')
       assert ids,('human Saudi Deal missing legal options',s)
       selected=choose(ids,s)
       before=s['moves'];prevPhase=s['phase']
       page.locator('[data-game-choice="%s"]'%selected).first.click()
       after=state(page)
       assert after is not None
       assert after['moves']>=before and after['moves']<=before+1
       if prevPhase=='draw':draws+=1
       if prevPhase=='pay':pays+=1
       clicks+=1
       assert not errors,errors
      else:raise AssertionError('Saudi Deal original HTML four-seat game stalled')
      s=state(page);check(s)
      assert s['phase']=='over' and not s.get('draw')
      assert max(s['scores'])>=3 and s['scores'][s['winners'][0]]>=3
      assert len(saved(page).get('records',[]))==1
      assert clicks>10 and bots>15 and reloads==2 and draws>=1, (clicks,bots,reloads,draws)
      assert not errors,errors
      result['games'].append({'match':match,'humanActions':clicks,'botActions':bots,
       'humanDraws':draws,'humanPays':pays,'moves':s['moves'],
       'winner':s['winners'],'landSets':s['scores'],'nativeReloads':reloads,'PASS':True})
     finally:
      result['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['games'])==2 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game33 Saudi Deal full original Chromium Edge four-seat match, 106 cards, 13 viewports and native save')
if __name__=='__main__':main()
