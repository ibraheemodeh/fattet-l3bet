const {test}=require('node:test'),assert=require('node:assert/strict');
const Individual=require('../src/engines/individual');
const {Sevens}=require('../src/engines/table');
const Basra=require('../src/engines/basra');

test('Jawaker 400: hearts fixed trump, 13 cards per player, thresholds and bid scoring',()=>{
 const s=Individual.create({variant:'400'});
 assert.equal(s.trump,'H');
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(x=>x.id)).size,52);
 assert.equal(Individual.minTotal(s),11);
 s.scores[0]=30;assert.equal(Individual.minBid(s,0),3);assert.equal(Individual.minTotal(s),12);
 s.bids[0]=5;assert.equal(Individual.points(s,0),5);
 s.bids[0]=7;assert.equal(Individual.points(s,0),14);
 s.scores[0]=40;assert.equal(Individual.minBid(s,0),4);assert.equal(Individual.minTotal(s),13);
 s.scores[0]=50;assert.equal(Individual.minBid(s,0),5);assert.equal(Individual.minTotal(s),14);
 s.bids[0]=9;assert.equal(Individual.points(s,0),27);
 s.bids[0]=13;assert.equal(Individual.points(s,0),40);
});

test('Jawaker Seven of Diamonds: baloot deck of 32 cards, eight each, bid starts right of dealer',()=>{
 const s=Sevens.create();
 assert.equal(s.phase,'auction');
 assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(h=>h.length),[8,8,8,8]);
 const all=s.hands.flat();
 assert.equal(new Set(all.map(x=>x.id)).size,32);
 assert.ok(all.every(c=>c.r>=7));
 assert.equal(s.turn,(s.dealer+1)%4);
});

test('Jawaker Basra: two players receive four cards, legal four-card table, 52 unique cards',()=>{
 const s=Basra.create();
 assert.deepEqual(s.hands.map(h=>h.length),[4,4]);
 assert.equal(s.table.length,4);
 assert.ok(s.table.every(c=>c.r!==11&&!(c.r===7&&c.s==='D')));
 assert.equal(new Set([...s.hands.flat(),...s.table,...s.stock].map(c=>c.id)).size,52);
 assert.equal(s.turn,1-s.dealer);
 assert.equal(s.target,121);
});
