const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Concan UI offers 51 or 71; cancel keeps game untouched',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 assert.equal(h.state().threshold,51);
 assert.ok(h.document.querySelector('[data-concan-mode="51"]'));
 assert.ok(h.document.querySelector('[data-concan-mode="71"]'));
 assert.equal(h.document.querySelector('[data-concan-mode="51"]').disabled,true);
 const before=h.state();
 h.click('[data-concan-mode="71"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 assert.deepEqual(h.state(),before);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),before);
});

test('Concan 71 selection starts new game only after confirmation and persists reload',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.click('[data-concan-mode="71"]');
 h.click('[data-new-concan-mode="71"]');
 const s=h.state();
 assert.equal(s.kind,'rummy');
 assert.equal(s.variant,'concan');
 assert.equal(s.threshold,71);
 assert.equal(s.openingThreshold,71);
 assert.equal(h.document.querySelector('[data-concan-mode="71"]').disabled,true);
 assert.equal(h.document.querySelector('[data-concan-mode="51"]').disabled,false);
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 assert.deepEqual(restored.state(),s);
 assert.equal(restored.document.querySelector('[data-concan-mode="71"]').disabled,true);
});

test('Concan restart preserves 71 variant and switching back to 51 works',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.click('[data-concan-mode="71"]');
 h.click('[data-new-concan-mode="71"]');
 h.click('[data-action="restart"]');
 h.click('[data-new-game="concan"]');
 assert.equal(h.state().threshold,71);
 h.click('[data-concan-mode="51"]');
 h.click('[data-new-concan-mode="51"]');
 assert.equal(h.state().threshold,51);
 assert.deepEqual(h.errors,[]);
});

test('Concan 71 survives UI next-round control from rounds two to five',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.click('[data-concan-mode="71"]');
 h.click('[data-new-concan-mode="71"]');
 for(let round=2;round<=5;round++){
   h.eval("active.state.phase='roundEnd';save();render()");
   h.click('[data-action="next-round"]');
   assert.equal(h.state().round,round);
   assert.equal(h.state().threshold,71);
   assert.equal(h.document.querySelector('[data-concan-mode="71"]').disabled,true);
 }
 const saved=harness(h.storage);
 saved.click('[data-action="resume"]');
 assert.equal(saved.state().round,5);
 assert.equal(saved.state().openingThreshold,71);
 assert.deepEqual(saved.errors,[]);
});
