'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Auction=require('../src/engines/auction');
for(const variant of ['kout4','kout6','egyptian','estimation','batak']){
 test('complete automated match: '+variant,()=>{
  const s=Auction.create({variant,rand:()=>0.41});
  const seen=new Set();
  for(let step=0;step<25000&&s.phase!=='over';step++){
   assert.ok(['dash','auction','trump','estimate','play','collect','roundEnd'].includes(s.phase),'unexpected phase '+s.phase);
   if(s.phase==='roundEnd'){
    assert.ok(s.history.length>seen.size,'round ended without new history');
    seen.add(s.round);
    Auction.next(s);
   }else Auction.bot(s);
   assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<s.count,'turn out of bounds');
   assert.ok(s.scores.every(Number.isFinite),'nonfinite score');
   assert.ok(s.hands.every(Array.isArray),'invalid hand');
  }
  assert.equal(s.phase,'over',variant+' match did not finish within 25000 steps');
  assert.ok(s.history.length>0);
  assert.ok(Array.isArray(s.winners));
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
