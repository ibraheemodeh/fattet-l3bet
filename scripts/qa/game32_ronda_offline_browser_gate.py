"""Game32 Ronda real browser Jawaker full 40-card UI acceptance.
Official: https://blog.jawaker.com/ronda-rules/
Two full 36-card-action matches per browser, 13 viewports, original
human card clicks, independent 40-card conservation and scores.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'ronda-32'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
VALID={1,2,3,4,5,6,7,10,11,12}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(page):
 return page.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)
def state(page):
 d=saved(page)
 return d['active']['state'] if d and d.get('active') else None
def check(s):
 assert s and s['kind']=='ronda'
 assert len(s['hands'])==2 and len(s['captured'])==2
 assert s['phase'] in ('play','over') and s['turn'] in (0,1)
 cards=[*s['stock'],*s['table'],*(c for h in s['hands'] for c in h),
        *(c for h in s['captured'] for c in h)]
 assert len(cards)==40 and len({x['id'] for x in cards})==40
 assert all(x['r'] in VALID for x in cards)
 assert s['moves']<=36
 if s['phase']=='over':
  assert s['moves']==36 and not s['stock'] and not s['table']
  assert all(not h for h in s['hands'])
  assert s['scores']==[len(s['captured'][p])+s['bonus'][p] for p in range(2)]
  assert s['winners']==[p for p,n in enumerate(s['scores']) if n==max(s['scores'])]
  assert s['draw']==(s['scores'][0]==s['scores'][1])
def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 report={'sha':SHA,'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for n in (1,2):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     seed=3200+n*1019
     page.add_init_script("let __rondaSeed="+str(seed)+";Math.random=()=>((__rondaSeed=(Math.imul(__rondaSeed,1664525)+1013904223)>>>0)/4294967296);")
     page.clock.install()
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="ronda"]').first.click()
      s=state(page);check(s)
      assert s['moves']==0 and len(s['stock'])==30 and len(s['table'])==4
      assert [len(h) for h in s['hands']]==[3,3]
      if n==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        screen=page.evaluate("""()=>({
         viewport:innerWidth,doc:document.documentElement.scrollWidth,
         hand:document.querySelectorAll('.expanded-game .more-cards [data-card]').length,
         ronda:document.querySelectorAll('.expanded-game .more-felt').length,
         scoreItems:document.querySelectorAll('.expanded-game .ronda-score-summary>span').length,
         feltBottom:document.querySelector('.expanded-game .more-felt')?.getBoundingClientRect().bottom||0,
         scoreTop:document.querySelector('.expanded-game .ronda-score-summary')?.getBoundingClientRect().top||0
        })""")
        assert screen['doc']-screen['viewport']<=2,('horizontal scroll',w,screen)
        assert screen['hand']==3 and screen['ronda']>0,('Ronda UI missing',w,screen)
        assert screen['scoreItems']==2,('Ronda score labels missing',w,screen)
        assert screen['scoreTop']-screen['feltBottom']>=10,('Ronda score overlaps green felt',w,screen)
        report['viewports'].append({'width':w,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-ronda-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-ronda-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=0;bots=0;reloads=0;captures=0
      for step in range(200):
       s=state(page);check(s)
       if s['phase']=='over':break
       if s['turn']!=0:
        page.clock.fast_forward(1600)
        bots+=1
        continue
       if human>=3 and reloads<2 and human%7==3:
        serial=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==serial
        resume_saved_game(page)
        reloads+=1
        s=state(page)
       hand={c['id'] for c in s['hands'][0]}
       legal=page.locator('.expanded-game .more-cards [data-card]:not([disabled])')
       assert legal.count()>0,('human has no playable Ronda card',s)
       chosen=legal.first.get_attribute('data-card')
       assert chosen in hand
       old=s['moves']
       legal.first.click()
       after=state(page);check(after)
       assert after['moves']==old+1 and after['turn']==1
       if after['last']['picked']:captures+=1
       human+=1
       assert not errors,errors
      else:raise AssertionError('Ronda complete 40-card browser match stalled')
      s=state(page);check(s)
      assert s['phase']=='over' and human==18 and bots>=17
      assert reloads==2 and len(saved(page).get('records',[]))==1
      assert not errors
      report['games'].append({'match':n,'moves':s['moves'],'humanClicks':human,
       'botTurns':bots,'captureTurns':captures,'reloads':reloads,'scores':s['scores'],'PASS':True})
     finally:
      report['errors']+=errors;context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(report['games'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game32 Ronda real 40-card Chromium Edge original GUI matches, 13 viewports and native save')
if __name__=='__main__':main()
