"""Game50 Minesweeper: real local 5-minute HTML practice, Chromium/Edge.
Official Jawaker describes 2-player identical-grid scoring. This gate tests
solo practice ONLY, not opponent equivalence or live competition.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'mines-50'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(p):return p.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",KEY)
def state(p):
 d=saved(p)
 return d['active']['state'] if d and d.get('active') else None
def check(s):
 assert s and s['kind']=='mines' and s['variant']=='jawaker-timed-practice'
 assert s['width']==10 and s['height']==25 and s['bombs']==40
 assert len(s['cells'])==250 and 0<=s['lives']<=3
 assert 0<=s['timeRemaining']<=300
 opened=sum(c['open'] and not c['mine'] for c in s['cells'])
 hits=sum(c['open'] and c['mine'] for c in s['cells'])
 assert opened==s['opened'] and hits==s['hits']
 assert s['score']==10*opened-100*hits
 if s['started']:assert sum(c['mine'] for c in s['cells'])==40
 if s['phase']=='over':assert s['totalScore']==s['score']+s['timeBonus']
def main():
 assert HTML.is_file(),'run npm run build:web'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 report={'game':50,'sha':SHA,'browser':BROWSER,'sessions':[],'viewports':[],'errors':[],
         'scope':'solo timed score, no shared rival grid or multiplayer'}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for attempt in [1,2]:
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=50000+attempt*1007
     page.add_init_script("let __seed="+str(seed)+";Math.random=()=>((__seed=(Math.imul(__seed,1664525)+1013904223)>>>0)/4294967296);")
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="mines"]').first.click()
      assert state(page)['variant']=='classic'
      page.locator('[data-action="mines-mode"]').first.click()
      page.locator('[data-action="mines-timed"]').first.click()
      page.locator('[data-new-mines-mode="timed"]').first.click()
      check(state(page))
      assert page.locator('.mine-grid-practice .mine-cell').count()==250
      assert '05:00' in page.locator('.mine-timer').inner_text()
      if attempt==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        info=page.evaluate("""()=>({
          inner:innerWidth,doc:document.documentElement.scrollWidth,
          cells:document.querySelectorAll('.mine-grid-practice .mine-cell').length,
          clock:!!document.querySelector('.mine-timer')
        })""")
        assert info['cells']==250 and info['clock'],('board missing',w,info)
        assert info['doc']-info['inner']<=2,('horizontal overflow',w,info)
        report['viewports'].append({'width':w,'height':h,'PASS':True})
       OUT.mkdir(parents=True,exist_ok=True)
       for w,h,label in [(1366,900,'desktop'),(390,844,'mobile')]:
        page.set_viewport_size({'width':w,'height':h})
        page.screenshot(path=str(OUT/(BROWSER+'-mines-'+label+'.png')),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      page.locator('[data-mine="0"]').first.click()
      s=state(page);check(s)
      assert s['started'] and s['cells'][0]['open'] and not s['cells'][0]['mine']
      idx=next(i for i,c in enumerate(s['cells']) if not c['open'])
      page.locator('[data-action="flag-mode"]').first.click()
      page.locator('[data-mine="%d"]'%idx).first.click()
      assert state(page)['cells'][idx]['flag'] is True
      page.locator('[data-action="flag-mode"]').first.click()
      reloads=0
      for cycle in [1,2]:
       old=json.dumps(state(page),sort_keys=True,ensure_ascii=False)
       page.reload(wait_until='domcontentloaded')
       assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==old
       resume_saved_game(page)
       reloads+=1
       s=state(page);check(s)
       safe=next((i for i,c in enumerate(s['cells']) if not c['open'] and not c['flag'] and not c['mine']),None)
       if safe is not None:
        page.locator('[data-mine="%d"]'%safe).first.click()
        check(state(page))
       assert not errors,errors
      page.clock.fast_forward(301000)
      page.clock.run_for(1500)
      s=state(page);check(s)
      assert s['phase']=='over' and s['timedOut'] and s['timeRemaining']==0
      assert s['totalScore']==s['score'] and s['timeBonus']==0
      assert page.locator('.result-panel .score-team b').count()==1, 'solo score missing from results'
      shown=int(page.locator('.result-panel .score-team b').inner_text())
      assert shown==s['totalScore'], ('HTML solo points mismatch',shown,s['totalScore'])
      assert '00:00' in page.locator('.mine-timer').inner_text()
      assert len(saved(page).get('records',[]))==1,'one recorded timed match'
      frozen=json.dumps(s,sort_keys=True,ensure_ascii=False)
      page.clock.run_for(1200)
      assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==frozen
      report['sessions'].append({'number':attempt,'completed':'TIMEOUT','score':s['score'],
        'reloads':reloads,'PASS':True})
     finally:
      report['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(report['sessions'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game50 Mines local timed HTML sessions on '+BROWSER)
if __name__=='__main__':main()
