const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
test('Seven of Diamonds UI completes a match using bidding and play controls',()=>{
 const h=harness();h.eval("createGame('sevens')");let moves=0;
 while(h.state().phase!=='over'&&moves++<20000){let s=h.state();
  if(s.phase==='roundEnd')h.click('[data-action="next-round"]');
  else if(s.turn!==0)assert.ok(h.tick(),'bot turn must be scheduled');
  else if(s.phase==='auction')h.click('[data-sevens-bid="pass"]');
  else if(h.document.querySelector('[data-card]:not([disabled])')){
   if(s.hands[0].length===2&&s.pendingAnnouncement!==0)h.click('[data-action="sevens-announce"]');
   h.click('[data-card]:not([disabled])');
  }
  else h.click('[data-action="pass"]');
 }
 assert.equal(h.state().phase,'over');assert.ok(h.state().scores.some(n=>n>=500));
 assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).records.length,1);assert.deepEqual(h.errors,[]);
});
