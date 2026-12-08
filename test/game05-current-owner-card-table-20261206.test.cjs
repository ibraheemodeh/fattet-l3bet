'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {harness}=require('./harness.cjs');
const css=fs.readFileSync('src/styles.css','utf8');

function start(){
  const h=harness();
  h.click('[data-page="library"]');
  h.click('[data-launch="trix-complex-partner"]');
  const state=h.state();
  assert.equal(state.kind,'trix');
  assert.equal(state.variant,'trix-complex-partner');
  assert.equal(state.partner,true);
  assert.ok(h.document.querySelector('.felt-table'));
  return h;
}

test('Game05 latest table: opposite partners, two team totals and four truthful visible hand counts',()=>{
  const h=start(),s=h.state();
  assert.equal(s.hands.length,4);
  assert.deepEqual(s.hands.map(hand=>hand.length),[13,13,13,13]);
  assert.equal(h.document.querySelectorAll('.game-toolbar .scoreboard').length,0,'old duplicate toolbar score must stay removed');
  const panel=h.document.querySelector('[data-trix-kingdom-results]');
  assert.ok(panel,'single four-kingdom score panel must be visible');
  // Owner replaced the old global team strip with ONE total per kingdom card.
  // The scores from individual deals are in history, not invented from empty history.
  assert.equal(panel.querySelectorAll('.kingdom-totals>.kingdom-team').length,0);
  assert.equal(panel.querySelectorAll('.kingdom-card-grid>.kingdom-mini-card').length,4);
  assert.equal(panel.querySelectorAll('.kingdom-round-score').length,4);
  assert.equal(panel.querySelectorAll('.kingdom-mini-card.is-current').length,1);
  assert.equal(panel.getAttribute('data-score-style'),'cards-2x2');
  assert.match(h.document.querySelector('.felt-table>.player-2 .player-details').textContent,/شريكك/);
  for(let p=0;p<4;p++){
    const badge=h.document.querySelector('.felt-table>.player-'+p+'>[data-card-hand-count-seat="'+p+'"]');
    assert.ok(badge,'seat '+p+' has no public remaining-hand indicator');
    assert.equal(Number(badge.getAttribute('data-card-hand-count')),13);
    assert.ok(badge.textContent.includes('13'));
  }
  assert.deepEqual(h.errors,[]);
});

test('Game05 latest opponent backs show only anonymous quantities and shrink with the real hand',()=>{
  const h=start();
  for(const p of [1,2,3]){
    const fan=h.document.querySelector('[data-fan-seat="'+p+'"]');
    assert.ok(fan,'no opponent card backs at seat '+p);
    assert.equal(fan.getAttribute('aria-hidden'),'true');
    assert.equal(Number(fan.getAttribute('data-fan-count')),13);
    assert.equal(fan.querySelectorAll('.mobile-fan-card').length,13);
    assert.doesNotMatch(fan.outerHTML,/data-card=|data-rank=|data-suit=|data-double-owner=|data-doubled-card=/);
  }
  h.eval('active.state.hands[1].pop();render()');
  assert.equal(Number(h.document.querySelector('[data-card-hand-count-seat="1"]').getAttribute('data-card-hand-count')),12);
  assert.equal(Number(h.document.querySelector('[data-fan-seat="1"]').getAttribute('data-fan-count')),12);
  assert.equal(h.document.querySelector('[data-fan-seat="1"]').querySelectorAll('.mobile-fan-card').length,12);
  assert.equal(Number(h.document.querySelector('[data-card-hand-count-seat="2"]').getAttribute('data-card-hand-count')),13);
  assert.deepEqual(h.errors,[]);
});

test('Game05 latest closed double declarations remain secret, then revealed beside their declaring seats only',()=>{
  const h=start();
  h.eval("active.state.phase='double';active.state.contract='complex';active.state.closedDoubling=true;"+
    "active.state.doubles={};active.state.pendingDoubles={H13:2,D12:1};render()");
  assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,0);
  assert.equal(h.document.querySelectorAll('[data-card-hand-count-seat]').length,4);
  const privateTable=h.document.querySelector('.felt-table').outerHTML;
  assert.doesNotMatch(privateTable,/data-doubled-card="H13"|data-doubled-card="D12"/);
  h.eval("active.state.phase='play';active.state.doubles={H13:2,D12:1,S12:3};"+
    "active.state.pendingDoubles={};render()");
  for(const [id,p] of [['H13',2],['D12',1],['S12',3]]){
    const card=h.document.querySelector('.felt-table>.player-'+p+' .trix-seat-doubles [data-doubled-card="'+id+'"]');
    assert.ok(card,id+' not shown next to player '+p);
    assert.equal(card.getAttribute('data-double-owner'),String(p));
    assert.ok(card.classList.contains('trix-card-doubled'));
  }
  assert.equal(h.document.querySelectorAll('[data-doubled-card]').length,3);
  assert.deepEqual(h.errors,[]);
});

test('Game05 shares accepted shadowless Trix piles, clean card deck and both table themes',()=>{
  const h=start();
  assert.match(css,/Game04 physical card-laying table/);
  assert.match(css,/box-shadow:none!important/);
  h.eval("active.state.phase='sequence';active.state.contract='sequence';"+
    "active.state.board={H:{lo:11,hi:11}};render()");
  assert.ok(h.document.querySelector('.trix-sequence-board'),'real sequence pile missing');
  assert.equal(h.document.querySelectorAll('.trix-seq-next-mark,.trix-seq-empty').length,0);
  h.eval("data.profile.roomTheme='2';render()");
  assert.equal(h.eval('data.profile.roomTheme'),'2');
  assert.equal(h.document.querySelectorAll('[data-card-hand-count-seat]').length,4);
  assert.deepEqual(h.errors,[]);
});
