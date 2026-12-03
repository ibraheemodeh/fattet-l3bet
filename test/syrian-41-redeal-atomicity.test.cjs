'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const rngFailure=()=>{throw Error('RNG unavailable');};
const snapshot=s=>JSON.stringify(s);
test('Game02: failed next-round shuffle leaves dealer, round, scores, hands and history untouched',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 s.phase='roundEnd';s.scores=[12,-3,8,2];s.history=[{round:1,delta:[2,-2,2,2]}];
 const before=snapshot(s);
 assert.throws(()=>E.next(s,rngFailure),/RNG unavailable/);
 assert.equal(snapshot(s),before,'failed deal must be fully atomic');
 const result=E.next(s,()=>.5);
 assert.equal(result,s);
 assert.equal(s.dealer,0);
 assert.equal(s.round,2);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
});
test('Game02: failed fourth low bid does not consume the bid or change redeal count',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>.5});
 for(let i=0;i<3;i++)E.bid(s,s.turn,2,()=>.5);
 const before=snapshot(s),last=s.turn;
 assert.throws(()=>E.bid(s,last,2,rngFailure),/RNG unavailable/);
 assert.equal(snapshot(s),before,'must allow retry without losing the round');
 assert.equal(s.turn,last);
 assert.equal(s.bids[last],null);
 const result=E.bid(s,last,2,()=>.5);
 assert.equal(result,s);
 assert.equal(s.redeals,1);
 assert.equal(s.round,2);
 assert.equal(s.phase,'bid');
 assert.deepEqual(s.bids,[null,null,null,null]);
});

test('Game02: invalid RNG samples cannot corrupt a new deal or create missing cards',()=>{
 for(const bad of [NaN,Infinity,-0.1,1,'0.5',null]){
  assert.throws(()=>E.create({variant:'syrian',dealer:3,rand:()=>bad}),/نتيجة مولد الخلط غير صالحة/);
 }
 assert.throws(()=>E.create({variant:'syrian',dealer:3,rand:0.5}),/مولد الخلط غير صالح/);
 const good=E.create({variant:'syrian',dealer:3,rand:()=>0.5});
 assert.equal(new Set(good.hands.flat().map(c=>c.id)).size,52);
});
test('Game02: malformed RNG during next round preserves complete saved state',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>0.5});
 s.phase='roundEnd';s.scores=[40,2,12,9];
 const before=snapshot(s);
 for(const bad of [NaN,1,-0.1,Infinity]){
  assert.throws(()=>E.next(s,()=>bad),/نتيجة مولد الخلط غير صالحة/);
  assert.equal(snapshot(s),before);
 }
 E.next(s,()=>0.5);
 assert.equal(s.round,2);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
});
test('Game02: malformed RNG on low-bid redeal retains last bid and retry ability',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:()=>0.5});
 for(let i=0;i<3;i++)E.bid(s,s.turn,2,()=>0.5);
 const before=snapshot(s),last=s.turn;
 assert.throws(()=>E.bid(s,last,2,()=>NaN),/نتيجة مولد الخلط غير صالحة/);
 assert.equal(snapshot(s),before);
 E.bid(s,last,2,()=>0.5);
 assert.equal(s.redeals,1);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
});
