const {test}=require('node:test'),assert=require('node:assert/strict');
const Individual=require('../src/engines/individual');
const Trix=require('../src/engines/trix');
const Auction=require('../src/engines/auction');
const Backgammon=require('../src/engines/backgammon');
const Deal=require('../src/engines/deal');

test('Jawaker Syrian Tarneeb 41: last revealed card sets other same-color suit, 13 each',()=>{
 const s=Individual.create({variant:'syrian'});
 const alternate={S:'C',C:'S',H:'D',D:'H'};
 assert.equal(s.variant,'syrian');
 assert.equal(s.trump,alternate[s.revealed.s]);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(s.phase,'bid');assert.equal(Individual.minTotal(s),11);
 assert.equal(Individual.minBid(s,0),2);
});

test('Jawaker Complex CC and partner: only Complex contract in kingdom, 13 cards each',()=>{
 for(const [variant,partner] of [['complex-cc',false],['cc-partner',true]]){
  const s=Trix.create({variant,partner});
  assert.deepEqual(s.remaining,['complex']);
  assert.equal(s.partner,partner);
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 }
});

test('Jawaker Egyptian Tarneeb: four players in two partnerships, 52 cards and 7-to-13 bidding',()=>{
 const s=Auction.create({variant:'egyptian'});
 assert.equal(s.count,4);assert.equal(s.partner,true);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 const bids=Auction.choices(s).filter(x=>x.id.startsWith('bid:')).map(x=>+x.id.split(':')[1]);
 assert.ok(bids.every(n=>n>=7&&n<=13));
 assert.equal(Math.max(...bids),13);
 // Dakkak/Out conditional minimum may restrict the legal opening to 8, 11 or 12.
 assert.ok(Math.min(...bids)>=7);
});

test('Jawaker Shesh Besh: 24 points, two players have fifteen checkers, standard starting stacks',()=>{
 const s=Backgammon.create({variant:'shesh'});
 assert.equal(s.points.length,24);
 for(const p of [0,1])assert.equal(s.points.flat().filter(x=>x===p).length,15);
 assert.equal(s.phase,'roll');
 assert.deepEqual(s.bar,[0,0]);assert.deepEqual(s.off,[0,0]);
});

test('Jawaker Monopo Deal and Bank El Haz: four players with five cards and 3-action turns',()=>{
 for(const variant of ['monopo-deal','bank']){
  const s=Deal.create({variant});
  assert.deepEqual(s.hands.map(h=>h.length),[5,5,5,5]);
  assert.equal(s.left,3);assert.equal(s.phase,'draw');
  assert.equal(Deal.choices(s,s.turn)[0].id,'draw');
  if(variant==='bank')assert.equal(s.turn,(s.dealer+1)%4,'bank starts right of dealer');
  else assert.equal(s.turn,0,'existing Monopo Deal opening unchanged');
 }
});
