'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Basra=require('../src/engines/basra');
const Backgammon=require('../src/engines/backgammon');
test('basra: full multi-round match to winner',()=>{
 const s=Basra.create({target:121,rand:()=>0.41});
 for(let i=0;i<10000&&s.phase!=='over';i++){
  if(s.phase==='roundEnd')Basra.next(s);else Basra.bot(s);
  assert.ok(s.turn===0||s.turn===1);
  assert.ok(s.scores.every(Number.isFinite));
  assert.ok(s.hands.every(Array.isArray));
 }
 assert.equal(s.phase,'over','basra did not finish');
 assert.ok(s.history.length>0);
 assert.equal(s.winners.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});
for(const variant of ['shesh','tawla31','mahbooseh']){
 test('backgammon '+variant+': roll and move invariants across 120 actions',()=>{
  const s=Backgammon.create({variant});
  let actions=0;
  while(actions<120&&s.phase!=='over'){
   if(s.phase==='roll')Backgammon.roll(s,s.turn,()=>0.42);
   else{
    const options=Backgammon.choices(s);
    assert.ok(options.length>0,'no legal moves in move phase');
    Backgammon.act(s,s.turn,options[0].id);
   }
   actions++;
   assert.ok(s.turn===0||s.turn===1);
   assert.ok(s.bar.every(n=>Number.isInteger(n)&&n>=0));
   assert.ok(s.off.every(n=>Number.isInteger(n)&&n>=0&&n<=15));
   assert.equal(s.points.reduce((n,a)=>n+a.length,0)+s.bar[0]+s.bar[1]+s.off[0]+s.off[1],30,'checker conservation');
  }
  assert.ok(actions>0);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
