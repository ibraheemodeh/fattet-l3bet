"""M1 broad mobile GUI inspection against actual built offline single-file HTML.
50 games at 320x740 + 390x844, Chromium/Edge; checks internal grid clipping
(for Chess/Dama/Ludo) in addition to page overflow. 102 images per browser.
Not a rules-parity or full human-match certification.
"""
import http.server
import json
import os
import pathlib
import socketserver
import subprocess
import threading
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/'dist'/'Fattet-L3bet.html'
BROWSER=os.environ.get('QA_BROWSER','chromium')
OUT=ROOT/'qa-evidence'/f'local-mobile-50-{BROWSER}'
CATALOG=json.loads(subprocess.check_output([
 'node','-e','console.log(JSON.stringify(require("./src/catalog.js").map(g=>({id:g.id,name:g.name}))))'
],cwd=str(ROOT),text=True))
SIZES=[('narrow',320,740),('mobile',390,844)]

class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass

def inspect(page):
 return page.evaluate("""()=>{
  const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const body=document.body, main=document.querySelector('main'), nav=document.querySelector('.sidebar'),
    title=document.querySelector('.topbar h1'), play=document.querySelector('.play-surface');
  const overlaps=(a,b)=>!!a&&!!b&&Math.max(a.x,b.x)<Math.min(a.right,b.right)&&Math.max(a.y,b.y)<Math.min(a.bottom,b.bottom);
  const board=document.querySelector('.chess-board,.dama-board,.ludo-board');
  const squares=board&&body.dataset.activeGame==='chess'?[...board.querySelectorAll('[data-square]')]:
    board&&body.dataset.activeGame==='dama'?[...board.querySelectorAll('.dama-square')]:[];
  const sr=squares.map(rect), br=rect(board);
  const pieces=[...document.querySelectorAll('.chess-board .square>span')];
  const pieceOverflow=pieces.filter(p=>{const a=rect(p),b=rect(p.parentElement);return a.w>b.w+2||a.x<b.x-2||a.right>b.right+2}).length;
  const solBoard=document.querySelector('.solitaire-board');
  const solPiles=[...document.querySelectorAll('.solitaire-board .sol-columns>.sol-pile')];
  const solCards=[...document.querySelectorAll('.solitaire-board .sol-columns .playing-card,.solitaire-board .sol-columns .card-back')];
  const solRects=solCards.map(rect);
  const toolbar=[...document.querySelectorAll('.game-toolbar button')].map(rect);
  const header=rect(document.querySelector('.game-toolbar'));
  const scoreboard=rect(document.querySelector('.game-toolbar>.scoreboard'));
  // Check only the visible result board. Game 01–06 retain a one-pixel
  // aria-hidden legacy scoreboard exclusively for nonvisual compatibility.
  const scoreLabels=[...document.querySelectorAll(
    '[data-approved-six-scoreboard] .individual-scores>span>small, '+
    '.game-toolbar>.scoreboard:not(.scoreboard-compat) .individual-scores>span>small'
  )].filter(el=>getComputedStyle(el).display!=='none'&&
       getComputedStyle(el).visibility!=='hidden');
  const roomTitle=document.querySelector('.mobile-room-name');
  const hand=document.querySelector('[data-table-hand]');
  let handReachable=true;
  if(hand?.firstElementChild){
    const bounds=rect(hand),saved=hand.scrollLeft;
    const fits=r=>r.x>=bounds.x-1&&r.right<=bounds.right+1;
    hand.scrollLeft=0;
    const first=rect(hand.firstElementChild);
    hand.scrollLeft=getComputedStyle(hand).direction==='rtl'?-hand.scrollWidth:hand.scrollWidth;
    const last=rect(hand.lastElementChild);
    hand.scrollLeft=saved;
    handReachable=fits(first)&&fits(last);
  }
  return {
    active:body.dataset.activeGame,
    viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,
    scrollY:scrollY,navTop:rect(nav)?.y,titleOverlapsNav:overlaps(rect(nav),rect(title)),
    play:!!play&&rect(play).w>0&&rect(play).h>0,
    main:!!main&&rect(main).w>0,
    themeControl:!!document.querySelector('.game-toolbar [data-action="room-themes"]'),
    leftScoreboard:!!scoreboard&&scoreboard.w>0&&scoreboard.x>=header.x-.5
       &&scoreboard.x-header.x<=14&&scoreboard.y-header.y>=0&&scoreboard.y-header.y<=18,
    scoreLabelsFit:scoreLabels.every(label=>label.scrollWidth<=label.clientWidth+1),
    toolbarTargets:toolbar.every(r=>r.w>=44&&r.h>=44&&r.x>=-.5&&r.right<=innerWidth+.5),
    roomTitleVisible:!!roomTitle&&roomTitle.clientWidth>0&&roomTitle.scrollWidth<=roomTitle.clientWidth+1,
    handReachable,
    board:br,boardSquares:squares.length,
    minSquareX:sr.length?Math.min(...sr.map(a=>a.x)):null,
    maxSquareRight:sr.length?Math.max(...sr.map(a=>a.right)):null,
    pieceOverflow,
    solBoard:rect(solBoard),solPiles:solPiles.length,solCards:solCards.length,
    solMinCardLeft:solRects.length?Math.min(...solRects.map(r=>r.x)):null,
    solMaxCardRight:solRects.length?Math.max(...solRects.map(r=>r.right)):null
  };
 }""")

def origin(page):
 page.evaluate("""()=>{document.activeElement?.blur?.();window.scrollTo(0,0);
   document.documentElement.scrollTop=0;document.body.scrollTop=0;}""")
 page.wait_for_timeout(100)

