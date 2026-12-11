'use strict';
// Shared offline backgammon dice validation for games 39, 40, and 42.
// Invalid injected random values may never generate a 7/NaN die or modify
// active match state; real Math.random() always returns a finite [0,1) float.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/backgammon.js');
const variants=['mahbooseh','tawla31','shesh'];
const opening=()=>{let n=0;return ()=>n++%2?0.9999999999999999:0;};
const invalid=[NaN,Infinity,-Infinity,-0.01,1,1.001,'0.4',null,undefined];

test('39/40/42 opening draw rejects NaN, seven, non-number and out-of-range RNG values',()=>{
 for(const variant of variants)for(const value of invalid){
  assert.throws(()=>E.create({variant,rand:()=>value}),/نتيجة النرد العشوائية غير صالحة/,
   variant+': '+String(value));
 }
});
test('39/40/42 rolling invalid first OR second die leaves entire match unchanged',()=>{
 for(const variant of variants){
  for(const value of invalid)for(const second of [false,true]){
   const s=E.create({variant,rand:opening()}),before=JSON.stringify(s);
   let calls=0;
   const next=()=>second&&calls++===0?0.25:value;
   assert.throws(()=>E.roll(s,s.turn,next),/نتيجة النرد العشوائية غير صالحة/,
    variant+' '+String(value)+' '+(second?'second':'first'));
   assert.equal(JSON.stringify(s),before,'must not commit any dice, phase, or turn on failure');
  }
  // An invalid generator type is also rejected before mutating saved state.
  const s=E.create({variant,rand:opening()}),before=JSON.stringify(s);
  assert.throws(()=>E.roll(s,s.turn,{}),/مولد النرد غير صالح/);
  assert.equal(JSON.stringify(s),before);
 }
});
test('39/40/42 lower and upper valid random boundaries produce only real dice [1,6]',()=>{
 for(const variant of variants){
  const s=E.create({variant,rand:opening()});
  assert.deepEqual(s.openingRolls[0],[1,6]);
  assert.equal(s.startTurn,1);
  let i=0;
  E.roll(s,s.turn,()=>i++%2?0.9999999999999999:0);
  assert.deepEqual(s.dice,[1,6]);
  assert.ok(s.remaining.every(n=>Number.isInteger(n)&&n>=1&&n<=6));
  assert.ok(['roll','move'].includes(s.phase));
  assert.ok(s.points.flat().every(p=>p===0||p===1));
 }
});
