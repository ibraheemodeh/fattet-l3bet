'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
test('Tarneeb exactly one 30-second conic name perimeter; old 20-second animation removed',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.doesNotMatch(css,/animation\s*:[^;\n]*20s\b/i);
 assert.ok(css.includes('background:conic-gradient(from -90deg,'));
 assert.ok(css.includes('animation:tarneeb-name-conic-30s var(--tarneeb-ring-ms,30000ms) linear forwards;'));
 assert.ok(css.includes('body[data-page="game"][data-active-game="tarneeb"] .approved-turn-arc{\n display:none!important;'));
 const h=harness();h.eval("createGame('tarneeb',{randomDealer:false})");
 const name=h.document.querySelector('b.approved-timed-name');
 assert.ok(name);
 assert.equal(name.querySelectorAll('[data-turn-timer-seat]').length,1);
 assert.equal(h.document.querySelectorAll('.approved-timed-name').length,1);
 assert.equal(name.querySelector('[data-turn-seconds-seat="0"]').textContent,'30');
 assert.deepEqual(h.errors,[]);
});
test('Other games keep their original SVG turn-ring functionality',()=>{
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.ok(css.includes('body[data-page="game"]:not([data-active-game="tarneeb"]) .approved-turn-arc{'));
 const h=harness();h.eval("createGame('400',{randomDealer:false})");
 assert.ok(h.document.querySelector('.approved-turn-arc'));
 assert.equal(h.document.querySelectorAll('.approved-turn-arc').length,1);
 const name=h.document.querySelector('b.approved-timed-name');
 assert.ok(!name.getAttribute('style')?.includes('--tarneeb-ring-ms'));
 assert.deepEqual(h.errors,[]);
});
