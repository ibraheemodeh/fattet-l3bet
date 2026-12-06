'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');

const clone=s=>JSON.parse(JSON.stringify(s));

for(const variant of ['classic','jawaker-practice']){
 test('Snakes '+variant+': invalid rolls and out-of-turn moves are atomic',()=>{
  const s=Snakes.create({variant,players:2});
  const before=clone(s);
  for(const dice of [0,7,-1,2.5,NaN]){
   assert.throws(()=>Snakes.roll(s,s.turn,dice),/رمية غير صالحة/);
   assert.deepEqual(clone(s),before);
  }
  assert.throws(()=>Snakes.roll(s,1,3),/رمية غير صالحة/);
  assert.deepEqual(clone(s),before);
 });
 test('Snakes '+variant+': cannot overshoot 100 and turn history survives JSON persistence',()=>{
  const s=Snakes.create({variant,players:2});
  const p=s.turn,playerCount=s.positions.length;
  s.positions[p]=99;
  Snakes.roll(s,p,6);
  assert.equal(s.phase,'play');
  assert.equal(s.positions[p],99);
  assert.equal(s.moves.at(-1).land,105);
  assert.equal(s.moves.at(-1).to,99);
  assert.equal(s.moves.at(-1).power,null);
  assert.equal(s.turn,(p+1)%playerCount);
  assert.deepEqual(clone(s),s);
  const next=s.turn;
  s.positions[next]=99;
  Snakes.roll(s,next,1);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[next]);
  assert.deepEqual(clone(s),s);
 });
}
