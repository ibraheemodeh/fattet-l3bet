'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

test('Tarneeb only: ring follows the full 30s remaining time, not old 20s CSS animation',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const ring=h.document.querySelector('[data-turn-timer-seat="0"]');
 assert.ok(ring);
 const arc=ring.querySelector('.approved-turn-arc');
 assert.ok(arc);
 const initialDuration=Number(arc.getAttribute('style').match(/animation-duration:([0-9]+)ms/)?.[1]);
 assert.ok(initialDuration>=29900&&initialDuration<=30000,'30s initial duration: '+initialDuration);
 assert.match(arc.getAttribute('style'),/stroke-dashoffset:0/);
 h.eval('active.turnClock.startedAt=Date.now()-20000');
 assert.equal(h.tick(),true,'100ms visual ring tick must run');
 assert.equal(h.state().turn,0,'time not yet expired must not trigger a move');
 const offset=parseFloat(arc.style.strokeDashoffset);
 assert.ok(offset>=66.5&&offset<=68,(offset+'% ring depletion after 20s'));
 assert.ok(Number(h.document.querySelector('[data-turn-seconds-seat="0"]').textContent)<=10);
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb only: CSS stops obsolete fixed 20s ring animation; other games unchanged',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.match(css,/data-active-game="tarneeb"\] \.approved-turn-arc\{\s*animation:none!important;/);
 assert.match(css,/transition:stroke-dashoffset 100ms linear/);
 const h=harness();
 h.eval("createGame('trix-complex',{randomDealer:false})");
 assert.ok(h.document.querySelector('.approved-turn-arc'));
 assert.deepEqual(h.errors,[]);
});
