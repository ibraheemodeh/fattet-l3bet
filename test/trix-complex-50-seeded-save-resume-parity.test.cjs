'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/trix.js');

function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function playMatch(seed,interrupt){
 const random=seeded(seed*1249);
 let s=T.create({variant:'trix-complex',complex:true,partner:false,rand:random});
 const restoredPhases=new Set(),key='fattet-l3bet-v1';
 const memoryStorage=new Map();
 let actions=0;
 while(s.phase!=='over'&&actions++<12000){
  if(interrupt&&actions%3===0){
   const data={version:1,profile:{name:'test'},records:[],favorites:[],
    active:{id:'trix-complex',key:String(seed),state:s,recorded:false}};
   memoryStorage.set(key,JSON.stringify(data));
   const loaded=JSON.parse(memoryStorage.get(key));
   assert.equal(loaded.version,1);
   assert.equal(loaded.active.id,'trix-complex');
   assert.equal(loaded.active.state.kind,'trix');
   assert.equal(loaded.active.state.phase,s.phase);
   assert.deepEqual(loaded.active.state,s,'state lost data during JSON persistence');
   restoredPhases.add(s.phase);
   s=loaded.active.state;
  }
  if(s.phase==='roundEnd')T.next(s,random);
  else if(s.phase==='double'){
   const p=s.turn;
   const cards=T.eligible(s,p);
   T.double(s,p,cards.filter(c=>(c.r+s.round+p+seed)%2===0).map(c=>c.id));
  }else T.bot(s);
 }
 assert.equal(s.phase,'over','match stalled seed '+seed);
 assert.equal(s.history.length,8,'eight completed contracts');
 assert.equal(s.scores.reduce((a,b)=>a+b,0),0);
 return {scores:s.scores,history:s.history,winners:s.winners,restoredPhases:[...restoredPhases]};
}
test('Trix Complex: 50 complete seeded matches continue unchanged across JSON save/reload interruptions',()=>{
 const allPhases=new Set();
 for(let seed=1;seed<=50;seed++){
  const uninterrupted=playMatch(seed,false);
  const resumed=playMatch(seed,true);
  assert.deepEqual(resumed.scores,uninterrupted.scores,'scores changed after reload seed '+seed);
  assert.deepEqual(resumed.history,uninterrupted.history,'history changed after reload seed '+seed);
  assert.deepEqual(resumed.winners,uninterrupted.winners,'winners changed after reload seed '+seed);
  for(const phase of resumed.restoredPhases)allPhases.add(phase);
 }
 for(const phase of ['contract','double','play','collect','sequence','roundEnd'])
  assert.ok(allPhases.has(phase),'save/reload did not exercise phase '+phase);
});