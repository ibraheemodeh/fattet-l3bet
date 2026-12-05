const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Concan rules dialog reflects the selected 51 or 71 threshold, including after reload',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="concan"]');
 h.click('[data-action="rules"]');
 assert.match(h.document.querySelector('dialog').textContent,/حد الافتتاح الأول 51 نقطة/);
 h.click('[data-action="close-dialog"]');
 h.click('[data-concan-mode="71"]');
 h.click('[data-new-concan-mode="71"]');
 h.click('[data-action="rules"]');
 assert.match(h.document.querySelector('dialog').textContent,/حد الافتتاح الأول 71 نقطة/);
 h.click('[data-action="close-dialog"]');
 const restored=harness(h.storage);
 restored.click('[data-action="resume"]');
 restored.click('[data-action="rules"]');
 assert.match(restored.document.querySelector('dialog').textContent,/حد الافتتاح الأول 71 نقطة/);
 assert.deepEqual(h.errors,[]);
 assert.deepEqual(restored.errors,[]);
});
