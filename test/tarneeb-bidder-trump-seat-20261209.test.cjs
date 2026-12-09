'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('./harness.cjs');

test('Tarneeb: show trump symbol at bidder seat only after chosen suit',()=>{
 const h=harness();
 h.eval("createGame('tarneeb')");
 assert.equal(h.document.querySelectorAll('[data-tarneeb-bidder-trump]').length,0,'No bidder trump before bidding');
 h.eval("active.state.bidder=2;active.state.bid=8;active.state.phase='trump';active.state.turn=2;render()");
 assert.equal(h.document.querySelectorAll('[data-tarneeb-bidder-trump]').length,0,'No trump symbol until chosen');
 h.eval("active.state.trump='S';active.state.phase='play';render()");
 const badge=h.document.querySelector('[data-tarneeb-bidder-trump="2"]');
 assert.ok(badge,'Trump symbol must be beside actual winning bidder');
 assert.equal(badge.textContent,'♠');
 assert.ok(h.document.querySelector('.player-2 .player-details>.tarneeb-bidder-trump'));
 assert.equal(h.document.querySelectorAll('[data-tarneeb-bidder-trump]').length,1,'Exactly one bidder shows the suit');
 h.eval("active.state.bidder=0;render()");
 assert.ok(h.document.querySelector('.player-0 .player-details>.tarneeb-bidder-trump'));
 assert.equal(h.document.querySelector('[data-tarneeb-bidder-trump="2"]'),null);
 h.eval("active.state.trump='H';render()");
 assert.equal(h.document.querySelector('[data-tarneeb-bidder-trump="0"]').textContent,'♥');
 assert.deepEqual(h.errors,[]);
});

test('Only Tarneeb can display the bidder trump badge',()=>{
 const h=harness();
 for(const id of ['syrian','400','trix-complex','trix-partner']){
  h.eval('createGame('+JSON.stringify(id)+')');
  assert.equal(h.document.querySelectorAll('[data-tarneeb-bidder-trump]').length,0,id);
 }
 assert.deepEqual(h.errors,[]);
});
