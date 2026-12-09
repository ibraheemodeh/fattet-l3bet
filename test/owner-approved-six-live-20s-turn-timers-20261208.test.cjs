'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
const six=['tarneeb','syrian','400','trix-complex','trix-complex-partner','trix-partner'];
const trix=['trix-complex','trix-complex-partner','trix-partner'];

function open(id){
 const h=harness();
 h.eval("createGame("+JSON.stringify(id)+",{randomDealer:false});active.state.turn=0;render()");
 return h;
}
function accelerate(h,ms=30001){
 h.eval("active.turnClock.startedAt=Date.now()-"+ms+";render()");
 assert.equal(h.eval('approvedClockRemaining()'),0);
 assert.equal(h.tick(),true,'the expired deadline must run exactly one legal engine move');
 assert.deepEqual(h.errors,[]);
}
for(const id of six){
 test(id+' timer appears only on current name for ALL four seats',()=>{
  const h=open(id);
  for(const p of [0,1,2,3]){
   h.eval("active.state.turn="+p+";render()");
   assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1);
   assert.equal(h.document.querySelector('[data-turn-timer-seat]').getAttribute('data-turn-timer-seat'),String(p));
   const name=h.document.querySelector('[data-turn-timer-seat]').closest('.approved-timed-name');
   assert.ok(name,'clock must surround active NAME, not trick/scoreboard');
   const seconds=name.querySelector('[data-turn-seconds-seat="'+p+'"]');
   assert.ok(seconds,'visible countdown must be present');
   assert.equal(seconds.textContent,'30');
   const remaining=Number(h.document.querySelector('[data-turn-timer-seat]').getAttribute('data-turn-timer-left-ms'));
   assert.ok(remaining>29500&&remaining<=30000,'fresh name timer must be 30 seconds, got '+remaining);
   assert.equal(h.document.querySelectorAll('[data-seat-counter]').length,4);
  }
  assert.deepEqual(h.errors,[]);
 });
 test(id+' active-player timeout uses existing lawful engine bid/contract',()=>{
  const h=open(id),before=h.eval('approvedClockSignature(active.state)');
  accelerate(h);
  const after=h.eval('approvedClockSignature(active.state)');
  assert.notEqual(after,before,'expiration must actually advance the game via existing rules');
  if(id==='tarneeb')assert.ok(h.state().auction.length>=1,'Tarneeb bot should make a legal bid or pass');
  if(['syrian','400'].includes(id))assert.notEqual(h.state().bids[0],null,'individual bid must respect minBid and rules');
  if(trix.includes(id))assert.ok(h.state().contract,'Trix owner must select an actual available contract');
 });
 test(id+' turn ring suspends and resumes without restarting at 30 seconds',()=>{
  const h=open(id);
  h.eval('active.turnClock.startedAt=Date.now()-5600;render()');
  const remaining=h.eval('approvedClockRemaining()');
  assert.ok(remaining>22000&&remaining<25100);
  h.click('[data-action="pause"]');
  assert.equal(h.eval('active.turnClock.startedAt'),null);
  assert.ok(Math.abs(h.eval('approvedClockRemaining()')-remaining)<600);
  assert.equal(h.state().phase,h.eval('active.state.phase'));
  h.click('[data-action="pause"]');
  assert.ok(h.eval('approvedClockRemaining()')<=remaining+500,'resume cannot return a full 30 seconds');
  assert.deepEqual(h.errors,[]);
 });
}
for(const id of six){
 test(id+' a timer-expired PLAY removes exactly one legal card (does not skip a trick)',()=>{
  const h=open(id);
  h.eval(`(()=>{
   const s=active.state;
   s.phase='play';s.turn=0;s.trick=[];
   if(s.kind==='tarneeb'){s.bidder=0;s.bid=7;s.trump='H';}
   if(s.kind==='individual')s.bids=[3,3,3,3];
   if(s.kind==='trix')s.contract='complex';
   render();
  })()`);
  const initial=h.state().hands[0].length,phase=h.state().phase;
  assert.equal(initial,13);
  accelerate(h);
  assert.equal(h.state().hands[0].length,initial-1,'engine must play a legal card');
  assert.ok(h.state().trick.length>=1||h.state().phase==='collect');
  assert.equal(phase,'play');
 });
}
for(const id of trix){
 test(id+' expires legally in DOUBLE and SEQUENCE without leaking hidden hands',()=>{
  const h=open(id);
  h.eval("active.state.phase='double';active.state.contract='complex';active.state.turn=0;active.state.doubledTurns=0;render()");
  accelerate(h);
  assert.equal(h.state().doubledTurns,1,'expired double safely declares no doubled cards');
  assert.deepEqual(h.state().doubles,{});
  h.eval("active.state.phase='sequence';active.state.contract='sequence';active.state.turn=0;active.state.board={};active.state.finished=[];render()");
  const prior=h.state().hands[0].length;
  accelerate(h);
  assert.ok(h.state().turn!==0||h.state().hands[0].length===prior-1,
   'on timeout the engine must either legally pass or play a playable card');
  assert.deepEqual(h.errors,[]);
 });
}
test('Tarneeb expired trump selection remains legal',()=>{
 const h=open('tarneeb');
 h.eval("active.state.phase='trump';active.state.turn=0;active.state.bidder=0;active.state.bid=7;active.state.trump=null;render()");
 accelerate(h);
 assert.equal(h.state().phase,'play');
 assert.ok(['S','H','D','C'].includes(h.state().trump));
});
test('countdown label actually updates without resetting the hand, score, or timer',()=>{
 const h=open('trix-complex-partner');
 h.eval('active.turnClock.startedAt=Date.now()-3500');
 assert.equal(h.tick(),true,'one-second label refresh');
 const seconds=h.document.querySelector('[data-turn-seconds-seat="0"]');
 assert.ok(seconds);
 assert.ok(Number(seconds.textContent)<=27&&Number(seconds.textContent)>=26);
 assert.equal(h.state().hands[0].length,13);
 assert.equal(h.document.querySelectorAll('[data-approved-six-scoreboard]').length,1);
});
test('saved pause/reload resumes same clock deadline and correct seat',()=>{
 const h=open('400');
 h.eval('active.turnClock.startedAt=Date.now()-8100;render()');
 h.click('[data-action="pause"]');
 const frozen=h.eval('approvedClockRemaining()');
 const restored=harness(h.storage);
 restored.eval("openWebPage('game')");
 assert.ok(restored.eval('approvedClockRemaining()')<=frozen+600);
 assert.ok(restored.eval('approvedClockRemaining()')>=frozen-600);
 assert.equal(restored.document.querySelectorAll('[data-turn-timer-seat]').length,1);
 assert.equal(restored.document.querySelector('[data-turn-timer-seat]').getAttribute('data-turn-timer-seat'),'0');
 assert.deepEqual(restored.errors,[]);
});
test('new 30-second countdown also runs in previously non-approved game07 and Sevens',()=>{
 for(const id of ['trix','sevens']){
  const h=open(id);
  assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1,id);
  assert.equal(h.eval('approvedClockApplies()'),true,id);
  assert.deepEqual(h.errors,[]);
 }
});

test('reopening a saved game does not silently rewrite persistent cards, scores or timer',()=>{
 for(const id of six){
  const h=open(id);
  h.eval('syncApprovedTurnClock(true)');
  const frozen=h.storage.get('fattet-l3bet-v1');
  const next=harness(h.storage);
  next.eval("openWebPage('game')");
  assert.equal(h.storage.get('fattet-l3bet-v1'),frozen,
   id+': re-entering game must not rewrite frozen saved JSON merely to start clock');
  assert.ok(next.eval('approvedClockRemaining()')>29000,id);
  assert.equal(next.document.querySelectorAll('[data-turn-timer-seat]').length,1);
  assert.deepEqual(next.errors,[]);
 }
});
