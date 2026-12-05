'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const clone=s=>JSON.parse(JSON.stringify(s));

function afterFirstCollection(){
  const s=E.create({variant:'syrian',dealer:3,rand:()=>0.5});
  for(const bid of [3,3,3,3]) E.bid(s,s.turn,bid,()=>0.5);
  assert.equal(s.phase,'play');
  for(let steps=0;steps<4;steps++) {
    const p=s.turn;
    E.play(s,p,E.legal(s,p)[0]);
  }
  assert.equal(s.phase,'collect');
  const winner=s.turn;
  E.collect(s);
  assert.equal(s.phase,'play');
  assert.equal(s.turn,winner);
  assert.equal(E.validSaved(s),true);
  return s;
}

test('Game02: valid next trick leader is the actual winner of the collected trick',()=>{
  const s=afterFirstCollection();
  for(let p=0;p<4;p++)if(p!==s.turn){
    const forged=clone(s);
    forged.turn=p;
    assert.equal(E.validSaved(forged),false,'forged post-collection leader '+p);
  }
});

test('Game02: forged ordering of the previous completed trick is rejected',()=>{
  const s=afterFirstCollection();
  const forged=clone(s);
  const t=forged.lastTrick;
  [t[1],t[2]]=[t[2],t[1]];
  assert.equal(E.validSaved(forged),false,'wrong player order was accepted');
});

test('Game02: a previous trick card cannot reappear in a saved player hand',()=>{
  const s=afterFirstCollection();
  const forged=clone(s);
  forged.hands[0][0]={...forged.lastTrick[0].card};
  assert.equal(E.validSaved(forged),false,'duplicate historical card was accepted');
});

test('Game02: a forged first-trick winner tally cannot survive reload validation',()=>{
  const s=afterFirstCollection();
  const winner=s.turn;
  const forged=clone(s);
  const other=(winner+1)%4;
  forged.tricks[winner]=0;
  forged.tricks[other]=1;
  assert.equal(E.validSaved(forged),false,'forged first trick ownership was accepted');
});

test('Game02: first completed trick provenance must agree with tally and cards',()=>{
  const s=E.create({variant:'syrian',dealer:3,rand:()=>0.5});
  for(let i=0;i<4;i++)E.bid(s,s.turn,3,()=>0.5);
  for(let i=0;i<4;i++)E.play(s,s.turn,E.legal(s)[0]);
  assert.equal(s.phase,'collect');
  assert.equal(E.validSaved(s),true);
  const forged=clone(s);
  const winner=forged.turn;
  const other=(winner+1)%4;
  forged.tricks[winner]=0;
  forged.tricks[other]=1;
  assert.equal(E.validSaved(forged),false,'forged uncollected first trick ownership was accepted');
});

test('Game02: legitimate first completed trick survives fresh offline HTML reload',()=>{
  const {harness}=require('./harness.cjs');
  const s=afterFirstCollection();
  const key='fattet-l3bet-v1';
  const data={version:1,profile:{name:'QA'},records:[],favorites:[],active:{id:'syrian',key:'game02',state:s,recorded:false}};
  const h=harness(new Map([[key,JSON.stringify(data)]]));
  assert.deepEqual(h.state(),s);
  assert.deepEqual(h.errors,[]);
});

test('Game02: forged first-trick tally is discarded by the offline HTML reload guard',()=>{
  const {harness}=require('./harness.cjs');
  const s=afterFirstCollection();
  const winner=s.turn,other=(winner+1)%4;
  s.tricks[winner]=0;
  s.tricks[other]=1;
  const key='fattet-l3bet-v1';
  const data={version:1,profile:{name:'QA'},records:[],favorites:[],active:{id:'syrian',key:'game02',state:s,recorded:false}};
  const h=harness(new Map([[key,JSON.stringify(data)]]));
  assert.equal(h.eval('data.active'),null);
  assert.equal(h.eval('data.profile.name'),'QA');
  assert.deepEqual(h.errors,[]);
});
