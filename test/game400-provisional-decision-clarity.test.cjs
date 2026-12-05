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
 h.eval("active.state.scores=[43,42,5,6];active.state.phase='over';active.state.tieBreakAfter=1;active.state.draw=true;active.state.winners=[0,1,2,3];after()");
 const title=h.document.querySelector('.result-panel h2')?.textContent||'';
 const note=h.document.querySelector('.result-panel .game400-pending-rule')?.textContent||'';
 assert.match(title,/حسم الفوز قيد التحقق/);
 assert.doesNotMatch(title,/تعادل/);
 assert.match(note,/بقي مجموع الفريقين متساويًا حتى بعد الفتّتين الفاصلتين/);
 assert.match(note,/حكم استمرار التعادل قيد الاعتماد/);
 assert.equal(h.eval("data.records.at(-1).provisional"),true);
 assert.equal(h.eval("data.records.at(-1).draw"),true);
 assert.deepEqual(h.errors,[]);
 // History is retained, but its unresolved outcome is not mislabelled as certified.
 h.click('[data-page="records"]');
 assert.match(h.document.querySelector('.record .result')?.textContent||'',/حسم قيد التحقق/);
 assert.match(h.document.querySelector('.game400-pending-record-note')?.textContent||'',/تساوى مجموع الفريقين حتى بعد الفتّتين/);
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

test('400: initial equal totals show first extra hand and do not record early result',()=>{
 const h=start();
 h.eval("active.state.scores=[43,42,5,6];active.state.phase='roundEnd';active.state.tieBreakAfter=1;active.state.history=[{round:1,bids:[4,4,4,4],tricks:[4,4,3,2],delta:[4,4,-4,-4],scores:[43,42,5,6]}];after()");
 assert.match(h.document.querySelector('.result-panel h2')?.textContent||'',/فتّة فاصلة أولى/);
 assert.match(h.document.querySelector('.game400-decision-note')?.textContent||'',/الفتّة الفاصلة الأولى/);
 assert.equal(h.eval("data.records.length"),0,'must not save a match before the extra hand');
 assert.ok(h.document.querySelector('[data-action="next-round"]'),'a continue button is required');
 h.click('[data-action="next-round"]');
 assert.equal(h.state()?.phase,'bid','one extra deal must start');
 assert.equal(h.state()?.tieBreakAfter,1);
 assert.equal(h.eval("data.records.length"),0);
 assert.deepEqual(h.errors,[]);
});

test('400: extra-hand result displays true team totals even if eligibility shifts',()=>{
 const h=start();
 h.eval("active.state.scores=[38,42,4,8];active.state.phase='over';active.state.tieBreakAfter=1;active.state.draw=false;active.state.winners=[1,3];after()");
 const note=h.document.querySelector('.game400-decision-note')?.textContent||'';
 assert.match(note,/فريقك\s*42/);
 assert.match(note,/الفريق الآخر\s*50/);
 assert.equal(h.document.querySelector('.game400-pending-rule'),null);
 assert.deepEqual(h.errors,[]);
});


test('400: provisional tie is counted as pending, never as a verified draw, win or loss',()=>{
 const h=start();
 h.eval("active.state.scores=[43,42,5,6];active.state.phase='over';active.state.tieBreakAfter=1;active.state.draw=true;active.state.winners=[0,1,2,3];after()");
 // A genuine previously completed Syrian draw remains a confirmed draw;
 // the Game03 provisional outcome must not corrupt its count or its filter.
 h.eval("data.records.push({id:'syrian',key:'verified-draw',at:'2026-12-05T10:00:00.000Z',won:false,draw:true,summary:'verified'});save()");
 h.click('[data-page="records"]');
 const summary=id=>h.document.querySelector('[data-record-summary="'+id+'"] dd')?.textContent;
 assert.equal(summary('all'),h.eval('displayNumber.format(2)'));
 assert.equal(summary('pending'),h.eval('displayNumber.format(1)'));
 assert.equal(summary('draw'),h.eval('displayNumber.format(1)'));
 assert.equal(summary('win'),h.eval('displayNumber.format(0)'));
 assert.equal(summary('loss'),h.eval('displayNumber.format(0)'));
 assert.match(h.document.querySelector('[data-record-filter="pending"]')?.textContent||'',/حسم قيد التحقق/);
 h.click('[data-record-filter="pending"]');
 assert.equal(h.document.querySelectorAll('.records-list .record').length,1);
 assert.match(h.document.querySelector('.records-list .record')?.textContent||'',/حسم قيد التحقق/);
 h.click('[data-record-filter="draw"]');
 assert.equal(h.document.querySelectorAll('.records-list .record').length,1);
 assert.match(h.document.querySelector('.records-list .record')?.textContent||'',/تعادل/);
 assert.doesNotMatch(h.document.querySelector('.records-list .record')?.textContent||'',/حسم قيد التحقق/);
 h.click('[data-record-filter="all"]');
 assert.equal(h.document.querySelectorAll('.records-list .record').length,2);
 assert.deepEqual(h.errors,[]);
});


test('400: a first extra-hand tie shows the SECOND tiebreak button and no terminal record',()=>{
 const h=start();
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 h.eval("active.state.scores=[39,39,10,10];active.state.bids=[4,4,4,4];active.state.tricks=[4,4,3,2];Individual.scoreRound(active.state);render()");
 assert.equal(h.state().phase,'roundEnd');
 h.eval("Individual.next(active.state,()=>0.63);active.state.bids=[4,4,4,4];active.state.tricks=[4,4,3,2];Individual.scoreRound(active.state);render()");
 assert.equal(h.state().phase,'roundEnd');
 assert.equal(h.state().history.length,2);
 assert.match(h.document.querySelector('.result-panel h2')?.textContent||'',/فتّة فاصلة ثانية/);
 assert.match(h.document.querySelector('.game400-decision-note')?.textContent||'',/استمر تعادل/);
 assert.equal(h.eval('data.records.length'),0,'the second extra game must precede any result recording');
 assert.ok(h.document.querySelector('[data-action="next-round"]'));
 assert.deepEqual(h.errors,[]);
});
