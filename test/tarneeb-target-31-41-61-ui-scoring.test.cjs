'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');
const {harness}=require('./harness.cjs');

for(const target of [31,41,61]){
 test('Tarneeb configurable official '+target+'-point target is enforced at final score',()=>{
  const s=Tarneeb.create({target});
  assert.equal(s.target,target);
  s.scores=[target-1,0];
  s.phase='play';s.bidder=0;s.bid=7;s.tricks=[7,6];s.trump='H';
  Tarneeb.scoreRound(s);
  assert.equal(s.phase,'over');
  assert.equal(s.scores[0],target+6);
  assert.deepEqual(s.winners,[0,2]);
  assert.deepEqual(s.history.at(-1).delta,[7,0]);
 });
}

test('Tarneeb UI: choose 31 / 41 / 61, cancel confirmation and persist across reload and restart',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="tarneeb"]');
 assert.equal(h.state().target,31);
 const control=n=>'[data-tarneeb-target="'+n+'"]';
 assert.equal(h.document.querySelector(control(31)).disabled,true);
 const previous=h.state();
 h.click(control(41));
 assert.equal(h.document.querySelector('dialog').open,true);
 assert.match(h.document.querySelector('dialog').textContent,/41/);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),previous,'cancel must preserve the ongoing game');
 h.click(control(41));
 h.click('[data-new-tarneeb-target="41"]');
 assert.equal(h.state().target,41);
 assert.equal(h.document.querySelector(control(41)).disabled,true);
 h.click('[data-action="rules"]');
 assert.match(h.document.querySelector('dialog').textContent,/41 نقطة/);
 h.click('[data-action="close-dialog"]');
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 assert.equal(restored.state().target,41);
 restored.click(control(61));
 restored.click('[data-new-tarneeb-target="61"]');
 assert.equal(restored.state().target,61);
 restored.click('[data-action="restart"]');
 restored.click('[data-new-game="tarneeb"]');
 assert.equal(restored.state().target,61);
 restored.click(control(31));
 restored.click('[data-new-tarneeb-target="31"]');
 assert.equal(restored.state().target,31);
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restored.errors,[]);
});

test('Tarneeb new-game options reject unsupported target without corrupting the UI',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="tarneeb"]');
 h.eval("createGame('tarneeb',{target:99})");
 assert.equal(h.state().target,31);
 assert.equal(h.document.querySelector('[data-tarneeb-target="31"]').disabled,true);
 assert.deepEqual(h.errors,[]);
});
