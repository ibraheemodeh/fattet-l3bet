'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const catalog=require('../src/catalog.js');
const {harness}=require('./harness.cjs');
const ids=catalog.map(x=>x.id);
test('owner approval lock: same actual Trix-style scoreboard appears once for all fifty games',()=>{
 assert.equal(ids.length,50);
 const h=harness();
 for(const game of ids){
  h.eval('createGame('+JSON.stringify(game)+')');
  const panels=h.document.querySelectorAll('[data-approved-six-scoreboard]');
  assert.equal(panels.length,1,game+' must have one approved result panel');
  assert.equal(panels[0].getAttribute('data-score-style'),'cards-2x2',game);
  assert.equal(h.document.querySelectorAll('.game-toolbar>.scoreboard.scoreboard-compat').length,1,game);
  if(game.startsWith('trix')||['complex-cc','cc-partner','kasra','kasra-partner'].includes(game)){
   assert.equal(panels[0].querySelectorAll('[data-kingdom-number]').length,4,game);
  }else assert.equal(panels[0].querySelectorAll('[data-kingdom-number]').length,0,game+' must not invent kingdoms');
 }
 assert.deepEqual(h.errors,[]);
});
test('owner approval lock: 30 seconds in all real active phases, no 20s carry-over',()=>{
 const h=harness();
 for(const game of ids){
  h.eval('createGame('+JSON.stringify(game)+')');
  const applies=h.eval('approvedClockApplies()');
  assert.equal(applies,true,game+' missing global countdown');
  assert.equal(h.eval('active.turnClock.durationMs'),30000,game);
  assert.ok(h.eval('approvedClockRemaining()')<=30000,game);
  assert.ok(h.eval('approvedClockRemaining()')>29000,game);
  if(['chess','solitaire','spider','mines','basra','snakes'].includes(h.state().kind))
   assert.ok(h.document.querySelector('[data-turn-seconds-seat="0"]'),game+' missing solo clock');
  else
   assert.equal(h.document.querySelectorAll('[data-turn-timer-seat]').length,1,game);
 }
 assert.deepEqual(h.errors,[]);
});
test('latest owner revision4: last trick top right, genuine cards only, score top left',()=>{
 const css=fs.readFileSync(require('node:path').join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/OWNER REVISION 4/);
 const current=css.slice(css.lastIndexOf('OWNER REVISION 4'));
 assert.match(current,/\.has-approved-score>\.last-trick-panel/);
 assert.match(current,/right:clamp\(10px,2\.4vw,28px\)!important/);
 assert.match(current,/left:auto!important/);
 assert.match(current,/\.expanded-game>\.last-trick-panel\s*\{[^}]*margin:0 0 12px auto/);
 assert.match(css,/\.approved-six-score-panel\.owner-score-style/);
 const h=harness();
 h.eval("createGame('trix-complex');active.state.lastTrick=[{p:0,card:{id:'S2',s:'S',r:2}},{p:1,card:{id:'S3',s:'S',r:3}},{p:2,card:{id:'S4',s:'S',r:4}},{p:3,card:{id:'S5',s:'S',r:5}}];render()");
 const panel=h.document.querySelector('[data-last-trick-panel]');
 assert.ok(panel);
 assert.deepEqual([...panel.querySelectorAll('[data-last-trick-card]')].map(x=>x.getAttribute('data-last-trick-card')),['S2','S3','S4','S5']);
 assert.equal(h.document.querySelector('[data-approved-six-scoreboard] [data-kingdom-number]').getAttribute('data-kingdom-number'),'1');
 assert.deepEqual(h.errors,[]);
});
