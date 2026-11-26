const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('timed chess shows both clocks and transfers the running clock after a move',()=>{
 const h=harness();
 h.eval("createGame('chess');active.state.clock.since=Date.now()-3000;save();render()");
 assert.equal(h.document.querySelector('[data-chess-clock="1"]').textContent,'10:00');
 assert.equal(Boolean(h.document.querySelector('[data-action="chess-undo"]')),false);
 h.click('[data-square="e2"]');
 h.click('[data-square="e4"]');
 assert.equal(h.state().turn,1);
 assert.ok(h.state().clock.remaining[0]<=597000);
 assert.equal(h.state().clock.remaining[1],600000);
});

test('an expired chess clock survives reload and rejects a late move',()=>{
 const h=harness();
 h.eval("createGame('chess');active.state.clock.since=Date.now()-601000;save()");
 const resumed=harness(h.storage);
 resumed.click('[data-action="resume"]');
 resumed.click('[data-square="e2"]');
 resumed.click('[data-square="e4"]');
 assert.equal(resumed.state().phase,'over');
 assert.deepEqual(resumed.state().winners,[1]);
 assert.deepEqual(resumed.state().moves,[]);
});

test('resigning ends the game without recording a move',()=>{
 const h=harness();
 h.eval("createGame('chess')");
 h.click('[data-action="chess-resign"]');
 assert.equal(h.state().phase,'play');
 h.click('[data-action="chess-confirm-resign"]');
 assert.equal(h.state().phase,'over');
 assert.deepEqual(h.state().winners,[1]);
 assert.deepEqual(h.state().moves,[]);
});
