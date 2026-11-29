'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');

function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}

test('50 full Trix Complex matches with all eligible king/queen doubles: independent conservation oracle',()=>{
  for(let seed=1;seed<=50;seed++){
    const random=rng(seed*1733);
    const s=Trix.create({variant:'trix-complex',complex:true,rand:random});
    let steps=0, doubledContracts=0, doubledCards=0;
    while(s.phase!=='over' && steps++<15000){
      if(s.phase==='roundEnd'){Trix.next(s,random);continue;}
      if(s.phase==='double'){
        const p=s.turn;
        const ids=Trix.eligible(s,p).map(c=>c.id);
        doubledCards+=ids.length;
        Trix.double(s,p,ids);
        continue;
      }
      const previous=s.history.length;
      Trix.bot(s);
      if(s.history.length!==previous){
        const entry=s.history.at(-1);
        // Independent accounting: doubling transfers equal bonuses to owners
        // and extra penalties to takers, preserving contract totals.
        const expected=entry.contract==='complex'?-500:500;
        assert.equal(entry.delta.reduce((a,b)=>a+b,0),expected,
          'seed '+seed+' round '+entry.round+' contract '+entry.contract);
        if(entry.contract==='complex')doubledContracts++;
      }
    }
    assert.equal(s.phase,'over','seed '+seed+' stalled');
    assert.equal(s.history.length,8,'seed '+seed+' must complete eight contracts');
    assert.equal(doubledContracts,4,'seed '+seed+' must finish four complex contracts');
    assert.equal(doubledCards,20,'seed '+seed+' must double one king and four queens per kingdom');
    assert.equal(s.scores.reduce((a,b)=>a+b,0),0,'seed '+seed+' match balance');
  }
});
