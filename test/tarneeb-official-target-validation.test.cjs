'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/tarneeb');
for(const target of [31,41,61]){
 test('Tarneeb canonical Jawaker target '+target,()=>{
  const s=T.create({target,dealer:2,rand:()=>0.3});
  assert.equal(s.target,target);assert.equal(s.dealer,2);
  assert.equal(s.turn,3);assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 });
}
test('Tarneeb rejects unsupported or malformed score targets by resetting to 31',()=>{
 for(const target of [0,-31,30,40,62,99,'31',null,NaN,Infinity]){
  const s=T.create({target,dealer:3,rand:()=>0.3});
  assert.equal(s.target,31,'Invalid target '+target);
 }
});
