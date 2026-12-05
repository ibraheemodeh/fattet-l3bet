"""Chess 36: 2 full DOM-played games per browser, 13 responsive sizes, localStorage.
Official: https://blog.jawaker.com/chess-rules/
English: https://blog.jawaker.com/en/chess-rules-en/
No hosted/network/Windows claims. Human moves selected by independent python-chess.
"""
import http.server,json,os,pathlib,socketserver,threading,random
import chess
from playwright.sync_api import sync_playwright
from resume_flow import resume_saved_game
ROOT=pathlib.Path(__file__).resolve().parents[2]
HTML=ROOT/"dist"/"Fattet-L3bet.html"
BROWSER=os.environ.get("QA_BROWSER","chromium")
SHA=os.environ.get("GITHUB_SHA","LOCAL_UNPINNED")
OUT=ROOT/"qa-evidence"/"chess-36"
KEY="fattet-l3bet-v1"
VIEWPORTS=[(320,740),(360,800),(375,812),(390,844),(414,896),(560,850),(650,850),(651,850),(700,850),(768,900),(850,900),(1366,768),(1920,1080)]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
def saved(page):
 return page.evaluate("key=>JSON.parse(localStorage.getItem(key)||'null')",KEY)
def state(page):
 obj=saved(page)
 return obj["active"]["state"] if obj and obj.get("active") else None
def validate(s):
 assert s and s["kind"]=="chess",s
 assert s["turn"] in (0,1) and s["phase"] in ("play","over")
 assert len(s["clock"]["remaining"])==2
 assert all(isinstance(v,(int,float)) and 0<=v<=600000 for v in s["clock"]["remaining"])
 board=chess.Board()
 for san in s["moves"]: board.push_san(san)
 assert board.fen(en_passant="legal")==s["fen"],"saved SAN moves must restore exact chess FEN"
 if s["phase"]=="play":
  assert board.turn==(s["turn"]==0)
  assert not board.is_game_over(claim_draw=True)
 elif s.get("timeoutLoser") is None and s.get("resignedBy") is None and not s.get("agreedDraw"):
  assert board.is_game_over(claim_draw=True),("not legally terminal",s["fen"])
 assert len(s["moves"])==len(board.move_stack),"move history was not restored"
