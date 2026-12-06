"""Game21 Bent Al Sabeet — real Chromium/Edge complete 151-point matches.
Jawaker: https://blog.jawaker.com/bent-sabeet-rules/
Actual DOM exchanges, optional Q/D10 declarations, no-trick Minus,
native save/reload, 13 mobile/desktop viewports, four solo players.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
EVIDENCE=ROOT/'qa-evidence'/'bent-sabeet-21'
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
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 proof={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     context=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=context.new_page()
     page.clock.install()
     errors=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="bent"]').first.click()
      s=state(page)
      assert s['variant']=='bent' and s['partner'] is False and s['phase']=='exchange'
      assert sorted(map(len,s['hands']))==[13]*4
      assert len(set(c['id'] for hand in s['hands'] for c in hand))==52
      if match==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        view=page.evaluate("""()=>({
         inner:innerWidth,
         width:document.documentElement.scrollWidth,
         hand:document.querySelectorAll('.more-cards [data-more-card],.more-cards [data-card]').length,
         scores:document.querySelectorAll('.scoreboard .individual-scores b').length
        })""")
        assert view['width']-view['inner']<=2,('horizontal overflow',w,view)
        assert view['hand']==13 and view['scores']==4
        hint_gap=page.evaluate("""()=>{
          const felt=document.querySelector('.more-felt');
          const hint=document.querySelector('.penalty-exchange-hint');
          return felt&&hint?hint.getBoundingClientRect().top-felt.getBoundingClientRect().bottom:-1;
        }""")
        assert hint_gap>=12,('exchange prompt must be separated from table',w,hint_gap)
        proof['viewports'].append({'width':w,'pass':True})
       page.set_viewport_size({'width':1366,'height':900})
       EVIDENCE.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(EVIDENCE/('bent-%s-desktop.png'%BROWSER)),full_page=True)
      seen=0
      clicks=0
      declarations=0
      reloads=set()
      for step in range(16000):
       s=state(page)
       assert s,'original localStorage state missing'
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert len(s['history'])==seen+1
        assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(4)]
        seen+=1
        page.locator('[data-action="next-round"]').first.click();clicks+=1
        continue
       if s['phase']=='collect':
        page.clock.fast_forward(1600);continue
       if s['turn']!=0:
        page.clock.fast_forward(1600);continue
       if s['phase'] in ('exchange','declare','play') and s['phase'] not in reloads:
        before=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==before
        resume_saved_game(page)
        reloads.add(s['phase'])
        s=state(page)
       if s['phase']=='exchange':
        cards=sorted(s['hands'][0],key=lambda c:-c['r'])[:3]
        assert len(cards)==3
        for c in cards:
         page.locator('[data-more-card="%s"]'%c['id']).first.click();clicks+=1
        go=page.locator('[data-more-action="exchange"]').first
        assert not go.is_disabled()
        go.click();clicks+=1
       elif s['phase']=='declare':
        # The player declares their qualifying special card when present;
        # the separate Minus path is covered by the independent oracle.
        options=page.locator('input[name="penalty-double"]')
        if options.count() and match==2:
         options.first.check();declarations+=1
        page.locator('[data-more-action="penalty-declare"]').first.click()
        clicks+=1
       elif s['phase']=='play':
        shown=set(page.locator('.more-cards [data-card]').evaluate_all(
         'els=>els.map(e=>e.dataset.card)'))
        assert shown<={c['id'] for c in s['hands'][0]}
        legal=page.locator('.more-cards [data-card]:not([disabled])')
        assert legal.count()>0,'human has no legal follow-suit card'
        legal.first.click();clicks+=1
       else:raise AssertionError('Unknown human phase '+s['phase'])
       assert not errors,errors
      else:raise AssertionError('Bent Sabeet browser match stalled')
      s=state(page)
      assert s['phase']=='over'
      assert len(s['history'])==seen+1
      assert max(s['scores'])>=151
      smallest=min(s['scores'])
      assert s['scores'].count(smallest)==1
      assert s['winners']==[p for p in range(4) if s['scores'][p]==smallest]
      assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(4)]
      assert len(store(page).get('records',[]))==1
      assert len(reloads)==3 and clicks>70 and not errors
      proof['matches'].append({'match':match,'rounds':len(s['history']),
        'scores':s['scores'],'humanClicks':clicks,'nativeReload':sorted(reloads),
        'doubledByHuman':declarations,'PASS':True})
     finally:
      proof['errors']+=errors
      context.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(proof['matches'])==2 and len(proof['viewports'])==13
 assert not proof['errors']
 print(json.dumps(proof,ensure_ascii=False,indent=2))
 print('PASS Game21 Bent Sabeet real browser 151-point solo matches, 13 viewports, exchange and declare')
if __name__=='__main__':main()
