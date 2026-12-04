"""Game48 Spider Solitaire: two complete 10-minute offline timed sessions
per real Chromium/Edge browser, with 13 viewport sizes and native localStorage.
Official: https://blog.jawaker.com/spidersolitaire-rules/
This is solo training only, not official Jawaker competitive scoring.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'spider-48'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def resume_after_reload(page):
    """Support both the current #game deep-link auto-resume and legacy home Resume.
    The stored state is compared before calling this helper in each test.
    """
    resume=page.locator('[data-action="resume"]').first
    if resume.count():
        resume.click()
    else:
        assert page.evaluate('location.hash')=='#game', 'Saved game did not restore its URL'
        assert page.locator('.game-toolbar').is_visible(), 'Saved game did not restore its playable table'

def saved(p):
 return p.evaluate("key=>JSON.parse(localStorage.getItem(key)||'null')",KEY)
def state(p):
 d=saved(p)
 return d['active']['state'] if d and d.get('active') else None
def verify(s):
 assert s and s['kind']=='spider' and s['variant']=='jawaker-timed-practice'
 assert s['suits']==1 and s['phase'] in ('play','over')
 assert len(s['tableau'])==10 and len(s['completed'])<=8
 assert s['deadlineAt']>0 and 0<=s['timeRemaining']<=600
 assert len(s['stock'])<=50 and len(s['stock'])%10==0
 cards=[c['id'] for c in s['stock']]
 cards += [c['id'] for col in s['tableau'] for c in col]
 cards += [c['id'] for col in s['completed'] for c in col]
 assert len(cards)==104 and len(set(cards))==104
def main():
 assert HTML.is_file(),'run npm run build:web before browser gate'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'game':48,'sha':SHA,'browser':BROWSER,'sessions':[],'viewports':[],'errors':[],
         'scope':'solo 10-minute practice, no official score or multiplayer'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for number in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     page.clock.install()
     seed=48000+number*1013
     page.add_init_script("let __s="+str(seed)+";Math.random=()=>((__s=(Math.imul(__s,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="spider"]').first.click()
      page.locator('[data-action="spider-mode"]').first.click()
      page.locator('[data-new-spider-mode="timed"]').first.click()
      verify(state(page))
      assert '10:00' in page.locator('.sol-timer').inner_text()
      assert page.locator('.spider-columns .sol-pile').count()==10
      assert page.locator('.spider-completed span').count()==8
      if number==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        metrics=page.evaluate("""()=>({
         outer:document.documentElement.scrollWidth,
         inner:innerWidth,
         piles:document.querySelectorAll('.spider-columns .sol-pile').length,
         foundation:document.querySelectorAll('.spider-completed span').length,
         timer:!!document.querySelector('.sol-timer')
        })""")
        assert metrics['outer']-metrics['inner']<=2,('horizontal document overflow',w,metrics)
        assert metrics['piles']==10 and metrics['foundation']==8 and metrics['timer'],('missing spider layout',w,metrics)
        result['viewports'].append({'width':w,'height':h,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-spider-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      draws=undos=reloads=0
      for step in range(6):
       if step in (2,4):
        before=json.dumps(state(page),sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
        resume_after_reload(page)
        reloads+=1
       if step==3 and page.locator('[data-action="spider-undo"]:not([disabled])').count():
        page.locator('[data-action="spider-undo"]').first.click();undos+=1
       else:
        if page.locator('[data-action="spider-draw"]:not([disabled])').count():
         page.locator('[data-action="spider-draw"]').first.click();draws+=1
       verify(state(page))
       assert not errors,errors
      assert draws>=4 and reloads==2
      page.clock.fast_forward(601000)
      page.clock.run_for(1500)
      s=state(page);verify(s)
      assert s['phase']=='over' and s['timedOut'] and s['timeRemaining']==0
      assert s['winners']==[]
      assert '00:00' in page.locator('.sol-timer').inner_text()
      assert len(saved(page).get('records',[]))==1,'record timeout exactly once'
      frozen=json.dumps(s,sort_keys=True,ensure_ascii=False)
      page.clock.run_for(1200)
      assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==frozen
      assert not errors,errors
      result['sessions'].append({'number':number,'completed':'TIMEOUT','draws':draws,
        'undos':undos,'reloads':reloads,'PASS':True})
     finally:
      result['errors']+=errors
      ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['sessions'])==2 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game48 Spider offline timed sessions in '+BROWSER)
if __name__=='__main__':main()
