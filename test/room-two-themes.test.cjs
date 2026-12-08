'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');
const catalog=require('../src/catalog.js');
function stripLiveTurnClock(active){
 const copy=structuredClone(active);
 if(copy)delete copy.turnClock;
 return copy;
}

test('Theme 1 and Theme 2 are accessible during the game, switch without resetting the match and persist',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(h.document.body.dataset.roomTheme,'1','old iron theme is the default');
 const before=JSON.stringify(h.eval('active.state'));
 const open=h.document.querySelector('[data-action="room-themes"]');
 assert.ok(open,'theme chooser must be available in match controls');
 assert.match(open.getAttribute('aria-label'),/ثيم 1/);
 h.click('[data-action="room-themes"]');
 assert.equal(h.document.querySelector('#dialog').open,true);
 assert.equal(h.document.querySelectorAll('button[data-room-theme]').length,2);
 assert.equal(h.document.querySelector('button[data-room-theme="1"]').getAttribute('aria-pressed'),'true');
 h.click('button[data-room-theme="2"]');
 assert.equal(h.document.body.dataset.roomTheme,'2');
 assert.equal(h.document.querySelector('#dialog').open,false);
 assert.equal(JSON.stringify(h.eval('active.state')),before,'theme switch must not restart the deal');
 assert.equal(JSON.parse(h.storage.get('fattet-l3bet-v1')).profile.roomTheme,'2');
 assert.match(h.document.querySelector('[data-action="room-themes"]').getAttribute('aria-label'),/ثيم 2/);
 h.click('[data-action="room-themes"]');
 h.click('button[data-room-theme="1"]');
 assert.equal(h.document.body.dataset.roomTheme,'1');
 assert.equal(JSON.stringify(h.eval('active.state')),before);
 assert.deepEqual(h.errors,[]);
});

test('Theme choice survives new game, reload and old/invalid local backups',()=>{
 const h=harness();
 h.eval("createGame('tarneeb',{randomDealer:false})");
 h.click('[data-action="room-themes"]');
 h.click('button[data-room-theme="2"]');
 const persisted=harness(h.storage);
 assert.equal(persisted.document.body.dataset.roomTheme,'2','room theme restored on app boot');
 persisted.eval("createGame('trix-complex-partner',{randomDealer:false})");
 assert.equal(persisted.document.body.dataset.roomTheme,'2','new game retains chosen skin');
 const old=JSON.parse(h.storage.get('fattet-l3bet-v1'));
 delete old.profile.roomTheme;
 const legacy=new Map([['fattet-l3bet-v1',JSON.stringify(old)]]);
 assert.equal(harness(legacy).document.body.dataset.roomTheme,'1','legacy backup uses classic');
 old.profile.roomTheme='invalid';
 legacy.set('fattet-l3bet-v1',JSON.stringify(old));
 assert.equal(harness(legacy).document.body.dataset.roomTheme,'1','untrusted backup is sanitized');
 assert.deepEqual(h.errors,[]);
});

test('Every table can switch themes without replacing its saved game state',()=>{
 const h=harness();
 h.eval('Date=class extends Date {static now(){return 1000000;}}');
 for(const {id} of catalog){
  h.eval(`createGame(${JSON.stringify(id)})`);
  const before=JSON.parse(h.storage.get('fattet-l3bet-v1')).active;
  const next=h.document.body.dataset.roomTheme==='1'?'2':'1';
  h.click('[data-action="room-themes"]');
  h.click(`button[data-room-theme="${next}"]`);
  const stored=JSON.parse(h.storage.get('fattet-l3bet-v1'));
  assert.equal(h.document.body.dataset.roomTheme,next,id);
  assert.equal(stored.profile.roomTheme,next,id);
  assert.deepEqual(stripLiveTurnClock(stored.active),stripLiveTurnClock(before),id);
  if(before.turnClock||stored.active.turnClock){
   assert.ok(before.turnClock&&stored.active.turnClock,id+' lost active clock');
   assert.equal(stored.active.turnClock.signature,before.turnClock.signature,id+' switched turn/seat');
   assert.ok(stored.active.turnClock.remainingMs<=before.turnClock.remainingMs+200,id+' reset clock after theme switch');
  }
 }
 assert.deepEqual(h.errors,[]);
});

test('Trick badges use individual, partnership and exact-bid scoring',()=>{
 const h=harness();
 const reached=selector=>[...h.document.querySelectorAll(selector)].map(e=>e.dataset.met);
 h.eval("createGame('400');active.state.bids=[5,3,4,2];active.state.tricks=[2,3,3,5];render()");
 assert.deepEqual(reached('.felt-table .player [data-seat-counter]'),['false','true','false','true']);
 h.eval("createGame('egyptian');active.state.bidder=2;active.state.bid=7;active.state.taken=[2,1,5,0];render()");
 assert.deepEqual(reached('.seat-chip .table-progress'),['true','false','true','false']);
 h.eval("createGame('estimation');active.state.bids=[2,2,4,5];active.state.taken=[2,3,3,5];active.state.phase='roundEnd';render()");
 assert.deepEqual(reached('.seat-chip .table-progress'),['true','false','false','true']);
 assert.deepEqual(h.errors,[]);
});

