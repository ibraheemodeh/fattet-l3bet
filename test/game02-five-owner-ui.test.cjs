'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');
const root=path.resolve(__dirname,'..');
const app=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'src/syrian41-owner-five.css'),'utf8');
test('Game02: five owner-requested changes remain scoped to Syrian 41',()=>{
 assert.match(css,/data-active-game="syrian"/);
 assert.doesNotMatch(css,/data-active-game="(?:tarneeb|400|trix-complex|trix-partner)"/);
 assert.match(css,/tarneeb-name-glow-full-30s var\(--tarneeb-ring-ms,30000ms\)/);
 assert.match(css,/\.syrian41-round-hud\{display:none!important\}/);
 assert.match(app,/syrian&&s\.dealer===p/);
 assert.match(app,/s\.variant==='syrian'\)\?';--tarneeb-ring-ms:'/);
 assert.match(app,/s\.kind==='individual'&&s\.variant==='syrian'\)\)&&!last/);
});
test('Game02: four seats, detached personal trick counts and no verbose HUD',()=>{
 const h=harness();h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(h.state().variant,'syrian');
 for(let p=0;p<4;p++){
  assert.ok(h.document.querySelector('.syrian-seat-'+p+' .player'),'seat '+p);
  assert.ok(h.document.querySelector('.syrian-seat-'+p+' .syrian-trick-badge'),'detached tricks '+p);
 }
 assert.equal(h.document.querySelector('.syrian41-round-hud'),null);
 assert.ok(h.document.querySelector('.last-trick-panel, .trix-empty-last-trick'),'last-trick placeholder');
 assert.ok(h.document.querySelector('.approved-six-score-panel'),'score panel');
 assert.ok(h.document.querySelector('.hand'),'player cards');
 assert.deepEqual(h.errors,[]);
});
test('Game02: genuine 30-second name timer on active seat',()=>{
 const h=harness();h.eval("createGame('syrian',{randomDealer:false})");
 const ring=h.document.querySelector('[data-turn-timer-seat]');
 assert.ok(ring,'current seat turn ring');
 assert.match(ring.getAttribute('aria-label'),/30 ثانية|29 ثانية/);
 const arc=h.document.querySelector('.approved-turn-arc');
 assert.match(arc.getAttribute('style'),/--tarneeb-ring-ms:/);
 assert.deepEqual(h.errors,[]);
});
test('Game02: show revealed trump at dealer, never invent an auction winner',()=>{
 const h=harness();h.eval("createGame('syrian',{randomDealer:false})");
 const s=h.state(),badge=h.document.querySelector('[data-syrian-dealer-trump]');
 assert.equal(h.document.querySelectorAll('[data-tarneeb-bidder-trump]').length,0,'Tarneeb bidder badge cannot leak into Syrian');
 assert.ok(badge,'dealer trump suit icon');
 assert.equal(badge.getAttribute('data-syrian-dealer-trump'),String(s.dealer));
 assert.ok(badge.textContent.trim().length>0);
 assert.ok(badge.getAttribute('aria-label').startsWith('طرنيب '));
});
test('Game02: most recent four-card trick is visibly right-hand panel',()=>{
 const h=harness();h.eval("createGame('syrian',{randomDealer:false})");
 h.eval("active.state.lastTrick=Cards.deck().slice(0,4).map((card,p)=>({p,card}));active.state.lastTrickWinner=1;render();");
 const panel=h.document.querySelector('.last-trick-panel');
 assert.ok(panel,'completed trick visible');
 assert.equal(panel.querySelectorAll('.last-trick-play').length,4);
 assert.match(panel.textContent,/أخذها/);
 assert.deepEqual(h.errors,[]);
});
test('HTML and offline bundle load only Game02 stylesheet',()=>{
 const html=fs.readFileSync(path.join(root,'src/index.html'),'utf8');
 const bundle=fs.readFileSync(path.join(root,'scripts/bundle.cjs'),'utf8');
 assert.match(html,/syrian41-owner-five\.css/);
 assert.match(bundle,/syrian41-owner-five\.css/);
});
