"""Real-browser check of all supported card-table layouts' public hand indicators.

No opponent card identity is displayed. Each sample game uses an isolated
fresh offline save and a real engine start, never a simulated visual mock.
"""
import http.server
import json
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
GAME=ROOT/'dist'/'Fattet-L3bet.html'
OUT=ROOT/'qa-evidence'/'all-card-seats'
KEY='fattet-l3bet-v1'
GAMES=[
 'tarneeb','400','trix-complex','trix-partner','oldmaid','sevens',
 'hand','hand-saudi','baloot','kout6','leekha','oono','oono-plus',
 'basra','ronda','jackaroo','tonj','saudi-deal'
]
WIDTHS=(320,390,768,1366)
FULL_SWEEP=(320,340,360,375,390,414,560,650,651,768,850,1366,1920)

class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def main():
 if not GAME.is_file():raise RuntimeError('Run npm run build:web first')
 class Server(socketserver.ThreadingTCPServer):
  allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *args,**kwargs:
  Handler(*args,directory=str(GAME.parent),**kwargs))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{GAME.name}'
 OUT.mkdir(parents=True,exist_ok=True)
 errors=[]
 report=[]
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(headless=True)
   context=browser.new_context(viewport={'width':390,'height':844},locale='ar')
   page=context.new_page()
   # Freeze automated bot advances during static geometry snapshots. Bot
   # legality and state changes are tested separately by the engine suites.
   # A background move otherwise changes hands halfway through a viewport
   # sweep and compares new DOM against an older saved snapshot.
   page.add_init_script("""() => {
     const nativeSetTimeout=window.setTimeout.bind(window);
     window.setTimeout=(fn,ms,...args)=>ms>=200?0:nativeSetTimeout(fn,ms,...args);
   }""")
   page.on('pageerror',lambda error:errors.append(str(error)))
   for gid in GAMES:
    # A distinct game is loaded from its original real catalog/engine.
    # Clear previous active game to avoid confirmation for replacing a save.
    page.goto(url,wait_until='domcontentloaded')
    page.evaluate("localStorage.clear()")
    page.goto(url+'?play='+gid,wait_until='domcontentloaded')
    page.locator('[data-card-hand-count-seat="0"]').wait_for(timeout=12000)
    # The app can advance a CPU turn between separate Playwright locator calls.
    # Read the saved engine state, DOM counts, fan metadata and geometry in ONE
    # browser event-loop task, so a legal bot move cannot create a false mismatch.
    # If the DOM genuinely disagrees with the saved state, this still fails.
    sizes=FULL_SWEEP if gid in ('tarneeb','trix-complex','hand','oono','basra') else WIDTHS
    for width in sizes:
     page.set_viewport_size({'width':width,'height':850})
     snap=page.evaluate("""key => {
       const active=JSON.parse(localStorage.getItem(key)).active;
       const hands=Array.isArray(active.state.hands)?active.state.hands:active.state.stocks;
       const geometry=el=>{
         if(!el)return null;
         const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
         return {width:rect.width,height:rect.height,
           visible:css.display!=='none'&&css.visibility!=='hidden'&&
             rect.width>0&&rect.height>0};
       };
       const badges=[...document.querySelectorAll('[data-card-hand-count-seat]')];
       return {id:active.id,counts:hands.map(hand=>hand.length),
         seats:badges.map(badge=>{
           const seat=Number(badge.getAttribute('data-card-hand-count-seat'));
           const fan=document.querySelector('[data-fan-seat="'+seat+'"],[data-card-back-seat="'+seat+'"]');
           return {seat,count:Number(badge.getAttribute('data-card-hand-count')),
             badge:geometry(badge),fan:fan?{
               count:Number(fan.getAttribute('data-fan-count')||fan.getAttribute('data-card-back-count')),
               hidden:fan.getAttribute('aria-hidden'),
               geometry:geometry(fan),
               cards:fan.querySelectorAll('.mobile-fan-card,.card-back-mini').length,
               html:fan.outerHTML
             }:null};
         })};
     }""",KEY)
     assert snap['id']==gid,f'Preview deep link did not start {gid}: {snap["id"]}'
     counts=snap['counts']
     assert len(counts)>=2,f'Expected multiplayer card game: {gid}'
     assert len(snap['seats'])==len(counts),f'{gid} at {width}: expected {len(counts)} public hand counts'
     by_seat={entry['seat']:entry for entry in snap['seats']}
     assert len(by_seat)==len(counts),f'{gid} at {width}: duplicated seat counters'
     for p,expected in enumerate(counts):
      entry=by_seat.get(p)
      assert entry is not None,f'{gid} at {width}: missing seat {p}'
      assert entry['count']==expected,f'{gid} seat {p} at {width}: actual {entry["count"]}, expected {expected}'
      geom=entry['badge']
      assert geom and geom['visible'],f'{gid} seat {p} count hidden at {width}'
      assert geom['width']>=20 and geom['height']>=15,f'{gid} badge collapsed {p} at {width}'
      if p>0:
       fan=entry['fan']
       assert fan is not None,f'{gid} seat {p} backs missing at {width}'
       assert fan['hidden']=='true',f'{gid} back fan leaks accessibility metadata'
       assert fan['count']==expected,f'{gid} wrong fan count at {width}'
       assert fan['geometry'] and fan['geometry']['visible'],f'{gid} opponent backs invisible at {width}'
       assert fan['cards']>0 or expected==0,f'{gid} seat {p} has no visible backs'
       for private in ('data-rank=','data-suit=','data-double-owner=','data-doubled-card=','data-card="'):
        assert private not in fan['html'],f'{gid} leaked private {private}'
     if gid in ('tarneeb','trix-complex','hand','oono','basra') and width in (320,390,1366):
      page.screenshot(path=str(OUT/f'{gid}-{width}.png'),full_page=True)
     report.append({'game':gid,'width':width,'players':len(counts),
      'hand_counts':counts})
   assert not errors,f'Unexpected browser errors: {errors[:8]}'
   context.close();browser.close()
 finally:
  server.shutdown()
 (OUT/'report.json').write_text(json.dumps({'checks':len(report),'data':report},ensure_ascii=False,indent=2))
 print(json.dumps({'checks':len(report),'sample_games':len(GAMES),'widths':list(FULL_SWEEP),'browser_errors':errors[:4]}))

if __name__=='__main__':
 main()
