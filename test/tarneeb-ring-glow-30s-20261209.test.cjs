'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

test('Tarneeb starts a genuine full-30-second CSS ring immediately with the name',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const ring=h.document.querySelector('[data-turn-timer-seat="0"]');
 assert.ok(ring);
 const arc=ring.querySelector('.approved-turn-arc');
 assert.ok(arc);
 assert.match(arc.getAttribute('style'),/--tarneeb-ring-ms:30[0-9]{3}ms|--tarneeb-ring-ms:29[0-9]{3}ms/);
 assert.match(arc.getAttribute('style'),/stroke-dashoffset:0/);
 assert.equal(h.document.querySelector('[data-turn-seconds-seat="0"]').textContent,'30');
 const s=h.state();
 assert.equal(s.turn,0);
 assert.equal(s.auction.length,0,'visual timer may not change game rules');
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb 20 seconds elapsed means 10 seconds left, and 2/3 already depleted on render',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 h.eval('active.turnClock.startedAt=Date.now()-20000;render()');
 const arc=h.document.querySelector('[data-turn-timer-seat="0"] .approved-turn-arc');
 const style=arc.getAttribute('style');
 const fill=Number(style.match(/--tarneeb-ring-fill:([0-9.]+)/)?.[1]);
 const duration=Number(style.match(/--tarneeb-ring-ms:([0-9]+)ms/)?.[1]);
 assert.ok(fill>=77&&fill<=79,'correct remaining visible dash length after 20s: '+fill);
 const opacity=Number(style.match(/opacity:([0-9.]+)/)?.[1]);
 assert.ok(opacity>=.32&&opacity<=.35,'glow brightness must already be depleted at 20 seconds: '+opacity);
 assert.ok(duration>=9500&&duration<=10000,'remaining animation must last 10s, not 20: '+duration);
 assert.equal(h.document.querySelector('[data-turn-seconds-seat="0"]').textContent,'10');
 assert.equal(h.state().auction.length,0);
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb-only CSS overrides legacy 20s animation with a single 30s CSS timeline',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.ok(css.includes('to{stroke-dasharray:0 233.097336;opacity:0}'));
 assert.ok(css.includes('animation:tarneeb-name-glow-full-30s var(--tarneeb-ring-ms,30000ms) linear forwards!important;'));
 assert.ok(!css.includes('Tarneeb ONLY: perimeter glow consumes the actual full'),'obsolete JS ring rule must be removed');
 const h=harness();h.eval("createGame('400',{randomDealer:false})");
 const arc=h.document.querySelector('.approved-turn-arc');
 assert.ok(arc);
 assert.ok(!arc.getAttribute('style').includes('--tarneeb-ring-ms'));
 assert.deepEqual(h.errors,[]);
});
