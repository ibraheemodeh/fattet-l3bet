'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');

test('Tarneeb: old 20-second ring is completely removed, 30-second one is unique',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.doesNotMatch(css,/animation\s*:[^;\n]*20s\b/i);
 assert.match(css,/body\[data-page="game"\]:not\(\[data-active-game="tarneeb"\]\) \.approved-turn-arc\{\s*animation:approved-turn-drain 30s linear forwards;/);
 assert.match(css,/body\[data-page="game"\]\[data-active-game="tarneeb"\] \.approved-turn-arc\{\s*animation:tarneeb-name-glow-full-30s var\(--tarneeb-ring-ms,30000ms\) linear forwards!important;/);
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const ring=h.document.querySelector('[data-turn-timer-seat="0"]');
 assert.ok(ring);
 assert.equal(ring.querySelectorAll('.approved-turn-arc').length,1,'one luminous name ring, not two');
 assert.equal(h.document.querySelector('[data-turn-seconds-seat="0"]').textContent,'30');
 assert.deepEqual(h.errors,[]);
});
test('Shared non-Tarneeb ring still has the same 30-second rule',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.match(css,/body\[data-page="game"\]:not\(\[data-active-game="tarneeb"\]\) \.approved-turn-arc\{\s*animation:approved-turn-drain 30s linear forwards;/);
 const h=harness();h.eval("createGame('400',{randomDealer:false})");
 assert.ok(h.document.querySelector('.approved-turn-arc'));
 assert.equal(h.document.querySelectorAll('.approved-turn-arc').length,1);
 assert.deepEqual(h.errors,[]);
});
