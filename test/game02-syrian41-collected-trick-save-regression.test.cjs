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
