'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {harness}=require('./harness.cjs');
test('Game02 Syrian 41 hand has explicit keyboard-scroll region and mobile-only CSS',()=>{
 const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(app,/s\.kind==='individual'&&s\.variant==='syrian'/);
 assert.match(css,/\[data-active-game="syrian"\] \.hand\{/);
 assert.match(css,/scroll-snap-type:x proximity/);
 assert.match(css,/min-width:64px/);
});
test('Game02 preserves human hand scroll across rerenders and resets it for a new match',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 const hand=h.document.querySelector('.hand');
 assert.equal(hand.getAttribute('role'),'region');
 assert.match(hand.getAttribute('aria-label'),/اسحب أفقيًا/);
 hand.scrollLeft=192;
 h.eval('render()');
 assert.equal(h.document.querySelector('.hand').scrollLeft,192);
 h.click('[data-individual-bid="5"]');
 assert.equal(h.document.querySelector('.hand').scrollLeft,192);
 h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(h.document.querySelector('.hand').scrollLeft,0);
 assert.deepEqual(h.errors,[]);
});
test('Game02 scroll state remains isolated from other games',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 h.document.querySelector('.hand').scrollLeft=180;
 h.eval("createGame('tarneeb',{randomDealer:false})");
 assert.equal(h.eval('syrianHandScroll'),0);
 assert.equal(h.eval('syrianHandSession'),null);
 assert.deepEqual(h.errors,[]);
});
