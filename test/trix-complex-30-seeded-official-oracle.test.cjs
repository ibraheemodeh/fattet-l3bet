'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/trix');

function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function complete(seed){
 const rand=seeded(seed*7927);
 const s=E.create({variant:'trix-complex',complex:true,partner:false,rand});
 assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')),'first kingdom belongs to H7 holder');
 const contracts=[],statuses=[];let actions=0,seen=0;
 while(s.phase!=='over'&&actions++<12000){
  if(s.phase==='roundEnd')E.next(s,rand);
  else E.bot(s);
  if(s.history.length>seen){
   const row=s.history.at(-1),sum=row.delta.reduce((a,b)=>a+b,0);
   assert.ok(['complex','sequence'].includes(row.contract),'unexpected contract '+row.contract);
   assert.equal(sum,row.contract==='complex'?-500:500,'official undoubled Trix Complex sum');
   contracts.push(row.contract);
   seen++;
  }
  if(s.phase==='contract'){
   assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
   assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
  }
 }
 assert.equal(s.phase,'over','match stalled seed '+seed+' actions '+actions);
 assert.equal(s.history.length,8,'4 kingdoms times 2 contracts');
 assert.equal(contracts.filter(x=>x==='complex').length,4);
 assert.equal(contracts.filter(x=>x==='sequence').length,4);
 for(let i=0;i<4;i++)assert.equal(new Set(contracts.slice(i*2,i*2+2)).size,2,'kingdom missing a contract');
 assert.equal(s.scores.reduce((a,b)=>a+b,0),0,'sum of complex penalties and Trix bonuses');
 assert.ok(s.winners.length>=1);
 return {scores:s.scores,history:s.history,winners:s.winners,actions};
}

test('Jawaker Trix Complex: 50 complete matches with four kingdoms and independently balanced penalties',()=>{
 for(let seed=1;seed<=50;seed++)complete(seed);
});
test('Jawaker Trix Complex: seeded rounds replay exactly including reshuffles',()=>{
 for(let seed=1;seed<=5;seed++)assert.deepEqual(complete(seed),complete(seed));
});
