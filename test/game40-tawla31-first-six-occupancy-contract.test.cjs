'use strict';
// Source: https://blog.jawaker.com/31-rules/ (first six own points).
// This intentionally does NOT encode the undocumented opponent arrival rule
// or a points payout, and therefore does not trigger an early win.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../src/engines/backgammon.js');
const clone=s=>JSON.parse(JSON.stringify(s));
const stones=s=>[0,1].map(p=>s.points.flat().filter(x=>x===p).length+s.off[p]+s.bar[p]);
function filled(){
 const opening=[0.9,0.1],s=B.create({variant:'tawla31',rand:()=>opening.shift()});
 for(const p of [0,1]){
  s.points[B.index(s,p,0)]=Array(10).fill(p);
  for(let step=1;step<6;step++)s.points[B.index(s,p,step)]=[p];
 }
 return s;
}

test('Game40 official six-first-points predicate matches both seats and exactly one checker per point',()=>{
 const s=filled(),before=JSON.stringify(s);
 assert.deepEqual(stones(s),[15,15]);
 assert.equal(B.validSaved(s),true,'legal board conservation and saved-state contract');
 for(const seat of [0,1]){
  assert.equal(B.firstSixOccupied(s,seat),true,'six own starting points occupied');
  for(let step=0;step<6;step++)
   assert.deepEqual(s.points[B.index(s,seat,step)],step===0?Array(10).fill(seat):[seat]);
 }
 assert.equal(JSON.stringify(s),before,'pure rule predicate must not mutate state');
 assert.equal(s.phase,'roll','occupancy alone is NOT an approved game-ending contract');
 assert.equal(s.winners,undefined);
 assert.equal(s.pointsWon,undefined);
});

test('Game40 a five-point blockade cannot be misclassified as six; other seat stays unaffected',()=>{
 const base=filled();
 for(const seat of [0,1]){
  for(let missing=0;missing<6;missing++){
   const s=clone(base);
   const from=B.index(s,seat,missing),to=B.index(s,seat,6);
   if(missing===0)s.points[to].push(...s.points[from].splice(0));
   else{s.points[from].pop();s.points[to].push(seat);}
   assert.deepEqual(stones(s),[15,15]);
   assert.equal(B.validSaved(s),true,'five occupied starting points are restorable');
   assert.equal(B.firstSixOccupied(s,seat),false,'one missing point must reject occupancy');
   assert.equal(B.firstSixOccupied(s,1-seat),true,'seat geometry must not leak');
  }
 }
});

test('Game40 predicate rejects unrelated games, malformed piles, missing points and invalid seats',()=>{
 const s=filled();
 for(const seat of [-1,2,NaN,undefined,null,'0'])assert.equal(B.firstSixOccupied(s,seat),false);
 assert.equal(B.firstSixOccupied(null,0),false);
 assert.equal(B.firstSixOccupied({...s,variant:'shesh'},0),false);
 assert.equal(B.firstSixOccupied({...s,points:s.points.slice(1)},0),false);
 const missing=clone(s);missing.points[B.index(missing,0,1)]=null;
 assert.equal(B.firstSixOccupied(missing,0),false);
 const mixed=clone(s);mixed.points[B.index(mixed,0,1)].push(1);
 assert.equal(B.firstSixOccupied(mixed,0),false,'no mixed stack may count as a closed own point');
});
