"""Owner revision 4: real Chromium positions, responsive layouts and both themes.

Scores: same approved Trix styling at upper LEFT in all 50 games.
Last trick: real completed trick or truthful empty slot at upper RIGHT,
only on card games with trick-taking mechanics. Never fabricate hidden cards.
No core game rules, 30-second clock, or published home-page changes.
"""
import json
import pathlib
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
SHOTS=ROOT/'qa-evidence'/'owner-revision4-score-last'
CATALOG=json.loads(subprocess.check_output(
 ['node','-e','console.log(JSON.stringify(require("./src/catalog.js").map(x=>({id:x.id,engine:x.engine}))))'],
 cwd=ROOT,text=True))
TRICK=['tarneeb','syrian','400','trix-complex','trix-complex-partner',
 'trix-partner','trix','complex-cc','cc-partner','kasra','kasra-partner',
 'kout4','kout6','baloot','leekha','bent',
 'egyptian','estimation','batak','tito']
NON_TRICK=['hand','hand-partner','oono','oldmaid','ronda','basra','chess']
VIEWS=[(320,740),(390,844),(768,900),(1366,900)]

class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*_): pass

def pick(page,theme):
 b=page.locator('.game-toolbar .room-theme-button')
 assert b.count()==1 and b.is_visible(),'Theme button missing'
 b.click()
 c=page.locator(f'.room-theme-option[data-room-theme="{theme}"]')
 assert c.count()==1 and c.is_visible(),f'Theme {theme} unavailable'
 c.click()
 page.locator(f'body[data-room-theme="{theme}"]').wait_for(state='visible')

def geometry(page,game,with_trick):
 x=page.evaluate("""() => {
  const sel=s=>document.querySelector(s), box=e=>{
   if(!e)return null;const r=e.getBoundingClientRect();
   return {x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,visible:!!e.getClientRects().length};
  };
  const score=sel('[data-approved-six-scoreboard]');
  const last=sel('[data-last-trick-panel]')||sel('[data-last-trick-empty]');
  const area=score?.closest('.table-area')||score?.closest('.play-surface');
  return {scoreCount:document.querySelectorAll('[data-approved-six-scoreboard]').length,
   score:box(score),last:box(last),area:box(area),
   empty:!!sel('[data-last-trick-empty]'),
   cardCount:document.querySelectorAll('[data-last-trick-card]').length,
   overflow:document.documentElement.scrollWidth-window.innerWidth,
   clockCount:document.querySelectorAll('[data-turn-timer-seat]').length,
   turnMs:window.APPROVED_TURN_MS||null};
 }""")
 assert x['scoreCount']==1,(game,'duplicate/missing scoreboard',x)
 a=x['area'];score=x['score']
 assert a and score and score['visible'],(game,'hidden score',x)
 assert score['x']<a['x']+a['w']*0.50,(game,'score is not on LEFT',x)
 assert x['overflow']<=2,(game,'horizontal overflow',x)
 if with_trick:
  last=x['last']
  assert last and last['visible'],(game,'missing real last trick slot',x)
  assert last['x']>=score['right']-5,(game,'left scoreboard overlaps right last trick',x)
  assert last['x']>a['x']+a['w']*0.48,(game,'last trick not on RIGHT',x)
  assert abs(score['y']-last['y'])<=28,(game,'results and last trick not on same TOP row',x)
  assert last['right']<=a['right']+4,(game,'last trick outside table',x)
 else:
  assert x['last'] is None,(game,'invented last trick in non-trick game',x)
 return x

def main():
 assert HTML.is_file(),f'Build HTML first: {HTML}'
 assert len(CATALOG)==50 and len(set(x['id'] for x in CATALOG))==50
 SHOTS.mkdir(parents=True,exist_ok=True)
 server=ThreadingHTTPServer(('127.0.0.1',0),
  lambda *args,**kwargs:QuietHandler(*args,directory=str(HTML.parent),**kwargs))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 report={'games':0,'all50ScoreChecks':0,'trickChecks':0,'twoThemeChecks':0,
  'viewports':[x[0] for x in VIEWS],'issues':[]}
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(headless=True)
   context=browser.new_context(viewport={'width':390,'height':844},
    locale='ar',reduced_motion='reduce')
   page=context.new_page()
   page.set_default_timeout(20000)
   errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   # Freeze bot timeouts for deterministic layout inspection only.
   page.clock.install()
   from datetime import datetime,timezone
   page.clock.pause_at(datetime.now(timezone.utc))
   for index,g in enumerate(CATALOG,1):
    game=g['id']
    try:
     page.set_viewport_size({'width':390,'height':844})
     page.goto(base,wait_until='domcontentloaded')
     page.evaluate('localStorage.clear()')
     page.reload(wait_until='domcontentloaded')
     page.locator('[data-page="library"]').first.click()
     page.locator('[data-launch="'+game+'"]').first.click()
     page.locator('body[data-page="game"]').wait_for(state='visible')
     assert page.locator('body').get_attribute('data-active-game')==game
     is_trick=game in TRICK
     geometry(page,game,is_trick)
     report['all50ScoreChecks']+=1
     if game in NON_TRICK:
      assert page.locator('[data-last-trick-panel],[data-last-trick-empty]').count()==0,game
     if is_trick:
      for w,h in VIEWS:
       page.set_viewport_size({'width':w,'height':h})
       geometry(page,game,True)
       report['trickChecks']+=1
       for theme in ('2','1'):
        pick(page,theme)
        geometry(page,game,True)
        report['twoThemeChecks']+=1
       if game in ('tarneeb','trix-complex','baloot') and w in (320,1366):
        page.screenshot(path=str(SHOTS/f'{game}-{w}.png'),full_page=True,
         animations='disabled')
     assert not errors,(game,'JavaScript error',errors[-3:])
     report['games']+=1
     print(f'OWNER-REV4 {index}/50 {game} OK',flush=True)
    except Exception as e:
     report['issues'].append({'game':game,'error':str(e)})
     print(f'OWNER-REV4 FAIL {game}: {e}',flush=True)
     errors.clear()
   context.close()
   browser.close()
 finally:
  server.shutdown()
  server.server_close()
  (SHOTS/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps(report,ensure_ascii=False,indent=2),flush=True)
 assert not report['issues'],'See owner-revision4 browser issues and screenshots'
 assert report['games']==50
 assert report['all50ScoreChecks']==50
 assert report['trickChecks']==len(TRICK)*len(VIEWS)
 assert report['twoThemeChecks']==len(TRICK)*len(VIEWS)*2

if __name__=='__main__':main()
