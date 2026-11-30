'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

for(const id of ['hand','hand-saudi']){
 test(id+': complete five-round individual match through human DOM buttons and scheduled bot',()=>{
  let h=harness();
  h.click('[data-page="library"]');h.click('[data-launch="'+id+'"]');
  h.click('[data-hand-players="2"]');h.click('[data-new-hand-players="2"]');
  let moves=0,human=0,bots=0,rounds=0,reloads=0;
  while(h.state().phase!=='over'&&moves++<5000){
   const s=h.state();
   if(s.phase==='roundEnd'){
    const round=s.round;
    h.click('[data-action="next-round"]');
    assert.equal(h.state().round,round+1);
    rounds++;continue;
   }
   if(s.turn===0){
    if(s.phase==='draw'){
     h.click('[data-game-choice="draw:stock"]');
    }else if(['meld','discardFirst'].includes(s.phase)){
     // The human must try a legal opening instead of discarding forever; otherwise
     // a deliberate no-meld strategy can recycle the stock indefinitely.
     if(s.phase==='meld'&&h.document.querySelector('[data-game-choice="auto-open"]')){
      h.click('[data-game-choice="auto-open"]');human++;continue;
     }
     const card=s.hands[0].at(-1);
     assert.ok(card,'Human hand is empty mid-turn');
     h.click('[data-more-card="'+card.id+'"]');
     const discard=h.document.querySelector('[data-more-action="rummy-discard"]');
     assert.ok(discard&&!discard.disabled,'discard button unexpectedly disabled on '+id+' '+s.phase+' move '+moves);
     h.click('[data-more-action="rummy-discard"]');
    }else throw Error('Unexpected human phase '+s.phase);
    human++;
   }else{
    assert.equal(h.tick(),true,'Missing bot action after '+moves+' steps');
    bots++;
   }
   if(moves%110===0){
    const snapshot=h.state(),restored=harness(h.storage);
    const resume=restored.document.querySelector('[data-action="resume"]');
    if(resume)restored.click('[data-action="resume"]');
    assert.deepEqual(restored.state(),snapshot);
    h=restored;reloads++;
   }
   if(moves%53===0){
    const state=h.state();
    const all=[...state.hands.flat(),...state.stock,...state.discard,...state.melds.flatMap(g=>g.cards),...state.pending.flatMap(g=>g.cards)];
    assert.equal(all.length,106);
    assert.equal(new Set(all.map(c=>c.id)).size,106);
   }
  }
  const completed=h.state();
  assert.equal(completed.phase,'over','Human DOM match stalled for '+id+' at move '+moves);
  assert.equal(completed.history.length,5);
  assert.equal(completed.round,5);
  assert.equal(rounds,4);
  assert.ok(human>25&&bots>25);
  assert.ok(reloads>0);
  const records=JSON.parse(h.storage.get('fattet-l3bet-v1')).records;
  assert.equal(records.filter(r=>r.id===id).length,1);
  assert.deepEqual(h.errors,[]);
 });
}
