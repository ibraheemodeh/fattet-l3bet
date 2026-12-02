'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
function launch(){
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="solitaire"]');
 assert.equal(h.state().kind,'solitaire');
 return h;
}
test('Game46 completed solitaire: stock disabled and card selection cannot reactivate the table',()=>{
 const h=launch();
 assert.equal(h.document.querySelector('[data-action="sol-draw"]').disabled,false);
 h.eval("active.state.phase='over';active.state.winners=[];selection=null;save();render();");
 const before=h.state();
 const stock=h.document.querySelector('[data-action="sol-draw"]');
 assert.equal(stock.disabled,true,'a finished session must not offer stock draw');
 const target=h.document.querySelector('[data-sol-type="tableau"][data-sol-card], [data-sol-type="waste"], [data-sol-type="foundation"]');
 assert.ok(target,'a finished table still displays cards');
 target.click();
 assert.equal(h.eval('selection'),null,'finished cards must not become selectable');
 assert.deepEqual(h.state(),before,'finished table must not mutate saved game');
 assert.deepEqual(h.errors,[]);
});
test('Game46 active solitaire: selecting a visible card remains available',()=>{
 const h=launch();
 const card=h.document.querySelector('[data-sol-type="tableau"][data-sol-card]');
 assert.ok(card,'active game has visible tableau cards');
 card.click();
 assert.equal(h.eval('selection.type'),'tableau');
 assert.equal(h.state().phase,'play');
 assert.deepEqual(h.errors,[]);
});
