'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const finish=(scores,variant='400')=>{
 const s=E.create({variant,dealer:3,rand:rng(3199)});
 s.scores=[...scores];s.bids=[4,4,4,4];s.tricks=[4,4,3,2];
 E.scoreRound(s);return s;
};

test('400: second tied extra hand produces a final confirmed draw',()=>{
 const s=finish([39,39,10,10]);
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.tieBreakAfter,1);
 assert.equal(E.decideWinner(s).tiePending,true);
 assert.notEqual(E.decideWinner(s).pendingOwnerRuling,true);
 E.next(s,rng(4119));
 assert.equal(s.history.length,1);
 assert.equal(E.decideWinner(s).tiePending,true);
 s.bids=[4,4,4,4];s.tricks=[4,4,3,2];
 E.scoreRound(s);
 assert.equal(s.phase,'roundEnd','the first extra-hand tie now requires another scored hand');
 assert.equal(s.history.length,2);
 assert.equal(s.draw,undefined);
 assert.equal(E.decideWinner(s).tiePending,true);
 E.next(s,rng(4120));
 s.bids=[4,4,4,4];s.tricks=[4,4,3,2];
 E.scoreRound(s);
 assert.equal(s.phase,'over');
 assert.equal(s.history.length,3);
 assert.equal(s.draw,true,'the second extra-hand tie must end the game as an approved draw');
 assert.deepEqual(s.winners,[0,1,2,3]);
 const ruling=E.decideWinner(s);
 assert.equal(ruling.pendingOwnerRuling,undefined,'approved final draw is not provisional');
 assert.equal(ruling.end,true);
 assert.equal(ruling.tiePending,false,'no unapproved third hand can be offered');
 assert.equal(E.decideWinner(JSON.parse(JSON.stringify(s))).pendingOwnerRuling,undefined);
 assert.equal(E.validSaved(s),false,'synthetic scoring fixture is not a physically played save');
});

test('400: an additional hand with a real winner is never marked pending',()=>{
 for(const [tricks,winners] of [
  [[4,4,3,2],[0,2]],
  [[4,4,2,3],[1,3]]
 ]){
  const s=finish([39,39,10,10]);
  E.next(s,rng(144));
  s.bids=[4,4,3,3];s.tricks=tricks;
  E.scoreRound(s);
  assert.equal(s.phase,'over');assert.equal(s.draw,false);
  assert.deepEqual(s.winners,winners);
  assert.notEqual(E.decideWinner(s).pendingOwnerRuling,true);
 }
});

test('400 higher team total and Syrian 41 simultaneous winner are not provisional',()=>{
 const fourHundred=finish([39,38,9,12]);
 assert.equal(fourHundred.phase,'over');
 assert.deepEqual(fourHundred.winners,[1,3]);
 assert.notEqual(E.decideWinner(fourHundred).pendingOwnerRuling,true);
 const syrian=finish([39,38,9,12],'syrian');
 assert.equal(syrian.phase,'over');assert.equal(syrian.draw,true);
 assert.notEqual(E.decideWinner(syrian).pendingOwnerRuling,true);
});

test('400: confirmed terminal history records a verified draw, not a pending ruling',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="400"]');
 h.eval("active.state.scores=[43,42,5,6];active.state.phase='over';active.state.tieBreakAfter=1;active.state.draw=true;active.state.winners=[0,1,2,3];after()");
 const r=h.eval("data.records.at(-1)");
 assert.equal(r.provisional,undefined);
 assert.equal(r.rulingStatus,undefined);
 assert.equal(r.draw,true,'confirmed draw uses ordinary persisted result');
 h.click('[data-page="records"]');
 assert.match(h.document.querySelector('.records-list .record')?.textContent||'',/تعادل/);
 assert.deepEqual(h.errors,[]);
});

test('400: normal result records never receive pending ruling status',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="400"]');
 h.eval("active.state.scores=[43,20,8,-1];active.state.phase='over';active.state.draw=false;active.state.winners=[0,2];after()");
 const r=h.eval("data.records.at(-1)");
 assert.equal(r.provisional,undefined);
 assert.equal(r.rulingStatus,undefined);
 assert.equal(r.won,true);
 assert.deepEqual(h.errors,[]);
});
