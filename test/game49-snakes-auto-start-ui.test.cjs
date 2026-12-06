'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

function enterPractice(h){
 h.click('[data-page="library"]');
 h.click('[data-launch="snakes"]');
 assert.equal(h.state().variant,'classic');
 assert.equal(h.state().startDiceRounds,undefined,'classic game must remain without official-style dice draw');
 h.click('[data-action="snakes-mode"]');
 return h.state();
}
function assertDraw(s,n){
 assert.equal(s.variant,'jawaker-practice');
 assert.equal(s.positions.length,n);
 assert.ok(Array.isArray(s.startDiceRounds)&&s.startDiceRounds.length>0,'opening dice must be automatic');
 assert.equal(s.startDiceRounds[0].length,n);
 assert.equal(s.startingPlayer,s.turn);
 assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<n);
 for(const round of s.startDiceRounds)for(const roll of round){
  assert.ok(roll.p>=0&&roll.p<n);
  assert.ok(Number.isInteger(roll.dice)&&roll.dice>=1&&roll.dice<=6);
 }
}
test('Game49 official documented opening: automatic dice for 4-seat UI, restart, and restored session',()=>{
 const storage=new Map(),h=harness(storage);
 const s=enterPractice(h);assertDraw(s,4);
 assert.ok(h.document.querySelector('.snake-start-order'));
 assert.match(h.document.querySelector('[data-action="snakes-start-draw"]').textContent,/إعادة قرعة/);
 assert.equal(h.document.querySelector('[data-action="roll"]').disabled,s.turn!==0);
 const resumed=harness(storage);
 resumed.click('[data-action="resume"]');
 assert.deepEqual(resumed.state(),s,'saved initial draw is stable');
 resumed.click('[data-action="restart"]');
 resumed.click('[data-new-game="snakes"]');
 assertDraw(resumed.state(),4);
 assert.deepEqual(h.errors,[]);assert.deepEqual(resumed.errors,[]);
});
test('Game49 official documented opening: 2-seat toggle regenerates automatic dice and classic remains classic',()=>{
 const h=harness();
 assertDraw(enterPractice(h),4);
 h.click('[data-action="snakes-players"]');
 assertDraw(h.state(),2);
 h.click('[data-action="snakes-players"]');
 assertDraw(h.state(),4);
 h.click('[data-action="snakes-mode"]');
 assert.equal(h.state().variant,'classic');
 assert.equal(h.state().turn,0);
 assert.equal(h.state().startDiceRounds,undefined);
 assert.deepEqual(h.errors,[]);
});
test('Game49 opening: CPU starts and human roll stays disabled until CPU advances',()=>{
 const h=harness();enterPractice(h);
 // A known bot-start fixture, independent of the random initial draw.
 h.eval('active.state.turn=1;active.state.startingPlayer=1;save();render();');
 assert.equal(h.document.querySelector('[data-action="roll"]').disabled,true);
 assert.equal(h.tick(),true,'schedule must execute first CPU turn');
 const s=h.state();
 assert.equal(s.moves.length,1);
 assert.equal(s.moves[0].p,1);
 assert.equal(s.turn,2);
 assert.equal(h.document.querySelector('[data-action="roll"]').disabled,true);
 assert.deepEqual(h.errors,[]);
});
test('Game49 UI: re-rolling an already automatic draw requires confirmation and preserves player count',()=>{
 const h=harness();enterPractice(h);
 h.click('[data-action="snakes-players"]');assertDraw(h.state(),2);
 const before=h.state();
 h.click('[data-action="snakes-start-draw"]');
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
 h.click('[data-action="snakes-start-draw"]');
 h.click('[data-action="snakes-confirm-start-draw"]');
 assertDraw(h.state(),2);
 assert.ok(h.document.querySelector('.snake-start-order'));
 assert.deepEqual(h.errors,[]);
});

test('Game49 UI changing mode or player count after moves never discards progress without confirmation',()=>{
 const storage=new Map(),h=harness(storage);
 enterPractice(h);
 h.eval('active.state.turn=0;save();render();');
 h.click('[data-action="roll"]');
 assert.equal(h.state().moves.length,1,'game needs a real played turn');
 const before=h.state();
 const key=h.eval('active.key');
 h.click('[data-action="snakes-players"]');
 assert.equal(h.document.querySelector('dialog').open,true,'active game must ask before changing seats');
 assert.deepEqual(h.state(),before,'opening confirmation changed game progress');
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before,'cancel lost turn progress');
 assert.equal(h.eval('active.key'),key,'cancel changed persisted match ID');
 const restored=harness(storage);
 restored.click('[data-action="resume"]');
 assert.deepEqual(restored.state(),before,'cancelled change must survive browser reload');
 h.click('[data-action="snakes-players"]');
 h.click('[data-action="snakes-confirm-players"]');
 assert.equal(h.state().variant,'jawaker-practice');
 assert.equal(h.state().positions.length,2);
 assert.equal(h.state().moves.length,0,'confirmed switch must start clean');
 assert.notEqual(h.eval('active.key'),key,'confirmed switch must use a new saved match');
 h.eval('active.state.turn=0;save();render();');
 h.click('[data-action="roll"]');
 const played=h.state(),practiceKey=h.eval('active.key');
 assert.equal(played.moves.length,1);
 h.click('[data-action="snakes-mode"]');
 assert.equal(h.document.querySelector('dialog').open,true,'mode switch must warn mid-match');
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),played,'cancelling mode switch lost progress');
 assert.equal(h.eval('active.key'),practiceKey);
 h.click('[data-action="snakes-mode"]');
 h.click('[data-action="snakes-confirm-mode"]');
 assert.equal(h.state().variant,'classic');
 assert.equal(h.state().moves.length,0);
 assert.notEqual(h.eval('active.key'),practiceKey);
 assert.deepEqual(h.errors,[]);
});
test('Game49 UI classic-to-practice after a move also requires confirmation',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="snakes"]');
 assert.equal(h.state().variant,'classic');
 h.click('[data-action="roll"]');
 const played=h.state();
 assert.equal(played.moves.length,1);
 h.click('[data-action="snakes-mode"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),played);
 h.click('[data-action="snakes-mode"]');
 h.click('[data-action="snakes-confirm-mode"]');
 assert.equal(h.state().variant,'jawaker-practice');
 assert.equal(h.state().moves.length,0);
 assert.deepEqual(h.errors,[]);
});
