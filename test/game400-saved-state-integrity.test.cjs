'use strict';
// Game 03 (400): offline save-integrity regression, not an assertion that
// Jawaker's unpublished simultaneous-qualification tiebreak is known.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Individual=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');

const KEY='fattet-l3bet-v1';
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function snapshot(s,id='400'){
 return new Map([[KEY,JSON.stringify({
  version:1,
  profile:{name:'400 QA'},
  records:[{id:'400',won:true,summary:'previous game'}],
  favorites:['400'],
  active:{id,state:s,recorded:false}
 })]]);
}
function boot(s,id='400'){return harness(snapshot(s,id));}
function clone(s){return JSON.parse(JSON.stringify(s));}

test('400: an authentic saved opening is restored with its game, profile and records',()=>{
 const state=Individual.create({variant:'400',randomDealer:true,rand:rng(1001)});
 assert.equal(Individual.validSaved(state),true);
 const h=boot(state);
 assert.equal(h.eval('data.active.id'),'400');
 assert.equal(h.eval('data.active.state.variant'),'400');
 assert.equal(h.eval('data.profile.name'),'400 QA');
 assert.equal(h.eval('data.records.length'),1);
 assert.deepEqual(h.errors,[]);
});

test('400: forged cards, trump, wrong turn, impossible bid or game variant discard only the broken match',()=>{
 const initial=Individual.create({variant:'400',dealer:3,rand:rng(3001)});
 const bad=[
  s=>{s.trump='D';},
  s=>{s.hands[1][0]={...s.hands[0][0]};},
  s=>{s.turn=(s.turn+1)%4;},
  s=>{s.bids[s.turn]=1;s.turn=(s.turn+1)%4;},
  s=>{s.revealed.id='H99';}
 ];
 for(const [i,mutate] of bad.entries()){
  const s=clone(initial);mutate(s);
  assert.equal(Individual.validSaved(s),false,'invalid sample '+i);
  const h=boot(s);
  assert.equal(h.eval('data.active'),null,'match '+i+' should be dropped');
  assert.equal(h.eval('data.profile.name'),'400 QA');
  assert.equal(h.eval('data.records.length'),1);
  assert.deepEqual(h.errors,[]);
 }
 // A real Syrian 41 save must not masquerade as Game 03.
 const syrian=Individual.create({variant:'syrian',rand:rng(7)});
 assert.equal(Individual.validSaved(syrian),true);
 const mismatched=boot(syrian,'400');
 assert.equal(mismatched.eval('data.active'),null);
 assert.equal(mismatched.eval('data.records.length'),1);
});

test('400: 12 complete seeded matches remain saveable at every phase and round transition',()=>{
 let checks=0,finished=0,scored=0;
 const phases=new Set();
 for(let seed=1;seed<=12;seed++){
  const random=rng(seed*11939);
  const s=Individual.create({variant:'400',randomDealer:true,rand:random});
  for(let step=0;step<90000;step++){
   phases.add(s.phase);
   assert.equal(Individual.validSaved(s),true,'seed '+seed+' step '+step+' phase '+s.phase+' round '+s.round);
   checks++;
   if(s.phase==='over'){finished++;break;}
   if(s.phase==='roundEnd'){scored+=s.history.length;Individual.next(s,random);}
   else Individual.bot(s,random);
  }
 }
 assert.equal(finished,12);
 assert.ok(checks>1000,checks);
 assert.ok(scored>0,scored);
 for(const phase of ['bid','play','collect','roundEnd','over'])assert.ok(phases.has(phase),phase);
});

test('400: a forged completed-round score history cannot be resumed',()=>{
 const random=rng(43),s=Individual.create({variant:'400',randomDealer:true,rand:random});
 let steps=0;
 while(s.history.length<1&&steps++<1000)Individual.bot(s,random);
 assert.ok(s.history.length,'must score a real game round');
 assert.equal(Individual.validSaved(s),true);
 const forged=clone(s);
 forged.history[0].delta[0]+=10;
 assert.equal(Individual.validSaved(forged),false);
 const h=boot(forged);
 assert.equal(h.eval('data.active'),null);
 assert.equal(h.eval('data.records.length'),1);
});
