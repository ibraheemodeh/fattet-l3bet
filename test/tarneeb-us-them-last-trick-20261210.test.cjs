'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
test('Tarneeb scoreboard uses real نحن/هم totals, keeps both live trick counts and four actual last-trick cards across all themes',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false});active.state.scores=[24,15];active.state.tricks=[4,2];render()");
 const saved=JSON.stringify(h.state());
 for(const theme of ['1','2','3','4']){
  h.eval("data.profile.roomTheme='"+theme+"';render()");
  assert.equal(h.document.body.dataset.roomTheme,theme);
  const scores=h.document.querySelectorAll('.tarneeb-versus-scores>.score-team');
  assert.equal(scores.length,2,theme);
  assert.equal(scores[0].querySelector('small').textContent,'نحن',theme);
  assert.equal(scores[1].querySelector('small').textContent,'هم',theme);
  assert.equal(scores[0].querySelector('b').textContent,'24',theme);
  assert.equal(scores[1].querySelector('b').textContent,'15',theme);
  assert.equal(h.document.querySelector('[data-tarneeb-score-tricks="0"]').textContent,'4',theme);
  assert.equal(h.document.querySelector('[data-tarneeb-score-tricks="1"]').textContent,'2',theme);
  assert.equal(h.document.querySelectorAll('.trix-empty-last-trick').length,1,theme);
  assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1,theme);
  assert.equal(h.eval('active.turnClock.durationMs'),30000,theme);
  assert.equal(JSON.stringify(h.state()),saved,'switch should preserve match state');
 }
 h.eval("active.state.lastTrick=[{p:0,card:{id:'S14',s:'S',r:14}},{p:1,card:{id:'H13',s:'H',r:13}},{p:2,card:{id:'D10',s:'D',r:10}},{p:3,card:{id:'C2',s:'C',r:2}}];active.state.lastTrickWinner=2;render()");
 for(const theme of ['1','2','3','4']){
  h.eval("data.profile.roomTheme='"+theme+"';render()");
  const panel=h.document.querySelector('[data-last-trick-panel]');
  assert.ok(panel,'last trick missing in '+theme);
  assert.equal(panel.querySelectorAll('[data-last-trick-card]').length,4,theme);
  assert.equal(panel.querySelectorAll('.last-trick-play small').length,4,theme);
  assert.equal(panel.querySelectorAll('.last-trick-winning-seat').length,1,theme);
  assert.equal(h.document.querySelectorAll('.trix-empty-last-trick').length,0,theme);
 }
 assert.deepEqual(h.errors,[]);
});
test('score + trick styles apply to all Tarneeb themes without modifying other games or 30s clock',()=>{
 const source=fs.readFileSync('src/app.js','utf8');
 const owner=fs.readFileSync('src/game01-owner-layout.css','utf8');
 assert.match(source,/class="scoreboard-values tarneeb-versus-scores"/);
 assert.match(owner,/CHG-20261210-GAME01-US-THEM-LASTTRICK-ALL-THEMES/);
 const patch=owner.slice(owner.indexOf('/* CHG-20261210-GAME01-US-THEM-LASTTRICK-ALL-THEMES'));
 assert.match(patch,/data-active-game="tarneeb"/);
 assert.match(patch,/\.tarneeb-versus-scores/);
 assert.match(patch,/\.last-trick-panel/);
 assert.match(source,/APPROVED_TURN_MS=30000/);
 assert.doesNotMatch(patch,/animation-duration|stroke-dashoffset/);
});
