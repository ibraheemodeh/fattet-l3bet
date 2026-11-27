'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');
const {harness}=require('./harness.cjs');


test('Jawaker Tarneeb: web launch draws the first dealer randomly by default',()=>{
 const h=harness();
 h.click('[data-launch="tarneeb"]');
 const s=h.state();
 assert.equal(s.randomDealer,true);
 assert.ok(Number.isInteger(s.dealer)&&s.dealer>=0&&s.dealer<4);
 assert.equal(s.turn,(s.dealer+1)%4);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.deepEqual(h.errors,[]);
});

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

function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
for(const target of [31,41,61]){
 test('Tarneeb Jawaker initial draw: 75 full seeded games to target '+target+' with all four dealer seats',()=>{
  const dealers=new Set();
  for(let seed=1;seed<=75;seed++){
   const rand=seeded(target*173+seed*3767);
   let s=Tarneeb.create({target,randomDealer:true,rand}),steps=0;
   dealers.add(s.dealer);
   assert.equal(s.turn,(s.dealer+1)%4);
   while(s.phase!=='over'&&steps++<30000){
    if(s.phase==='roundEnd'){Tarneeb.next(s,rand);continue;}
    Tarneeb.bot(s,rand);
    if(s.phase==='collect')assert.equal(s.trick.length,4);
    if(s.history.length&&s.history.at(-1).round===s.round){
     assert.equal(s.history.at(-1).tricks.reduce((a,b)=>a+b,0),13);
    }
    if(steps%101===0)s=JSON.parse(JSON.stringify(s));
   }
   assert.equal(s.phase,'over','random dealer stalled target '+target+' seed '+seed);
   assert.ok(Math.max(...s.scores)>=target);
   assert.equal(s.winners.length,2);
  }
  assert.deepEqual([...dealers].sort(),[0,1,2,3]);
 });
}
