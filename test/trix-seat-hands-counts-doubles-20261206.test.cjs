'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {harness}=require('./harness.cjs');
const app=fs.readFileSync('src/app.js','utf8');
const css=fs.readFileSync('src/styles.css','utf8');

function launch(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="trix-complex"]');
 assert.ok(h.document.querySelector('.felt-table'),'Game04 must launch');
 return h;
}
test('Game04 shows a reliable individual card count at every one of four seats',()=>{
 const h=launch();
 const seatBadges=h.document.querySelectorAll('[data-trix-hand-count-seat]');
 assert.equal(seatBadges.length,4);
 for(let p=0;p<4;p++){
  const badge=h.document.querySelector('.felt-table>.player-'+p+'>[data-trix-hand-count-seat="'+p+'"]');
  assert.ok(badge,'seat '+p+' badge missing');
  assert.equal(badge.getAttribute('data-trix-hand-count'),'13');
  assert.match(badge.getAttribute('aria-label'),/13 ورقة متبقية/);
 }
 assert.deepEqual(h.errors,[]);
});

test('face-down opponent hands show exact count with no secret ranks or suits',()=>{
 const h=launch();
 const fans=h.document.querySelectorAll('[data-fan-seat]');
 assert.equal(fans.length,3);
 for(const p of [1,2,3]){
  const fan=h.document.querySelector('[data-fan-seat="'+p+'"]');
  assert.equal(fan.getAttribute('data-fan-count'),'13');
  assert.equal(fan.querySelectorAll('.mobile-fan-card').length,13);
  assert.equal(fan.getAttribute('aria-hidden'),'true');
  assert.doesNotMatch(fan.outerHTML,/data-card=|data-double-owner=|data-rank=|data-suit=/);
 }
 assert.match(css,/Game04 complete table visibility, 2026-12-06/);
 assert.match(css,/data-active-game="trix-complex"\] \.mobile-premium-table \.mobile-opponent-fan\s*\{\s*display:block/);
 assert.match(css,/\.trix-seat-hand-count>span\s*\{\s*display:inline!important/);
 assert.deepEqual(h.errors,[]);
});

test('counts and opponent backs update after a card is played',()=>{
 const h=launch();
 h.eval("active.state.phase='sequence';active.state.contract='sequence';active.state.turn=0;active.state.board={};"+
  "active.state.hands[0]=[{id:'H11',s:'H',r:11},{id:'S9',s:'S',r:9}];"+
  "active.state.hands[1]=[{id:'D11',s:'D',r:11},{id:'S10',s:'S',r:10},{id:'C3',s:'C',r:3}];render()");
 assert.equal(h.document.querySelector('[data-trix-hand-count-seat="0"]').getAttribute('data-trix-hand-count'),'2');
 assert.equal(h.document.querySelector('[data-trix-hand-count-seat="1"]').getAttribute('data-trix-hand-count'),'3');
 assert.equal(h.document.querySelector('[data-fan-seat="1"]').querySelectorAll('.mobile-fan-card').length,3);
 h.eval("active.state.turn=0;Trix.play(active.state,0,'H11');render()");
 assert.equal(h.document.querySelector('[data-trix-hand-count-seat="0"]').getAttribute('data-trix-hand-count'),'1');
 assert.equal(h.document.querySelector('[data-fan-seat="1"]').querySelectorAll('.mobile-fan-card').length,3);
 assert.deepEqual(h.errors,[]);
});

test('declared doubles are shown ONLY at their declaring player seat after public reveal',()=>{
 const h=launch();
 h.eval("active.state.phase='play';active.state.contract='complex';active.state.closedDoubling=true;"+
 "active.state.doubles={H13:2,D12:1,S12:3};"+
 "active.state.pendingDoubles={C12:0};render()");
 for(const [id,owner] of [['H13',2],['D12',1],['S12',3]]){
  const el=h.document.querySelector('.felt-table>.player-'+owner+' .trix-seat-doubles [data-doubled-card="'+id+'"]');
  assert.ok(el,id+' should appear at seat '+owner);
  assert.equal(el.getAttribute('data-double-owner'),String(owner));
  assert.ok(el.classList.contains('trix-card-doubled'));
 }
 assert.equal(h.document.querySelectorAll('.trix-seat-doubles [data-doubled-card]').length,3);
 assert.equal(h.document.querySelector('[data-doubled-card="C12"]'),null,'pending secret stays private');
 assert.match(css,/data-active-game="trix-complex"\] \.felt-table>.player>.trix-seat-doubles/);
 assert.deepEqual(h.errors,[]);
});

test('closed doubling declarations stay hidden until every player finishes',()=>{
 const h=launch();
 h.eval("active.state.phase='double';active.state.contract='complex';active.state.closedDoubling=true;"+
  "active.state.doubles={};active.state.pendingDoubles={H13:2,D12:1};render()");
 assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,0);
 assert.doesNotMatch(h.document.querySelector('.felt-table').outerHTML,/data-doubled-card="H13"|data-doubled-card="D12"/);
 assert.equal(h.document.querySelectorAll('[data-trix-hand-count-seat]').length,4);
 assert.deepEqual(h.errors,[]);
});

test('no changes to accepted flat shadowless Trix board or other games',()=>{
 assert.match(css,/Game04 physical card-laying table/);
 assert.match(css,/box-shadow:none!important/);
 assert.match(app,/function trixSequenceBoard/);
 assert.doesNotMatch(app.slice(app.indexOf('function trixSequenceBoard'),app.indexOf('\nfunction sequenceBoard')),
  /trix-seq-empty|trix-seq-next-mark/);
 assert.match(app,/function mobileOpponentFans/);
 assert.match(app,/function trixSeatDoubles/);
 assert.match(app,/return s\?\.kind==='trix'&&!\(s\.closedDoubling&&s\.phase==='double'\)/);
});
