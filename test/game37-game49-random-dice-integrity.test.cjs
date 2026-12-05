'use strict';
// Game37 Ludo and Game49 snakes: reject invalid random values before they
// can yield nonexistent 7/NaN dice or silently choose an arbitrary starter.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/race.js');
const {Snakes}=require('../src/engines/puzzles.js');
const invalid=[NaN,Infinity,-Infinity,-0.01,1,1.1,'0.5',null,undefined];

test('Game37 Ludo 2/3/4 seats, quick/classic: bad RNG leaves match exactly unchanged',()=>{
 for(const quick of [false,true])for(const players of [2,3,4])for(const value of invalid){
  const s=Race.create({variant:'ludo',quick,players}),before=JSON.stringify(s);
  assert.throws(()=>Race.act(s,s.turn,'roll',()=>value),/نتيجة النرد العشوائية غير صالحة/,
   'players='+players+', quick='+quick+', value='+String(value));
  assert.equal(JSON.stringify(s),before,'bad dice cannot advance or corrupt a roll');
 }
});
test('Game37: generator must be a function, 1 and 6 are valid, illegal extra roll stays atomic',()=>{
 for(const quick of [false,true])for(const players of [2,3,4]){
  const s=Race.create({variant:'ludo',quick,players}),before=JSON.stringify(s);
  assert.throws(()=>Race.act(s,s.turn,'roll',null),/مولد النرد غير صالح/);
  assert.equal(JSON.stringify(s),before);
  Race.act(s,s.turn,'roll',()=>0);
  assert.equal(s.dice,1);
  assert.equal(s.phase,'move');
  const after=JSON.stringify(s);
  assert.throws(()=>Race.act(s,s.turn,'roll',()=>0.9999999999999999),/هذه الحركة غير متاحة/);
  assert.equal(JSON.stringify(s),after);
  const fresh=Race.create({variant:'ludo',quick,players});
  Race.act(fresh,fresh.turn,'roll',()=>0.9999999999999999);
  assert.equal(fresh.dice,6);
  assert.equal(fresh.sixes,1);
  assert.equal(fresh.phase,'move');
 }
});
test('Game49 snakes 2/4-seat practice: malformed opening RNG rejects impossible dice',()=>{
 for(const players of [2,4])for(const value of invalid){
  assert.throws(
   ()=>Snakes.create({variant:'jawaker-practice',players,randomStarter:true,rand:()=>value}),
   /نتيجة النرد العشوائية غير صالحة/,
   'players='+players+', value='+String(value));
 }
 for(const players of [2,4])
  assert.throws(()=>Snakes.create({variant:'jawaker-practice',players,randomStarter:true,rand:{}}),
   /مولد النرد غير صالح/);
});
test('Game49 snakes: valid 1..6 starter dice and deterministic tie fallback still work',()=>{
 for(const players of [2,4]){
  let i=0;const samples=[0,0.9999999999999999,0,0];
  const s=Snakes.create({variant:'jawaker-practice',players,randomStarter:true,
   rand:()=>samples[i++]});
  assert.equal(s.startingPlayer,1);
  assert.equal(s.turn,1);
  assert.deepEqual(s.startDiceRounds[0].map(x=>x.dice),
   players===2?[1,6]:[1,6,1,1]);
  const tied=Snakes.create({variant:'jawaker-practice',players,randomStarter:true,
   rand:()=>0.4});
  assert.equal(tied.startDiceRounds.length,24);
  assert.equal(tied.localTieFallback,true);
  assert.equal(tied.turn,0);
  assert.ok(tied.startDiceRounds.every(round=>round.every(r=>Number.isInteger(r.dice)&&r.dice>=1&&r.dice<=6)));
 }
});
