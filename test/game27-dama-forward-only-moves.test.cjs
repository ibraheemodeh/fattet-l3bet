'use strict';
/*
 * Official Jawaker Dama: https://blog.jawaker.com/dama-rules/
 * Ordinary stone moves one square FORWARD, not sideways. Captures may
 * go forward/right/left; kings retain orthogonal movement in all directions.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../src/engines/dama.js');
const at=(x,y)=>y*8+x;
const piece=(p,king=false)=>({p,king});
const custom=turn=>{const s=D.create();s.board=Array(64).fill(null);s.turn=turn;return s;};

test('Game27 published forward-only normal move forbids right and left at an empty side',()=>{
  for(const [p,y,forward] of [[0,4,3],[1,3,4]]){
    const s=custom(p),from=at(3,y),front=at(3,forward);
    s.board[from]=piece(p);
    // Keep the opponent away from capture lines.
    s.board[at(0,p===0?0:7)]=piece(1-p);
    const ids=D.choices(s,p).map(x=>x.id);
    assert.deepEqual(ids,[from+':'+front],'regular Dama may move only forward');
    assert.ok(!ids.includes(from+':'+at(2,y)));
    assert.ok(!ids.includes(from+':'+at(4,y)));
    const snapshot=JSON.stringify(s);
    assert.throws(()=>D.act(s,p,from+':'+at(4,y)),/قانونية|إلزامي/);
    assert.equal(JSON.stringify(s),snapshot,'illegal lateral quiet move cannot mutate game state');
    D.act(s,p,from+':'+front);
    assert.equal(s.board[front].p,p);
  }
});

test('Game27 sideways mandatory capture remains available even though quiet lateral move is forbidden',()=>{
  const s=custom(0);
  const start=at(3,4),enemy=at(4,4),landing=at(5,4);
  s.board[start]=piece(0);
  s.board[enemy]=piece(1);
  s.board[at(0,0)]=piece(1);
  const moves=D.choices(s,0);
  assert.ok(moves.some(m=>m.id===start+':'+landing&&m.taken.length===1&&m.taken[0]===enemy));
  assert.ok(moves.every(m=>m.taken.length>=1),'capture must override quiet forward');
  D.act(s,0,start+':'+landing);
  assert.equal(s.board[enemy],null);
  assert.equal(s.board[landing].p,0);
});

test('Game27 king can still make non-capturing horizontal and vertical flying moves',()=>{
  const s=custom(0),from=at(3,4);
  s.board[from]=piece(0,true);
  s.board[at(0,0)]=piece(1);
  const ids=new Set(D.choices(s,0).map(m=>m.id));
  assert.ok(ids.has(from+':'+at(7,4)));
  assert.ok(ids.has(from+':'+at(1,4)));
  assert.ok(ids.has(from+':'+at(3,0)));
  assert.ok(ids.has(from+':'+at(3,7)));
});

test('Game27 untouched opening still has eight legal forward-only choices',()=>{
  const s=D.create();
  const moves=D.choices(s);
  assert.equal(moves.length,8);
  for(const m of moves){
    assert.equal(m.path.length,1);
    assert.equal(m.path[0]%8,m.from%8,'a non-capture cannot shift file');
    assert.equal(m.path[0],m.from-8,'normal stone advances one rank');
  }
});
