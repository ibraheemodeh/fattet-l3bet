'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');

function start400(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="400"]');
 assert.equal(h.state()?.variant,'400');
 return h;
}
test('400: all trick counters are table-side chips outside player names, with accessible values',()=>{
 const h=start400();
 const seats=[...h.document.querySelectorAll('.felt-table > .player')];
 assert.equal(seats.length,4);
 for(let p=0;p<4;p++){
  const seat=seats.find(x=>x.classList.contains('player-'+p));
  assert.ok(seat,'missing seat '+p);
  const detached=seat.querySelector(':scope > [data-seat-counter="'+p+'"]');
  assert.ok(detached,'counter must be detached beside seat '+p);
  assert.equal(seat.querySelector('.player-details [data-seat-counter]'),null);
  assert.equal(detached.getAttribute('data-met'),'false');
  assert.match(detached.getAttribute('aria-label')||'',/أكلات/);
  assert.match(detached.querySelector('strong')?.textContent||'',/^0 \/ —$/);
 }
 assert.deepEqual(h.errors,[]);
});
test('400: fulfilled bids become green only at or above each individual target',()=>{
 const h=start400();
 h.eval("active.state.bids=[2,3,4,5];active.state.tricks=[2,2,4,0];active.state.phase='play';render()");
 const expected=['true','false','true','false'];
 const counters=[...h.document.querySelectorAll('.felt-table > .player > [data-seat-counter]')].sort((a,b)=>Number(a.getAttribute('data-seat-counter'))-Number(b.getAttribute('data-seat-counter')));
 assert.equal(counters.length,4);
 assert.deepEqual(counters.map(c=>c.getAttribute('data-met')),expected);
 assert.match(counters[0].getAttribute('aria-label'),/تحقق الطلب/);
 assert.doesNotMatch(counters[1].getAttribute('aria-label'),/تحقق الطلب/);
 assert.deepEqual(h.errors,[]);
});
test('400: seat chips have explicit scoped desktop and mobile positions',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/Game 03 \(400\): detached trick\/bid tokens/);
 for(const seat of ['player-0,.player-2','player-1','player-3']){
  assert.ok(css.includes(seat),'missing side chip positioning '+seat);
 }
 assert.match(css,/data-active-game="400"[^\n]*\.player-counter\[data-met="true"\]/);
});

test('400: negative scores and signed round deltas retain left-to-right numeric direction',()=>{
 const h=start400();
 h.eval("active.state.scores=[-180,40,28,43];active.state.phase='over';active.state.draw=false;active.state.winners=[1,3];active.state.history=[{delta:[-10,3,-3,4],round:1}];render()");
 const scoreNumbers=[...h.document.querySelectorAll('.game-toolbar [data-400-player-score]')];
 assert.equal(scoreNumbers.length,4);
 assert.ok(scoreNumbers.every(n=>n.getAttribute('dir')==='ltr'));
 const bySeat=Object.fromEntries(scoreNumbers.map(n=>[n.getAttribute('data-400-player-score'),n.textContent]));
 assert.deepEqual(bySeat,{'0':'-180','1':'40','2':'28','3':'43'});
 const teamTotals=[...h.document.querySelectorAll('.game-toolbar [data-400-team-total]')];
 assert.deepEqual(teamTotals.map(n=>n.textContent),['-152','83']);
 assert.ok(teamTotals.every(n=>n.getAttribute('dir')==='ltr'));
 const last=h.document.querySelector('.result-panel .game400-round-delta');
 assert.ok(last,'last round must isolate signed scores');
 assert.equal(last.getAttribute('dir'),'ltr');
 assert.match(last.textContent,/^-10 \/ \+3 \/ -3 \/ \+4$/);
 assert.deepEqual(h.errors,[]);
});
