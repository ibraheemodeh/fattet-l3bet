"""Game29 Jawaker Concan real Chromium/Edge 51/71 complete five-round GUI gate.

Official: https://blog.jawaker.com/concan-rules/
Two real 5-round matches per browser using native original HTML controls,
52x2+2 jokers, original Rummy engine, 13 viewport widths and localStorage.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'concan-29'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def store(p):return p.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)
def state(p):
 data=store(p)
 return data['active']['state'] if data and data.get('active') else None
def physical(s):
 assert s and s['kind']=='rummy' and s['variant']=='concan'
 assert s['phase'] in ('discardFirst','draw','meld','roundEnd','over')
 assert s['turn'] in range(s['players'])
 piles=s['hands']+[s['stock'],s['discard']]+[g['cards'] for g in s['melds']]+[g['cards'] for g in s['pending']]
 cards=[c for group in piles for c in group]
 assert len(cards)==106,('Concan 106-card invariant',len(cards),s['phase'],s['round'])
 assert len({c['id'] for c in cards})==106
 assert len([c for c in cards if c.get('joker')])==2
 assert s['threshold'] in (51,71) and 1<=s['round']<=5

def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(srv.server_address[1],HTML.name)
 report={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for run,threshold in [(1,51),(2,71)]:
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page()
     # Keep seeded tests repeatable without changing the original UI or engine.
     seed=2900+run*9973
     page.add_init_script(
      "let __concanSeed="+str(seed)+";"+
      "Math.random=()=>((__concanSeed=(Math.imul(__concanSeed,1664525)+1013904223)>>>0)/4294967296);"
     )
     page.clock.install()
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="concan"]').first.click()
      if threshold==71:
       page.locator('[data-concan-mode="71"]').first.click()
       page.locator('[data-new-concan-mode="71"]').first.click()
      s=state(page);physical(s)
      assert s['players']==4 and s['partner'] is False and s['threshold']==threshold
      assert s['phase']=='discardFirst' and s['round']==1
      assert sorted(len(h) for h in s['hands'])==[14,14,14,15]
      if run==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        view=page.evaluate("""()=>({
         width:document.documentElement.scrollWidth,inner:innerWidth,
         cards:document.querySelectorAll('.more-cards [data-more-card]').length,
         scores:document.querySelectorAll('.scoreboard .individual-scores b').length
        })""")
        assert view['width']-view['inner']<=2,('Concan overflow',w,view)
        assert view['cards']==15 and view['scores']==4,('Concan initial UI',w,view)
        report['viewports'].append({'width':w,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-concan-desktop.png'%BROWSER)),full_page=True)
      human=0;bots=0;rounds=0;reloads=set();autoOpens=0
      for step in range(24000):
       s=state(page)
       if step%39==0:physical(s)
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        assert len(s['history'])==s['round']
        assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(4)]
        rounds+=1
        page.locator('[data-action="next-round"]').first.click()
        continue
       if s['turn']!=0:
        page.clock.fast_forward(1700);bots+=1
        continue
       if s['phase'] not in reloads:
        before=json.dumps(s,sort_keys=True,ensure_ascii=False)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),sort_keys=True,ensure_ascii=False)==before
        resume_saved_game(page)
        reloads.add(s['phase'])
        s=state(page)
       if s['phase']=='draw':
        page.locator('[data-game-choice="draw:stock"]').first.click()
        human+=1
       elif s['phase']=='meld' and page.locator('[data-game-choice="auto-open"]').count()>0:
        page.locator('[data-game-choice="auto-open"]').first.click()
        human+=1;autoOpens+=1
       elif s['phase'] in ('discardFirst','meld'):
        own=s['hands'][0]
        assert own,'Concan human must retain a card to discard'
        # Select a natural high-valued card to reduce the deadwood penalty.
        choice=sorted(own,key=lambda c: (c.get('joker',False),c['r'] if c['r']!=14 else 14),reverse=True)[0]
        card=page.locator('[data-more-card="%s"]'%choice['id'])
        assert card.count()==1,('Human original Concan card not found',choice['id'])
        card.first.click()
        discard=page.locator('[data-more-action="rummy-discard"]')
        assert discard.count()==1 and discard.is_enabled(),('Concan discard button disabled',s['phase'])
        discard.click()
        human+=2
       else:raise AssertionError('Unexpected live Concan phase '+s['phase'])
       assert not errors,errors
      else:raise AssertionError('Concan original 5-round browser game stalled')
      s=state(page);physical(s)
      assert s['phase']=='over' and s['round']==5 and len(s['history'])==5
      assert rounds==4 and s['threshold']==threshold
      assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in range(4)]
      lowest=min(s['scores'])
      assert s['winners']==[p for p in range(4) if s['scores'][p]==lowest]
      assert len(store(page).get('records',[]))==1
      assert {'discardFirst','draw','meld'}<=reloads
      assert human>30 and bots>30 and not errors
      report['matches'].append({'threshold':threshold,'rounds':5,'moves':step,
       'humanActions':human,'botTurns':bots,'autoOpen':autoOpens,'nativeReload':sorted(reloads),
       'scores':s['scores'],'PASS':True})
     finally:
      report['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(report['matches'])==2 and len(report['viewports'])==13 and not report['errors']
 print(json.dumps(report,ensure_ascii=False,indent=2))
 print('PASS Game29 Concan five-round 51/71 actual Chromium Edge DOM matches, 106-card invariant, 13 viewports')
if __name__=='__main__':main()
