'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Auction=require('../src/engines/auction.js');
const {harness}=require('./harness.cjs');
const rand=()=>0.42;
const example=roundLimit=>Auction.create({variant:'batak',roundLimit,rand});

test('Game44: default five rounds, configurable 1/3/5/10, range validated and saved',()=>{
  assert.equal(Auction.create({variant:'batak',rand}).roundLimit,5);
  for(const n of [1,3,5,10,20]){
    const s=example(n);
    assert.equal(s.round,1);
    assert.equal(s.roundLimit,n);
    assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
    assert.equal(JSON.parse(JSON.stringify(s)).roundLimit,n);
  }
  for(const n of [-1,0,21,1.5,'5',null,NaN])assert.throws(()=>example(n));
});
test('Game44: independently preserve score after round three and finish only at configured round limit',()=>{
  for(const rounds of [1,3,5,10]){
    const s=example(rounds);
    for(let round=1;round<=rounds;round++){
      assert.equal(s.round,round);
      s.bidder=0;s.bid=5;s.taken=[5,4,2,2];s.auctionPassed=[];
      const previous=[...s.scores];
      Auction.end(s);
      assert.deepEqual(s.history.at(-1).delta,[5,4,2,2]);
      assert.deepEqual(s.scores,previous.map((v,i)=>v+[5,4,2,2][i]));
      assert.equal(s.phase,round===rounds?'over':'roundEnd');
      if(round<rounds){Auction.next(s,rand);assert.equal(s.roundLimit,rounds);}
    }
    assert.equal(s.history.length,rounds);
    assert.deepEqual(s.winners,[0]);
  }
  // Old pre-feature saved Batak games should keep the historic 5-round endpoint.
  const legacy=example(5);delete legacy.roundLimit;
  legacy.round=4;legacy.bidder=0;legacy.bid=5;legacy.taken=[5,4,2,2];Auction.end(legacy);
  assert.equal(legacy.phase,'roundEnd');
  Auction.next(legacy,rand);Auction.end(legacy);
  assert.equal(legacy.phase,'over');
});
function start(){
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="batak"]');
 assert.equal(h.state().roundLimit,5);
 return h;
}
test('Game44 GUI: 1/3/5/10-round visible controls, confirmation/cancel and native saved resume',()=>{
 const h=start();const before=h.state();
 for(const n of [1,3,5,10]){
   const item=h.document.querySelector('[data-batak-rounds="'+n+'"]');
   assert.ok(item,'missing Batak rounds option '+n);
   assert.equal(item.getAttribute('aria-pressed'),String(n===5));
 }
 h.click('[data-batak-rounds="3"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 assert.deepEqual(h.state(),before,'choosing duration must never mutate current game');
 h.click('[data-action="close-dialog"]');assert.deepEqual(h.state(),before);
 h.click('[data-batak-rounds="3"]');h.click('[data-new-batak-rounds="3"]');
 assert.equal(h.state().roundLimit,3);
 assert.equal(h.document.querySelector('[data-batak-rounds="3"]').disabled,true);
 const restored=harness(h.storage);restored.click('[data-action="resume"]');
 assert.deepEqual(restored.state(),h.state());
 assert.equal(restored.document.querySelector('[data-batak-rounds="3"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(h.errors,[]);assert.deepEqual(restored.errors,[]);
});
test('Game44 GUI: switch to single and ten rounds, restart/replay keeps last selected duration',()=>{
 const h=start();
 for(const n of [1,10,5,3]){
   h.click('[data-batak-rounds="'+n+'"]');
   h.click('[data-new-batak-rounds="'+n+'"]');
   assert.equal(h.state().roundLimit,n);
   assert.equal(h.document.querySelector('[data-batak-rounds="'+n+'"]').getAttribute('aria-pressed'),'true');
 }
 h.click('[data-action="restart"]');h.click('[data-new-game="batak"]');
 assert.equal(h.state().roundLimit,3,'restarting a three-round game must not silently revert to five');
 assert.equal(h.state().round,1);
 assert.deepEqual(h.errors,[]);
});

test('Regression: Batak-only roundLimit never contaminates other Auction variants or JSON restores',()=>{
 for(const variant of ['kout4','kout6','egyptian','estimation']){
  const s=Auction.create({variant,rand});
  assert.equal(Object.hasOwn(s,'roundLimit'),false,'unexpected optional property on '+variant);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s,'roundtrip initial '+variant);
  s.phase='roundEnd';Auction.next(s,rand);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s,'roundtrip next round '+variant);
 }
 for(const n of [1,3,5,10]){
  const s=example(n);
  assert.equal(Object.hasOwn(s,'roundLimit'),true);
  assert.equal(JSON.parse(JSON.stringify(s)).roundLimit,n);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
});
