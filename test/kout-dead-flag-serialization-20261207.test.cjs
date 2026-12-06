'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Auction=require('../src/engines/auction');

// A plain Kout card must not acquire an undefined `dead` flag: JSON
// otherwise silently strips it, corrupting strict save/restore equality.
for(const variant of ['kout4','kout6']){
 test(variant+': ordinary played card stores a serializable boolean dead flag',()=>{
  const s=Auction.create({variant,rand:()=>0.41});
  s.phase='play';s.bid=5;s.bidder=0;s.trump='S';
  s.trick=[];s.turn=0;
  const id=Auction.legal(s,0).find(id=>s.hands[0].some(c=>c.id===id&&!c.joker));
  assert.ok(id,'expected a legal ordinary card');
  Auction.play(s,0,id);
  assert.equal(s.trick.length,1);
  assert.strictEqual(s.trick[0].dead,false,'normal cards must explicitly carry false');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s)),s,'saved Kout state preserves every trick field');
 });
}
