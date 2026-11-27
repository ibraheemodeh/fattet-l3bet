'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');
const {harness}=require('./harness.cjs');

test('Tarneeb first-dealer draw covers each seat deterministically and leaves old training default available',()=>{
 const fixed=Tarneeb.create({rand:()=>0.13});
 assert.equal(fixed.dealer,3);assert.equal(fixed.turn,0);assert.equal(fixed.randomDealer,false);
 for(const [sample,expected] of [[0,0],[0.2499,0],[0.25,1],[0.4999,1],[0.5,2],[0.7499,2],[0.75,3],[0.9999,3]]){
  const s=Tarneeb.create({randomDealer:true,rand:()=>sample});
  assert.equal(s.dealer,expected);assert.equal(s.turn,(expected+1)%4);assert.equal(s.randomDealer,true);
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 }
});

test('Tarneeb validates manually selected dealer and random source before dealing',()=>{
 for(const dealer of [-1,4,1.5,null,'0'])assert.throws(()=>Tarneeb.create({dealer}),/الموزع غير صالح/);
 for(const random of [()=>-0.01,()=>1,()=>NaN,()=>Infinity])assert.throws(
  ()=>Tarneeb.create({randomDealer:true,rand:random}),/نتيجة القرعة غير صالحة/
 );
 const s=Tarneeb.create({dealer:2,rand:()=>0.13});
 assert.equal(s.dealer,2);assert.equal(s.turn,3);
});

test('Tarneeb random dealer still rotates normally after all-pass redeal',()=>{
 const s=Tarneeb.create({randomDealer:true,rand:()=>0});
 assert.equal(s.dealer,0);assert.equal(s.turn,1);
 for(let i=0;i<4;i++)Tarneeb.bid(s,s.turn,null,()=>0.23);
 assert.equal(s.round,2);assert.equal(s.dealer,1);assert.equal(s.turn,2);
 assert.equal(s.randomDealer,true);assert.equal(s.bidder,null);
});

test('Tarneeb web random-dealer confirmation, cancellation, saved preferences and restart',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="tarneeb"]');
 const original=h.state();
 h.click('[data-tarneeb-dealer="random"]');
 assert.ok(h.document.querySelector('dialog').open);
 h.click('[data-action="close-dialog"]');
 assert.deepEqual(h.state(),original,'cancel must keep current game');
 h.click('[data-tarneeb-dealer="random"]');
 h.click('[data-new-tarneeb-dealer="random"]');
 let s=h.state();
 assert.equal(s.randomDealer,true);
 assert.ok(s.dealer>=0&&s.dealer<=3);
 assert.equal(s.turn,(s.dealer+1)%4);
 h.click('[data-tarneeb-target="41"]');
 h.click('[data-new-tarneeb-target="41"]');
 assert.equal(h.state().randomDealer,true);
 assert.equal(h.state().target,41);
 h.click('[data-action="restart"]');
 h.click('[data-new-game="tarneeb"]');
 assert.equal(h.state().randomDealer,true);
 assert.equal(h.state().target,41);
 assert.deepEqual(h.errors,[]);
});
