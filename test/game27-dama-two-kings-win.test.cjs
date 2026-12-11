'use strict';
// Jawaker official published Dama rule: Two kings against a single opposing
// king is an immediate material victory (when those are the remaining pieces).
// https://blog.jawaker.com/dama-rules/
const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../src/engines/dama.js');
const at=(x,y)=>8*y+x;
const king=p=>({p,king:true});
const pawn=p=>({p,king:false});
function fixture(){let s=D.create();s.board=Array(64).fill(null);s.seen={};s.quiet=0;s.turn=0;return s;}
function chooseQuiet(s,p=s.turn){const m=D.choices(s,p).find(m=>m.taken.length===0);assert.ok(m,'expected legal quiet move');return m.id;}

test('Game27 official two-kings-versus-one-king immediately wins for stronger side',()=>{
  const s=fixture();
  s.board[at(1,1)]=king(0);
  s.board[at(6,6)]=king(0);
  s.board[at(3,3)]=king(1);
  const id=chooseQuiet(s);
  D.act(s,0,id);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[0]);
  assert.notEqual(s.draw,true);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});

test('Game27 two opposing kings versus one friendly king correctly awards opponent',()=>{
  const s=fixture();
  s.board[at(1,1)]=king(0);
  s.board[at(6,6)]=king(1);
  s.board[at(3,3)]=king(1);
  const id=chooseQuiet(s);
  D.act(s,0,id);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[1]);
  assert.notEqual(s.draw,true);
});

test('Game27 two kings do NOT earn instant majority win while either player still has men',()=>{
  for(const ordinaryPlayer of [0,1]){
    const s=fixture();
    s.board[at(1,1)]=king(0);
    s.board[at(6,6)]=king(0);
    s.board[at(3,3)]=king(1);
    s.board[at(7,ordinaryPlayer===0?7:4)]=pawn(ordinaryPlayer);
    const id=chooseQuiet(s);
    D.act(s,0,id);
    assert.equal(s.phase,'play','king majority alone cannot bypass extra pawns');
  }
});

test('Game27 single-king-each draw remains intact after king-majority rule',()=>{
  const s=fixture();
  s.board[at(1,1)]=king(0);
  s.board[at(6,6)]=king(1);
  const id=chooseQuiet(s);
  D.act(s,0,id);
  assert.equal(s.phase,'over');
  assert.equal(s.draw,true);
  assert.deepEqual(s.winners,[]);
});
