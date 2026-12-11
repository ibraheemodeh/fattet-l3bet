"""Game44 Jawaker Batak HTML QA: each browser plays default 5 and custom 3 rounds
per browser, all 13 viewports, native localStorage restoration.
Official published Turkish rules: https://blog.jawaker.com/en/batak-rules/
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1';BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'batak-44'
SIZES=[(320,740),(360,800),(375,812),(390,844),(414,896),(560,850),(650,850),
 (651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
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

def stored(page):return page.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(page):return stored(page)['active']['state']
def verify(s):
 assert s['kind']=='auction' and s['variant']=='batak'
 assert s['phase'] in ('auction','trump','play','collect','roundEnd','over')
 assert s['count']==4 and len(s['hands'])==4 and len(s['scores'])==4
 assert s['dealer'] in range(4) and s['turn'] in range(4)
 cards=[c['id'] for h in s['hands'] for c in h]+[c['id'] for c in s['played']]+[t['card']['id'] for t in s['trick']]
 assert len(cards)==52 and len(set(cards))==52
 assert sum(s['taken'])<=13
def main():
 assert HTML.is_file(),'build web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=44000+match*1117
     page.add_init_script("let __seed="+str(seed)+";Math.random=()=>((__seed=(Math.imul(__seed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="batak"]').first.click()
      verify(state(page))
      expected_rounds=5 if match==1 else 3
      assert state(page).get('roundLimit',5)==5
      if match==2:
       page.locator('[data-batak-rounds="3"]').first.click()
       assert page.locator('#dialog').is_visible()
       assert state(page)['roundLimit']==5, 'Batak changing duration bypassed confirmation'
       page.locator('[data-new-batak-rounds="3"]').first.click()
       assert state(page)['roundLimit']==3
       assert page.locator('[data-batak-rounds="3"]').get_attribute('aria-pressed')=='true'
      if match==1:
       for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        extent=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        assert extent<=2,('Batak horizontal overflow',w,extent)
        result['viewports'].append(w)
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-batak-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      actions=bots=reloads=0
      for step in range(18000):
       s=state(page)
       if step%21==0:verify(s)
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        page.locator('[data-action="next-round"]').first.click();actions+=1;continue
       if s['phase']=='collect' or s['turn']!=0:
        page.clock.fast_forward(1300);bots+=1
        assert not errors,errors;continue
       if (actions>=4 and reloads==0) or (actions>=14 and reloads==1):
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap,'localStorage lost Batak turn'
        resume_after_reload(page)
        reloads+=1
        s=state(page)
       if s['phase'] in ('auction','trump'):
        choices=page.locator('[data-game-choice]:not([disabled])')
        assert choices.count()>0,'No Batak bid or trump choice'
        chosen=page.locator('[data-game-choice="pass"]') if s['phase']=='auction' else choices.first
        chosen.first.click()
       else:
        legal=page.locator('[data-card]:not([disabled])')
        assert legal.count()>0,('No legal Batak card for human',s['phase'])
        legal.first.click()
       actions+=1
       assert not errors,errors
      else:raise AssertionError('Game44 real browser match did not finish')
      s=state(page);verify(s)
      assert s['phase']=='over' and s['round']==expected_rounds and s['roundLimit']==expected_rounds and reloads==2
      assert len(stored(page).get('records',[]))==1 and not errors
      result['games'].append({'match':match,'rounds':expected_rounds,'actions':actions,'botSteps':bots,'reloads':reloads,'scores':s['scores'],'PASS':True})
     finally:result['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['games'])==2 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game44 Batak full default-five and GUI-selected three-round HTML matches, 13 viewports, localStorage in '+BROWSER)
if __name__=='__main__':main()
