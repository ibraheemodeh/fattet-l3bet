'use strict';
// Game 03 / 400 regression tests for engine-state atomicity.
// These tests assert existing, documented validation behaviour. They do NOT
// certify an undocumented Jawaker ruling (simultaneous win or forced trump).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const snap=s=>JSON.stringify(s);

test('400: a bid below the individual minimum or submitted by a wrong player cannot mutate the auction',()=>{
 const s=E.create({variant:'400',dealer:3,rand:rng(19)});
 assert.equal(s.turn,0);
 const initial=snap(s);
 assert.throws(()=>E.bid(s,0,1,rng(8)),/طلب غير مسموح/);
 assert.equal(snap(s),initial);
 assert.throws(()=>E.bid(s,1,2,rng(8)),/طلب غير مسموح/);
 assert.equal(snap(s),initial);
 assert.throws(()=>E.bid(s,0,14,rng(8)),/طلب غير مسموح/);
 assert.equal(snap(s),initial);
 assert.throws(()=>E.bid(s,0,2.5,rng(8)),/طلب غير مسموح/);
 assert.equal(snap(s),initial);
 E.bid(s,0,3);
 assert.equal(s.bids[0],3);
 assert.equal(s.turn,1);
});

test('400: illegal off-suit play or wrong-turn play leaves all cards, tricks, scores and turn unchanged',()=>{
 for(let seed=1;seed<=24;seed++){
  const s=E.create({variant:'400',dealer:3,rand:rng(seed*1009)});
  for(let i=0;i<4;i++)E.bid(s,s.turn,3);
  assert.equal(s.phase,'play');
  assert.equal(s.turn,0);
  const hand1=s.hands[1];
  const lead=s.hands[0].find(c=>hand1.some(x=>x.s===c.s)&&hand1.some(x=>x.s!==c.s));
  assert.ok(lead,'seed '+seed+': a matching and a nonmatching card should exist');
  E.play(s,0,lead.id);
  assert.equal(s.turn,1);
  const illegal=hand1.find(c=>c.s!==lead.s);
  const legal=hand1.find(c=>c.s===lead.s);
  assert.ok(illegal&&legal);
  assert.ok(!E.legal(s,1).includes(illegal.id),'following suit must be mandatory');
  const before=snap(s);
  assert.throws(()=>E.play(s,1,illegal.id),/اتبع النوع المطلوب/);
  assert.equal(snap(s),before,'seed '+seed+': invalid move mutated state');
  assert.throws(()=>E.play(s,2,s.hands[2][0].id),/اتبع النوع المطلوب/);
  assert.equal(snap(s),before,'seed '+seed+': wrong player mutated state');
  E.play(s,1,legal.id);
  assert.equal(s.trick.length,2);
  assert.equal(s.turn,2);
 }
});

test('400: a failed RNG during mandatory low-total redeal cannot consume the final bid or destroy the 52 cards',()=>{
 for(let seed=1;seed<=20;seed++){
  const s=E.create({variant:'400',dealer:3,rand:rng(seed*17)});
  for(let i=0;i<3;i++)E.bid(s,s.turn,2);
  assert.deepEqual(s.bids,[2,2,2,null]);
  assert.equal(s.phase,'bid');
  const before=snap(s);
  assert.throws(()=>E.bid(s,3,2,()=>Number.NaN),/صالحة/);
  assert.equal(snap(s),before,'seed '+seed+': failed shuffle modified the saved deal');
  assert.equal(s.redeals,0);
  assert.equal(s.dealer,3,'failed RNG cannot advance the dealer');
  E.bid(s,s.turn,2,rng(seed*29));
  assert.equal(s.redeals,1);
  assert.equal(s.dealer,0,'dealer advances one seat after failed total bids');
  assert.equal(s.turn,1,'first bidder is the seat after the new dealer');
  assert.equal(s.round,2);
  assert.equal(s.phase,'bid');
  assert.ok(s.bids.every(b=>b===null));
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
  assert.equal(E.validSaved(s),true);
 }
});

test('400: a player below the minimum cannot submit a lower bid when crossing score thresholds',()=>{
 for(const [score,minimum] of [[0,2],[29,2],[30,3],[39,3],[40,4],[49,4],[50,5]]){
  const s=E.create({variant:'400',dealer:3,rand:rng(score+97)});
  s.scores[0]=score;
  assert.equal(E.minBid(s,0),minimum);
  const before=snap(s);
  if(minimum>2){
   assert.throws(()=>E.bid(s,0,minimum-1),/طلب غير مسموح/);
   assert.equal(snap(s),before);
  }
  E.bid(s,0,minimum);
  assert.equal(s.bids[0],minimum);
 }
});

test('400: repeated low-total redeals rotate dealer through all four seats without consuming a scored hand',()=>{
 const s=E.create({variant:'400',dealer:3,rand:rng(4001)});
 for(let redeal=1;redeal<=8;redeal++){
  const formerDealer=s.dealer,formerRound=s.round;
  for(let i=0;i<4;i++)E.bid(s,s.turn,2,rng(redeal*31));
  assert.equal(s.dealer,(formerDealer+1)%4,'the next dealer rotates after every low-total redeal');
  assert.equal(s.turn,(s.dealer+1)%4,'next bidder follows the current dealer');
  assert.equal(s.round,formerRound+1);
  assert.equal(s.redeals,redeal);
  assert.deepEqual(s.bids,[null,null,null,null]);
  assert.equal(s.phase,'bid');
  assert.equal(s.history.length,0,'no scored hands have been consumed');
  assert.equal(new Set(s.hands.flat().map(card=>card.id)).size,52);
  assert.ok(s.hands[s.dealer].some(card=>card.id===s.revealed.id),'dealer owns the final dealt card');
  assert.equal(E.validSaved(s),true,'new bidding state is safe to restore');
 }
 assert.equal(s.dealer,3,'four redeals return to the original dealer');
});

test('Syrian 41: the 400-specific dealer rotation does not change Syrian redeal behavior',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:rng(4101)});
 for(let i=0;i<4;i++)E.bid(s,s.turn,2,rng(4102));
 assert.equal(s.redeals,1);
 assert.equal(s.dealer,3,'Syrian 41 retains its established same-dealer redeal');
 assert.equal(s.turn,0);
 assert.equal(E.validSaved(s),true);
});
