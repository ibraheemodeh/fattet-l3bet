'use strict';
// Regression for all card games: RNG outside [0,1) was silently producing
// arrays with missing cards, undefined holes or an index beyond deck.length.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/engines/cards.js');
const invalid=[NaN,Infinity,-Infinity,-0.01,1,1.1,'0.5',null,undefined];

test('Shared Cards.shuffle: malformed first or later sample never returns an illegal deck',()=>{
 for(const n of [2,4,52])for(const sample of invalid){
  for(const at of [1,2]){
   if(at>n-1)continue;
   const input=Array.from({length:n},(_,i)=>i),snapshot=JSON.stringify(input);
   let calls=0;
   assert.throws(()=>C.shuffle(input,()=>++calls===at?sample:0.37),
    /نتيجة خلط الأوراق العشوائية غير صالحة/, 'n='+n+',at='+at+',value='+String(sample));
   assert.equal(JSON.stringify(input),snapshot,'shuffle must never mutate its input');
  }
 }
});
test('Shared Cards.shuffle: reject an invalid RNG function before any shuffle',()=>{
 for(const invalidFn of [null,42,{},'random']){
  const cards=[0,1,2,3],before=JSON.stringify(cards);
  assert.throws(()=>C.shuffle(cards,invalidFn),/مولد خلط الأوراق غير صالح/);
  assert.equal(JSON.stringify(cards),before);
 }
});
test('Shared Cards.shuffle: boundaries and seeded random sources always preserve all 52 unique cards',()=>{
 const original=C.deck(),ids=original.map(c=>c.id).sort();
 for(let seed=1;seed<=250;seed++){
  let v=(seed*524287)>>>0;
  const rand=()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296);
  const shuffled=C.shuffle(original,rand);
  assert.equal(shuffled.length,52);
  assert.deepEqual(shuffled.map(c=>c?.id).sort(),ids);
  assert.deepEqual(original.map(c=>c.id).sort(),ids,'input untouched');
  const hands=C.deal(rand);
  assert.deepEqual(hands.map(h=>h.length),[13,13,13,13]);
  assert.deepEqual(hands.flat().map(c=>c?.id).sort(),ids);
 }
 for(const sample of [0,0.9999999999999999]){
  assert.deepEqual(C.shuffle([1,2,3,4],()=>sample).slice().sort((a,b)=>a-b),[1,2,3,4]);
 }
});
