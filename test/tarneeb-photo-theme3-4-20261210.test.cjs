'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
test('green and blue photo-theme CSS is isolated from approved themes 1 and 2',()=>{
 const css=fs.readFileSync('src/game01-owner-layout.css','utf8');
 const marker='/* CHG-20261210-GAME01-PHOTO-THEMES-3-4';
 assert.equal(css.split(marker).length,2);
 const addition=css.slice(css.indexOf(marker));
 assert.match(addition,/data-room-theme="3"/);
 assert.match(addition,/data-room-theme="4"/);
 assert.doesNotMatch(addition,/data-room-theme="1"|data-room-theme="2"/);
 assert.match(addition,/mobile-premium-table~\.hand/);
 assert.match(addition,/background:transparent!important/);
 assert.match(addition,/--photo-core:#087a51/);
 assert.match(addition,/--photo-core:#0d5cad/);
 assert.match(addition,/CHG-20261210-GAME01-PHOTO-THEMES-3-4/);
});
test('all four themes selectable, saved, and player hands/30s timer remain intact',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const initial=h.state(),seatCards=initial.hands.map(hand=>hand.length);
 for(const id of ['2','3','4','1','2','3']){
  h.click('[data-action="room-themes"]');
  assert.equal(h.document.body.dataset.roomTheme,id);
  assert.deepEqual(h.state().hands.map(hand=>hand.length),seatCards);
  assert.deepEqual(h.state(),initial);
  assert.equal(h.eval('active.turnClock.durationMs'),30000);
  assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1);
  assert.equal(h.document.querySelectorAll('.felt-table>.player').length,4);
  assert.equal(h.document.querySelectorAll('[data-approved-six-scoreboard]').length,1);
 }
 const restored=harness(h.storage);
 assert.equal(restored.document.body.dataset.roomTheme,'3');
 assert.equal(restored.eval('data.profile.roomTheme'),'3');
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restored.errors,[]);
});
