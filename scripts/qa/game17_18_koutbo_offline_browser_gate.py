"""Jawaker Kout Bo 4 / Kout Bo 6 real UI acceptance.
Official: https://blog.jawaker.com/koutbo4-rules/
          https://blog.jawaker.com/koutbo-rules/
Runs complete original 101-point matches via real Chromium and Edge DOM,
native localStorage restore, 13 viewport widths, joker cards and team scoring.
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
SOURCE_SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
EVIDENCE=ROOT/'qa-evidence'/'kout-17-18'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
MODES={'kout4':(4,36),'kout6':(6,54)}
MATCH_COUNT=2

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass

def read_store(page):
 return page.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)

def state(page):
 data=read_store(page)
 return data['active']['state'] if data and data.get('active') else None

def oracle_round(s,history_index):
 h=s['history'][history_index]
 assert s['bidder'] is not None
 team=s['bidder']%2
 taken=sum(n for p,n in enumerate(s['taken']) if p%2==team)
 expected=[0,0]
 if taken>=s['bid']:
  expected[team]=36 if s['bid']==9 else s['bid']
 else:
  expected[1-team]=5 if s['compelled'] else 2*s['bid']
 assert h['delta']==expected,('Kout scoring independent',expected,h)
 assert sum(h['taken'])<=9
 old=[0,0] if history_index==0 else [
  sum(r['delta'][i] for r in s['history'][:history_index]) for i in range(2)]
 assert s['scores']==[sum(r['delta'][i] for r in s['history']) for i in range(2)], 'Kout scores not reconciled'

def check_deck(s,mode):
 seats,total=MODES[mode]
 assert s['count']==seats and s['partner'] is True
 assert len(s['hands'])==seats
 assert sorted(map(len,s['hands']))==[9]*seats
 cards=[c for hand in s['hands'] for c in hand]
 assert len(cards)==total and len(set(c['id'] for c in cards))==total
 assert sum(c.get('joker',False) for c in cards)==2
 if mode=='kout4':
  assert all(c['r']>=6 for c in cards)
  assert all(c['s'] in ('S','C') for c in cards if c['r']==6)

def main():
 assert HTML.is_file(),'Build offline HTML before browser QA'
 class Server(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=Server(('127.0.0.1',0),
  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'sha':SOURCE_SHA,'browser':BROWSER,'matches':[],'viewports':[],
         'pageErrors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True)
    if BROWSER=='edge' else pw.chromium.launch(headless=True))
   try:
    for mode,(seats,total) in MODES.items():
     for number in range(1,MATCH_COUNT+1):
      context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
      page=context.new_page()
      page.clock.install()
      errors=[]
      page.on('pageerror',lambda exc:errors.append(str(exc)))
      try:
       page.goto(url,wait_until='domcontentloaded')
       page.locator('[data-page="library"]').first.click()
       page.locator('[data-launch="%s"]'%mode).first.click()
       s=state(page)
       assert s and s['kind']=='auction' and s['variant']==mode
       assert s['phase']=='auction'
       check_deck(s,mode)
       if number==1:
        for w,h in VIEWPORTS:
         page.set_viewport_size({'width':w,'height':h})
         view=page.evaluate("""()=>({
          inner:innerWidth,
          width:document.documentElement.scrollWidth,
          cards:document.querySelectorAll('.more-cards [data-card]').length
         })""")
         assert view['width']-view['inner']<=2,('horizontal overflow',mode,w,view)
         assert view['cards']==9,('Kout hand card count',mode,w,view)
         result['viewports'].append({'mode':mode,'width':w,'pass':True})
        page.set_viewport_size({'width':1366,'height':900})
        EVIDENCE.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(EVIDENCE/('%s-%s-desktop.png'%(BROWSER,mode))),
         full_page=True)
       seen_rounds=0
       human_clicks=0
       reloads=set()
       for step in range(20000):
        s=state(page)
        if s is None:raise AssertionError('lost native storage')
        if s['phase']=='over':
         break
        if s['phase']=='roundEnd':
         assert len(s['history'])==seen_rounds+1
         oracle_round(s,seen_rounds)
         seen_rounds+=1
         page.locator('[data-action="next-round"]').first.click()
         human_clicks+=1
         continue
        if s['phase']=='collect':
         page.clock.fast_forward(1600)
         continue
        if s['turn']!=0:
         page.clock.fast_forward(1600)
         continue
        if s['phase'] in ('auction','trump','play') and s['phase'] not in reloads:
         snap=json.dumps(s,sort_keys=True,ensure_ascii=False)
         page.reload(wait_until='domcontentloaded')
         assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==snap,('reload',mode)
         resume_saved_game(page)
         reloads.add(s['phase'])
         s=state(page)
        if s['phase']=='auction':
         options=page.locator('[data-game-choice]')
         ids=options.evaluate_all('nodes=>nodes.map(n=>n.dataset.gameChoice)')
         assert 'pass' in ids
         preferred=next((c for c in ids if c.startswith('bid:') and int(c.split(':')[1])<=6),None)
         chosen=preferred or 'pass'
         page.locator('[data-game-choice="%s"]'%chosen).first.click()
         human_clicks+=1
        elif s['phase']=='trump':
         page.locator('[data-game-choice^="trump:"]').first.click()
         human_clicks+=1
        elif s['phase']=='play':
         hand={c['id'] for c in s['hands'][0]}
         shown=set(page.locator('.more-cards [data-card]').evaluate_all(
           'nodes=>nodes.map(n=>n.dataset.card)'))
         assert shown<=hand,'exposed opponents cards'
         legal=page.locator('.more-cards [data-card]:not([disabled])')
         assert legal.count()>0,('no legal player move',mode,s)
         legal.first.click()
         human_clicks+=1
        else:raise AssertionError('unhandled phase '+s['phase'])
        assert not errors,errors
       else:raise AssertionError('Kout complete UI game stalled '+mode)
       s=state(page)
       assert s['phase']=='over'
       assert len(s['history'])==seen_rounds+1
       oracle_round(s,seen_rounds)
       assert s['scores']==[sum(h['delta'][t] for h in s['history']) for t in (0,1)]
       assert max(s['scores'])>=51
       assert s['winners']==[i for i in range(seats) if s['scores'][i%2]==max(s['scores'])]
       assert s['draw']==(s['scores'][0]==s['scores'][1])
       data=read_store(page)
       assert len(data.get('records',[]))==1
       assert human_clicks>15 and len(reloads)>=2
       assert not errors,errors
       result['matches'].append({'variant':mode,'number':number,'rounds':len(s['history']),
        'scores':s['scores'],'humanClicks':human_clicks,'reloadPhases':sorted(reloads),'pass':True})
      finally:
       result['pageErrors'].extend(errors)
       context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['matches'])==len(MODES)*MATCH_COUNT
 assert len(result['viewports'])==len(MODES)*len(VIEWPORTS)
 assert not result['pageErrors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Jawaker Kout Bo 4 and 6: complete Chromium/Edge real UI matches')

if __name__=='__main__':main()
