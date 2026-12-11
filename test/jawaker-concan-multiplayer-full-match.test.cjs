const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');

const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};

for(const players of [2,3,5]){
 test('Concan '+players+' players: deterministic full five-round bot match terminates with valid scores',()=>{
  const s=Rummy.create({variant:'concan',players,openingThreshold:71,rand:seeded(1900+players)});
  let steps=0,transitions=0;
  const MAX=21000;
  while(s.phase!=='over'&&steps++<MAX){
   if(s.phase==='roundEnd'){
    const oldRound=s.round;
    Rummy.next(s);
    transitions++;
    assert.equal(s.round,oldRound+1);
   }else{
    Rummy.bot(s);
   }
   assert.equal(s.hands.length,players);
   assert.equal(s.scores.length,players);
   assert.equal(s.threshold,71);
   assert.ok(s.scores.every(Number.isFinite));
   assert.ok(['discardFirst','draw','meld','roundEnd','over'].includes(s.phase),s.phase);
  }
  assert.equal(s.phase,'over','Concan '+players+' players stalled after '+steps+' steps');
  assert.equal(s.round,5);
  assert.equal(transitions,4);
  assert.equal(s.history.length,5);
  assert.equal(s.history.every(h=>h.delta.length===players&&h.scores.length===players),true);
  assert.ok(s.draw||s.winners.length>0);
  assert.equal(s.winners.every(p=>p>=0&&p<players),true);
 });
}
