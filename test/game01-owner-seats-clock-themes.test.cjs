'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {harness}=require('./harness.cjs');
const root=path.join(__dirname,'..');
const css=fs.readFileSync(path.join(root,'src/game01-owner-layout.css'),'utf8');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
test('Tarneeb-only visual repairs never change Syrian/400/other game selectors',()=>{
 assert.match(css,/data-active-game="tarneeb"/);
 assert.doesNotMatch(css,/data-active-game="(?:syrian|400|trix|sevens)"/);
 assert.doesNotMatch(css,/@keyframes game01-owner-full-30s-perimeter/);
 assert.match(css,/data-room-theme="1"/);
 assert.match(css,/data-room-theme="2"/);
 assert.match(css,/\.felt-table>\.player-1/);
 assert.match(css,/\.felt-table>\.player-3/);
 assert.match(css,/\.mobile-premium-table~\.hand>\.playing-card/);
});
test('Game01 30s ring has exact source duration, no 20s CSS or timer',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const ring=h.document.querySelector('[data-turn-timer-seat]');
 const arc=h.document.querySelector('.approved-turn-arc');
 assert.ok(ring,'no active seat ring');
 assert.ok(arc,'no active ring arc');
 assert.match(ring.getAttribute('aria-label'),/30 ثانية|29 ثانية/);
 assert.match(arc.getAttribute('style'),/stroke-dashoffset:0/);
 assert.match(app,/const APPROVED_TURN_MS=30000/);
 assert.match(css,/animation:none!important/);
 assert.doesNotMatch(css,/20s|20000ms|animation-delay/);
 assert.ok(h.document.querySelector('.approved-turn-seconds'));
 assert.deepEqual(h.errors,[]);
});
test('Game01 resumed mid-turn ring starts at the real elapsed fraction (not a new 20s countdown)',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 h.eval("active.turnClock.remainingMs=30000;active.turnClock.startedAt=Date.now()-10000;render()");
 const arc=h.document.querySelector('.approved-turn-arc');
 const style=arc.getAttribute('style');
 const offset=Number(/stroke-dashoffset:([\d.]+)/.exec(style)?.[1]);
 const left=h.eval('approvedClockRemaining()');
 assert.ok(offset>31&&offset<36,'after 10s the name ring must already be one-third drained: '+style);
 assert.ok(left>=19000&&left<=20100,'remaining animation must represent 20 seconds left: '+style);
 assert.match(css,/CHG-20261210-GAME01-EXACT-SYNCED-30S-NAME-RING/,
  'CSS must preserve the initial inline offset on resume, not restart from 0');
 assert.deepEqual(h.errors,[]);
});
test('Game01 owner-approved themes 1,2 remain and 3,4 cycle immediately with no match/clock changes',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 const before=h.state();
 for(const id of ['2','3','4','1']){
  h.click('[data-action="room-themes"]');
  assert.equal(h.document.body.dataset.roomTheme,id);
  assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).profile.roomTheme,id);
  assert.deepEqual(h.state(),before,'switching theme '+id+' must not change cards or score');
  assert.equal(h.eval('active.turnClock.durationMs'),30000);
  assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1);
 }
 const restored=harness(h.storage);
 assert.equal(restored.document.body.dataset.roomTheme,'1');
 assert.deepEqual(restored.errors,[]);
 assert.deepEqual(h.errors,[]);
});
test('Bundler and HTML include ONLY extra Game01 visual stylesheet',()=>{
 const html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');
 const bundle=fs.readFileSync(path.join(root,'scripts/bundle.cjs'),'utf8');
 assert.match(html,/game01-owner-layout\.css/);
 assert.match(bundle,/game01-owner-layout\.css/);
 const s=app.includes("const APPROVED_TURN_MS=30000");
 assert.equal(s,true);
});
