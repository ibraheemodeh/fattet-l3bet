'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Tarneeb 31-point match: human uses actual bids, trump and cards through end, with bot and save/resume',()=>{
 let h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="tarneeb"]');
 assert.equal(h.state().kind,'tarneeb');
 assert.equal(h.state().target,31);
 let actions=0,bids=0,trumps=0,humanCards=0,botSteps=0,rounds=0,reloads=0;
 const MAX=9000;
 while(h.state().phase!=='over'&&actions++<MAX){
  const s=h.state();
  assert.ok(s.turn>=0&&s.turn<4);
  assert.ok(s.scores.every(Number.isFinite));
  if(s.phase==='roundEnd'){
   h.click('[data-action="next-round"]');
   rounds++;
   assert.equal(h.state().round,s.round+1);
  }else if(s.turn!==0||s.phase==='collect'){
   assert.equal(h.tick(),true,'No scheduled bot/collection at action '+actions+' phase '+s.phase+' turn '+s.turn);
   botSteps++;
  }else if(s.phase==='bid'){
   const first=h.document.querySelector('[data-bid="7"]');
   if(first&&!first.disabled)h.click('[data-bid="7"]');
   else h.click('[data-action="bid-pass"]');
   bids++;
  }else if(s.phase==='trump'){
   h.click('[data-trump="S"]');
   trumps++;
  }else if(s.phase==='play'){
   const legal=h.document.querySelectorAll('[data-card]');
   const button=[...legal].find(el=>!el.disabled);
   assert.ok(button,'No enabled human card in play at action '+actions);
   const id=button.getAttribute('data-card');
   assert.ok(s.hands[0].some(c=>c.id===id));
   h.click('[data-card="'+id+'"]');
   humanCards++;
  }else{
   assert.fail('Unexpected Tarneeb phase '+s.phase);
  }
  const after=h.state();
  if(actions%71===0){
   const cards=[...after.hands.flat(),...after.trick.map(x=>x.card)];
   assert.ok(new Set(cards.map(c=>c.id)).size===cards.length,'physical card duplication at '+actions);
  }
  if(actions%149===0&&after.phase!=='over'){
   const before=JSON.parse(JSON.stringify(after));
   const restarted=harness(h.storage);
   const resume=restarted.document.querySelector('[data-action="resume"]');
   if(resume)restarted.click('[data-action="resume"]');
   assert.deepEqual(restarted.state(),before,'saved Tarneeb match was changed by reload');
   h=restarted;reloads++;
  }
 }
 const s=h.state();
 assert.equal(s.phase,'over','31-point Tarneeb UI game stalled after '+MAX+' actions');
 assert.ok(Math.max(...s.scores)>=31);
 assert.ok(s.history.length>=1);
 assert.ok(humanCards>5,'did not play enough human cards');
 assert.ok(botSteps>5,'did not play enough computer turns');
 assert.ok(rounds>0,'did not advance rounds using UI controls');
 assert.ok(reloads>0,'did not restore a running match');
 assert.ok(s.winners.length===2);
 const records=JSON.parse(h.storage.get('fattet-l3bet-v1')).records.filter(r=>r.id==='tarneeb');
 assert.equal(records.length,1);
 assert.deepEqual(h.errors,[]);
});
