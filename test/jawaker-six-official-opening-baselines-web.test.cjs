'use strict';
// Targeted checks for six official Jawaker *opening* baselines.
// These checks deliberately DO NOT confer full rules parity.
// Official references and unresolved differences:
// docs/JAWAKER_WEB_RULE_BY_RULE_COMPARISON_20261127.md
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Catalog=require('../src/catalog');
const Tarneeb=require('../src/engines/tarneeb');
const Trix=require('../src/engines/trix');
const Baloot=require('../src/engines/baloot');
const Rummy=require('../src/engines/rummy');
const Race=require('../src/engines/race');

const seed=()=>0.271828;
const counts=(s)=>s.hands.map(h=>h.length);
const cardIds=(s)=>s.hands.flat().map(c=>c.id);
test('Jawaker Tarneeb baseline: four hands of 13 unique cards',()=>{
 const s=Tarneeb.create({rand:seed});
 assert.equal(s.phase,'bid');assert.deepEqual(counts(s),[13,13,13,13]);
 assert.equal(new Set(cardIds(s)).size,52);
});
test('Jawaker Trix baseline: four hands of 13 unique cards before contract',()=>{
 const s=Trix.create({variant:'trix',rand:seed});
 assert.equal(s.phase,'contract');assert.deepEqual(counts(s),[13,13,13,13]);
 assert.equal(new Set(cardIds(s)).size,52);
});
test('Jawaker Baloot baseline: 32 unique cards, five per player, exposed purchase card',()=>{
 const s=Baloot.create({variant:'baloot',rand:seed});
 assert.equal(s.phase,'buy');assert.deepEqual(counts(s),[5,5,5,5]);
 assert.equal(s.stock.length,11);
 assert.ok(s.offer);
 assert.equal(new Set([...cardIds(s),s.offer.id,...s.stock.map(c=>c.id)]).size,32);
});
test('Jawaker Hand baseline: 106 unique cards, 15/14 deal, opening threshold 51',()=>{
 const s=Rummy.create({variant:'hand',players:4,rand:seed});
 assert.deepEqual([...counts(s)].sort((a,b)=>b-a),[15,14,14,14]);
 assert.equal(s.openingThreshold,51);
 assert.equal(new Set([...cardIds(s),...s.stock.map(c=>c.id)]).size,106);
});
test('Jawaker Jackaroo baseline: four players, four pieces and four cards each',()=>{
 const s=Race.create({variant:'jackaroo',rand:seed});
 assert.equal(s.jack,true);assert.equal(s.partner,true);
 assert.deepEqual(counts(s),[4,4,4,4]);
 assert.deepEqual(s.positions.map(p=>p.length),[4,4,4,4]);
 assert.ok(s.positions.flat().every(n=>n===-1));
});
test('Jawaker Concan baseline routes to Rummy and supports 106 cards / 2-5 players / 51 or 71',()=>{
 const selected=Catalog.find(g=>g.id==='concan');
 assert.ok(selected);assert.equal(selected.engine,'rummy');
 for(const players of [2,3,4,5]){
  for(const threshold of [51,71]){
   const s=Rummy.create({variant:'concan',players,openingThreshold:threshold,rand:seed});
   assert.equal(s.players,players);assert.equal(s.openingThreshold,threshold);
   assert.equal(s.hands.length,players);
   assert.equal(s.hands.filter(h=>h.length===15).length,1);
   assert.equal(s.hands.filter(h=>h.length===14).length,players-1);
   assert.equal(new Set([...cardIds(s),...s.stock.map(c=>c.id)]).size,106);
  }
 }
 assert.equal(Rummy.create({variant:'concan',players:4,partner:true,rand:seed}).partner,true);
});
