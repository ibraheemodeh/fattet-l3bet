'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Basra DOM: human completes full 121-point match through real UI controls, bot, rounds, reload',()=>{
 let h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="basra"]');
 assert.equal(h.state().kind,'basra');
 assert.equal(h.state().target,121);
 let steps=0,human=0,bot=0,rounds=0,saved=0,verified=0;
 const max=3500;
 while(h.state().phase!=='over'&&steps++<max){
  const s=h.state();
  assert.ok(s.scores.every(Number.isFinite));
  assert.ok(s.turn===0||s.turn===1);
  if(s.phase==='roundEnd'){
   const previousRound=s.round;
   h.click('[data-action="next-round"]');
   assert.equal(h.state().round,previousRound+1);
   rounds++;
  }else if(s.turn===0){
   assert.equal(s.phase,'play');
   const top=s.hands[0][0];
   assert.ok(top,'human turn with no cards');
   h.click('[data-basra-card="'+top.id+'"]');
   const button=h.document.querySelector('[data-action="basra-play"]');
   assert.ok(button&&!button.disabled,'human card was not previewed');
   h.click('[data-action="basra-play"]');
   human++;
   const after=h.state();
   assert.ok(after.lastMove?.p===0,'UI did not submit the selected human card');
   assert.equal(after.lastMove.card.id,top.id);
  }else{
   assert.equal(s.phase,'play');
   assert.equal(h.tick(),true,'no bot timer at game step '+steps);
   bot++;
   assert.ok(h.state().lastMove?.p===1,'bot did not play when scheduled');
  }
  const next=h.state();
  if(steps%37===0){
   const cards=[...next.hands.flat(),...next.stock,...next.table,...next.captured.flat()];
   assert.equal(cards.length,52,'card loss after human/bot actions');
   assert.equal(new Set(cards.map(c=>c.id)).size,52);
   verified++;
  }
  if(steps%79===0&&next.phase==='play'){
   const reference=JSON.parse(JSON.stringify(next));
   const restored=harness(h.storage);
   const resume=restored.document.querySelector('[data-action="resume"]');
   if(resume)restored.click('[data-action="resume"]');
   assert.deepEqual(restored.state(),reference,'reload changed match state');
   h=restored;
   saved++;
  }
 }
 const result=h.state();
 assert.equal(result.phase,'over','complete human UI match did not finish within '+max+' transitions; phase='+result.phase);
 assert.ok(result.history.length>=1);
 assert.ok(result.scores.some(x=>x>=121),'target not reached');
 assert.ok(human>20&&bot>20,'did not exercise both human and bot turns');
 assert.ok(saved>0&&verified>0,'no real persistence and deck conservation checkpoints');
 assert.equal(result.winners.length,1);
 assert.ok(result.winners[0]===0||result.winners[0]===1);
 const record=JSON.parse(h.storage.get('fattet-l3bet-v1')).records.filter(r=>r.id==='basra');
 assert.equal(record.length,1,'completed match must be recorded exactly once');
 assert.deepEqual(h.errors,[]);
});
