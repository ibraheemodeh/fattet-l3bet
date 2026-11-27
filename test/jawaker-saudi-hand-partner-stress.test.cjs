const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy');
const seeded=n=>()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
function conserved(s){
 const cards=[...s.hands.flat(),...s.stock,...s.discard,...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];
 assert.equal(cards.length,106,'physical card count changed');
 assert.equal(new Set(cards.map(c=>c.id)).size,106,'duplicate/missing physical card');
}
for(const variant of ['hand-saudi-partner','hand-partner'])for(const seed of [17,29,41,53,67,79]){
 test(variant+': 5-round deterministic match and conservation, seed '+seed,()=>{
  const rand=seeded(seed);let s=R.create({variant,rand}),steps=0,turns=0,lastTurn=-1,lastRound=0;
  const MAX=35000;
  while(s.phase!=='over'&&steps++<MAX){
   if(steps%41===0){s=JSON.parse(JSON.stringify(s));conserved(s);}
   if(s.phase==='roundEnd')R.next(s,rand);
   else R.bot(s,rand);
   conserved(s);
   if(s.turnNumber!==lastTurn||s.round!==lastRound){turns++;lastTurn=s.turnNumber;lastRound=s.round;}
   assert.ok(['discardFirst','draw','meld','roundEnd','over'].includes(s.phase));
   assert.ok(s.hands.every(h=>h.length>=0));
  }
  assert.equal(s.phase,'over',`seed ${seed} stalled after ${steps} bot actions, ${turns} turn transitions and ${s.round} rounds`);
  assert.equal(s.history.length,5);
  assert.ok(turns>15);
  assert.ok(s.scores.every(Number.isFinite));
 });
}