def main():
 assert len(CATALOG)==50 and len({g['id'] for g in CATALOG})==50
 assert HTML.is_file(),'Build the standalone HTML first'
 OUT.mkdir(parents=True,exist_ok=True)
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 server=Server(('127.0.0.1',0),lambda *a,**kw:Quiet(*a,directory=str(HTML.parent),**kw))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_address[1]}/{HTML.name}'
 report={'browser':BROWSER,'sourceCheckoutSha':os.environ.get('GITHUB_SHA','LOCAL'),
         'screenshots':[],'games':[],'issues':[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True) if BROWSER=='edge' else pw.chromium.launch(headless=True)
   try:
    context=browser.new_context(viewport={'width':320,'height':740},locale='ar',reduced_motion='reduce')
    page=context.new_page()
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda x:errors.append(str(x)))
    try:
     page.goto(url,wait_until='domcontentloaded')
     page.locator('[data-page="library"]').first.click()
     for name,w,h in SIZES:
      page.set_viewport_size({'width':w,'height':h})
      origin(page)
      file=f'00-library-{name}.png'
      page.screenshot(path=str(OUT/file),full_page=True,animations='disabled')
      report['screenshots'].append(file)
     for i,g in enumerate(CATALOG,1):
      game=g['id'];old=len(errors)
      try:
       page.set_viewport_size({'width':320,'height':740})
       page.goto(url,wait_until='domcontentloaded')
       page.evaluate('localStorage.clear()')
       page.reload(wait_until='domcontentloaded')
       page.locator('[data-page="library"]').first.click()
       page.locator('[data-launch="'+game+'"]').first.click()
       page.locator('.play-surface').first.wait_for(state='visible')
       row={'game':game,'views':[]}
       for name,w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        origin(page)
        st=inspect(page)
        assert st['active']==game and st['play'] and st['main'],(game,name,'not playable',st)
        assert st['viewport']==w and st['scrollWidth']<=w+2,(game,name,'horizontal overflow',st)
        assert abs(st['scrollY'])<=1 and st['navTop'] is not None and abs(st['navTop'])<=2,(game,name,'misplaced navigation',st)
        assert not st['titleOverlapsNav'],(game,name,'navigation hides game title',st)
        assert st['themeControl'] and st['toolbarTargets'] and st['roomTitleVisible'],(game,name,'table header or touch controls clipped',st)
        assert st['leftScoreboard'],(game,name,'scoreboard missing from the upper-left corner',st)
        assert st['scoreLabelsFit'],(game,name,'secondary score text overflows its cell',st)
        assert st['handReachable'],(game,name,'first or last card in the hand cannot be reached',st)
        if game in ('chess','dama'):
         assert st['board'] and st['boardSquares']==64,(game,name,'missing board cells',st)
         assert st['minSquareX']>=st['board']['x']+2,(game,name,'first board file clipped',st)
         assert st['maxSquareRight']<=st['board']['right']-2,(game,name,'last board file clipped',st)
         if game=='chess':
          assert st['pieceOverflow']==0,(game,name,'Chess Unicode pieces clipped inside squares',st)
        if game=='ludo':
         assert st['board'] and st['board']['w']>=w*.77,(game,name,'Ludo board tiny',st)
         assert abs(st['board']['h']-st['board']['w'])<=3,(game,name,'Ludo board not square',st)
        if game=='solitaire':
         assert st['solBoard'] and st['solPiles']==7 and st['solCards']>=28,(
          game,name,'Seven Solitaire tableau columns/cards missing',st)
         assert st['solMinCardLeft']>=st['solBoard']['x']+1,(
          game,name,'First Solitaire tableau card clipped',st)
         assert st['solMaxCardRight']<=st['solBoard']['right']-2,(
          game,name,'Seventh Solitaire tableau card clipped inside board',st)
         row['solitaireLastCardRight']=round(st['solMaxCardRight'],1)
         row['solitaireBoardRight']=round(st['solBoard']['right'],1)
        file=f'{i:02d}-{game}-{name}.png'
        page.screenshot(path=str(OUT/file),full_page=True,animations='disabled')
        report['screenshots'].append(file)
        row['views'].append({'width':w,'PASS':True})
       toolbar=page.locator('.game-toolbar')
       initial_paint=toolbar.evaluate('(el)=>getComputedStyle(el).backgroundImage')
       toolbar.locator('[data-action="room-themes"]').click()
       page.locator('button[data-room-theme="2"]').click()
       assert page.locator('body').get_attribute('data-room-theme')=='2',(game,'room theme did not switch')
       assert toolbar.evaluate('(el)=>getComputedStyle(el).backgroundImage')!=initial_paint,(game,'room theme did not repaint toolbar')
       for name,w,h in SIZES:
        page.set_viewport_size({'width':w,'height':h})
        origin(page)
        themed=inspect(page)
        assert themed['active']==game and themed['scrollWidth']<=w+2 and themed['toolbarTargets'],(game,name,'second theme changed table usability',themed)
        assert themed['leftScoreboard'] and themed['scoreLabelsFit'],(game,name,'second theme changed scoreboard position or text fit',themed)
       assert not errors[old:],(game,'JavaScript errors',errors[old:])
       report['games'].append(row)
       print('M1 MOBILE',i,'/ 50',game,'PASS x2',flush=True)
      except Exception as e:
       report['issues'].append({'game':game,'error':str(e)})
       print('M1 MOBILE FAIL',i,game,str(e),flush=True)
    finally:context.close()
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 (OUT/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
 assert len(report['games'])==50 and len(report['screenshots'])==102 and not report['issues'],report['issues']
 print('PASS 50 built offline HTML games at 320/390, no Chess/Dama/Solitaire internal clipping, Ludo width intact, 102 screenshots,',BROWSER)

if __name__=='__main__':main()
