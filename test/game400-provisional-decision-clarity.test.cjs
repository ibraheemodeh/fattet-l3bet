'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

function start(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="400"]');
 assert.equal(h.state()?.variant,'400');
 return h;
}
test('400: dual-qualified teams are explicitly unresolved, not falsely announced as a verified Jawaker draw',()=>{
 const h=start();
 // Team 0 seats 0+2 = 43+5; team 1 seats 1+3 = 42+8.
 h.eval("active.state.scores=[43,42,5,8];active.state.phase='over';active.state.draw=true;active.state.winners=[0,1,2,3];after()");
 const title=h.document.querySelector('.result-panel h2')?.textContent||'';
 const note=h.document.querySelector('.result-panel .game400-pending-rule')?.textContent||'';
 assert.match(title,/حسم الفوز قيد التحقق/);
 assert.doesNotMatch(title,/تعادل/);
 assert.match(note,/الفريقان حققا شرط الفوز/);
 assert.match(note,/لم تُثبت قاعدة الفصل في جواكر/);
 assert.equal(h.eval("data.records.at(-1).provisional"),true);
 assert.equal(h.eval("data.records.at(-1).draw"),true);
 assert.deepEqual(h.errors,[]);
 // History is retained, but its unresolved outcome is not mislabelled as certified.
 h.click('[data-page="records"]');
 assert.match(h.document.querySelector('.record .result')?.textContent||'',/حسم قيد التحقق/);
 assert.match(h.document.querySelector('.game400-pending-record-note')?.textContent||'',/مصنّفة مؤقتًا/);
 assert.deepEqual(h.errors,[]);
});
test('400: a single qualified team still gets normal win/loss and no provisional warning',()=>{
 const h=start();
 h.eval("active.state.scores=[43,17,8,-20];active.state.phase='over';active.state.draw=false;active.state.winners=[0,2];after()");
 assert.match(h.document.querySelector('.result-panel h2')?.textContent||'',/مبروك/);
 assert.equal(h.document.querySelector('.game400-pending-rule'),null);
 assert.equal(h.eval("Object.hasOwn(data.records.at(-1),'provisional')"),false);
 h.click('[data-page="records"]');
 assert.equal(h.document.querySelector('.game400-pending-record-note'),null);
 assert.match(h.document.querySelector('.record .result')?.textContent||'',/فوز/);
 assert.deepEqual(h.errors,[]);
});
