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
 // Exact equal totals: A = 43+5 = 48, B = 42+6 = 48.
 h.eval("active.state.scores=[43,42,5,6];active.state.phase='over';active.state.draw=true;active.state.winners=[0,1,2,3];after()");
 const title=h.document.querySelector('.result-panel h2')?.textContent||'';
 const note=h.document.querySelector('.result-panel .game400-pending-rule')?.textContent||'';
 assert.match(title,/حسم الفوز قيد التحقق/);
 assert.doesNotMatch(title,/تعادل/);
 assert.match(note,/تساوى مجموع نقاط الفريقين/);
 assert.match(note,/حكم هذا التساوي ما زال قيد الاعتماد/);
 assert.equal(h.eval("data.records.at(-1).provisional"),true);
 assert.equal(h.eval("data.records.at(-1).draw"),true);
 assert.deepEqual(h.errors,[]);
 // History is retained, but its unresolved outcome is not mislabelled as certified.
 h.click('[data-page="records"]');
 assert.match(h.document.querySelector('.record .result')?.textContent||'',/حسم قيد التحقق/);
 assert.match(h.document.querySelector('.game400-pending-record-note')?.textContent||'',/تساوى مجموع الفريقين/);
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

test('400: both teams qualify, greater total wins without a provisional result in game and history',()=>{
 for(const [basis,winner,expected] of [
   [[39,38,9,12],[1,3],[43,42,5,8]], // A=48, B=50
   [[39,38,12,9],[0,2],[43,42,8,5]], // A=51, B=47
 ]){
  const h=start();
  const source="active.state.scores="+JSON.stringify(basis)+";active.state.bids=[4,4,4,4];active.state.tricks=[4,4,3,2];Individual.scoreRound(active.state);after()";
  h.eval(source);
  const round=h.state();
  assert.deepEqual(round.scores,expected);
  assert.deepEqual(round.winners,winner);
  assert.equal(round.draw,false);
  const msg=h.document.querySelector('.game400-decision-note')?.textContent||'';
  assert.match(msg,/تأهل الفريقان معًا/);
  assert.match(msg,/مجموع النقاط/);
  assert.equal(h.document.querySelector('.game400-pending-rule'),null);
  assert.equal(h.eval("Object.hasOwn(data.records.at(-1),'provisional')"),false);
  assert.equal(h.eval("data.records.at(-1).won"),winner.includes(0));
  h.click('[data-page="records"]');
  assert.equal(h.document.querySelector('.game400-pending-record-note'),null);
  assert.match(h.document.querySelector('.record .result')?.textContent||'',winner.includes(0)?/فوز/:/خسارة/);
  assert.deepEqual(h.errors,[]);
 }
});