test('Corner scoreboard shows team or personal totals and keeps round progress by the seat',()=>{
 const h=harness();
 const scores=selector=>[...h.document.querySelectorAll(selector)].map(e=>Number(e.textContent));
 h.eval("createGame('trix-complex-partner');active.state.scores=[12,-8,30,5];active.state.delta=[-5,0,100,-10];render()");
 const board=h.document.querySelector('[data-approved-six-scoreboard][data-trix-kingdom-results]');
 assert.ok(board,'approved Trix scoreboard must be on the felt at top-left');
 assert.equal(board.getAttribute('data-score-style'),'cards-2x2');
 assert.equal(board.querySelectorAll('[data-kingdom-number]').length,4,'four visible owner kingdoms required');
 assert.deepEqual(Array.from(h.eval('[active.state.scores[0]+active.state.scores[2],active.state.scores[1]+active.state.scores[3]]')),[42,-3]);
 assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard.scoreboard-compat').length,1,'legacy scoreboard remains hidden');
 assert.deepEqual(scores('.felt-table [data-seat-counter] strong'),[-5,0,100,-10]);
 h.eval("createGame('400');active.state.scores=[7,3,4,-2];render()");
 assert.deepEqual(scores('[data-approved-six-scoreboard] [data-400-team-total]'),[11,1],
   '400 winner and tied-team decisions use team aggregates, not four detached numbers');
 const bySeat=Object.fromEntries([...h.document.querySelectorAll('[data-approved-six-scoreboard] [data-400-player-score]')]
   .map(e=>[Number(e.getAttribute('data-400-player-score')),Number(e.textContent)]));
 assert.deepEqual([0,1,2,3].map(p=>bySeat[p]),[7,3,4,-2]);
 assert.equal(h.document.querySelectorAll('.felt-table [data-seat-counter]').length,4);
 h.eval("createGame('leekha');active.state.scores=[9,2,7,4];render()");
 assert.deepEqual(scores('.scoreboard .score-team > b'),[16,6]);
 assert.deepEqual(scores('.scoreboard .individual-scores b'),[9,7,2,4]);
 h.eval("createGame('kout6');active.state.taken=[2,1,2,0,3,0];active.state.bidder=4;active.state.bid=7;render()");
 assert.equal(h.document.querySelector('.seat-chip [data-seat-counter="4"] strong').textContent,'7 / 7');
 assert.deepEqual(h.errors,[]);
});

test('Settings expose exactly two visual themes independently of the existing felt-color setting',()=>{
 const h=harness();
 h.click('[data-page="settings"]');
 const form=h.document.querySelector('#settings-form');
 const themes=form.querySelector('[name="roomTheme"]');
 const oldColors=form.querySelector('[name="theme"]');
 assert.ok(themes&&oldColors);
 assert.deepEqual([...themes.querySelectorAll('option')].map(x=>x.value),['1','2']);
 assert.deepEqual([...oldColors.querySelectorAll('option')].map(x=>x.value),['emerald','midnight','royal']);
 assert.ok(!h.document.querySelector('[data-action="room-themes"]'),
   'in-game shortcut is limited to game toolbar');
 assert.deepEqual(h.errors,[]);
});

test('Classic iron and modern gold differ by paint, preserving desktop seats and phone card targets',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 const a=css.indexOf('/* Two selectable visual themes.');
 const b=css.indexOf('/* Classic iron theme:',a);
 assert.ok(a>0&&b>a);
 const selectors=css.slice(b);
 assert.match(selectors,/data-room-theme="1"/);
 assert.match(selectors,/\.mobile-premium-table \.felt-table/);
 assert.match(selectors,/\.mobile-premium-table \.mobile-fan-card/);
 assert.match(selectors,/repeating-linear-gradient/);
 assert.match(css,/room-theme-swatch-2/);
 assert.match(css,/room-theme-option\.is-selected/);
 // Ensure CSS rules applied to game-room elements cannot shift any desktop
 // coordinates or disable buttons: only paint properties in classic overrides.
 const open=selectors.slice(0,selectors.indexOf('@media(max-width:650px)'));
 const declarations=[...open.matchAll(/(?:^|[;{\n])\s*([a-z-]+)\s*:/g)].map(m=>m[1]);
 const forbidden=/^(?:width|height|min-width|min-height|max-width|max-height|left|right|top|bottom|inset|padding(?:-.+)?|margin(?:-.+)?|position|display|grid(?:-.+)?|flex(?:-.+)?|gap|transform|translate|rotate|scale|overflow(?:-.+)?|z-index|pointer-events)$/;
 assert.deepEqual(declarations.filter(name=>forbidden.test(name)),[]);
});
