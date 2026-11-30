const {test}=require('node:test');
const assert=require('node:assert/strict');
const Deal=require('../src/engines/deal');
const Rummy=require('../src/engines/rummy');

test('Jawaker Saudi Deal: four players begin with five cards; first move draws two and allows three actions',()=>{
 const s=Deal.create({variant:'saudi-deal'});
 const p=s.turn;
 assert.deepEqual(s.hands.map(h=>h.length),[5,5,5,5]);
 assert.equal(s.phase,'draw');
 assert.equal(s.left,3);
 assert.equal(Deal.choices(s,p)[0].id,'draw');
 assert.match(Deal.choices(s,p)[0].label,/2/);
 Deal.act(s,p,'draw');
 assert.equal(s.hands[p].length,7);
 assert.equal(s.left,3);
 assert.equal(s.phase,'action');
});

test('Jawaker Saudi Deal: empty hand is entitled to draw five on next turn',()=>{
 const s=Deal.create({variant:'saudi-deal'});
 const p=s.turn;
 s.hands[p]=[];
 assert.match(Deal.choices(s,p)[0].label,/5/);
 const before=s.stock.length;
 Deal.act(s,p,'draw');
 assert.equal(s.stock.length,before-5);
 assert.equal(s.hands[p].length,5);
});

test('Jawaker Saudi Hand normal and partnership: two full decks plus two jokers, 14/15 distribution',()=>{
 for(const variant of ['hand-saudi','hand-saudi-partner']){
   const s=Rummy.create({variant});
   assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);
   const all=[...s.hands.flat(),...s.stock,...s.discard];
   assert.equal(all.length,106);
   assert.equal(new Set(all.map(c=>c.id)).size,106);
   assert.equal(s.threshold,51);
   assert.equal(s.partner,variant==='hand-saudi-partner');
 }
});
