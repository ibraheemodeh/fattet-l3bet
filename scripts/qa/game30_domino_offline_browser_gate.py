"""Game30 Jawaker Domino two-player real Chromium/Edge offline UI acceptance.
Official: https://blog.jawaker.com/dominoes-rules/
Two complete original HTML 100-point matches per browser. Validate 28 physical
stones across chain/hands/stock, legal end matching, native localStorage,
drawing from stock, 13 viewport sizes and final independent round scores.
"""
import http.server,json,os,pathlib,socketserver,threading
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
KEY='fattet-l3bet-v1'
BROWSER=os.environ.get('QA_BROWSER','chromium')
SHA=os.environ.get('GITHUB_SHA','LOCAL_UNPINNED')
OUT=ROOT/'qa-evidence'/'domino-30'
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),
 (560,850),(650,850),(651,850),(700,850),(768,900),
 (850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def saved(p):
 return p.evaluate("""key=>JSON.parse(localStorage.getItem(key)||'null')""",KEY)
def state(p):
 d=saved(p)
 return d['active']['state'] if d and d.get('active') else None
def physical(s):
 assert s and s['kind']=='domino' and s['phase'] in ('play','roundEnd','over')
 assert s['count']==2 and s['partner'] is False and s['target']==100
 stones=[*s['stock'],*[t for h in s['hands'] for t in h],*s['chain']]
 assert len(stones)==28 and len({t['id'] for t in stones})==28
 assert all(0<=t['a']<=6 and 0<=t['b']<=6 for t in stones)
 for i in range(1,len(s['chain'])):assert s['chain'][i-1]['b']==s['chain'][i]['a']
 assert s['turn'] in (0,1)
 assert s['scores']==[sum(h['delta'][p] for h in s['history']) for p in (0,1)]
def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 result={'sha':SHA,'browser':BROWSER,'matches':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    for match in (1,2):
     ctx=browser.new_context(viewport={'width':1366,'height':900},locale='ar')
     page=ctx.new_page();page.clock.install()
     seed=3011+match*991
     page.add_init_script(
      "let __dominoSeed="+str(seed)+";"+
      "Math.random=()=>((__dominoSeed=(Math.imul(__dominoSeed,1664525)+1013904223)>>>0)/4294967296);"
     )
     errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
     try:
      page.goto(url,wait_until='domcontentloaded')
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="domino"]').first.click()
      s=state(page);physical(s)
      assert s['phase']=='play' and s['round']==1
      assert [len(h) for h in s['hands']]==[7,7] and len(s['stock'])==14
      if match==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({'width':w,'height':h})
        layout=page.evaluate("""()=>({
          width:document.documentElement.scrollWidth,inner:innerWidth,
          hand:document.querySelectorAll('.domino-hand [data-tile]').length,
          table:!!document.querySelector('.domino-table')
        })""")
        assert layout['width']-layout['inner']<=2,('Domino horizontal overflow',w,layout)
        assert layout['hand']==7 and layout['table'],('Domino initial hand/table',w,layout)
        result['viewports'].append({'width':w,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-domino-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-domino-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      clicks=0;rounds=0;draws=0;reloads=0;bots=0;twoSide=0
      for step in range(13000):
       s=state(page)
       if step%27==0:physical(s)
       if s['phase']=='over':break
       if s['phase']=='roundEnd':
        rounds+=1
        assert len(s['history'])==rounds
        page.locator('[data-action="next-round"]').first.click()
        continue
       if s['turn']==1:
        page.clock.fast_forward(1600);bots+=1
        continue
       if reloads<2 and clicks>3 and clicks%17==4:
        serial=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==serial
        resume_saved_game(page)
        reloads+=1;s=state(page)
       legal=page.locator('.domino-hand [data-tile]:not([disabled])')
       if legal.count():
        tile_id=legal.first.get_attribute('data-tile')
        assert any(t['id']==tile_id for t in s['hands'][0])
        previous=s['scores'][:]
        legal.first.click()
        if page.locator('dialog[open] [data-tile-side]').count():
         opts=page.locator('dialog[open] [data-tile-side]')
         chosen=opts.first
         chosen.click();twoSide+=1
        after=state(page)
        assert after['phase'] in ('play','roundEnd','over')
        assert any(t['id']==tile_id for t in after['chain'])
       else:
        assert page.locator('[data-action="domino-draw"]').count()==1
        size=len(s['stock']);hand=len(s['hands'][0]);turn=s['turn']
        page.locator('[data-action="domino-draw"]').first.click()
        after=state(page)
        if size:
         assert len(after['stock'])==size-1 and len(after['hands'][0])==hand+1 and after['turn']==turn
        draws+=1
       clicks+=1
       assert not errors,errors
      else:raise AssertionError('Domino 100 point original DOM game stalled')
      s=state(page);physical(s)
      assert s['phase']=='over' and max(s['scores'])>=100 and len(s['history'])>0
      assert s['winners']==[0 if s['scores'][0]>s['scores'][1] else 1]
      assert rounds==len(s['history'])-1
      assert len(saved(page).get('records',[]))==1
      assert clicks>15 and bots>15 and reloads==2 and not errors
      result['matches'].append({'game':match,'rounds':len(s['history']),
       'humanClicks':clicks,'stockDraws':draws,'twoSideChoices':twoSide,
       'nativeReloads':reloads,'scores':s['scores'],'PASS':True})
     finally:
      result['errors']+=errors;ctx.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(result['matches'])==2 and len(result['viewports'])==13 and not result['errors']
 print(json.dumps(result,ensure_ascii=False,indent=2))
 print('PASS Game30 Domino real 2-player 100-point Chromium Edge games, 28 tiles, 13 viewports and native save')
if __name__=='__main__':main()
