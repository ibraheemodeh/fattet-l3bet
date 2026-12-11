'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');
const {harness}=require('./harness.cjs');

const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
const cloned=s=>JSON.parse(JSON.stringify(s));
const cards=s=>[...s.hands.flat(),...s.stock,...s.discard,...s.melds.flatMap(x=>x.cards),...s.pending.flatMap(x=>x.cards)];

for(const variant of ['hand','hand-saudi']){
 for(const players of [2,3,4,5]){
  test(variant+': 50 complete 5-round solo games, '+players+' seats, exact conservation and persistence',()=>{
   for(let seed=1;seed<=50;seed++){
    const rand=seeded(73_001+seed*73+players*709+(variant==='hand'?0:10_000));
    let s=Rummy.create({variant,players,rand});
    assert.equal(s.partner,false);
    assert.equal(s.players,players);
    assert.equal(s.hands.length,players);
    assert.equal(s.hands.flat().length,players*14+1);
    let steps=0,transitions=0;
    while(s.phase!=='over'&&steps++<30000){
     if(s.phase==='roundEnd'){Rummy.next(s,rand);transitions++;}
     else Rummy.bot(s,rand);
     assert.ok(s.turn>=0&&s.turn<players,'turn outside seat range '+seed);
     assert.ok(s.scores.every(Number.isFinite),'non-finite points '+seed);
     if(steps%67===0){
      assert.equal(cards(s).length,106,'card loss seed '+seed);
      assert.equal(new Set(cards(s).map(c=>c.id)).size,106,'duplicate card seed '+seed);
      s=cloned(s);
     }
    }
    assert.equal(s.phase,'over',variant+' '+players+' players stalled on seed '+seed+' at step '+steps);
    assert.equal(s.round,5);
    assert.equal(transitions,4);
    assert.equal(s.history.length,5);
    assert.ok(s.history.every(h=>h.delta.length===players&&h.scores.length===players));
    assert.ok(s.draw||s.winners.length>0);
    assert.deepEqual(cloned(s),s);
   }
  });
 }
}

test('Hand + Saudi Hand reject unsupported solo seat counts; partner variants remain 4 seats',()=>{
 for(const variant of ['hand','hand-saudi']){
  for(const players of [0,1,6,-2,3.5,'3'])assert.throws(()=>Rummy.create({variant,players}),/بين ٢ و٥/);
  assert.equal(Rummy.create({variant,players:null}).hands.length,4);
 }
 for(const variant of ['hand-partner','hand-saudi-partner','banakil']){
  assert.equal(Rummy.create({variant}).hands.length,4);
  assert.equal(Rummy.create({variant}).partner,true);
 }
});

for(const id of ['hand','hand-saudi']){
 test(id+': UI player count 2-5, modal cancellation, rules, save and restart',()=>{
  const h=harness();
  h.click('[data-page="library"]');
  h.click('[data-launch="'+id+'"]');
  assert.equal(h.state().hands.length,4);
  const before=h.state();
  h.click('[data-hand-players="2"]');
  assert.equal(h.document.querySelector('dialog').open,true);
  h.click('[data-action="close-dialog"]');
  assert.deepEqual(h.state(),before);
  h.click('[data-hand-players="2"]');
  h.click('[data-new-hand-players="2"]');
  assert.equal(h.state().hands.length,2);
  h.click('[data-action="restart"]');
  h.click('[data-new-game="'+id+'"]');
  assert.equal(h.state().hands.length,2);
  h.click('[data-hand-players="5"]');
  h.click('[data-new-hand-players="5"]');
  assert.equal(h.state().hands.length,5);
  assert.equal(h.document.querySelector('[data-hand-players="5"]').disabled,true);
  h.click('[data-action="rules"]');
  assert.match(h.document.querySelector('dialog').textContent,/5 لاعبين/);
  h.click('[data-action="close-dialog"]');
  const saved=harness(h.storage);
  saved.click('[data-action="resume"]');
  assert.deepEqual(saved.state(),h.state());
  assert.deepEqual(h.errors,[]);
  assert.deepEqual(saved.errors,[]);
 });
 test(id+': 4 of 5 winners is not an overall draw in result history',()=>{
  const h=harness();h.click('[data-page="library"]');h.click('[data-launch="'+id+'"]');
  h.click('[data-hand-players="5"]');h.click('[data-new-hand-players="5"]');
  h.eval("{ const s=active.state;s.round=5;s.scores=[30,-100,-100,-100,0];s.hands[0]=[];Rummy.finish(s,0);after(); }");
  const result=h.state();
  assert.deepEqual(result.winners,[0,1,2,3]);
  assert.equal(result.draw,false);
  const records=JSON.parse(h.storage.get('fattet-l3bet-v1')).records;
  assert.equal(records.at(-1).won,true);
  assert.equal(records.at(-1).draw,false);
  assert.deepEqual(h.errors,[]);
 });
}
