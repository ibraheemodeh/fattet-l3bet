'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual');

function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const opposite={S:'C',C:'S',H:'D',D:'H'};

test('Jawaker Syrian 41: first dealer random across all four seats; turn starts to dealer right',()=>{
 for(const [draw,dealer] of [[0.01,0],[0.26,1],[0.51,2],[0.76,3]]){
  let n=0;
  const random=()=>n++===0?draw:.375;
  const s=E.create({variant:'syrian',randomDealer:true,rand:random});
  assert.equal(s.dealer,dealer);assert.equal(s.turn,(dealer+1)%4);
  assert.equal(s.randomDealer,true);
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
  assert.ok(s.hands[dealer].some(c=>c.id===s.revealed.id),'revealed last card is dealers card');
  assert.equal(s.trump,opposite[s.revealed.s]);
 }
});
test('Jawaker Syrian 41: seeded same dealer/deal is reproducible including suit and cards',()=>{
 for(let seed=1;seed<=12;seed++){
  const a=E.create({variant:'syrian',randomDealer:true,rand:rng(seed)});
  const b=E.create({variant:'syrian',randomDealer:true,rand:rng(seed)});
  assert.deepEqual(a,b);
 }
});
test('Jawaker Syrian 41: invalid random dealer values and fixed dealer are validated',()=>{
 for(const value of [-1,1,NaN,Infinity]){
  assert.throws(()=>E.create({variant:'syrian',randomDealer:true,rand:()=>value}),/قرعة/);
 }
 assert.throws(()=>E.create({variant:'syrian',dealer:4}),/الموزع/);
 const s=E.create({variant:'syrian',dealer:1,rand:()=>.25});
 assert.equal(s.dealer,1);assert.equal(s.turn,2);
});
test('Jawaker Syrian 41: four low bids trigger redeal while seeded shuffle remains reproducible',()=>{
 const one=E.create({variant:'syrian',dealer:3,rand:rng(24)});
 const two=E.create({variant:'syrian',dealer:3,rand:rng(24)});
 for(const s of [one,two]){
  const random=rng(418);
  for(let p=0;p<4;p++)E.bid(s,s.turn,2,random);
  assert.equal(s.redeals,1);assert.equal(s.round,2);
  assert.equal(s.phase,'bid');assert.equal(s.turn,0);assert.equal(s.dealer,3);
  assert.deepEqual(s.bids,[null,null,null,null]);
  assert.deepEqual(s.tricks,[0,0,0,0]);
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(s.trump,opposite[s.revealed.s]);
 }
 assert.deepEqual(one,two);
});
test('Jawaker Syrian 41: 41+ requires positive partner and scores only requested tricks',()=>{
 const s=E.create({variant:'syrian',dealer:3,rand:rng(525)});
 s.phase='play';s.bids=[2,2,2,2];s.tricks=[2,2,4,5];s.scores=[40,-10,1,-3];
 E.scoreRound(s);
 assert.equal(s.phase,'over');assert.deepEqual(s.winners,[0,2]);
 assert.deepEqual(s.scores,[42,-8,3,-1]);
 assert.deepEqual(s.history.at(-1).delta,[2,2,2,2]);
});
test('Jawaker Syrian 41: 50 complete seeded matches with independently checked scoring',()=>{
 for(let seed=1;seed<=50;seed++){
  const random=rng(10301*seed),s=E.create({variant:'syrian',randomDealer:true,rand:random});
  let actions=0,checked=0;
  while(s.phase!=='over'&&actions++<30000){
   if(s.phase==='roundEnd')E.next(s,random);
   else E.bot(s,random);
   if(s.history.length>checked){
    const h=s.history.at(-1);
    assert.equal(h.bids.length,4);assert.equal(h.tricks.reduce((sum,n)=>sum+n,0),13);
    assert.ok(h.bids.every(n=>Number.isInteger(n)&&n>=2&&n<=13));
    const expected=h.bids.map((n,p)=>h.tricks[p]>=n?n:-n);
    assert.deepEqual(h.delta,expected,'seed '+seed+', round '+h.round);
    checked++;
   }
   assert.ok(s.hands.every(h=>Array.isArray(h)));
   assert.ok(s.scores.every(Number.isFinite));
  }
  assert.equal(s.phase,'over','Syrian 41 stalled seed '+seed);
  assert.equal(checked,s.history.length);
  assert.ok(checked>0);
  assert.ok(s.winners.every(p=>Number.isInteger(p)&&p>=0&&p<=3));
 }
});
