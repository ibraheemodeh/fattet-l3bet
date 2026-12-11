"""Independent python-chess oracle for 500 real chess.js games (game 36).
Checks every legal move set and FEN and independently validates the result.
Reference: https://blog.jawaker.com/chess-rules/
Reference: https://blog.jawaker.com/en/chess-rules-en/
"""
import json,sys
import chess
def verify(path):
 board=chess.Board()
 games=0; moves=0; terminal=0
 with open(path,encoding="utf-8") as f:
  for line in f:
   e=json.loads(line)
   if not e.get("terminal") and e["ply"]==0:
    board=chess.Board()
   actual=board.fen(en_passant="legal")
   assert actual==e["fen"],("FEN mismatch",e["game"],e.get("ply"),actual,e["fen"])
   if e.get("terminal"):
    assert board.is_game_over(claim_draw=True),("not terminal",e["game"],actual)
    assert board.is_checkmate()==e["checkmate"],("mate disagreement",e["game"])
    assert board.turn==(e["turn"]=="w"),("turn disagreement",e["game"])
    assert (not e["checkmate"])==e["draw"],("result disagreement",e["game"])
    games+=1; terminal+=1
    continue
   legal={m.uci() for m in board.legal_moves}
   assert legal==set(e["legal"]),("legal move disagreement",e["game"],e["ply"],legal^set(e["legal"]))
   assert e["played"] in legal,("illegal move",e["game"],e["ply"])
   board.push_uci(e["played"]);moves+=1
 assert games==500 and terminal==500 and moves>20000,(games,terminal,moves)
 print(json.dumps({"game":36,"independent_oracle":"python-chess","games":games,"plies":moves,"status":"PASS"}))
if __name__=="__main__":verify(sys.argv[1])