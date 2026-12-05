'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const clone=s=>JSON.parse(JSON.stringify(s));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

function started(seed){
 const random=rng(seed);
 const s=E.create({variant:'syrian',dealer:3,rand:random});
 for(let i=0;i<4;i++)E.bid(s,s.turn,3,random);
 assert.equal(s.phase,'play');
 return s;
}
function otherSeatSameSuit(s){
 for(let p=0;p<4;p++){
  if(p===s.dealer)continue;
  const card=s.hands[p].find(x=>x.s===s.revealed.s);
  if(card)return card;
 }
 return null;
}
function example(stage){
 for(let seed=1;seed<=100;seed++){
  const s=started(seed);
  if(stage==='mid-first')for(let i=0;i<2;i++)E.play(s,s.turn,E.legal(s)[0]);
  if(stage==='after-first'){
   for(let i=0;i<4;i++)E.play(s,s.turn,E.legal(s)[0]);
   E.collect(s);
  }
  const foreign=otherSeatSameSuit(s);
  if(foreign)return {s,foreign};
 }
 throw Error('unable to find a deterministic suitable deal');
}

for(const stage of ['post-auction','mid-first','after-first']){
 test('Game02: forged flipped card from a non-dealer seat is rejected ('+stage+')',()=>{
  const {s,foreign}=example(stage);
  assert.equal(E.validSaved(s),true,'untampered state must be valid');
  const bad=clone(s);
  bad.revealed={...foreign}; // Same suit, so the derived trump remains unchanged.
  assert.equal(bad.trump,s.trump);
  assert.equal(E.validSaved(bad),false,'save guard accepted false revealed-card owner');
 });
}

test('Game02: dealer may play the revealed card, and later history may discard it',()=>{
 let s;
 for(let seed=1;seed<=100;seed++){
  const candidate=started(seed);
  const first=candidate.hands[candidate.turn].find(c=>c.s===candidate.revealed.s);
  if(!first)continue;
  E.play(candidate,candidate.turn,first.id);
  for(let i=0;i<2;i++)E.play(candidate,candidate.turn,E.legal(candidate)[0]);
  assert.equal(candidate.turn,candidate.dealer);
  assert.ok(E.legal(candidate).includes(candidate.revealed.id));
  E.play(candidate,candidate.turn,candidate.revealed.id);
  s=candidate;
  break;
 }
 assert.ok(s,'seed with the revealed suit on lead is required');
 assert.equal(s.phase,'collect');
 assert.equal(E.validSaved(s),true,'dealer played the genuine revealed card');
 E.collect(s);
 assert.equal(E.validSaved(s),true,'genuine revealed card in lastTrick must survive save');
 for(let i=0;i<4;i++)E.play(s,s.turn,E.legal(s)[0]);
 E.collect(s);
 assert.equal(s.tricks.reduce((a,b)=>a+b,0),2);
 assert.equal(s.lastTrick.some(x=>x.card.id===s.revealed.id),false);
 assert.equal(E.validSaved(s),true,'past revealed card need not stay visible forever');
});
