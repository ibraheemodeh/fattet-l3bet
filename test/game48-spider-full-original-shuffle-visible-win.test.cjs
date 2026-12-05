'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {trace,maskedView}=require('../scripts/qa/game48_spider_visible_replay.cjs');
const Spider=require('../src/engines/spider.js');

test('Game48: ONE real shuffled 104-card Spider deal is legally solved from opening stock/tableau without setup or hidden-card inspection',()=>{
 const r=trace(111);
 assert.equal(r.seed,111);
 assert.equal(r.initial.split('|').length,104,'original stock and tableau total 104 cards');
 assert.equal(new Set(r.initial.split('|')).size,104,'full initial 104-card deck must have unique IDs');
 assert.equal(r.completed,8,'all eight Spider foundations must finish');
 assert.equal(r.phase,'over');
 assert.deepEqual(r.winners,[0]);
 assert.equal(r.stock,0,'all five original stock packets consumed');
 assert.equal(r.unique,104,'final foundation retains all physical cards');
 assert.equal(r.actions.length,r.moves+r.draws);
 assert.equal(r.moves,498,'fixed random seed and face-up-only strategy regression');
 assert.equal(r.draws,5);
 assert.equal(r.checked,r.actions.length,'every legal decision checked again against a masked face-down state');
 assert.ok(r.remaining>0,'real seeded full game wins within 10 minute in-game deadline');
 assert.equal(r.actions[0].type,'move');
 console.log(JSON.stringify({game:48,seed:111,mode:'original-shuffle-full-natural-game',moves:r.moves,draws:r.draws,foundations:r.completed,remainingSeconds:r.remaining,maskedDecisions:r.checked,scope:'single seeded deal; not all seeds or Jawaker scoring'}));
});
test('Game48: 20 additional shuffled deals exercise visible-only legal play without asserting an unproven win rate',()=>{
 let legalDecisions=0;
 for(let seed=1;seed<=20;seed++){
  const r=trace(seed);
  assert.equal(new Set(r.initial.split('|')).size,104);
  assert.ok(r.checked>=r.actions.length&&r.checked<=r.actions.length+1,'one final no-legal-action check may terminate a stuck deal without adding an action');
  assert.ok(r.completed>=0&&r.completed<=8);
  assert.equal(r.unique,104);
  assert.ok(r.moves>=0&&r.draws>=0&&r.draws<=5);
  assert.ok(r.remaining>=0);
  legalDecisions+=r.checked;
 }
 assert.ok(legalDecisions>1000,'nontrivial original-deal decisions');
});

test('Game48: masked decision input excludes stock contents, physical IDs and secret undo history',()=>{
 const state=Spider.create({variant:'jawaker-timed-practice',now:1000000,rand:()=>0.42});
 state.undos.push('PRIVATE_UNDO_SNAPSHOT');
 const publiclyKnown=maskedView(state);
 assert.equal(publiclyKnown.stock.length,50,'preserve public stock-card count');
 assert.ok(publiclyKnown.stock.every(c=>Object.keys(c).join(',')==='up'&&c.up===false),
  'do not expose card ranks/suits/IDs in the stock');
 assert.ok(publiclyKnown.tableau.flat().some(c=>!c.up),'keep private tableau cards masked');
 assert.ok(publiclyKnown.tableau.flat().some(c=>c.up),'keep visible tableau ranks available');
 assert.ok(publiclyKnown.tableau.flat().every(c=>Object.keys(c).every(k=>['up','r','s'].includes(k))),
  'never reveal physical identifiers or other concealed card metadata');
 assert.deepEqual(publiclyKnown.undos,[],'do not expose serialized historical game states');
 assert.equal(JSON.stringify(publiclyKnown).includes('sp-'),false,'no hidden physical card IDs');
 assert.equal(JSON.stringify(publiclyKnown).includes('PRIVATE_UNDO_SNAPSHOT'),false);
 assert.deepEqual(Spider.legal(publiclyKnown),Spider.legal(state),
  'redacting private information must not change legal moves');
});
