'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Oldmaid}=require('../src/engines/table');

function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const clone=s=>JSON.parse(JSON.stringify(s));
function verifyHand(s,seed){
 const cards=s.hands.flat(),ids=cards.map(c=>c.id);
 assert.equal(new Set(ids).size,ids.length,'duplicated old-maid card seed '+seed);
 assert.ok(cards.length>=1&&cards.length<=49,'invalid card count seed '+seed);
 assert.equal(cards.length%2,1,'discarded an odd number of cards seed '+seed);
 assert.ok(s.scores.length===4&&s.scores.every(Number.isFinite));
 assert.ok(s.turn>=0&&s.turn<4);
}
function complete(seed){
 const random=rng(seed);
 let s=Oldmaid.create({rand:random}),actions=0,rounds=0;
 const max=20000;
 verifyHand(s,seed);
 while(s.phase!=='over'&&actions++<max){
  if(s.phase==='roundEnd'){
   const nextRound=s.round+1;
   Oldmaid.next(s,random);
   assert.equal(s.round,nextRound);
   rounds++;
  }else Oldmaid.bot(s,random);
  verifyHand(s,seed);
  assert.equal(s.history.length,s.round-(s.phase==='roundEnd'||s.phase==='over'?0:1),'round history count seed '+seed);
  if(actions%41===0)s=clone(s);
 }
 assert.equal(s.phase,'over','Old Maid failed to complete seed '+seed+' after '+actions+' actions');
 assert.equal(s.round,5);
 assert.equal(rounds,4);
 assert.equal(s.history.length,5);
 let totals=[0,0,0,0];
 for(const row of s.history){
  assert.equal(row.order.length,4);
  assert.equal(new Set(row.order).size,4,'duplicated finishing rank seed '+seed);
  const expected=[0,0,0,0];
  row.order.forEach((p,i)=>{expected[p]=[300,150,75,25][i];});
  assert.deepEqual(row.delta,expected,'Old Maid finishing order independent scoring oracle seed '+seed);
  totals=totals.map((v,p)=>v+expected[p]);
  assert.deepEqual(row.scores,totals,'Old Maid round cumulative scores seed '+seed);
 }
 assert.deepEqual(s.scores,totals);
 const top=Math.max(...totals);
 assert.deepEqual(s.winners,totals.map((score,p)=>score===top?p:-1).filter(p=>p>=0));
 assert.deepEqual(clone(s),s);
 return {scores:s.scores,winners:s.winners,history:s.history,rounds,actions};
}
test('Old Maid: 50 complete deterministic five-round matches with independent ranking/score oracle',()=>{
 for(let seed=1;seed<=50;seed++){
  const number=710000+seed*1931;
  const a=complete(number);
  if(seed<=5)assert.deepEqual(a,complete(number),'RNG replay unstable seed '+number);
 }
});
test('Old Maid cannot begin another round until the old one finishes',()=>{
 const s=Oldmaid.create({rand:rng(100)});
 const before=JSON.stringify(s);
 assert.throws(()=>Oldmaid.next(s,rng(101)),/الجولة لم تنته/);
 assert.equal(JSON.stringify(s),before);
});
