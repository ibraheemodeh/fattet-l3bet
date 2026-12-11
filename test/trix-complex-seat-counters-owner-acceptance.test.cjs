'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

// Owner-approved Game04 counter regression: full live DOM match. The separate
// real browser gate checks native storage, Chromium/Edge and 320/390px layouts.
test('Game04: eight-contract solo match keeps points and real trick/card counters correct through both themes',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix-complex"]');
 const badges=()=>[...h.document.querySelectorAll('.felt-table .player [data-seat-counter]')]
   .sort((a,b)=>Number(a.dataset.seatCounter)-Number(b.dataset.seatCounter));
 const assertBadges=()=>{
  const s=h.state(),nodes=badges();
  assert.equal(nodes.length,4,'four separate seat badges');
  assert.deepEqual(nodes.map(x=>Number(x.querySelector('strong')?.textContent)),s.delta,
   'primary badge must contain signed round points, not trick counts');
  if(s.contract==='sequence'){
   assert.equal(nodes.filter(x=>x.querySelector('[data-trix-tricks]')).length,0,
    'sequence is not a trick-taking contract');
   assert.deepEqual(nodes.map(x=>Number(x.querySelector('.seat-counter-extra b')?.textContent)),
    s.hands.map(hand=>hand.length),'sequence badges show actual remaining cards');
   assert.ok(nodes.every(x=>x.querySelector('.seat-counter-extra')?.textContent.includes('أوراق')));
  }else if(s.contract==='complex'){
   assert.equal(nodes.filter(x=>x.querySelector('[data-trix-tricks]')).length,4);
   assert.deepEqual(nodes.map(x=>Number(x.querySelector('[data-trix-tricks] b')?.textContent)),
    s.personalTricks,'trick badges must match actual individual trick winners');
   assert.equal(s.personalTricks.reduce((a,b)=>a+b,0),s.taken);
  }
 };
 let steps=0,complexSeen=false,sequenceSeen=false,themeChangeComplex=false,themeChangeSequence=false;
 while(h.state().phase!=='over'&&steps++<1600){
  const s=h.state();
  if(s.contract==='complex'&&s.taken>=1&&s.phase==='collect')complexSeen=true;
  if(s.contract==='sequence'&&s.phase==='sequence')sequenceSeen=true;
  if(['play','collect','sequence'].includes(s.phase))assertBadges();
  if(s.contract==='complex'&&s.taken>=1&&!themeChangeComplex){
   const before=JSON.stringify(s);
   h.click('[data-action="room-themes"]');
   h.click('[data-room-theme="2"]');
   assert.equal(h.document.body.dataset.roomTheme,'2');
   assert.equal(JSON.stringify(h.state()),before,'theme cannot modify a live deal');
   assertBadges();
   themeChangeComplex=true;
  }
  if(s.contract==='sequence'&&s.phase==='sequence'&&!themeChangeSequence){
   const before=JSON.stringify(s);
   h.click('[data-action="room-themes"]');
   h.click('[data-room-theme="1"]');
   assert.equal(h.document.body.dataset.roomTheme,'1');
   assert.equal(JSON.stringify(h.state()),before,'theme cannot modify hands or points');
   assertBadges();
   themeChangeSequence=true;
  }
  if(s.phase==='roundEnd')h.click('[data-action="next-round"]');
  else if(s.phase==='collect')h.eval('dispatch(()=>Trix.collect(active.state))');
  else if(s.turn===0){
   if(s.phase==='contract')h.click('[data-contract="'+s.remaining[0]+'"]');
   else if(s.phase==='double')h.click('[data-action="double"]');
   else if(['play','sequence'].includes(s.phase)){
    const legal=h.eval('Trix.legal(active.state,0)');
    if(legal.length)h.click('[data-card="'+legal[0]+'"]');
    else if(s.phase==='sequence')h.click('[data-action="pass"]');
    else assert.fail('no legal card in trick-taking phase');
   }else assert.fail('unknown human phase '+s.phase);
  }else h.eval('dispatch(()=>Trix.bot(active.state))');
  assert.deepEqual(h.errors,[]);
 }
 const end=h.state();
 assert.equal(end.phase,'over','four kingdoms must end');
 assert.equal(end.history.length,8,'each kingdom has two contracts');
 assert.equal(end.history.filter(x=>x.contract==='complex').length,4);
 assert.equal(end.history.filter(x=>x.contract==='sequence').length,4);
 for(const row of end.history)assert.equal(row.delta.reduce((a,b)=>a+b,0),
  row.contract==='complex'?-500:500,'contract score total conserved');
 assert.equal(end.scores.reduce((a,b)=>a+b,0),0);
 assert.ok(complexSeen&&sequenceSeen&&themeChangeComplex&&themeChangeSequence);
 const stored=JSON.parse(h.storage.get('fattet-l3bet-v1'));
 assert.equal(stored.active.recorded,true);
 assert.equal(stored.records.filter(x=>x.id==='trix-complex').length,1);
 assert.deepEqual(stored.active.state.scores,end.scores);
 assert.deepEqual(h.errors,[]);
});
