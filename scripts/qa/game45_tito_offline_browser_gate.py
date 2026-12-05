"""Game45 Jawaker Tito: real standalone HTML, Chromium/Edge complete matches.
Official rules: https://blog.jawaker.com/tito-rules/
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1';BROWSER=os.environ.get('QA_BROWSER','chromium')
SIZES=[(320,740),(360,800),(375,812),(390,844),(414,896),(560,850),(650,850),
 (651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def stored(page):return page.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(page):return stored(page)['active']['state']
def verify(s):
 assert s['kind']=='baloot' and s['variant']=='tito'
 assert s['phase'] in ('buy','confirm','double','declare','play','collect','roundEnd','over')
 assert len(s['hands'])==4 and len(s['scores'])==2
 assert s['dealer'] in range(4) and s['turn'] in range(4)
 if s['mode']=='tito':assert s['trump'] is None
 if s['phase']=='buy':
  cards=[c['id'] for h in s['hands'] for c in h]+[s['offer']['id']]+[c['id'] for c in s['stock']]
  assert len(cards)==32 and len(set(cards))==32
 if s['phase'] in ('double','declare','play','collect','roundEnd','over'):
  assert s['buyer'] in range(4)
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
     seed=45000+match*1117
     page.add_init_script("let __seed="+str(seed)+";Math.random=()=>((__seed=(Math.imul(__seed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="tito"]').first.click()
      verify(state(page))
      if match==1:
       for w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        extent=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        assert extent<=2,('Tito horizontal overflow',w,extent)
        result['viewports'].append(w)
       out=ROOT/'qa-evidence'/'tito-45';out.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(out/(BROWSER+'-tito-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      actions=bots=reloads=0;seen_tito_rounds=set()
      for step in range(24000):
       s=state(page);verify(s)
       if s['phase']=='over':break
       if s['mode']=='tito' and s['phase'] in ('double','declare','play','collect','roundEnd'):
        seen_tito_rounds.add(s['round'])
       if s['phase']=='roundEnd':
        page.locator('[data-action="next-round"]').first.click();actions+=1;continue
       if s['phase']=='collect' or s['turn']!=0:
        page.clock.fast_forward(1400);bots+=1
        assert not errors,errors;continue
       if (actions>=4 and reloads==0) or (actions>=14 and reloads==1):
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap,'Tito localStorage lost state'
        resume_saved_game(page);reloads+=1
        s=state(page)
       if s['phase']=='buy':
        choice=page.locator('[data-game-choice="buy:tito"]:not([disabled])')
        assert choice.count()>0,'Tito must be offered above Sun/Hukm'
        choice.first.click()
       elif s['phase']=='confirm':
        choice=page.locator('[data-game-choice="confirm:tito"]:not([disabled])')
        if not choice.count():choice=page.locator('[data-game-choice="confirm:keep"]:not([disabled])')
        assert choice.count()>0,'Tito confirm option missing'
        choice.first.click()
       elif s['phase']=='double':
        assert page.locator('[data-game-choice="double:closed"]').count()==0,'Tito double must be open'
        choice=page.locator('[data-game-choice="double:no"]:not([disabled])')
        assert choice.count()>0,'Tito double response missing'
        choice.first.click()
       elif s['phase']=='declare':
        choice=page.locator('[data-game-choice="declare:"]:not([disabled])')
        if not choice.count():choice=page.locator('[data-game-choice]:not([disabled])')
        assert choice.count()>0,'Tito declaration option missing'
        choice.first.click()
       elif s['phase']=='play':
        legal=page.locator('[data-card]:not([disabled])')
        assert legal.count()>0,('No legal Tito card for human',s['phase'])
        legal.first.click()
       else:raise AssertionError('unexpected human phase '+s['phase'])
       actions+=1
       assert not errors,errors
      else:raise AssertionError('Tito browser match did not finish')
      s=state(page);verify(s)
      assert s['phase']=='over' and reloads==2
      assert seen_tito_rounds,'browser match never entered Tito contract'
      assert len(stored(page).get('records',[]))==1 and not errors
      result['games'].append({'match':match,'actions':actions,'botSteps':bots,'reloads':reloads,'titoRounds':len(seen_tito_rounds),'scores':s['scores'],'PASS':True})
     finally:result['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['games'])==2 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game45 two complete Tito HTML matches, 13 viewports, localStorage in '+BROWSER)
if __name__=='__main__':main()
