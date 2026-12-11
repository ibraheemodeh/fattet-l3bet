'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

const enter=()=>{const h=harness();h.click('[data-page="library"]');h.click('[data-launch="oono"]');return h;};
function verify(s,n){
 assert.equal(s.kind,'oono');assert.equal(s.variant,'oono');assert.equal(s.hands.length,n);
 assert.equal(s.scores.length,n);assert.equal(s.phase,'play');
 assert.ok(s.hands.every(h=>h.length===7),'seven cards per seat');
 assert.equal(s.turn,(s.dealer+1)%n);
 assert.equal(s.stock.length,108-7*n-1);
 const cards=[...s.hands.flat(),...s.stock,...s.discard];
 assert.equal(cards.length,108);
 assert.equal(new Set(cards.map(c=>c.id)).size,108);
}
test('Game35 original OONO HTML exposes 2, 3, and 4 local seat counts',()=>{
 const h=enter();verify(h.state(),4);
 for(const n of [2,3,4]){
  const button=h.document.querySelector('[data-oono-players="'+n+'"]');
  assert.ok(button,'seat switch missing '+n);
  assert.equal(button.getAttribute('aria-pressed'),String(n===4));
  assert.equal(button.disabled,n===4);
 }
 assert.match(h.document.querySelector('[aria-label="عدد لاعبي أونو"]').textContent,/اللاعبون/);
 assert.deepEqual(h.errors,[]);
});
test('Game35 selecting 2 players requires confirmation, cancel preserves match and reload restores the selection',()=>{
 const h=enter();const old=h.state();
 h.click('[data-oono-players="2"]');
 assert.match(h.document.querySelector('dialog').textContent,/أونو/);
 assert.deepEqual(h.state(),old);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),old,'cancelling must not replace the old match');
 h.click('[data-oono-players="2"]');
 h.click('[data-new-oono-players="2"]');
 verify(h.state(),2);
 const reloaded=harness(h.storage);reloaded.click('[data-action="resume"]');
 assert.deepEqual(reloaded.state(),h.state());
 assert.equal(reloaded.document.querySelector('[data-oono-players="2"]').disabled,true);
 assert.equal(reloaded.document.querySelectorAll('.scoreboard .individual-scores span').length,2);
 assert.deepEqual(h.errors,[]);assert.deepEqual(reloaded.errors,[]);
});
test('Game35: 4→3→2→4 real UI restarts preserve OONO variant and full physical deck',()=>{
 const h=enter();
 for(const n of [3,2,4]){
  h.click('[data-oono-players="'+n+'"]');
  assert.equal(h.document.querySelector('dialog').open,true);
  h.click('[data-new-oono-players="'+n+'"]');
  verify(h.state(),n);
  assert.equal(h.document.querySelector('[data-oono-players="'+n+'"]').getAttribute('aria-pressed'),'true');
  assert.equal(h.document.querySelectorAll('.scoreboard .individual-scores span').length,n);
 }
 assert.deepEqual(h.errors,[]);
});
test('Game47 retains same 2/3/4 seat picker after sharing Game35 controls',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="oono-plus"]');
 h.click('[data-oono-players="3"]');h.click('[data-new-oono-players="3"]');
 assert.equal(h.state().variant,'oono-plus');
 assert.equal(h.state().hands.length,3);
 assert.deepEqual(h.errors,[]);
});

test('Game35 restart keeps selected two-player OONO mode instead of silently resetting to four',()=>{
 const h=enter();h.click('[data-oono-players="2"]');h.click('[data-new-oono-players="2"]');
 verify(h.state(),2);
 h.click('[data-action="restart"]');
 assert.equal(h.document.querySelector('dialog').open,true);
 h.click('[data-new-game="oono"]');
 verify(h.state(),2);
 assert.equal(h.document.querySelector('[data-oono-players="2"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(h.errors,[]);
});
