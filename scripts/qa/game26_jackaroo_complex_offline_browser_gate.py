"""Game 26 Jackaroo Complex — actual Chromium/Edge original UI match gate.
Jawaker rules: https://blog.jawaker.com/jackaroo-rules/
Two complete partnership matches in each browser, 13 viewport widths,
native localStorage reload, UI cards and original legal move buttons.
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
OUT=ROOT/'qa-evidence'/'jackaroo-complex-26'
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

def valid(s):
 assert s['phase'] in ('play','over')
 assert s['variant']=='jackaroo-complex' and s['kind']=='race'
 assert s['jack'] is True and s['partner'] is True
 assert len(s['positions'])==4
 assert all(len(a)==4 for a in s['positions'])
 assert all(isinstance(v,int) and -1<=v<=67 for a in s['positions'] for v in a)
 assert len(s['hands'])==4
 cards=[*s['stock'],*s['discard'],*(c for h in s['hands'] for c in h)]
 assert len(cards)==52 and len(set(c['id'] for c in cards))==52
 assert not any(c.get('joker',False) for c in cards)

def main():
 assert HTML.is_file()
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),
  lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/%s'%(server.server_address[1],HTML.name)
 out={'sourceSha':SHA,'browser':BROWSER,'games':[],'viewports':[],'errors':[]}
 try:
  with sync_playwright() as pw:
   browser=(pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge'
    else pw.chromium.launch(headless=True))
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
      page.locator('[data-launch="jackaroo-complex"]').first.click()
      s=state(page);valid(s)
      assert s['positions']==[[-1]*4]*4
      assert [len(h) for h in s['hands']]==[4]*4
      if match==1:
       for width,height in VIEWPORTS:
        page.set_viewport_size({'width':width,'height':height})
        layout=page.evaluate("""()=>({
          viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,
          cards:document.querySelectorAll('.hand [data-card], .more-cards [data-card]').length,
          race:!!document.querySelector('.race-layout')
        })""")
        assert layout['scrollWidth']-layout['viewport']<=2,('mobile overflow',width,layout)
        assert layout['race'],('Missing active Jackaroo Complex table',width,layout)
        out['viewports'].append({'width':width,'PASS':True})
       page.set_viewport_size({'width':1366,'height':900})
       OUT.mkdir(parents=True,exist_ok=True)
       page.screenshot(path=str(OUT/('%s-jackaroo-desktop.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':390,'height':844})
       page.screenshot(path=str(OUT/('%s-jackaroo-mobile.png'%BROWSER)),full_page=True)
       page.set_viewport_size({'width':1366,'height':900})
      human=0
      reloads=0
      specials=set()
      for step in range(8000):
       s=state(page)
       valid(s)
       if s['phase']=='over':
        break
       if s['turn']!=0:
        page.clock.fast_forward(1600)
        continue
       if reloads<2 and human>=3 and human%13==3:
        prev=json.dumps(s,ensure_ascii=False,sort_keys=True)
        page.reload(wait_until='domcontentloaded')
        assert json.dumps(state(page),ensure_ascii=False,sort_keys=True)==prev
        resume_saved_game(page)
        reloads+=1
        s=state(page)
       ids=page.locator('[data-game-choice]').evaluate_all(
        'nodes=>nodes.map(node=>node.dataset.gameChoice)')
       assert ids,('Jackaroo Complex lacks original legal UI action',s)
       # Prefer entering stones; then run/7 split, and valid Jack swap.
       choice=next((v for v in ids if 'out:' in v),None)
       if choice is None:
        choice=next((v for v in ids if 'split:' in v),None)
       if choice is None:
        choice=next((v for v in ids if 'swap:' in v),None)
       if choice is None:
        choice=next((v for v in ids if not v.startswith('discard:')),None)
       choice=choice or ids[0]
       before=s['moves']
       page.locator('[data-game-choice="%s"]'%choice).first.click()
       after=state(page)
       assert after['moves']==before+1,'original card move must consume exactly one card'
       if 'out:' in choice:specials.add('enter')
       if 'split:' in choice:specials.add('split-seven')
       if 'swap:' in choice:specials.add('jack-swap')
       human+=1
       assert not errors,errors
      else:
       raise AssertionError('Jackaroo Complex original HTML match stalled')
      s=state(page)
      assert s['phase']=='over'
      assert sorted(s['winners']) in ([0,2],[1,3]),s['winners']
      assert all(s['positions'][p][i]>=64 for p in s['winners'] for i in range(4))
      assert len(store(page).get('records',[]))==1
      assert human>12 and reloads==2 and not errors
      out['games'].append({'number':match,'actions':s['moves'],'humanClicks':human,
       'nativeReloads':reloads,'specialHumanMoves':sorted(specials),
       'winners':s['winners'],'PASS':True})
     finally:
      out['errors']+=errors
      context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 assert len(out['games'])==2
 assert len(out['viewports'])==13
 assert not out['errors']
 print(json.dumps(out,ensure_ascii=False,indent=2))
 print('PASS Game26 Jackaroo Complex two complete real DOM partnership matches, 13 viewports, storage and original card controls')

if __name__=='__main__':main()
