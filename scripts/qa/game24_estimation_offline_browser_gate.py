"""Game 24 Estimation — real Chromium / Edge 18-round offline UI acceptance.

Official Jawaker Estimation:
https://blog.jawaker.com/estimation-rules/
https://blog.jawaker.com/en/estimation-rules-en/
Original HTML DOM and native localStorage; no mocked clicks or browser scripting
of the engine. Independent final-round score oracle derives from native game state.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/'estimation-24'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
FIXED=['N','S','H','D','C']

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def saved(page):
 return page.evaluate("""k=>JSON.parse(localStorage.getItem(k)||'null')""",KEY)

def state(page):
 d=saved(page)
 return d['active']['state'] if d and d.get('active') else None

def oracle(prev,now):
 won=[prev['bids'][p]==prev['taken'][p] for p in range(4)]
 total=sum(won)
 over=sum(prev['bids'])>13
 expected=[0]*4
 if total:
  for p in range(4):
   n=prev['bids'][p]
   bonus=(10 if p==prev['bidder'] or n==prev['bid'] else 0)
   bonus+=prev['risk'][p]*10
   bonus+=(25 if over else 33) if prev['dash'][p] else 0
   expected[p]=((10+n+bonus+(10 if total==1 else 0)) if won[p]
    else (-abs(n-prev['taken'][p])-bonus-(10 if total==3 else 0)))*prev['carry']
 assert now['history'][-1]['delta']==expected,('Estimation golden round',expected,prev,now)
 assert now['carry']==(1 if total else prev['carry']*2)
 assert now['scores']==[
  sum(h['delta'][p] for h in now['history']) for p in range(4)
 ]
 assert sum(prev['taken'])==13
 assert now['history'][-1]['bids']==prev['bids']

def browser_main():
 assert HTML.is_file(),'Offline HTML missing; build web first'
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 report={'sourceSha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
    else pw.chromium.launch(headless=True))
   try:
    for run in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     page.clock.install()
     errs=[]
     page.on('pageerror',lambda error:errs.append(str(error)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="estimation"]').first.click()
      s=state(page)
      assert s and s['variant']=='estimation' and s['kind']=='auction'
      assert s['partner'] is False and s['phase']=='dash'
      assert sorted(map(len,s['hands']))==[13]*4
      assert len({c['id'] for hand in s['hands'] for c in hand})==52
      if run==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        layout=page.evaluate("""()=>({
          width:document.documentElement.scrollWidth,inner:innerWidth,
          hand:document.querySelectorAll('.more-cards [data-card]').length,
          scores:document.querySelectorAll('.scoreboard .individual-scores b').length
        })""")
        assert layout['width']-layout['inner']<=2,('horizontal overflow',w,layout)
        assert layout['hand']==13 and layout['scores']==4,('cards or scores',w,layout)
        report['viewports'].append({'width':w,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-estimation-desktop.png'%BROWSER)),full_page=True)
      confirmed=0
      clicks=0
      reloads=set()
      dashboard=[]
      last_complete=None
      human_dash=False
      risk_clicked=False
      for step in range(25000):
       s=state(page)
       if s is None:raise AssertionError('Estimation active state lost')
       if s['phase']=='over':
        break
       if s['phase']=='roundEnd':
        assert len(s['history'])==confirmed+1
        if last_complete is not None and last_complete['round']==confirmed+1:
         oracle(last_complete,s)
         last_complete=None
        assert s['round']<=17
        confirmed+=1
        page.locator('[data-action="next-round"]').first.click()
        clicks+=1
        continue
       if s['phase']=='collect':
        # Only the final trick ends the round. Check every score against
        # a separate formula before the asynchronous bot collection.
        if all(len(h)==0 for h in s['hands']):
         last_complete=json.loads(json.dumps(s))
        page.clock.fast_forward(1600)
        continue
       if s['turn']!=0:
        page.clock.fast_forward(1600)
        continue
       if s['phase'] in ('dash','auction','estimate','play') and s['phase'] not in reloads:
        before=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        after=json.dumps(state(page),ensure_ascii=False,sort_keys=True)
        assert before==after,('Native localStorage altered state',s['phase'])
        resume_saved_game(page)
        reloads.add(s['phase'])
        s=state(page)
       choices=page.locator('[data-game-choice]').evaluate_all(
        'nodes=>nodes.map(x=>x.dataset.gameChoice)')
       if s['phase']=='dash':
        chosen='dash:yes' if run==2 and s['round']==1 and not human_dash and 'dash:yes' in choices else 'dash:no'
        if chosen=='dash:yes':human_dash=True
        page.locator('[data-game-choice="%s"]'%chosen).first.click()
        clicks+=1
       elif s['phase']=='auction':
        assert 'pass' in choices
        bids=[c for c in choices if c.startswith('bid:')]
        # Use genuine human bid in early round to cover the contract chooser.
        chosen=bids[0] if bids and s['round']%3==0 else 'pass'
        page.locator('[data-game-choice="%s"]'%chosen).first.click()
        clicks+=1
       elif s['phase']=='estimate':
        options=[x for x in choices if x.startswith('estimate:')]
        assert options,('No legal estimate',s)
        riski=[x for x in options if int(x.split(':')[2])>0]
        chosen=riski[0] if run==2 and not risk_clicked and riski else options[0]
        risk_clicked=risk_clicked or bool(chosen in riski)
        page.locator('[data-game-choice="%s"]'%chosen).first.click()
        clicks+=1
       elif s['phase']=='play':
        shown=set(page.locator('.more-cards [data-card]').evaluate_all(
         'nodes=>nodes.map(n=>n.dataset.card)'))
        own={c['id'] for c in s['hands'][0]}
        assert shown<=own,('Opponents revealed',s)
        legal=page.locator('.more-cards [data-card]:not([disabled])')
        assert legal.count()>0,('Human missing legal card',s)
        legal.first.click()
        clicks+=1
       else:raise AssertionError('Unexpected human phase '+s['phase'])
       assert not errs,errs
      else:raise AssertionError('18-round real Estimation match stalled')
      s=state(page)
      assert s['phase']=='over' and s['round']==18
      assert len(s['history'])==18 and confirmed==17
      if last_complete is not None and last_complete['round']==18:
       oracle(last_complete,s)
      assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(4)]
      for r,h in enumerate(s['history'],start=1):
       assert h['round']==r and sum(h['taken'])==13
       if r>=14:assert h['trump']==FIXED[r-14] or h['bid']>=8
      high=max(s['scores'])
      winners=[p for p,v in enumerate(s['scores']) if v==high]
      assert s['winners']==winners and s['draw']==(len(winners)==4)
      assert len(saved(page).get('records',[]))==1
      assert {'dash','auction','play'}<=reloads and clicks>60
      assert not errs
      report['matches'].append({'number':run,'rounds':18,'tricks':234,
        'humanClicks':clicks,'nativeReloads':sorted(reloads),
        'dashCallFromHuman':human_dash,'riskFromHuman':risk_clicked,
        'scores':s['scores'],'PASS':True})
     finally:
      report['errors']+=errs
      ctx.close()
   finally:browser.close()
 finally:
  server.shutdown();server.server_close()
 assert len(report['matches'])==2 and len(report['viewports'])==13
 assert not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game24 Estimation 18-round actual Chromium Edge DOM matches, native storage, 13 viewports')

if __name__=='__main__':browser_main()
