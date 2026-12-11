'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');

function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
const modes=[
 {variant:'classic',players:4},
 {variant:'jawaker-practice',players:2},
 {variant:'jawaker-practice',players:4}
];
for(const {variant,players} of modes){
 test('Snakes full match 50 reproducible seeds: '+variant+' '+players+' players',()=>{
  for(let seed=1;seed<=50;seed++){
   const random=seeded(seed*1031+players*101+(variant==='classic'?0:1));
   let s=Snakes.create({variant,players});
   assert.equal(s.positions.length,players);
   let actions=0;
   while(s.phase==='play'&&actions<15000){
    const p=s.turn,roll=1+Math.floor(random()*6);
    Snakes.roll(s,p,roll);actions++;
    assert.ok(s.turn>=0&&s.turn<players,variant+' players '+players+' seed '+seed);
    assert.ok(s.positions.every(n=>Number.isInteger(n)&&n>=0&&n<=100),'illegal square for seed '+seed);
    if(actions%29===0){
      const restored=JSON.parse(JSON.stringify(s));
      assert.deepEqual(restored,s,'serialized state changed seed '+seed+' action '+actions);
      s=restored;
    }
   }
   assert.equal(s.phase,'over',variant+' players '+players+' seed '+seed+' stalled after '+actions+' actions');
   assert.equal(s.winners.length,1,'expected a single winner seed '+seed);
   assert.equal(s.positions[s.winners[0]],100,'winning pawn is not on 100 seed '+seed);
   assert.deepEqual(JSON.parse(JSON.stringify(s)),s,'final state not serializable seed '+seed);
  }
 });
}
