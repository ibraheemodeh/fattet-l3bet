'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

const six=['tarneeb','syrian','400','trix-complex','trix-complex-partner','trix-partner'];
const trix=['trix-complex','trix-complex-partner','trix-partner'];
const lastTrick=[
 {p:0,card:{id:'S2',s:'S',r:2}},
 {p:1,card:{id:'S3',s:'S',r:3}},
 {p:2,card:{id:'S4',s:'S',r:4}},
 {p:3,card:{id:'S5',s:'S',r:5}}
];
for(const id of six){
 test(id+': exactly one upper-left scoreboard and four player counters with correct rules-family vocabulary',()=>{
  const h=harness();
  h.eval("createGame("+JSON.stringify(id)+",{randomDealer:false})");
  const panel=h.document.querySelector('[data-approved-six-scoreboard]');
  assert.ok(panel,id+' missing top-left board');
  assert.equal(h.document.querySelectorAll('[data-approved-six-scoreboard]').length,1);
  const compat=h.document.querySelector('.game-toolbar>.scoreboard.scoreboard-compat');
  assert.ok(compat,'legacy DOM oracle remains available');
  assert.equal(compat.getAttribute('aria-hidden'),'true','no duplicate visible or spoken header result');
  assert.equal(h.document.querySelectorAll('[data-seat-counter]').length,4);
  if(trix.includes(id)){
   assert.equal(panel.querySelectorAll('.kingdom-mini-card').length,4);
   assert.equal(panel.querySelectorAll('.kingdom-contract-mark').length,id==='trix-partner'?20:8);
   assert.ok(panel.classList.contains('kingdom-results-cards-2x2'),'must preserve approved kingdom box style');
   assert.match(panel.textContent,/م1 /);
   assert.equal(panel.querySelectorAll('[data-400-team-total]').length,0);
   assert.match(h.document.querySelector('[data-seat-counter]').textContent,/نقاط الجولة/);
  }else{
   assert.equal(panel.querySelectorAll('.kingdom-mini-card').length,0,'ordinary games must not use kingdom cells');
   assert.match(h.document.querySelector('[data-seat-counter]').textContent,/أكلات/);
   if(id==='400')assert.equal(panel.querySelectorAll('[data-400-team-total]').length,2);
  }
  assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1,
   'each of the six owner-approved games requires a 30-second timer around the active seat');
  const liveRing=h.document.querySelector('[data-turn-timer-seat]');
  assert.equal(Number(liveRing.getAttribute('data-turn-timer-seat')),h.state().turn);
  assert.ok(liveRing.closest('.approved-timed-name'));
  assert.match(liveRing.closest('.approved-timed-name').textContent,/30/);
  h.eval("active.state.lastTrick="+JSON.stringify(lastTrick)+";active.state.lastTrickWinner=2;render()");
  const box=h.document.querySelector('[data-last-trick-panel]');
  assert.ok(box,'previous trick box missing');
  assert.deepEqual([...box.querySelectorAll('[data-last-trick-player]')].map(el=>Number(el.getAttribute('data-last-trick-player'))),[0,1,2,3]);
  assert.equal(h.document.querySelectorAll('[data-approved-six-scoreboard]').length,1,'score must not duplicate after trick');
  assert.deepEqual(h.errors,[]);
 });
}
test('Game05 30-second ring is attached to active player and persists during pause',()=>{
 const h=harness();
 h.eval("createGame('trix-complex-partner');active.state.turn=0;render()");
 const ring=h.document.querySelector('[data-turn-timer-seat]');
 assert.ok(ring);
 assert.equal(ring.getAttribute('data-turn-timer-seat'),'0');
 assert.ok(ring.closest('.approved-timed-name'));
 assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1);
 h.eval("active.turnClock.startedAt=Date.now()-6000;render()");
 const remainingBefore=h.eval("approvedClockRemaining()");
 assert.ok(remainingBefore<=24010&&remainingBefore>22000,'initial 6s consumption not retained: '+remainingBefore);
 h.click('[data-action="pause"]');
 assert.equal(h.eval('active.turnClock.startedAt'),null);
 assert.ok(Math.abs(h.eval('approvedClockRemaining()')-remainingBefore)<1000);
 assert.ok(h.storage.get('fattet-l3bet-v1').includes('turnClock'),'saved clock');
 h.click('[data-action="pause"]');
 const afterResume=h.eval('approvedClockRemaining()');
 assert.ok(afterResume<=remainingBefore+1000,'resuming must not reset to 30 seconds');
 assert.deepEqual(h.errors,[]);
});
test('Game05 exhausted clock makes legal engine turn without inventing moves',()=>{
 const h=harness();
 h.eval("createGame('trix-complex-partner');active.state.turn=0;render()");
 h.eval("active.turnClock.startedAt=Date.now()-30001;render()");
 assert.equal(h.eval('approvedClockRemaining()'),0);
 assert.equal(h.tick(),true);
 assert.notEqual(h.state().phase,'contract','timeout must make the current engine play the legal move');
 assert.equal(h.state().contract,'complex');
 assert.deepEqual(h.errors,[]);
});
test('Trix 04-06 advance to next round automatically after result display, 1-3 untouched',()=>{
 for(const id of trix){
  const h=harness();
  h.eval("createGame("+JSON.stringify(id)+");active.state.phase='roundEnd';render()");
  const old=h.state().round;
  assert.equal(h.tick(),true,'next round must be scheduled for '+id);
  assert.equal(h.state().round,old+1,id);
  assert.deepEqual(h.errors,[]);
 }
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false});active.state.phase='roundEnd';render()");
 assert.equal(h.tick(),false,'Tarneeb must retain its separately approved transition behavior');
});
test('SH-16 placement keeps real previous trick on top-right opposite the unchanged four-tile scoreboard',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.match(css,/has-approved-score>\.approved-six-score-panel\s*\{[\s\S]*?position:absolute;[\s\S]*?left:/);
 assert.match(css,/OWNER SH-16/);
 assert.match(css,/\.has-approved-score>\.last-trick-panel[\s\S]*?right:clamp\(/);
 assert.match(css,/\.has-approved-score \.kingdom-results-cards-2x2 \.kingdom-card-grid\s*\{[\s\S]*?grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 for(let p=0;p<4;p++)assert.match(css,new RegExp('last-trick-layout-4>\\.last-trick-seat-'+p));
 assert.match(css,/approved-turn-arc/);
});
