'use strict';
// Owner-confirmed Jawaker full-13 sweep scoring: 26 if ONE player wins
// all thirteen tricks, 16 if their team partners SHARE thirteen.
// This explicitly takes precedence over the earlier bid-based oracle.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

const cases=[
 {bid:7,tricks:[7,6],personal:[7,6,0,0],scores:[7,0],label:'fulfilled seven tricks'},
 {bid:7,tricks:[13,0],personal:[7,0,6,0],scores:[16,0],label:'shared 13 with bid 7 = 16'},
 {bid:7,tricks:[13,0],personal:[13,0,0,0],scores:[26,0],label:'solo 13 with bid 7 = 26'},
 {bid:13,tricks:[13,0],personal:[13,0,0,0],scores:[26,0],label:'solo 13 with bid 13 = 26'},
 {bid:13,tricks:[13,0],personal:[9,0,4,0],scores:[16,0],label:'shared 13 with bid 13 = 16'},
 {bid:13,tricks:[12,1],personal:[9,1,3,0],scores:[-13,1],label:'owner-approved failed 13 bid costs 13'},
 {bid:9,tricks:[8,5],personal:[6,3,2,2],scores:[-9,5],label:'failed nine bid = -9 plus rivals five'},
 {bid:7,tricks:[0,13],personal:[0,8,0,5],scores:[-7,16],label:'defense partners share 13 = 16'},
 {bid:7,tricks:[0,13],personal:[0,13,0,0],scores:[-7,26],label:'one defender takes 13 = 26'}
];
for(const {bid,tricks,personal,scores,label} of cases){
 test('Jawaker Tarneeb oracle: '+label,()=>{
  const s=Tarneeb.create({rand:()=>0.3});
  s.bidder=0;s.bid=bid;s.tricks=[...tricks];s.personalTricks=[...personal];s.target=61;s.scores=[0,0];
  Tarneeb.scoreRound(s);
  assert.deepEqual(s.scores,scores);
  assert.deepEqual(s.history.at(-1).delta,scores);
 });
}
