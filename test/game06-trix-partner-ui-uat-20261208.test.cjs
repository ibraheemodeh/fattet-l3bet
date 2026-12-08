'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {harness}=require('./harness.cjs');
const css=fs.readFileSync('src/styles.css','utf8');
function start(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix-partner"]');
 assert.equal(h.state()?.variant,'trix-partner');
 return h;
}
test('Game06 starts as opposite-seat partnership with the approved four separate player seats',()=>{
 const h=start(),s=h.state();
 assert.equal(s.partner,true);assert.equal(s.closedDoubling,true);
 assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(x=>x.length),[13,13,13,13]);
 assert.equal(h.document.querySelectorAll('.felt-table>.player').length,4);
 assert.equal(h.document.querySelectorAll('.felt-table [data-seat-counter]').length,4);
 assert.equal(h.document.querySelectorAll('[data-card-hand-count-seat]').length,4);
 assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard').length,0,'no duplicate top scoreboard');
 assert.equal(h.document.body.dataset.activeGame,'trix-partner');
 assert.match(css,/Game06 Trix Partner visual parity/);
 assert.deepEqual(h.errors,[]);
});
test('Game06 four kingdom cards show five individual contracts each; final trick stays distinct',()=>{
 const h=start();
 const results=h.document.querySelector('[data-trix-kingdom-results]');
 assert.ok(results);
 assert.equal(results.getAttribute('data-kingdom-contracts'),'5');
 assert.equal(results.querySelectorAll('.kingdom-mini-card').length,4);
 assert.equal(results.querySelectorAll('[data-kingdom-contract]').length,20);
 for(const row of results.querySelectorAll('.kingdom-mini-card')){
  assert.equal(row.querySelectorAll('.kingdom-contract-mark').length,5);
 }
 const last=h.document.querySelector('[data-trix-summary-pair]')||h.document.querySelector('[data-trix-summary-pair]')||h.document.querySelector('.trix-summary-pair');
 assert.ok(last);
 assert.ok(last.querySelector('.last-trick-panel,.trix-empty-last-trick'));
 assert.deepEqual(h.errors,[]);
});
test('Game06 four 20-second clock actions are legal and only current seat shows ring',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='contract';render()");
 assert.equal(h.document.querySelectorAll('[data-game05-turn-ring]').length,1);
 assert.equal(h.document.querySelector('[data-game05-turn-ring]').getAttribute('data-game05-turn-ring'),'0');
 assert.ok(h.tick(),'auto choose contract after 20 seconds');
 assert.equal(h.state().contract,'king');assert.equal(h.state().phase,'double');
 assert.equal(h.document.querySelectorAll('[data-game05-turn-ring]').length,1);
 assert.ok(h.tick(),'auto pass doubling in next turn');
 assert.equal(h.state().doubledTurns,1);
 assert.equal(h.state().turn,1);
 assert.deepEqual(h.errors,[]);
});
test('Game06 closed doubling stays hidden until final declarer finishes',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='contract';render()");
 h.click('[data-contract="queens"]');
 assert.equal(h.state().phase,'double');
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,0);
 h.eval("active.state.pendingDoubles={S12:1,H12:2};render()");
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,0);
 const html=h.document.querySelector('.felt-table').outerHTML;
 assert.doesNotMatch(html,/data-doubled-card="S12"|data-doubled-card="H12"/);
 h.eval("active.state.phase='play';active.state.pendingDoubles={};active.state.doubles={S12:1,H12:2};render()");
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,2);
 assert.ok(h.document.querySelector('.player-1 [data-doubled-card="S12"]'));
 assert.ok(h.document.querySelector('.player-2 [data-doubled-card="H12"]'));
 assert.deepEqual(h.errors,[]);
});
test('Game06 pause/resume and browser reload preserve original turn deadline',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='contract';render()");
 const deadline=h.eval('game05TurnClock.deadline');
 h.click('[data-action="pause"]');
 assert.equal(h.eval('game05TurnClock.paused'),true);
 assert.equal(h.tick(),false);
 h.click('[data-action="pause"]');
 assert.equal(h.eval('game05TurnClock.paused'),false);
 const current=h.eval('game05TurnClock.deadline');
 assert.ok(current>=deadline);
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 assert.equal(restored.eval('game05TurnClock.deadline'),current);
 assert.equal(restored.document.querySelectorAll('[data-game05-turn-ring]').length,1);
 assert.deepEqual(h.errors,[]);assert.deepEqual(restored.errors,[]);
});


test('Game06 rules dialog freezes 20s clock and closing it restores both the ring and the legal timer',()=>{
 const h=start();
 h.eval("active.state.king=0;active.state.turn=0;active.state.phase='contract';render()");
 const before=h.eval('game05TurnClock.key');
 assert.equal(h.document.querySelectorAll('.trix-turn-timer-name').length,1);
 h.click('[data-action="rules"]');
 assert.equal(h.document.querySelector('#dialog').open,true);
 assert.equal(h.eval('game05TurnClock.paused'),true);
 assert.equal(h.tick(),false,'no live game turn may run behind the open modal');
 h.click('[data-action="close-dialog"]');
 assert.equal(h.document.querySelector('#dialog').open,false);
 assert.equal(h.eval('game05TurnClock.paused'),false);
 assert.equal(h.eval('game05TurnClock.key'),before);
 assert.equal(h.document.querySelectorAll('.trix-turn-timer-name:not(.trix-turn-timer-paused)').length,1,
  'the visible glowing ring must resume, not remain frozen after the dialog closes');
 assert.ok(h.tick());
 assert.equal(h.state().phase,'double');
 assert.deepEqual(h.errors,[]);
});
