'use strict';
// Exact scoring checkpoints derived from the official Jawaker Tarneeb rules:
// https://blog.jawaker.com/tarneeb-rules/
// Scope: points for the stated trick/bid combinations, NOT full parity.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

const cases=[
 {bid:7,tricks:[7,6],scores:[7,0],label:'fulfilled seven tricks'},
 {bid:7,tricks:[13,0],scores:[16,0],label:'unbid full 13 tricks = 16'},
 {bid:13,tricks:[13,0],scores:[26,0],label:'bid and fulfilled full 13 = 26'},
 {bid:13,tricks:[12,1],scores:[-16,1],label:'failed 13 bid = minus 16'},
 {bid:9,tricks:[8,5],scores:[-9,5],label:'failed nine bid = minus 9 and rivals retain 5'},
 {bid:7,tricks:[0,13],scores:[-7,16],label:'opponents win full 13 = 16'}
];
for(const {bid,tricks,scores,label} of cases){
 test('Jawaker Tarneeb oracle: '+label,()=>{
  const s=Tarneeb.create({rand:()=>0.3});
  s.bidder=0;s.bid=bid;s.tricks=[...tricks];s.target=61;s.scores=[0,0];
  Tarneeb.scoreRound(s);
  assert.deepEqual(s.scores,scores);
  assert.deepEqual(s.history.at(-1).delta,scores);
 });
}
