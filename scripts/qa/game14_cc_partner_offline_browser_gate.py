"""Game 14 — real Chromium/Edge Complex CC solo four-kingdom browser acceptance.
Jawaker: https://blog.jawaker.com/cc-partner-rules/
No mocked DOM: all gameplay uses original buttons, native storage and bot timers.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium').lower()
SOURCE_SHA=os.environ.get('GITHUB_SHA','LOCAL_SOURCE_UNPINNED')
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
           (560,850),(650,850),(651,850),(700,850),(768,900),
           (850,900),(1366,768),(1920,1080)]
EVIDENCE=ROOT/'qa-evidence'/'cc-partner-14'

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):
  pass

def state(page):
 return page.evaluate("""key=>{
  const data=JSON.parse(localStorage.getItem(key)||'null');
  return data?.active?.state??null;
 }""",KEY)

def records(page):
 return page.evaluate("""key=>{
  const data=JSON.parse(localStorage.getItem(key)||'null');
  return data?.records||[];
 }""",KEY)

def check_kingdom(s,round_number):
 assert len(s['history'])>=round_number
 h=s['history'][round_number-1]
 assert h['round']==round_number
 assert h['contract']=='complex'
 assert sum(h['delta'])==-500,('King/Queens/Diamonds/Ltoosh totals',h)
 for p in range(4):
  assert h['scores'][p]==sum(x['delta'][p] for x in s['history'][:round_number])

def main():
 assert HTML.is_file(),'Build offline HTML before Game14 real browser QA'
 assert 'cc-partner' in HTML.read_text('utf-8')
 class ThreadServer(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=ThreadServer(('127.0.0.1',0),
  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 report={'sourceSha':SOURCE_SHA,'browser':BROWSER,'matches':[],
         'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True)
            if BROWSER=='edge' else pw.chromium.launch(headless=True))
   try:
    for match_number in range(1,5):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda exc:errors.append(str(exc)))
     try:
      page.goto(url,wait_until='domcontentloaded',timeout=20000)
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="cc-partner"]').first.click()
      if match_number==4:
       # Only fixture swap: ensure player0 owns 7♥ and K♥ for real DOM doubling,
       # keep 52 original unique physical cards and use production game engine.
       page.evaluate("""key=>{
        const data=JSON.parse(localStorage.getItem(key)),s=data.active.state;
        for(const [id,targetIndex] of [['H7',0],['H13',1]]){
          const owner=s.hands.findIndex(hand=>hand.some(c=>c.id===id));
          if(owner<0)throw Error('Missing '+id);
          const at=s.hands[owner].findIndex(c=>c.id===id);
          const prior=s.hands[0][targetIndex];
          s.hands[0][targetIndex]=s.hands[owner][at];
          s.hands[owner][at]=prior;
        }
        const cards=s.hands.flat();
        if(cards.length!==52||new Set(cards.map(c=>c.id)).size!==52)
          throw Error('Fixture violates original 52-card physical deck');
        s.king=0;s.turn=0;
        localStorage.setItem(key,JSON.stringify(data));
       }""",KEY)
       page.reload(wait_until='domcontentloaded')
       page.locator('[data-action="resume"]').first.click()
      initial=state(page)
      assert initial['variant']=='cc-partner'
      assert initial['partner'] is True
      assert initial['closedDoubling'] is False
      assert initial['kingdom']==1
      assert initial['remaining']==['complex']
      assert sorted(len(x) for x in initial['hands'])==[13]*4
      ids=[c['id'] for hand in initial['hands'] for c in hand]
      assert len(ids)==52 and len(set(ids))==52
      if match_number==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        info=page.evaluate("""()=>({
          pageWidth:document.documentElement.scrollWidth,
          viewport:window.innerWidth,
          hand:document.querySelectorAll('.hand [data-card]').length,
          scoreCount:document.querySelectorAll('.scoreboard .score-team b').length
        })""")
        assert info['pageWidth']-info['viewport']<=2,('overflow',width,info)
        assert info['hand']==13 and info['scoreCount']==2,('layout',width,info)
        report['viewports'].append({'width':width,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
      reloads=set()
      clicks=0
      confirmed=0
      doubled=False
      photographed=False
      for step in range(12000):
       s=state(page)
       assert s,'game was lost from localStorage'
       if s['phase']=='over':
        break
       if s['phase']=='collect':
        # Collection is an automatic engine timer, even when the winning seat is human.
        page.clock.fast_forward(1600)
        continue
       if s['phase']=='roundEnd':
        if len(s['history'])>confirmed:
         check_kingdom(s,confirmed+1)
         confirmed+=1
        assert s['remaining']==[],s['remaining']
        page.locator('[data-action="next-round"]').first.click()
        clicks+=1
        continue
       if s['phase']=='play' and not photographed and match_number==1:
        EVIDENCE.mkdir(parents=True,exist_ok=True)
        page.set_viewport_size({'width':390,'height':844})
        page.screenshot(path=str(EVIDENCE/('cc-partner-%s-mobile.png'%BROWSER)),full_page=True)
        page.set_viewport_size({'width':1366,'height':900})
        page.screenshot(path=str(EVIDENCE/('cc-partner-%s-desktop.png'%BROWSER)),full_page=True)
        photographed=True
       if s['turn']==0 and s['phase'] in ('contract','double','play') and s['phase'] not in reloads:
        before=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
        page.locator('[data-action="resume"]').first.click()
        reloads.add(s['phase'])
        s=state(page)
       if s['turn']==0:
        if s['phase']=='contract':
         assert s['remaining']==['complex']
         assert page.locator('[data-contract="sequence"]').count()==0
         page.locator('[data-contract="complex"]').first.click()
         clicks+=1
        elif s['phase']=='double':
         if match_number==4 and s['kingdom']==1:
          selector='input[name="double-card"][value="H13"]'
          assert page.locator(selector).count()==1,'human must own real K♥'
          page.locator(selector).check()
          doubled=True
         page.locator('[data-action="double"]').first.click()
         clicks+=1
        elif s['phase']=='play':
         own={c['id'] for c in s['hands'][0]}
         shown=set(page.locator('.hand [data-card]').evaluate_all(
            'nodes=>nodes.map(n=>n.dataset.card)'))
         assert shown<=own,'opponent hidden cards are exposed'
         legal=page.locator('.hand [data-card]:not([disabled])')
         assert legal.count()>0,'player must always have a legal follow-suit choice'
         legal.first.click()
         clicks+=1
        else:raise AssertionError('Unrecognized human phase '+s['phase'])
       else:
        page.clock.fast_forward(1600)
       assert not errors,errors
      else:
       raise AssertionError('Game14 four-kingdom browser match stalled')
      s=state(page)
      assert s['phase']=='over'
      assert s['partner'] is True
      assert s['kingdom']==4
      assert len(s['history'])==4
      for k in range(1,5):check_kingdom(s,k)
      assert sum(s['scores'])==-2000
      teams=[s['scores'][0]+s['scores'][2],s['scores'][1]+s['scores'][3]]
      winners=[i for i in range(4) if teams[i%2]==max(teams)]
      assert s['winners']==winners
      assert s['draw']==(teams[0]==teams[1])
      assert len(records(page))==1,'exactly one saved completed game'
      if match_number==4:
       assert doubled,'H13 must be doubled through live UI'
       assert s['history'][0]['delta'] and 'double' in reloads
      assert not errors
      report['matches'].append({'number':match_number,'kingdoms':4,'tricks':52,
         'reloads':sorted(reloads),'humanClicks':clicks,'teams':[s['scores'][0]+s['scores'][2],s['scores'][1]+s['scores'][3]],'H13Doubled':doubled,'PASS':True})
     finally:
      report['errors']+=errors
      context.close()
   finally:
    browser.close()
 finally:
  server.shutdown()
  server.server_close()
 assert len(report['matches'])==4
 assert len(report['viewports'])==13
 assert not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game14: four Complex CC complete matches, 52 tricks each, real GUI K-heart doubling, native storage, 13 viewports')

if __name__=='__main__':
 main()
