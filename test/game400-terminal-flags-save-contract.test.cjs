'use strict';
// Terminal flags are never part of a live hand; protect both engine variants.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const clone=s=>JSON.parse(JSON.stringify(s));

test('400 and Syrian 41: live saved hands reject injected winner or draw metadata',()=>{
 for(const variant of ['400','syrian']){
  const random=rng(variant==='400'?503:412);
  const s=E.create({variant,dealer:3,rand:random});
  assert.equal(E.validSaved(s),true,variant+' opening is valid');
  for(const poison of [{winners:[0,2]},{draw:true},{draw:false},{draw:'false'},{winners:[]}]){
   assert.equal(E.validSaved(Object.assign(clone(s),poison)),false,variant+' rejects '+JSON.stringify(poison));
   assert.equal(E.validSaved(s),true,'validation leaves genuine save intact');
  }
  for(let i=0;i<12;i++)E.bot(s,random);
  assert.notEqual(s.phase,'over');
  assert.equal(E.validSaved(s),true,variant+' active hand is valid');
  for(const poison of [{winners:[0,2]},{draw:false}]){
   assert.equal(E.validSaved(Object.assign(clone(s),poison)),false,variant+' active hand '+JSON.stringify(poison));
  }
 }
});

test('400 and Syrian 41: true completed matches require boolean draw and correct winners',()=>{
 for(const variant of ['400','syrian']){
  const random=rng(variant==='400'?1131:2311);
  const s=E.create({variant,randomDealer:true,rand:random});
  let steps=0;
  while(s.phase!=='over'&&steps++<90000){
   if(s.phase==='roundEnd')E.next(s,random);
   else E.bot(s,random);
  }
  assert.equal(s.phase,'over',variant+' must finish');
  assert.equal(typeof s.draw,'boolean');
  assert.equal(E.validSaved(s),true,variant+' completed match is valid');
  const absent=clone(s);delete absent.draw;
  assert.equal(E.validSaved(absent),false,variant+' missing flag rejected');
  const asString=clone(s);asString.draw=String(s.draw);
  assert.equal(E.validSaved(asString),false,variant+' string flag rejected');
  const flipped=clone(s);flipped.draw=!s.draw;
  assert.equal(E.validSaved(flipped),false,variant+' incorrect flag rejected');
 }
});
