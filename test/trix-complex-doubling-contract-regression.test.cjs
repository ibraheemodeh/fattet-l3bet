'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Trix = require('../src/engines/trix.js');

// Jawaker: https://blog.jawaker.com/trix-complex-rules/
// These are regression tests, NOT proof of Jawaker browser parity.
function make() {
  const s = Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
  Trix.choose(s,s.turn,'complex');
  return s;
}
test('complex doubling accepts only owned K hearts / queens and rejects duplicate or foreign IDs',()=>{
  const s=make();
  assert.equal(s.phase,'double');
  const p=s.turn;
  const valid=Trix.eligible(s,p).map(c=>c.id);
  const snapshot=JSON.stringify({doubles:s.doubles,turn:s.turn,doubledTurns:s.doubledTurns});
  assert.throws(()=>Trix.double(s,p,['not-a-card']));
  assert.throws(()=>Trix.double(s,p,['H7']));
  if(valid.length)assert.throws(()=>Trix.double(s,p,[valid[0],valid[0]]));
  assert.equal(JSON.stringify({doubles:s.doubles,turn:s.turn,doubledTurns:s.doubledTurns}),snapshot);
});
test('four doubling decisions lead to play, with only owners permitted to reveal',()=>{
  const s=make();
  const first=s.turn;
  assert.throws(()=>Trix.double(s,(first+1)%4,[]));
  const expected={};
  for(let n=0;n<4;n++){
    const p=s.turn;
    const cards=Trix.eligible(s,p);
    const ids=cards.length?[cards[0].id]:[];
    for(const id of ids)expected[id]=p;
    Trix.double(s,p,ids);
    if(n<3){assert.deepEqual(s.doubles,{});for(const id of ids)assert.equal(s.pendingDoubles[id],p);}
  }
  assert.deepEqual(s.doubles,expected);
  assert.equal(s.phase,'play');
  assert.equal(s.turn,first);
  assert.equal(s.doubledTurns,4);
});
test('complex contracts remain two per kingdom, with four kingdoms',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 assert.deepEqual(s.remaining,['complex','sequence']);
 assert.equal(s.kingdom,1);
 assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
});
