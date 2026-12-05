'use strict';
// The Game49 swap power must never consume the held card or corrupt player
// positions if a random source emits an impossible shuffle index (e.g. 1).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles.js');

function prepared(players){
 const s=Snakes.create({variant:'jawaker-practice',players});
 s.positions=players===2?[12,37]:[12,37,44,76];
 s.held[s.turn]='swap';
 return s;
}
const invalid=[NaN,Infinity,-Infinity,-0.001,1,1.001,'0.25',null,undefined];
test('Game49: invalid first random number never consumes swap or changes any state',()=>{
 for(const players of [2,4])for(const value of invalid){
  const s=prepared(players),before=JSON.stringify(s);
  assert.throws(()=>Snakes.activate(s,s.turn,'swap',1,()=>value),
   /نتيجة النرد العشوائية غير صالحة/,String(value));
  assert.equal(JSON.stringify(s),before,'swap failure must be fully atomic');
 }
});
test('Game49: invalid later shuffle sample also preserves card and state (4 players)',()=>{
 for(const value of invalid){
  const s=prepared(4),before=JSON.stringify(s);
  let calls=0;
  assert.throws(()=>Snakes.activate(s,s.turn,'swap',1,()=>++calls===2?value:0.3),
   /نتيجة النرد العشوائية غير صالحة/,String(value));
  assert.equal(JSON.stringify(s),before,'shuffle partial work cannot commit');
 }
});
test('Game49: swap rejects nonfunction RNG without consuming power',()=>{
 for(const players of [2,4]){
  const s=prepared(players),before=JSON.stringify(s);
  assert.throws(()=>Snakes.activate(s,s.turn,'swap',1,{}),/مولد النرد غير صالح/);
  assert.equal(JSON.stringify(s),before);
 }
});
test('Game49: valid boundary rolls swap all positions exactly once',()=>{
 for(const players of [2,4])for(const sample of [0,0.9999999999999999]){
  const s=prepared(players),initial=[...s.positions];
  Snakes.activate(s,s.turn,'swap',1,()=>sample);
  assert.equal(s.held[0],null);
  assert.equal(s.usedPower,true);
  assert.equal(s.activePower,'swap');
  assert.equal(s.positions.length,players);
  assert.deepEqual([...s.positions].sort((a,b)=>a-b),initial.sort((a,b)=>a-b));
  assert.ok(s.positions.every(Number.isInteger));
 }
});
