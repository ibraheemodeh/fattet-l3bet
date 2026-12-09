'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
const fs=require('node:fs');
const path=require('node:path');

test('Tarneeb-only scoreboard, last-trick placeholder and actual public trick refresh',()=>{
 const h=harness();
 h.eval("createGame('tarneeb')");
 const board=()=>h.document.querySelector('[data-approved-six-scoreboard]');
 assert.ok(board(),'Tarneeb results board must be visible');
 assert.equal(h.document.querySelectorAll('[data-approved-six-scoreboard]').length,1,'duplicate result board');
 assert.ok(h.document.querySelector('.trix-empty-last-trick'),'show Last Trick placeholder before first completed trick');
 assert.equal(board().querySelector('[data-tarneeb-score-tricks="0"]').textContent,'0');
 assert.equal(board().querySelector('[data-tarneeb-score-tricks="1"]').textContent,'0');
 assert.equal(h.document.querySelector('.tarneeb-round-hud')!==null,true,'existing HUD DOM stays available for compatibility');
 h.eval("active.state.tricks=[3,2];active.state.lastTrick=[{p:0,card:{id:'S2',s:'S',r:2}},{p:1,card:{id:'S3',s:'S',r:3}},{p:2,card:{id:'S4',s:'S',r:4}},{p:3,card:{id:'S5',s:'S',r:5}}];active.state.lastTrickWinner=2;render()");
 assert.equal(board().querySelector('[data-tarneeb-score-tricks="0"]').textContent,'3');
 assert.equal(board().querySelector('[data-tarneeb-score-tricks="1"]').textContent,'2');
 assert.equal(h.document.querySelector('.trix-empty-last-trick'),null);
 assert.deepEqual([...h.document.querySelectorAll('[data-last-trick-card]')].map(x=>x.getAttribute('data-last-trick-card')),['S2','S3','S4','S5']);
 assert.equal(h.document.querySelectorAll('[data-last-trick-panel]').length,1);
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb-only CSS changes and unchanged points mechanism',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/data-active-game="tarneeb"\] \.tarneeb-round-hud\{display:none!important\}/);
 assert.match(css,/data-active-game="tarneeb"\] \.tarneeb-score-live/);
 const h=harness();
 h.eval("createGame('tarneeb')");
 assert.equal(h.eval('active.state.scores.length'),2);
 assert.equal(h.eval('active.turnClock.durationMs'),30000);
 assert.deepEqual(h.errors,[]);
});
