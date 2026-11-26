const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
test('old maid UI plays five rounds and records the match',()=>{
 const h=harness();h.eval("createGame('oldmaid')");let moves=0;
 while(h.state().phase!=='over'&&moves++<10000){const s=h.state();
  if(s.phase==='roundEnd')h.click('[data-action="next-round"]');
  else if(s.turn!==0)assert.ok(h.tick(),'bot turn must be scheduled');
  else if(['old-initial','old-discard'].includes(s.phase)){
   const pending=new Map();for(const c of s.hands[0]){if(pending.has(c.r)){h.click(`[data-old-card="${pending.get(c.r)}"]`);h.click(`[data-old-card="${c.id}"]`);pending.delete(c.r)}else pending.set(c.r,c.id)}
   h.click('[data-action="old-discard"]');
  } else h.click('[data-old-draw="0"]');
 }
 assert.equal(h.state().phase,'over');assert.equal(h.state().round,5);
 assert.equal(h.state().history.length,5);
 assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).records.length,1);
 assert.deepEqual(h.errors,[]);
});
