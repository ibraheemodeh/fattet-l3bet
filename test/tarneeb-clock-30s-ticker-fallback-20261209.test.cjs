'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

function tarneeb(prepare=''){
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 if(prepare)h.eval(prepare+";render()");
 assert.equal(h.eval('approvedClockApplies()'),true);
 return h;
}
function tickWithLostDeadline(h){
 // Simulate a hosting page that dropped the long timeout but retained
 // the displayed one-second tick. The second ticker must still act at 30s.
 h.eval('clearTimeout(turnTimer);turnTimer=null;active.turnClock.startedAt=Date.now()-30001');
 assert.equal(h.eval('approvedClockRemaining()'),0);
 assert.equal(h.tick(),true);
 assert.deepEqual(h.errors,[]);
}
test('Tarneeb only: after 30 seconds with missing deadline, ticker advances bid',()=>{
 const h=tarneeb();
 assert.equal(h.state().phase,'bid');
 assert.equal(h.state().turn,0);
 tickWithLostDeadline(h);
 assert.equal(h.state().auction.length,1,'one legal auction action after timeout');
 assert.notEqual(h.state().turn,0,'the bid moves to next player');
 assert.ok(h.eval('approvedClockRemaining()')>29000,'next turn gets its own 30s');
});
test('Tarneeb only: after 30 seconds, bidder auto-selects a legal trump suit',()=>{
 const h=tarneeb("active.state.phase='trump';active.state.turn=0;active.state.bid=7;active.state.bidder=0;active.state.trump=null");
 tickWithLostDeadline(h);
 assert.equal(h.state().phase,'play');
 assert.ok(['S','H','D','C'].includes(h.state().trump));
 assert.equal(h.state().turn,0,'trump selection does not break first-lead rule');
 assert.ok(h.eval('approvedClockRemaining()')>29000);
});
test('Tarneeb only: after 30 seconds, a legal card is played, not a skipped turn',()=>{
 const h=tarneeb("active.state.phase='play';active.state.turn=0;active.state.bid=7;active.state.bidder=0;active.state.trump='S'");
 const count=h.state().hands[0].length;
 tickWithLostDeadline(h);
 assert.equal(h.state().hands[0].length,count-1);
 assert.equal(h.state().trick.length,1);
 assert.equal(h.state().trick[0].p,0);
 assert.equal(h.state().turn,1);
});
test('Tarneeb only: the running countdown tick never auto-plays before the deadline',()=>{
 const h=tarneeb();
 h.eval('clearTimeout(turnTimer);turnTimer=null;active.turnClock.startedAt=Date.now()-29000');
 assert.equal(h.tick(),true);
 assert.equal(h.state().auction.length,0);
 assert.equal(h.state().turn,0);
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb only: other games retain their previous timer behavior',()=>{
 const h=harness();
 h.eval("createGame('400',{randomDealer:false})");
 assert.equal(h.eval('approvedClockApplies()'),true);
 assert.ok(h.document.querySelector('[data-turn-timer-seat]'));
 assert.deepEqual(h.errors,[]);
});
