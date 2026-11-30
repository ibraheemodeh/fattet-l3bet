'use strict';
/* Prevent keyboard Space bypass of the timed chess pause restriction.
 * Test original app DOM keyboard handlers via the existing harness.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');
function space(h,key=' '){
 const event=new h.document.defaultView.Event('keydown',{bubbles:true,cancelable:true});
 Object.defineProperty(event,'key',{value:key});
 h.document.body.dispatchEvent(event);
 assert.deepEqual(h.errors,[],'runtime errors from keyboard handler');
}
test('Game36 chess cannot be paused by Space, Spacebar or toolbar button',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="chess"]');
 assert.equal(h.state().kind,'chess');
 const initialClock=h.state().clock.remaining.slice();
 for(const key of [' ','Spacebar']){
  space(h,key);
  assert.equal(h.document.querySelector('.pause-overlay'),null,'chess Space shortcut must not pause');
  assert.deepEqual(h.state().clock.remaining,initialClock,'shortcut must not change persisted clock');
 }
 h.click('[data-action="pause"]');
 assert.equal(h.document.querySelector('.pause-overlay'),null,'chess toolbar must not pause clock');
 assert.equal(h.document.querySelectorAll('.chess-board .square').length,64,'chess board remains visible');
});
test('Space still pauses and resumes untimed non-chess games',()=>{
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="solitaire"]');
 assert.equal(h.document.querySelector('.pause-overlay'),null);
 space(h,' ');
 assert.ok(h.document.querySelector('.pause-overlay'),'untimed game should pause via Space');
 space(h,' ');
 assert.equal(h.document.querySelector('.pause-overlay'),null,'untimed game should resume via Space');
});
