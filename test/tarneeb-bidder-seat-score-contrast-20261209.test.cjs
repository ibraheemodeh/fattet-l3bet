'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');

test('Tarneeb only: bidder name and chosen trump badge are co-located without changing points',()=>{
 const h=harness();
 h.eval("createGame('tarneeb')");
 h.eval("active.state.bidder=2;active.state.bid=9;active.state.trump='H';active.state.phase='play';active.state.scores=[17,12];render()");
 const owner=h.document.querySelector('.player-2 .player-details');
 assert.ok(owner);
 assert.ok(owner.querySelector(':scope>b'));
 assert.equal(owner.querySelector('.tarneeb-bidder-trump').textContent,'♥');
 assert.equal(h.document.querySelectorAll('[data-tarneeb-bidder-trump]').length,1);
 const scores=h.document.querySelector('[data-approved-six-scoreboard]');
 assert.equal(scores.querySelectorAll('.score-team').length,2);
 assert.deepEqual([...scores.querySelectorAll('.score-team>b')].map(x=>x.textContent),['17','12']);
 assert.deepEqual(h.errors,[]);
});
test('Tarneeb only: scoped grid, high contrast team labels and opaque trump mark',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/data-active-game="tarneeb"\] \.felt-table>\.player \.player-details:has\(>\.tarneeb-bidder-trump\)/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) 36px/);
 assert.match(css,/\.tarneeb-bidder-trump\{[\s\S]*?opacity:1!important/);
 assert.match(css,/data-active-game="tarneeb"\] \.approved-six-score-panel\.owner-score-style \.scoreboard-values \.score-team small\{/);
 const h=harness();h.eval("createGame('trix-complex')");
 assert.equal(h.document.querySelector('.tarneeb-bidder-trump'),null);
 assert.deepEqual(h.errors,[]);
});
