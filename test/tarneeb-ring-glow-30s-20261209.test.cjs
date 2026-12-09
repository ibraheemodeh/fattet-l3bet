'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

test('Tarneeb name owns the full 30s visible conic ring from the beginning',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const name=h.document.querySelector('b.approved-timed-name');
 assert.ok(name,'name must contain one owner-timed border');
 assert.ok(name.querySelector('[data-turn-timer-seat="0"]'));
 const style=name.getAttribute('style');
 const initial=Number(style.match(/--tarneeb-start-pct:([0-9.]+)%/)?.[1]);
 const ms=Number(style.match(/--tarneeb-ring-ms:([0-9]+)ms/)?.[1]);
 assert.ok(initial>=99&&initial<=100,'full ring at 30s: '+initial);
 assert.ok(ms>=29500&&ms<=30000,'full 30s duration: '+ms);
 assert.equal(name.querySelector('[data-turn-seconds-seat="0"]').textContent,'30');
 assert.equal(h.state().auction.length,0,'visual only, rules untouched');
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb resuming with 10s remaining starts the conic at 33%, not 100%',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 h.eval("active.turnClock.startedAt=Date.now()-20000;render()");
 const name=h.document.querySelector('b.approved-timed-name');
 const style=name.getAttribute('style');
 const pct=Number(style.match(/--tarneeb-start-pct:([0-9.]+)%/)?.[1]);
 const ms=Number(style.match(/--tarneeb-ring-ms:([0-9]+)ms/)?.[1]);
 assert.ok(pct>=32&&pct<=34,'resume arc must start 1/3 full: '+pct);
 assert.ok(ms>=9500&&ms<=10000,'remaining 10 seconds: '+ms);
 assert.equal(name.querySelector('[data-turn-seconds-seat="0"]').textContent,'10');
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb old SVG lit ring disabled and the new conic ring is a single 30s CSS animation',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.ok(css.includes('@property --tarneeb-arc-progress'));
 assert.ok(css.includes('animation:tarneeb-name-conic-30s var(--tarneeb-ring-ms,30000ms) linear forwards;'));
 assert.ok(css.includes('body[data-page="game"][data-active-game="tarneeb"] .approved-turn-arc{\n display:none!important;'));
 assert.doesNotMatch(css,/animation\s*:[^;\n]*20s\b/i);
 const h=harness();h.eval("createGame('400',{randomDealer:false})");
 const ring=h.document.querySelector('.approved-turn-arc');
 assert.ok(ring);
 assert.ok(!ring.getAttribute('style').includes('--tarneeb-start-pct'));
 assert.deepEqual(h.errors,[]);
});
