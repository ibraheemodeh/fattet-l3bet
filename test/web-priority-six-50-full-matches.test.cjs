'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');

const engines=[
 ['tarneeb',require('../src/engines/tarneeb')],
 ['trix',require('../src/engines/trix')],
 ['baloot',require('../src/engines/baloot')],
 ['hand',require('../src/engines/rummy')],
 ['jackaroo',require('../src/engines/race')],
 ['concan',require('../src/engines/concan')]
];
function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
for(const [idx,[id,E]] of engines.entries()){
 test('Web priority rules baseline: 50 full reproducible matches for '+id,()=>{
  let wins=0,draws=0;
  for(let seed=1;seed<=50;seed++){
   // Include Math.random because existing local bots may use it internally.
   const rand=seeded(seed*20131+idx*739);
   const originalRandom=Math.random;
   Math.random=rand;
   try{
    let s=E.create({variant:id,rand}),steps=0;
    while(s.phase!=='over'&&steps++<21000){
     if(steps%97===0)s=JSON.parse(JSON.stringify(s));
     if(s.phase==='roundEnd'){
      assert.equal(typeof E.next,'function',id+' needs round transition');
      E.next(s,rand);
      continue;
     }
     E.bot(s,rand);
     assert.ok(s&&typeof s.phase==='string',id+' invalid phase at seed '+seed);
     if(Array.isArray(s.scores))assert.ok(s.scores.every(Number.isFinite),id+' nonfinite score at seed '+seed);
    }
    assert.equal(s.phase,'over',id+' stalled at seed '+seed+' phase='+s.phase);
    assert.ok(s.draw||Array.isArray(s.winners)&&s.winners.length>0,id+' lacks valid winner/draw at seed '+seed);
    assert.deepEqual(JSON.parse(JSON.stringify(s)),s,id+' final save/restore changed state at seed '+seed);
    if(s.draw)draws++;else wins++;
   }finally{Math.random=originalRandom;}
  }
  assert.equal(wins+draws,50,id+' missing terminal outcomes');
 });
}
