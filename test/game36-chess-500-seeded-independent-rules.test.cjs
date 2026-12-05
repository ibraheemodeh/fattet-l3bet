'use strict';
/* Game36 Chess — independent published Jawaker 2-seat legal-play oracle.
 * Official https://blog.jawaker.com/chess-rules/
 * English https://blog.jawaker.com/en/chess-rules-en/
 * Moves, en-passant, promotion, castling, checkmate, stalemate, 50 moves,
 * threefold repetition, insufficient material. Real UI and clock are
 * separate mandatory acceptance gates, not proven merely by chess.js.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Chess}=require('chess.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const at=(s,sq)=>s.get(sq);
const count=s=>s.board().flat().filter(Boolean).length;
test('Game36 chess initial position: white starts, 16 pieces per side, exactly 20 legal moves',()=>{
 const c=new Chess();
 assert.equal(c.turn(),'w');assert.equal(c.moves().length,20);
 assert.equal(count(c),32);
 assert.equal(c.board().flat().filter(p=>p?.color==='w').length,16);
 assert.equal(c.board().flat().filter(p=>p?.color==='b').length,16);
 assert.equal(c.isGameOver(),false);
 const original=c.fen();
 assert.throws(()=>c.move('e5'));
 assert.equal(c.fen(),original,'illegal move must not alter position');
 c.move('e4');assert.equal(c.turn(),'b');c.undo();assert.equal(c.fen(),original);
});
test('Game36 castling has original king+rook move, en passant captures off destination and promotion choices',()=>{
 const c=new Chess();
 for(const m of ['e4','e5','Nf3','Nc6','Bc4','Bc5'])c.move(m);
 assert.ok(c.moves().includes('O-O'));
 c.move('O-O');
 assert.equal(at(c,'g1').type,'k');assert.equal(at(c,'g1').color,'w');
 assert.equal(at(c,'f1').type,'r');assert.equal(at(c,'h1'),undefined);
 const ep=new Chess();
 for(const m of ['e4','a6','e5','d5'])ep.move(m);
 assert.ok(ep.moves().includes('exd6'));
 ep.move('exd6');
 assert.equal(at(ep,'d5'),undefined);
 assert.equal(at(ep,'d6').type,'p');assert.equal(at(ep,'d6').color,'w');
 const promotion=new Chess('4k3/P7/8/8/8/8/8/7K w - - 0 1');
 const opts=promotion.moves({verbose:true}).filter(m=>m.from==='a7'&&m.to==='a8');
 assert.deepEqual(opts.map(m=>m.promotion).sort(),['b','n','q','r']);
 promotion.move({from:'a7',to:'a8',promotion:'n'});
 assert.equal(at(promotion,'a8').type,'n');
 assert.equal(at(promotion,'a7'),undefined);
});
test('Game36 game-end oracle: Fool mate, stalemate, king-only draw, threefold and 50 moves',()=>{
 const mate=new Chess();for(const m of ['f3','e5','g4','Qh4#'])mate.move(m);
 assert.equal(mate.isCheckmate(),true);assert.equal(mate.isGameOver(),true);
 assert.equal(mate.turn(),'w','white was mated, black wins');
 const stalemate=new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
 assert.equal(stalemate.isStalemate(),true);
 assert.equal(stalemate.isDraw(),true);
 const kings=new Chess('4k3/8/8/8/8/8/8/7K w - - 0 1');
 assert.equal(kings.isInsufficientMaterial(),true);
 assert.equal(kings.isDraw(),true);
 const rep=new Chess();
 for(const m of [...['Nf3','Nf6','Ng1','Ng8'],...['Nf3','Nf6','Ng1','Ng8']])rep.move(m);
 assert.equal(rep.isThreefoldRepetition(),true);
 assert.equal(rep.isDraw(),true);
 const fifty=new Chess('4k3/8/8/8/8/8/8/4K2R w K - 99 1');
 fifty.move('Rh2');
 assert.equal(fifty.isDrawByFiftyMoves(),true);
 assert.equal(fifty.isDraw(),true);
});
test('Game36 chess perft: independently published opening move counts depth1=20, depth2=400',()=>{
 const c=new Chess();
 let n=0;
 for(const m of c.moves()){
  c.move(m);n+=c.moves().length;c.undo();
 }
 assert.equal(n,400);
 assert.equal(c.moves().length,20);
});
test('Game36: 500 full seeded legal chess matches, true positions, winner/draw and JSON SAN replay', {timeout:450000},()=>{
 let games=0,plies=0,mates=0,draws=0,restores=0,coldReplays=0,maxPly=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+36)>>>0);
  let c=new Chess(),mirror=new Chess(),ply=0;
  while(!c.isGameOver()&&ply<1600){
   const options=c.moves();
   assert.ok(options.length>0,'legal nonterminal position must allow chess move');
   const before=count(c),m=options[Math.floor(rand()*options.length)];
   const result=c.move(m);
   assert.ok(result&&result.san,'all played moves must be legal');
   assert.ok(mirror.move(m),'incremental SAN replay must accept the chosen move');
   const after=count(c);
   assert.ok(after<=before&&after>=before-1,'each move can only capture one chess piece');
   assert.ok([0,1].every(i=>c.board().flat().filter(p=>p?.color===(i?'b':'w')).length<=16));
   ply++;plies++;
   if(ply%37===0){
    // Preserve every original saved-position checkpoint without replaying
    // the growing SAN history from move one on each checkpoint.
    assert.equal(mirror.fen(),c.fen(),'incremental SAN replay must reproduce board');
    restores++;
   }
  }
  assert.equal(c.isGameOver(),true,'game did not reach a legal end, seed='+seed);
  // 500 cold full-history restores still prove serialized SAN replay works.
  const cold=new Chess();
  for(const move of c.history())cold.move(move);
  assert.equal(cold.fen(),c.fen(),'cold serialized SAN history must restore final position');
  coldReplays++;
  if(c.isCheckmate()){mates++;assert.equal(c.moves().length,0);assert.equal(c.isDraw(),false);}
  else {draws++;assert.equal(c.isDraw(),true);}
  maxPly=Math.max(maxPly,ply);games++;
 }
 assert.equal(games,500);
 assert.ok(plies>30000&&restores>500);
 assert.equal(coldReplays,500,'all 500 matches require a cold save/replay');
 assert.equal(mates+draws,games);
 console.log(JSON.stringify({game:36,games,plies,mates,draws,restores,coldReplays,maxPly}));
});
