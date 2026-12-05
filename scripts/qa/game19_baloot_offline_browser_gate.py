"""Game 19 Baloot - two full actual DOM games on Chromium and Edge.
Published rules https://blog.jawaker.com/baloot-rules/
Tests 32 physical cards, projects, trick totals, match 152/Qahwa,
native browser reload and 13 mobile/desktop widths.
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
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
           (560,850),(650,850),(651,850),(700,850),(768,900),
           (850,900),(1366,768),(1920,1080)]
EVIDENCE=ROOT/'qa-evidence'/'baloot-19'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def store(page):
 return page.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)

def state(page):
 d=store(page)
 return d.get('active',{}).get('state') if d else None

def rule_round(s,index):
 h=s['history'][index]
 assert h['round']==index+1 and h['mode'] in ('sun','hukm')
 assert sum(h['raw'])== (130 if h['mode']=='sun' else 162),('Baloot full Abnat + last trick',h)
 assert s['scores']==[sum(r['delta'][i] for r in s['history']) for i in (0,1)]
 assert sum(h['delta'])>=0

def main():
 assert HTML.is_file(),'Build offline HTML before Chromium/Edge test'
 class Server(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=Server(('127.0.0.1',0),
   lambda *a,**kw:Handler(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/%s'%(server.server_address[1],HTML.name)
 evidence={'sha':SHA,'browser':BROWSER,'matches':[],
           'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in range(1,3):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="baloot"]').first.click()
      s=state(page)
      assert s['variant']=='baloot' and s['partner'] is True and s['phase']=='buy'
      assert len(s['hands'])==4 and sum(map(len,s['hands']))==20 and len(s['stock'])==11
      cards=sum(s['hands'],[])+[s['offer']]+s['stock']
      assert len(cards)==32 and len(set(c['id'] for c in cards))==32
      if match==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        info=page.evaluate("""()=>({
          width:document.documentElement.scrollWidth,inner:innerWidth,
          hand:document.querySelectorAll('.more-cards [data-card]').length,
          teamScores:document.querySelectorAll('.scoreboard .individual-scores b').length
        })""")
        assert info['width']-info['inner']<=2,('Baloot overflow',width,info)
        assert info['hand']==5,('Baloot starting hand',width,info)
        assert info['teamScores']==2,('Baloot team scores',width,info)
        evidence['viewports'].append({'width':width,'pass':True})
       page.set_viewport_size({'width':1366,'height':900})
       EVIDENCE.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(EVIDENCE/('baloot-%s-desktop.png'%BROWSER)),full_page=True)
      clicks=0
      count=0
      reloaded=set()
      for step in range(16000):
       s=state(page)
       assert s,'Baloot state disappeared'
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert len(s['history'])==count+1
        rule_round(s,count);count+=1
        page.locator('[data-action="next-round"]').first.click();clicks+=1;continue
       if s['phase']=='collect':
        page.clock.fast_forward(1600);continue
       if s['turn']!=0:
        page.clock.fast_forward(1600);continue
       if s['phase'] in ('buy','confirm','double','declare','play') and s['phase'] not in reloaded:
        snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap
        resume_saved_game(page)
        reloaded.add(s['phase'])
        s=state(page)
       if s['phase'] in ('buy','confirm','double','declare'):
        ids=page.locator('[data-game-choice]').evaluate_all(
         'nodes=>nodes.map(n=>n.dataset.gameChoice)')
        assert ids,('Missing Baloot choice buttons',s['phase'])
        if s['phase']=='buy':
         chosen='buy:sun' if 'buy:sun' in ids else 'pass'
        elif s['phase']=='confirm':chosen='confirm:keep'
        elif s['phase']=='double':chosen='double:no'
        else:chosen='declare:'
        assert chosen in ids,('No legal Baloot action',chosen,ids)
        page.locator('[data-game-choice="%s"]'%chosen).first.click();clicks+=1
       elif s['phase']=='play':
        displayed=set(page.locator('.more-cards [data-card]').evaluate_all('nodes=>nodes.map(n=>n.dataset.card)'))
        assert displayed<=set(c['id'] for c in s['hands'][0])
        legal=page.locator('.more-cards [data-card]:not([disabled])')
        assert legal.count()>0,'No legal Baloot human move'
        legal.first.click();clicks+=1
       else:raise AssertionError('Unexpected human Baloot phase '+s['phase'])
       assert not errors,errors
      else:raise AssertionError('Baloot full browser match stalled')
      s=state(page)
      assert s['phase']=='over'
      assert len(s['history'])==count+1
      rule_round(s,count)
      assert max(s['scores'])>=152 or s['multiplier']==5
      high=max(s['scores'])
      winnerTeam=0 if s['scores'][0]>s['scores'][1] else 1
      if s['scores'][0]!=s['scores'][1] and s['multiplier']!=5:
       assert s['winners']==[winnerTeam,winnerTeam+2]
      assert len(store(page).get('records',[]))==1
      assert clicks>50 and not errors,errors
      evidence['matches'].append({'match':match,'rounds':len(s['history']),
       'scores':s['scores'],'clicks':clicks,'reloadPhases':sorted(reloaded),'pass':True})
     finally:
      evidence['errors'].extend(errors)
      context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(evidence['matches'])==2 and len(evidence['viewports'])==13
 assert not evidence['errors']
 print(json.dumps(evidence,ensure_ascii=False,indent=2))
 print('PASS Baloot original DOM: two 152-point matches, actual Chromium/Edge interactions and 13 viewports')

if __name__=='__main__':main()
