const {test}=require('node:test'),assert=require('node:assert/strict');const D=require('../src/engines/dama');
const piece=(p,king=false)=>({p,king});
test('Dama: pawn promotion is still pawn movement and resets 80-half-move quiet draw clock',()=>{
 const s=D.create();s.board=Array(64).fill(null);
 s.board[8]=piece(0);s.board[40]=piece(1);s.quiet=79;s.turn=0;s.seen={};
 assert.ok(D.choices(s,0).some(m=>m.id==='8:0'));
 D.act(s,0,'8:0');
 assert.equal(s.board[0].king,true);
 assert.equal(s.quiet,0);
 assert.equal(s.phase,'play');
 assert.equal(s.turn,1);
 assert.ok(D.choices(s,1).length>0);
});
test('Dama: old king non-capture increments quiet clock and can trigger draw',()=>{
 const s=D.create();s.board=Array(64).fill(null);
 s.board[8]=piece(0,true);s.board[40]=piece(1,true);
 s.turn=0;s.quiet=79;s.seen={};
 const move=D.choices(s,0).find(m=>m.id==='8:0');
 assert.ok(move);
 D.act(s,0,move.id);
 assert.equal(s.quiet,80);assert.equal(s.phase,'over');assert.equal(s.draw,true);
});
test('Dama: old normal pawn move resets quiet clock even away from promotion',()=>{
 const s=D.create();s.board=Array(64).fill(null);
 s.board[16]=piece(0);s.board[40]=piece(1);
 s.turn=0;s.quiet=79;s.seen={};
 const move=D.choices(s,0).find(m=>m.id==='16:8');
 assert.ok(move);
 D.act(s,0,move.id);
 assert.equal(s.quiet,0);
 assert.equal(s.phase,'play');
});