def main():
 assert HTML.is_file(),"Build web first"
 class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
 srv=Server(("127.0.0.1",0),lambda *a,**k:Quiet(*a,directory=str(HTML.parent),**k))
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 url="http://127.0.0.1:%d/%s"%(srv.server_address[1],HTML.name)
 results={"sha":SHA,"browser":BROWSER,"matches":[],"viewports":[],"errors":[]}
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel="msedge",headless=True) if BROWSER=="edge" else pw.chromium.launch(headless=True)
   try:
    for match in range(1,3):
     ctx=browser.new_context(viewport={"width":1366,"height":900},locale="ar")
     page=ctx.new_page()
     page.clock.install()
     errors=[]
     page.on("pageerror",lambda e:errors.append(str(e)))
     rng=random.Random(36000+match)
     try:
      page.goto(url,wait_until="domcontentloaded")
      page.locator('[data-page="library"]').first.click()
      page.locator('[data-launch="chess"]').first.click()
      s=state(page);validate(s)
      assert s["moves"]==[] and s["turn"]==0 and s["clock"]["remaining"]==[600000,600000]
      if match==1:
       # Exercise an actual invalid human DOM destination: e2-e5 must not
       # mutate chess FEN, SAN history, side-to-move or board occupancy.
       opening=s["fen"]
       page.locator('[data-square="e2"]').first.click()
       page.locator('[data-square="e5"]').first.click()
       rejected=state(page);validate(rejected)
       assert rejected["fen"]==opening and rejected["moves"]==[] and rejected["turn"]==0,("illegal chess move accepted",rejected)
       assert page.locator('.chess-board .square').count()==64
       results["illegalMoveRejected"]={"from":"e2","to":"e5","PASS":True}
      # Published Jawaker limits draw requests to three for each player.
      # The opening position cannot be offered a strategic draw by the bot.
      if match==1:
       for n in (1,2,3):
        button=page.locator('[data-action="chess-offer-draw"]')
        assert button.count()==1 and button.is_enabled()
        button.first.click()
        offered=state(page);validate(offered)
        assert offered["drawOffers"][0]==n and offered["moves"]==[]
        assert offered["phase"]=="play",'bot accepted draw at the untouched opening'
       assert page.locator('[data-action="chess-offer-draw"]').is_disabled()
       results["drawOffers"]={"requests":3,"limitEnforced":True,"PASS":True}
      if match==1:
       for w,h in VIEWPORTS:
        page.set_viewport_size({"width":w,"height":h})
        sizes=page.evaluate("""()=>({width:document.documentElement.scrollWidth,inner:innerWidth,
          squares:document.querySelectorAll('.chess-board .square[data-square]').length,
          clock:document.querySelectorAll('.chess-clocks span').length})""")
        assert sizes["squares"]==64 and sizes["clock"]==2,("board disappeared",w,sizes)
        assert sizes["width"]-sizes["inner"]<=2,("horizontal overflow",w,sizes)
        results["viewports"].append({"width":w,"height":h,"PASS":True})
       OUT.mkdir(parents=True,exist_ok=True)
       page.set_viewport_size({"width":1366,"height":900})
       page.screenshot(path=str(OUT/(BROWSER+"-chess-desktop.png")),full_page=True)
       page.set_viewport_size({"width":390,"height":844})
       page.screenshot(path=str(OUT/(BROWSER+"-chess-mobile.png")),full_page=True)
       page.set_viewport_size({"width":1366,"height":900})
      human=0;bot=0;reloads=0;last_ply=-1
      for step in range(2000):
       s=state(page);validate(s)
       if s["phase"]=="over": break
       assert len(s["moves"])>=last_ply;last_ply=len(s["moves"])
       if s["turn"]==1:
        page.clock.fast_forward(1600)
        bot+=1
        continue
       if human>=1 and reloads<min(2,human):
        oldfen=s["fen"];oldmoves=s["moves"][:];oldtime=s["clock"]["remaining"][:];oldoffers=s.get("drawOffers",[])[:]
        page.reload(wait_until="domcontentloaded")
        resume_saved_game(page)
        s=state(page);validate(s)
        assert s["fen"]==oldfen and s["moves"]==oldmoves,"native localStorage lost chess moves"
        assert all(s["clock"]["remaining"][i]<=oldtime[i] for i in range(2)),"clock gained time on reload"
        assert s.get("drawOffers",[])==oldoffers,"chess draw-offer quota reset after native localStorage reload"
        if match==1 and oldoffers==[3,0]:
         assert page.locator('[data-action="chess-offer-draw"]').is_disabled(),"three-offer limit bypassed by browser reload"
        reloads+=1
       position=chess.Board(s["fen"])
       options=sorted(position.legal_moves,key=lambda m:m.uci())
       assert options
       move=options[rng.randrange(len(options))]
       expected_board=position.copy(stack=True)
       expected_san=position.san(move)
       expected_board.push(move)
       oldn=len(s["moves"])
       page.locator('[data-square="'+chess.square_name(move.from_square)+'"]').first.click()
       page.locator('[data-square="'+chess.square_name(move.to_square)+'"]').first.click()
       if move.promotion is not None:
        choice=chess.piece_symbol(move.promotion)
        page.locator('[data-promotion="'+choice+'"]').first.click()
       new=state(page);validate(new)
       if new.get("timeoutLoser") is None:
        assert new["fen"]==expected_board.fen(en_passant="legal"),("real DOM move diverged from independent python-chess",move.uci(),new["fen"],expected_board.fen(en_passant="legal"))
        assert new["moves"][-1]==expected_san,("wrong SAN move from DOM",move.uci(),new["moves"][-1],expected_san)
       assert new["phase"]=="over" or len(new["moves"])==oldn+1,("human click not committed",move.uci(),new)
       human+=1
       assert not errors,errors
      else:raise AssertionError("chess DOM match stalled")
      s=state(page);validate(s)
      assert human>=2 and bot>=1 and reloads==2,("complete legal match and two native reloads",match,human,bot,reloads,s["phase"],s["moves"][-8:])
      assert len(saved(page)["records"])==1,"match result should be recorded once"
      assert not errors,errors
      results["matches"].append({"match":match,"humanClicks":human,"botTurns":bot,"reloads":reloads,
        "plies":len(s["moves"]),"draw":s.get("draw",False),"winners":s.get("winners"),"timeoutLoser":s.get("timeoutLoser"),"PASS":True})
     finally:
      results["errors"].extend(errors);ctx.close()
    # Published Jawaker 10-minute-per-seat clock: test genuine active
    # browser timer, not a direct state mutation or mocked timeout result.
    ctx=browser.new_context(viewport={"width":1366,"height":900},locale="ar")
    clock_page=ctx.new_page()
    clock_page.clock.install()
    try:
     clock_page.goto(url,wait_until="domcontentloaded")
     clock_page.locator('[data-page="library"]').first.click()
     clock_page.locator('[data-launch="chess"]').first.click()
     start=state(clock_page);validate(start)
     assert start["clock"]["remaining"]==[600000,600000] and start["turn"]==0
     assert clock_page.locator('.chess-clocks span').count()==2
     clock_page.clock.fast_forward(601000)
     expired=state(clock_page);validate(expired)
     assert expired["phase"]=="over" and expired.get("timeoutLoser")==0
     assert expired["winners"]==[1] and expired["clock"]["remaining"][0]==0
     assert len(saved(clock_page)["records"])==1
     results["clockTimeout"]={"seconds":600,"loser":0,"winner":1,"PASS":True}
    finally:ctx.close()
    # Resigning must end the actual original GUI game without illegal moves.
    ctx=browser.new_context(viewport={"width":1366,"height":900},locale="ar")
    resign_page=ctx.new_page()
    resign_page.clock.install()
    try:
     resign_page.goto(url,wait_until="domcontentloaded")
     resign_page.locator('[data-page="library"]').first.click()
     resign_page.locator('[data-launch="chess"]').first.click()
     assert resign_page.locator('[data-action="chess-resign"]').count()==1
     resign_page.locator('[data-action="chess-resign"]').click()
     assert resign_page.locator('[data-action="chess-confirm-resign"]').count()==1
     assert state(resign_page)["phase"]=="play",'resign must require confirmation'
     resign_page.locator('[data-action="chess-confirm-resign"]').click()
     resigned=state(resign_page);validate(resigned)
     assert resigned["phase"]=="over" and resigned["resignedBy"]==0
     assert resigned["winners"]==[1] and len(saved(resign_page)["records"])==1
     results["resignation"]={"loser":0,"winner":1,"confirmation":True,"PASS":True}
    finally:ctx.close()
   finally:browser.close()
 finally:srv.shutdown();srv.server_close()
 assert len(results["matches"])==2 and len(results["viewports"])==13 and results["clockTimeout"]["PASS"] and results["drawOffers"]["PASS"] and results["resignation"]["PASS"] and results["illegalMoveRejected"]["PASS"] and not results["errors"]
 print(json.dumps(results,ensure_ascii=False,indent=2))
 print("PASS Chess 36 complete full DOM chess games, 13 responsive sizes, native localStorage")
if __name__=="__main__":main()