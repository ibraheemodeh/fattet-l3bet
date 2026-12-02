'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

// Manual review of live mobile captures (2 December 2026) found that the
// primary "draw to start" action was below four player panels and card rows,
// requiring >800px scroll on a 390x844 phone. Keep only DRAW above those
// panels; action/response/payment choices must retain their contextual position.
for(const id of ['saudi-deal','monopo-deal','bank']){
 test('M1 mobile Deal first draw appears before long property cards: '+id,()=>{
  const h=harness();
  h.eval('createGame('+JSON.stringify(id)+');active.state.turn=0;active.state.actor=0;save();render();');
  assert.equal(h.state().kind,'deal');
  assert.equal(h.state().phase,'draw');
  const root=h.document.querySelector('.expanded-game');
  assert.ok(root,'Deal UI missing');
  const html=root.innerHTML,draw=html.indexOf('data-game-choice="draw"'),plots=html.indexOf('class="property-tables"');
  assert.ok(draw>=0&&plots>=0&&draw<plots,'initial draw CTA is still buried below player/property panels');
  assert.equal(root.querySelectorAll('[data-game-choice="draw"]').length,1,'draw CTA duplicated');
  h.click('[data-game-choice="draw"]');
  assert.equal(h.state().phase,'action','draw action stopped advancing game state');
  const advanced=h.document.querySelector('.expanded-game').innerHTML;
  assert.equal(advanced.includes('data-game-choice="draw"'),false,'stale draw CTA remains after first action');
  assert.ok(advanced.indexOf('class="property-tables"')<advanced.indexOf('class="action-grid"'),
   'regular property actions should remain near hand below player panels');
  assert.deepEqual(h.errors,[]);
 });
 test('M1 Deal does not expose first-draw button during opponent turn: '+id,()=>{
  const h=harness();
  h.eval('createGame('+JSON.stringify(id)+');active.state.turn=1;active.state.actor=1;save();render();');
  assert.equal(h.state().phase,'draw');
  assert.equal(h.document.querySelectorAll('[data-game-choice="draw"]').length,0);
  assert.deepEqual(h.errors,[]);
 });
}
