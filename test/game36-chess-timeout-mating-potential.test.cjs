'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const source=fs.readFileSync(path.resolve(__dirname,'../src/app.js'),'utf8').match(/function chessClockTick\(s\)\{[^\n]+\}/)?.[0];
assert.ok(source,'chessClockTick original implementation missing');
const tick=new Function('Chess',source+';return chessClockTick;')(Chess);
function timeout(fen,loser=1){
 const s={kind:'chess',phase:'play',turn:loser,fen,
  clock:{remaining:[600000,600000],lastAt:Date.now()-601000}};
 assert.equal(tick(s),true);
 assert.equal(s.phase,'over');
 assert.equal(s.timeoutLoser,loser);
 return s;
}
test('Game36 flag fall: bare king and lone minor versus bare king are draws',()=>{
 for(const fen of ['7k/8/8/8/8/8/8/K7 b - - 0 1','7k/8/8/8/8/8/8/KB6 b - - 0 1','7k/8/8/8/8/8/8/KN6 b - - 0 1']){
  const s=timeout(fen);
  assert.equal(s.draw,true);assert.deepEqual(s.winners,[]);
 }
});
test('Game36 Jawaker flag fall: lone bishop is insufficient even with enemy pawn',()=>{
 const s=timeout('7k/p7/8/8/8/8/8/KB6 b - - 0 1');
 assert.equal(s.draw,true);assert.deepEqual(s.winners,[]);
});
test('Game36 Jawaker flag fall: two knights are insufficient under published Jawaker rule',()=>{
 const s=timeout('7k/8/8/8/8/8/8/KN4N1 b - - 0 1');
 assert.equal(s.draw,true);assert.deepEqual(s.winners,[]);
});
test('Game36 flag fall: rook can mate a bare king',()=>{
 const s=timeout('7k/8/8/8/8/8/8/KR6 b - - 0 1');
 assert.equal(s.draw,false);assert.deepEqual(s.winners,[0]);
});
