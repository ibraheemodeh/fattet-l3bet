'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {harness}=require('./harness.cjs');

const badges=h=>[...h.document.querySelectorAll('.felt-table .syrian-seat>.syrian-trick-badge')];
const pill=(h,p)=>h.document.querySelector('.felt-table .syrian-seat-'+p+' > [data-syrian-tricks="'+p+'"]');

test('Game02: four per-seat pills begin at 0 / —; no false green before bidding',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 assert.equal(badges(h).length,4);
 assert.equal(h.document.querySelectorAll('.felt-table .syrian-seat').length,4,'four independent seat clusters');
 assert.equal(h.document.querySelectorAll('.felt-table .player .syrian-trick-badge').length,0,'pill must not be embedded in player name card');
 for(let p=0;p<4;p++){
  const el=pill(h,p);
  assert.ok(el,'missing pill for seat '+p);
  assert.match(el.textContent,/أكلات \/ طلب/);
  assert.match(el.textContent,/0 \/ —/);
  assert.equal(el.getAttribute('data-met'),'false');
  assert.ok(!el.classList.contains('is-met'));
  assert.match(el.getAttribute('aria-label'),/لم يحدد بعد/);
 }
 assert.deepEqual(h.errors,[]);
});

test('Game02: reaching bid or exceeding it turns the complete seat pill green',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 h.eval("active.state.bids=[5,3,2,4];active.state.tricks=[4,3,5,0];render()");
 assert.deepEqual(badges(h).map(x=>x.getAttribute('data-met')),['false','true','true','false']);
 assert.match(pill(h,0).textContent,/4 \/ 5/);
 assert.match(pill(h,1).textContent,/3 \/ 3/);
 assert.match(pill(h,2).textContent,/5 \/ 2/);
 assert.equal(pill(h,1).classList.contains('is-met'),true);
 assert.equal(pill(h,2).classList.contains('is-met'),true);
 h.eval("active.state.tricks[0]=5;render()");
 assert.equal(pill(h,0).classList.contains('is-met'),true);
 assert.equal(pill(h,0).getAttribute('data-met'),'true');
 assert.match(pill(h,0).textContent,/5 \/ 5/);
 assert.deepEqual(h.errors,[]);
});

test('Game02: trick taken by actual engine updates the correct seat on the real table',()=>{
 const h=harness();
 h.eval("createGame('syrian',{randomDealer:false})");
 h.eval("for(let n=0;n<4;n++)Individual.bid(active.state,active.state.turn,3);for(let n=0;n<4;n++)Individual.play(active.state,active.state.turn,Individual.legal(active.state)[0]);render()");
 const state=h.eval('active.state');
 assert.equal(state.phase,'collect');
 assert.equal(state.tricks.reduce((a,b)=>a+b,0),1);
 assert.match(pill(h,state.turn).textContent,/1 \/ 3/);
 assert.equal(pill(h,state.turn).getAttribute('data-met'),'false');
 assert.deepEqual(h.errors,[]);
});

test('Game02 pills are isolated to Syrian 41, preserving Tarneeb and Game03 tables',()=>{
 const h=harness();
 for(const id of ['tarneeb','400']){
  h.eval("createGame('"+id+"',{randomDealer:false})");
  assert.equal(badges(h).length,0,'unexpected trick pill for '+id);
 }
 assert.deepEqual(h.errors,[]);
});

test('Game02 pill styles include an all-green success state and responsive compact seats',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/styles.css'),'utf8');
 assert.match(css,/data-active-game="syrian"\] \.felt-table \.syrian-seat>\.syrian-trick-badge\.is-met/);
 assert.match(css,/color:#e4ffef/);
 assert.match(css,/background:linear-gradient\(145deg,#108955,#075a38 78%,#06472d\)/);
 assert.match(css,/@media\(max-width:650px\)/);
});
