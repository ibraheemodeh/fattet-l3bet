'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');
const catalog=require('../src/catalog.js');
const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');

test('owner revision4: the same genuine Trix-style score is at TOP LEFT for all 50 games',()=>{
 assert.equal(catalog.length,50);
 const tail=css.slice(css.lastIndexOf('OWNER REVISION 4'));
 assert.match(tail,/\.has-approved-score>\.approved-six-score-panel/);
 assert.match(tail,/left:clamp\(10px,2\.4vw,28px\)!important/);
 const h=harness();
 for(const g of catalog){
  h.eval('createGame('+JSON.stringify(g.id)+')');
  const boards=h.document.querySelectorAll('[data-approved-six-scoreboard]');
  assert.equal(boards.length,1,'missing/duplicate scoreboard in '+g.id);
  assert.equal(boards[0].getAttribute('data-score-style'),'cards-2x2',g.id);
  if(g.engine==='trix'){
   assert.equal(boards[0].querySelectorAll('[data-kingdom-number]').length,4,g.id);
  }else{
   assert.equal(boards[0].querySelectorAll('[data-kingdom-number]').length,0,
    g.id+' must not display invented kingdoms');
  }
 }
 assert.deepEqual(h.errors,[]);
});

test('owner revision4: genuine trick-taking card games show TOP RIGHT last-trick slot',()=>{
 const h=harness();
 for(const game of ['tarneeb','syrian','400','trix-complex','trix-complex-partner',
  'trix-partner','trix','baloot','leekha','bent','kout4','estimation','batak']){
  h.eval('createGame('+JSON.stringify(game)+')');
  assert.equal(h.document.querySelectorAll('[data-last-trick-empty]').length,1,
    game+' must have a truthful empty slot until the first completed trick');
  assert.equal(h.document.querySelectorAll('[data-last-trick-card]').length,0,
    game+' must never fabricate already played cards');
 }
 for(const game of ['hand','hand-partner','oono','oldmaid','basra','ronda','concan','chess']){
  h.eval('createGame('+JSON.stringify(game)+')');
  assert.equal(h.document.querySelectorAll('[data-last-trick-empty],[data-last-trick-panel]').length,0,
    game+' has no completed four-card trick; do not fabricate one');
 }
 assert.deepEqual(h.errors,[]);
});

test('completed last trick continues to render real player cards and winner, not private hands',()=>{
 const h=harness();
 h.eval("createGame('trix-complex')");
 h.eval("active.state.lastTrick=[{p:0,card:{id:'S2',s:'S',r:2}},{p:1,card:{id:'S3',s:'S',r:3}},{p:2,card:{id:'S4',s:'S',r:4}},{p:3,card:{id:'S5',s:'S',r:5}}];active.state.lastTrickWinner=2;render()");
 assert.equal(h.document.querySelectorAll('[data-last-trick-empty]').length,0);
 const panel=h.document.querySelector('[data-last-trick-panel]');
 assert.ok(panel);
 assert.deepEqual([...panel.querySelectorAll('[data-last-trick-card]')].map(x=>x.getAttribute('data-last-trick-card')),['S2','S3','S4','S5']);
 assert.equal(panel.querySelectorAll('[data-last-trick-player]').length,4);
 assert.match(panel.textContent,/آخر لمّة/);
 assert.equal(h.document.querySelectorAll('[data-approved-six-scoreboard]').length,1);
 assert.deepEqual(h.errors,[]);
});

test('owner revision4 layout is confined to positions and keeps approved 30-second turn clock',()=>{
 const tail=css.slice(css.lastIndexOf('OWNER REVISION 4'));
 assert.match(tail,/\.has-approved-score>\.last-trick-panel/);
 assert.match(tail,/right:clamp\(10px,2\.4vw,28px\)!important/);
 assert.match(tail,/left:auto!important/);
 assert.match(tail,/@media\(max-width:650px\)/);
 assert.match(css,/\.approved-six-score-panel\.owner-score-style/);
 const h=harness();
 for(const game of ['tarneeb','400','trix-complex']){
  h.eval('createGame('+JSON.stringify(game)+')');
  assert.equal(h.eval('active.turnClock.durationMs'),30000,
   game+' current owner-approved timer must not be changed');
 }
 assert.deepEqual(h.errors,[]);
});
