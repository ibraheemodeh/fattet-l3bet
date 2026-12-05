'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');

function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

test('Snakes practice: 100 complete seeded matches exercising every power card and save/restore',()=>{
 const used={};
 for(const players of [2,4]){
  for(let seed=1;seed<=50;seed++){
   const rand=seeded(seed*3977+players);
   let s=Snakes.create({variant:'jawaker-practice',players});
   let turns=0;
   while(s.phase==='play'&&turns<15000){
    const p=s.turn,power=s.held[p];
    if(power){
     used[power]=(used[power]||0)+1;
     Snakes.activate(s,p,power,power==='advance'?1+Math.floor(rand()*3):1,rand);
    }
    if(s.phase==='play')Snakes.roll(s,p,1+Math.floor(rand()*6));
    assert.ok(s.positions.every(n=>Number.isInteger(n)&&n>=0&&n<=100),
     'invalid board square '+players+' players seed '+seed+' turn '+turns);
    if(turns%47===0)s=JSON.parse(JSON.stringify(s));
    turns++;
   }
   assert.equal(s.phase,'over','game stalled '+players+' players seed '+seed);
   assert.equal(s.winners.length,1,'expected one winner '+players+' players seed '+seed);
   assert.equal(s.positions[s.winners[0]],100,
     'winner must reach exactly square 100: '+players+' players seed '+seed);
   assert.deepEqual(JSON.parse(JSON.stringify(s)),s,
     'final state must survive JSON persistence '+players+' players seed '+seed);
  }
 }
 for(const power of ['advance','shield','double','storm','reverse','swap','red'])
  assert.ok(used[power]>0,'expected simulation to exercise power '+power);
});
