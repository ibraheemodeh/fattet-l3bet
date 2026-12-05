"""Game23 Egyptian Tarneeb — complete real Chromium/Edge 31/41 matches.
Jawaker: https://blog.jawaker.com/tarneeb-egyptian-rules/
Uses original HTML DOM card/auction buttons, real target selector and
native reload, 13 viewport sizes, 52 physical cards and team score.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
EVIDENCE=ROOT/'qa-evidence'/'egyptian-23'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def store(p):
 return p.evaluate("""k=>JSON.parse(localStorage.getItem(k)||'null')""",KEY)
def state(p):
 d=store(p)
 return d['active']['state'] if d and d.get('active') else None

def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 svr=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=svr.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(svr.server_address[1],HTML.name)
 proof={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for n,goal in ((1,31),(2,41)):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="egyptian"]').first.click()
      if goal==41:
       page.locator('[data-egyptian-target="41"]').first.click()
       page.locator('[data-new-egyptian-target="41"]').first.click()
      s=state(page)
      assert s['variant']=='egyptian' and s['partner'] is True and s['kind']=='auction'
      assert s['target']==goal and s['randomDealer'] is True
      assert s['count']==4 and s['phase']=='auction'
      assert sorted(len(h) for h in s['hands'])==[13]*4
      assert len(set(c['id'] for h in s['hands'] for c in h))==52
      if n==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        view=page.evaluate("""()=>({
         width:document.documentElement.scrollWidth,inner:innerWidth,
         hand:document.querySelectorAll('.more-cards [data-card]').length,
         scores:document.querySelectorAll('.scoreboard .individual-scores b').length
        })""")
        assert view['width']-view['inner']<=2,('Egyptian Tarneeb overflow',w,view)
        assert view['hand']==13 and view['scores']==2,('Egyptian cards/teams',w,view)
        proof['viewports'].append({'width':w,'pass':True})
       page.set_viewport_size({'width':1366,'height':900})
       EVIDENCE.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(EVIDENCE/('egyptian-%s-desktop.png'%BROWSER)),full_page=True)
      clicks=0;rounds=0;reloads=set();bids=0
      for step in range(24000):
       s=state(page)
       assert s,'Original Egyptian Tarneeb state lost'
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert s['scores']==[sum(x['delta'][t] for x in s['history']) for t in (0,1)]
        rounds+=1
        page.locator('[data-action="next-round"]').first.click();clicks+=1
        continue
       if s['phase']=='collect':
        page.clock.fast_forward(1600);continue
       if s['turn']!=0:
        page.clock.fast_forward(1600);continue
       if s['phase'] in ('auction','play') and s['phase'] not in reloads:
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap
        resume_saved_game(page)
        reloads.add(s['phase']);s=state(page)
       if s['phase']=='auction':
        ids=page.locator('[data-game-choice]').evaluate_all(
         'x=>x.map(v=>v.dataset.gameChoice)')
        assert 'pass' in ids
        bidsAvailable=[x for x in ids if x.startswith('bid:')]
        chosen=bidsAvailable[0] if bidsAvailable else 'pass'
        page.locator('[data-game-choice="%s"]'%chosen).first.click()
        bids+=chosen!='pass'
        clicks+=1
       elif s['phase']=='play':
        shown=set(page.locator('.more-cards [data-card]').evaluate_all(
         'x=>x.map(v=>v.dataset.card)'))
        own={c['id'] for c in s['hands'][0]}
        assert shown<=own
        legal=page.locator('.more-cards [data-card]:not([disabled])')
        assert legal.count()>0,'Egyptian human must have legal move'
        legal.first.click();clicks+=1
       else:raise AssertionError('Unknown Egyptian Tarneeb human phase '+s['phase'])
       assert not errors,errors
      else:raise AssertionError('Egyptian Tarneeb 31/41-point DOM match stalled')
      s=state(page)
      assert s['phase']=='over'
      assert max(s['scores'])>=goal and s['target']==goal
      assert s['scores']==[sum(x['delta'][t] for x in s['history']) for t in (0,1)]
      high=max(s['scores'])
      assert s['winners']==[p for p in range(4) if s['scores'][p%2]==high]
      assert len(store(page).get('records',[]))==1
      assert len(reloads)==2 and clicks>40 and rounds>=1 and not errors
      proof['matches'].append({'goal':goal,'rounds':len(s['history']),
       'scores':s['scores'],'clicks':clicks,'humanBids':bids,'nativeReload':sorted(reloads),'pass':True})
     finally:
      proof['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:svr.shutdown();svr.server_close()
 assert len(proof['matches'])==2 and len(proof['viewports'])==13
 assert not proof['errors']
 print(json.dumps(proof,ensure_ascii=False,indent=2))
 print('PASS Game23 Egyptian Tarneeb: 31/41 real Chromium Edge DOM games, 13 widths and native save')
if __name__=='__main__':main()
