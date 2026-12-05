'use strict';
/* Game36 Chess published Jawaker 10-minute clock and insufficient-material
   timeout oracle, applied to the SAME chessClockTick function as original UI.
   https://blog.jawaker.com/chess-rules/
   Tests refuse hidden helper copies and verify direct source behavior.
*/
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const src=fs.readFileSync(path.resolve(__dirname,'../src/app.js'),'utf8');
const re=/function chessClockTick\(s\)\{[\s\S]*?(?=\nfunction chessClockText)/;
const match=src.match(re);
assert.ok(match,'original offline Chess clock function missing');
const tick=new Function('Chess','Date','s',match[0]+'; return chessClockTick(s);');
function state(now,options={}){
 const fen=options.fen||new Chess().fen();
 const s={kind:'chess',phase:'play',turn:options.turn??0,
  moves:options.moves||[],fen,clock:{remaining:[600000,600000],lastAt:now},drawOffers:[0,0]};
 return s;
}
function apply(s,now){return tick(Chess,{now:()=>now},s);}
test('Game36 Jawaker: each seat has exactly 600 seconds, only active seat clock drains',()=>{
 const s=state(1000);
 assert.equal(apply(s,16000),false);
 assert.deepEqual(s.clock.remaining,[585000,600000]);
 s.turn=1;
 assert.equal(apply(s,26000),false);
 assert.deepEqual(s.clock.remaining,[585000,590000]);
 assert.equal(s.clock.lastAt,26000);
 assert.equal(apply(s,26000),false);
 assert.deepEqual(s.clock.remaining,[585000,590000],'double tick must not charge twice');
});
test('Game36 Jawaker: no white time means black wins, no black time means white wins',()=>{
 for(const p of [0,1]){
  const s=state(5000,{turn:p});
  assert.equal(apply(s,605001),true);
  assert.equal(s.phase,'over');
  assert.equal(s.timeoutLoser,p);
  assert.deepEqual(s.winners,[1-p]);
  assert.equal(s.draw,false);
  assert.equal(s.clock.remaining[p],0);
  assert.equal(apply(s,1000000),false,'finished chess game must not charge more time');
 }
});
test('Game36 Jawaker: insufficient mating material makes time expiration a draw',()=>{
 // Source Jawaker explicitly lists king only, king and bishop, one/two knights.
 for(const [fen,flag] of [
  ['4k3/8/8/8/8/8/8/4K3 w - - 0 1','single king'],
  ['4k3/8/8/8/8/8/8/2b1K3 w - - 0 1','bishop plus king'],
  ['1n2k3/8/8/8/8/8/8/4K3 w - - 0 1','one knight plus king'],
  ['1n2k2n/8/8/8/8/8/8/4K3 w - - 0 1','two knights plus king']]){
  const s=state(200,{turn:0,fen});
  assert.equal(apply(s,600201),true,flag);
  assert.equal(s.phase,'over',flag);
  assert.equal(s.draw,true,flag);
  assert.deepEqual(s.winners,[],flag);
 }
});
test('Game36 Jawaker: minor-only opposing material still draws on flag even with extra losing-side pieces',()=>{
 // Published Jawaker explicitly counts the *winner's* ability to mate;
 // the losing side having a rook must not artificially make K+B or K+2N
 // a sufficient winning force under the stated app-specific rules.
 for(const [fen,turn,description] of [
  ['4k3/8/8/8/8/8/8/R1b1K3 w - - 0 1',0,'black has only K+B; white has extra rook'],
  ['1n2k2n/8/8/8/8/8/8/R3K3 w - - 0 1',0,'black has only K+2N; white has extra rook'],
  ['r3k3/8/8/8/8/8/8/1N2K2N b - - 0 1',1,'white has only K+2N; black has extra rook'],
  ['r3k3/8/8/8/8/8/8/2B1K3 b - - 0 1',1,'white has only K+B; black has extra rook']
 ]){
  const s=state(200,{turn,fen});
  assert.equal(apply(s,600201),true,description);
  assert.equal(s.draw,true,description);
  assert.deepEqual(s.winners,[],description);
  assert.equal(s.timeoutLoser,turn,description);
 }
});
test('Game36 Jawaker: opponent with queen, rook or pawn can win on elapsed time',()=>{
 for(const fen of [
  '4k2q/8/8/8/8/8/8/4K3 w - - 0 1',
  '4k2r/8/8/8/8/8/8/4K3 w - - 0 1',
  '4k3/7p/8/8/8/8/8/4K3 w - - 0 1'
 ]){
  const s=state(200,{turn:0,fen});assert.equal(apply(s,600201),true);
  assert.equal(s.draw,false);assert.deepEqual(s.winners,[1]);
 }
});
test('Game36 Jawaker: existing clock survives native JSON save/restoration without resetting time',()=>{
 let s=state(1000);apply(s,51000);
 const raw=JSON.stringify(s);s=JSON.parse(raw);
 assert.equal(s.clock.remaining[0],550000);
 apply(s,201000);
 assert.equal(s.clock.remaining[0],400000);
 assert.equal(s.clock.remaining[1],600000);
});
