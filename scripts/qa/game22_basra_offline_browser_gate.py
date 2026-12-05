"""Game22 Jawaker Basra real Chromium/Edge complete two-player 121-point match.
Reference: https://blog.jawaker.com/basra-rules/
Exercises original UI card selection and capture, 4+4+4 dealt, 121 scoring,
all 52 cards accounted, native localStorage reload, 13 viewports, no JS errors.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
EVIDENCE=ROOT/'qa-evidence'/'basra-22'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def store(page):
 return page.evaluate("""k=>JSON.parse(localStorage.getItem(k)||'null')""",KEY)
def state(page):
 d=store(page)
 return d['active']['state'] if d and d.get('active') else None

def conserved(s):
 allcards=sum(s['hands'],[])+s['stock']+s['table']+sum(s['captured'],[])
 assert len(allcards)==52
 assert len({c['id'] for c in allcards})==52

def main():
 assert HTML.is_file(),'Build web before full Basra DOM match'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 proof={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for n in (1,2):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda exc:errors.append(str(exc)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="basra"]').first.click()
      s=state(page)
      assert s and s['kind']=='basra' and s['phase']=='play'
      assert s['target']==121 and s['round']==1
      assert list(map(len,s['hands']))==[4,4]
      assert len(s['table'])==4 and len(s['stock'])==40
      assert all(c['r']!=11 and not (c['r']==7 and c['s']=='D') for c in s['table'])
      conserved(s)
      if n==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        v=page.evaluate("""()=>({
          inner:innerWidth,
          scroll:document.documentElement.scrollWidth,
          hand:document.querySelectorAll('[data-basra-card]').length,
          floor:document.querySelectorAll('.basra-floor .playing-card').length
        })""")
        assert v['scroll']-v['inner']<=2,('Basra overflow',w,v)
        assert v['hand']==4 and v['floor']==4,('Basra initial floor/hand',w,v)
        proof['viewports'].append({'width':w,'pass':True})
       page.set_viewport_size({'width':1366,'height':900})
       EVIDENCE.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(EVIDENCE/('basra-%s-desktop.png'%BROWSER)),full_page=True)
      clicks=0
      rounds=0
      reloads=0
      picked=0
      basras=0
      for step in range(13000):
       s=state(page)
       assert s,'Basra state disappeared'
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert len(s['history'])==rounds+1
        assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(2)]
        rounds+=1
        page.locator('[data-action="next-round"]').first.click()
        clicks+=1
        continue
       assert s['phase']=='play','Basra has no other phases'
       if s['turn']==0:
        if reloads==0:
         snapshot=json.dumps(s,ensure_ascii=False,sort_keys=True)
         page.reload(wait_until='domcontentloaded')
         assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==snapshot
         resume_saved_game(page)
         reloads+=1
         s=state(page)
        own={c['id'] for c in s['hands'][0]}
        shown=set(page.locator('[data-basra-card]').evaluate_all('n=>n.map(e=>e.dataset.basraCard)'))
        assert own==shown,'human Basra cards were leaked or hidden'
        chosen=s['hands'][0][0]['id']
        page.locator('[data-basra-card="%s"]'%chosen).first.click()
        button=page.locator('[data-action="basra-play"]').first
        assert not button.is_disabled()
        button.click()
        clicks+=2
        s=state(page)
        if s['lastMove'] and s['lastMove']['p']==0:
         picked+=len(s['lastMove']['picked'])
         basras+=int(s['lastMove']['basra'])
       else:
        page.clock.fast_forward(1600)
       if step%30==0:conserved(state(page))
       assert not errors,errors
      else:raise AssertionError('Basra real web match stalled before 121')
      s=state(page)
      assert s['phase']=='over'
      assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(2)]
      assert max(s['scores'])>=121 and s['scores'][0]!=s['scores'][1]
      assert s['winners']==[0 if s['scores'][0]>s['scores'][1] else 1]
      conserved(s)
      assert len(store(page).get('records',[]))==1
      assert clicks>40 and rounds>=1 and reloads>0 and not errors
      proof['matches'].append({'number':n,'rounds':len(s['history']),'scores':s['scores'],
        'humanClicks':clicks,'capturedByHuman':picked,'basras':basras,'reloads':reloads,'pass':True})
     finally:
      proof['errors']+=errors
      context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(proof['matches'])==2 and len(proof['viewports'])==13
 assert not proof['errors']
 print(json.dumps(proof,ensure_ascii=False,indent=2))
 print('PASS Game22 Basra: two complete 121-point real Chromium/Edge matches and 13 viewport QA')
if __name__=='__main__':main()
