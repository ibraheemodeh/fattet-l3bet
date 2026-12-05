"""Game43 Seven of Diamonds real Chromium/Edge browser acceptance (offline web)."""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'; BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'sevens-43'
SIZES=[(320,740),(360,800),(375,812),(390,844),(414,896),(560,850),(650,850),
 (651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(page):return page.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(page):return saved(page)['active']['state']
def verify(s):
 assert s['kind']=='sevens' and s['phase'] in ('auction','play','roundEnd','over')
 assert len(s['hands'])==4 and len(s['scores'])==2
 cards=[c['id'] for hand in s['hands'] for c in hand]
 for suit,span in s['board'].items():
  assert span['lo']==7 and 7<=span['hi']<=14
  cards.extend(suit+str(r) for r in range(7,span['hi']+1))
 assert len(cards)==32 and len(set(cards))==32
def main():
 assert HTML.is_file(),'Missing built HTML'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 results={'browser':BROWSER,'games':[],'sizes':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=43000+match*1117
     page.add_init_script("let __s="+str(seed)+";Math.random=()=>((__s=(Math.imul(__s,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="sevens"]').first.click();verify(state(page))
      if match==1:
       for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        width=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        assert width<=2,('horizontal overflow',w,width)
        results['sizes'].append(w)
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,title in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-sevens-'+title+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      clicks=0;bots=0;reloads=0
      for step in range(20000):
       s=state(page)
       if step%19==0:verify(s)
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        page.locator('[data-action="next-round"]').first.click();clicks+=1;continue
       if s['turn']!=0:
        page.clock.fast_forward(1200);bots+=1;assert not errors,errors;continue
       if (clicks>=4 and reloads==0) or (clicks>=12 and reloads==1):
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap
        resume_saved_game(page)
        reloads+=1;s=state(page)
       if s['phase']=='auction':page.locator('[data-sevens-bid="pass"]').first.click()
       else:
        if len(s['hands'][0])==2 and page.locator('[data-action="sevens-announce"]:not([disabled])').count():
         page.locator('[data-action="sevens-announce"]').first.click()
        cards=page.locator('[data-card]:not([disabled])')
        if cards.count():cards.first.click()
        else:page.locator('[data-action="pass"]').first.click()
       clicks+=1;assert not errors,errors
      else:raise AssertionError('Game43 complete UI game stalled')
      s=state(page);verify(s)
      assert s['phase']=='over' and max(s['scores'])>=500 and reloads==2
      assert len(saved(page).get('records',[]))==1 and not errors
      results['games'].append({'game':match,'clicks':clicks,'bots':bots,'reloads':reloads,'score':s['scores'],'PASS':True})
     finally:
      results['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(results['games'])==2 and len(results['sizes'])==13 and not results['errors']
 print(json.dumps(results,ensure_ascii=False,indent=2))
 print('PASS Game43 two complete real browser games, 13 viewports, native localStorage')
if __name__=='__main__':main()
