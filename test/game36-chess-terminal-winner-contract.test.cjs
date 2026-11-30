'use strict';
/* Regression: Game36 is strictly two-seat; legal drawn games MUST NOT
 * manufacture winners [0,1,2,3] as the generic four-seat card UI once did.
 * Source tested is the actual chessFinish() from src/app.js, not a rewrite.
 * Published rules: https://blog.jawaker.com/chess-rules/
 * English: https://blog.jawaker.com/en/chess-rules-en/
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Chess}=require('chess.js');
const app=fs.readFileSync(path.resolve(__dirname,'../src/app.js'),'utf8');
const source=app.match(/function chessFinish\(\)\{[^\n]+\}/)?.[0];
assert.ok(source,'original Chess finalization function must remain present');
const execute=new Function('active','chess','chessClockTick',
 source+';chessFinish();return active.state;');
function evaluate(board){
 assert.ok(board.isGameOver(),'test fixture must represent terminal chess');
 const active={state:{kind:'chess',phase:'play',
   turn:board.turn()==='w'?0:1,moves:board.history(),fen:board.fen(),
   clock:{remaining:[600000,600000],lastAt:Date.now()}}};
 return execute(active,board,()=>false);
}
test('Game36 stalemate must have draw=true and zero winners (only two seats)',()=>{
 const board=new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
 assert.equal(board.isStalemate(),true);
 const state=evaluate(board);
 assert.equal(state.phase,'over');
 assert.equal(state.draw,true);
 assert.deepEqual(state.winners,[]);
});
test('Game36 threefold repetition and fifty-move draw must NOT make four winners',()=>{
 let board=new Chess();
 for(let i=0;i<2;i++)for(const move of ['Nf3','Nf6','Ng1','Ng8'])board.move(move);
 assert.equal(board.isThreefoldRepetition(),true);
 let state=evaluate(board);
 assert.equal(state.draw,true);assert.deepEqual(state.winners,[]);
 board=new Chess('7k/8/8/8/8/8/R7/K7 w - - 100 1');
 assert.equal(board.isDraw(),true);
 state=evaluate(board);
 assert.equal(state.draw,true);assert.deepEqual(state.winners,[]);
});
test('Game36 checkmate assigns exactly one winner, white OR black',()=>{
 const blackMate=new Chess();
 for(const move of ['f3','e5','g4','Qh4#'])blackMate.move(move);
 assert.equal(blackMate.isCheckmate(),true);
 const blackWins=evaluate(blackMate);
 assert.equal(blackWins.draw,false);assert.deepEqual(blackWins.winners,[1]);
 const whiteMate=new Chess();
 for(const move of ['e4','e5','Qh5','Nc6','Bc4','Nf6','Qxf7#'])whiteMate.move(move);
 assert.equal(whiteMate.isCheckmate(),true);
 const whiteWins=evaluate(whiteMate);
 assert.equal(whiteWins.draw,false);assert.deepEqual(whiteWins.winners,[0]);
});
