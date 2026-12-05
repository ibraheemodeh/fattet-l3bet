'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

function enter(h=harness()){
  h.click('[data-page="library"]');
  h.click('[data-launch="oono-plus"]');
  assert.equal(h.state().variant,'oono-plus');
  return h;
}
function assertDeck(s,players){
  assert.equal(s.hands.length,players);
  assert.equal(s.scores.length,players);
  assert.ok(s.hands.every(hand=>hand.length===7),'seven cards per player');
  assert.equal(s.phase,'play');
  assert.ok(s.dealer>=0&&s.dealer<players);
  assert.equal(s.turn,(s.dealer+1)%players);
  const all=[...s.hands.flat(),...s.stock,...s.discard];
  assert.equal(all.length,108,'108 physical cards conserved');
  assert.equal(new Set(all.map(c=>c.id)).size,108,'no duplicate physical cards');
  assert.equal(s.stock.length,108-players*7-1);
}
test('Game47: 2, 3, 4 seats appear in ORIGINAL HTML, default four seats',()=>{
  const h=enter(),s=h.state();assertDeck(s,4);
  for(const count of [2,3,4]){
    const item=h.document.querySelector('[data-oono-players="'+count+'"]');
    assert.ok(item,'missing selectable mode '+count);
    assert.equal(item.getAttribute('aria-pressed'),String(count===4));
    assert.equal(item.disabled,count===4);
  }
  assert.deepEqual(h.errors,[]);
});
test('Game47: cancellation does not lose OONO Plus match; confirm starts 2 seats and survives reload',()=>{
  const h=enter(),before=h.state();
  h.click('[data-oono-players="2"]');
  assert.equal(h.document.querySelector('dialog').open,true);
  assert.deepEqual(h.state(),before,'selection must not silently destroy saved game');
  h.click('[data-action="close-dialog"]');
  assert.deepEqual(h.state(),before,'cancel must preserve all 108 cards and dealer');
  h.click('[data-oono-players="2"]');
  h.click('[data-new-oono-players="2"]');
  const current=h.state();assertDeck(current,2);
  assert.equal(h.document.querySelector('[data-oono-players="2"]').disabled,true);
  assert.equal(h.document.querySelectorAll('.scoreboard .individual-scores span').length,2);
  const replay=harness(h.storage);replay.click('[data-action="resume"]');
  assert.deepEqual(replay.state(),current,'native saved OONO Plus 2-seat game must resume');
  assert.equal(replay.document.querySelector('[data-oono-players="2"]').disabled,true);
  assert.deepEqual(h.errors,[]);assert.deepEqual(replay.errors,[]);
});
test('Game47: switch 4 -> 3 -> 2 -> 4 seats with fresh 108-card deals',()=>{
  const h=enter();
  for(const n of [3,2,4]){
    h.click('[data-oono-players="'+n+'"]');
    assert.match(h.document.querySelector('dialog').textContent,/أونو بلس/);
    h.click('[data-new-oono-players="'+n+'"]');
    assertDeck(h.state(),n);
    assert.equal(h.document.querySelectorAll('.scoreboard .individual-scores span').length,n);
    assert.equal(h.document.querySelector('[data-oono-players="'+n+'"]').getAttribute('aria-pressed'),'true');
  }
  assert.deepEqual(h.errors,[]);
});

test('Game47 restart preserves three-seat OONO Plus mode',()=>{
 const h=enter();
 h.click('[data-oono-players="3"]');h.click('[data-new-oono-players="3"]');
 assertDeck(h.state(),3);
 h.click('[data-action="restart"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-new-game="oono-plus"]');
 assertDeck(h.state(),3);
 assert.equal(h.document.querySelector('[data-oono-players="3"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(h.errors,[]);
});
