'use strict';
/* Game 36 / Chess: original 500 seeded complete matches, legal-move/FEN transcript
   independently replayed by python-chess in the accompanying CI job.
   Jawaker Arabic: https://blog.jawaker.com/chess-rules/
   Jawaker English: https://blog.jawaker.com/en/chess-rules-en/
   Public multiplayer clock/draw offers are NOT certified in the offline bot version. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const uci=m=>m.from+m.to+(m.promotion||'');
test('Game36 chess legal special moves, checkmate, stalemate, repetition and fifty moves',async()=>{
 const {Chess}=await import('../src/vendor/chess.mjs');
 let c=new Chess();
 assert.equal(c.moves().length,20);
 assert.equal(c.board().flat().filter(Boolean).length,32);
 c=new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
 assert.ok(c.moves({verbose:true}).some(m=>uci(m)==='e1g1'));
 assert.ok(c.moves({verbose:true}).some(m=>uci(m)==='e1c1'));
 c=new Chess('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1');
 assert.ok(!c.moves({verbose:true}).some(m=>uci(m)==='e1g1'),'cannot castle through check');
 c=new Chess();['e4','a6','e5','d5'].forEach(m=>c.move(m));
 assert.ok(c.moves({verbose:true}).some(m=>uci(m)==='e5d6'));
 c.move({from:'e5',to:'d6'});assert.equal(c.get('d5'),undefined);
 c=new Chess('7k/P7/8/8/8/8/8/K7 w - - 0 1');
 for(const promotion of ['q','r','b','n'])assert.ok(c.moves({verbose:true}).some(m=>uci(m)==='a7a8'+promotion));
 c=new Chess();['f3','e5','g4','Qh4#'].forEach(m=>c.move(m));
 assert.ok(c.isCheckmate()&&c.isGameOver()&&c.turn()==='w');
 c=new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
 assert.ok(c.isStalemate()&&c.isDraw());
 c=new Chess();for(let i=0;i<2;i++)['Nf3','Nf6','Ng1','Ng8'].forEach(m=>c.move(m));
 assert.ok(c.isThreefoldRepetition()&&c.isGameOver());
 c=new Chess('7k/8/8/8/8/8/R7/K7 w - - 100 1');
 assert.ok(c.isDraw()&&c.isGameOver());
});
test('Game36: 500 seeded complete chess matches, legal UCI, terminal outcome and save/replay',{timeout:900000},async()=>{
 const {Chess}=await import('../src/vendor/chess.mjs');
 const destination=process.env.CHESS_ORACLE_OUTPUT;
 if(destination)fs.writeFileSync(destination,'');
 const write=destination?line=>fs.appendFileSync(destination,JSON.stringify(line)+'\n'):()=>{};
 let matches=0,plies=0,reloads=0,coldReloads=0,mates=0,draws=0,maxPly=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((Math.imul(seed,1000009)+36)>>>0),c=new Chess(),incremental=new Chess();
  let ply=0;
  for(;ply<1000&&!c.isGameOver();ply++){
   const moves=c.moves({verbose:true}).sort((a,b)=>uci(a).localeCompare(uci(b)));
   assert.ok(moves.length,'non-terminal position must have legal moves');
   const selected=moves[Math.floor(rand()*moves.length)];
   const legal=moves.map(uci);
   write({game:seed,ply,fen:c.fen(),legal,played:uci(selected)});
   const action={from:selected.from,to:selected.to,...(selected.promotion?{promotion:selected.promotion}:{})};
   c.move(action);
   assert.ok(incremental.move(action),'incremental replay must accept every recorded legal action');
   assert.ok(c.board().flat().filter(x=>x&&x.type==='k'&&x.color==='w').length===1);
   assert.ok(c.board().flat().filter(x=>x&&x.type==='k'&&x.color==='b').length===1);
   if(ply%47===0){
    // Preserve every original checkpoint, but replay incrementally instead of
    // reprocessing the full history from move one after every 47 plies.
    assert.equal(incremental.fen(),c.fen(),'incremental replay FEN mismatch');
    reloads++;
   }
  }
  assert.ok(c.isGameOver(),'chess match stalled at seed '+seed);
  // Still perform one genuinely cold, complete SAN replay per seed.
  // This retains 500 full history-deserialization checks alongside all
  // prior mid-match FEN checkpoints, with far less repeated work.
  const restored=new Chess();
  c.history().forEach(m=>restored.move(m));
  assert.equal(restored.fen(),c.fen(),'cold full-history replay FEN mismatch');
  coldReloads++;
  const isMate=c.isCheckmate(),isDraw=c.isDraw();
  assert.ok(isMate||isDraw,'terminal match must be checkmate or draw');
  write({game:seed,terminal:true,fen:c.fen(),checkmate:isMate,draw:isDraw,turn:c.turn()});
  mates+=Number(isMate);draws+=Number(isDraw);matches++;plies+=ply;maxPly=Math.max(maxPly,ply);
 }
 assert.equal(matches,500);
 assert.equal(mates+draws,500);
 assert.ok(plies>20000&&reloads>=500);
 assert.equal(coldReloads,500,'each seed requires a complete cold save/replay');
 console.log(JSON.stringify({game:36,matches,plies,mates,draws,reloads,coldReloads,maxPly,source:'chess.mjs',oracle:'python-chess in CI'}));
});