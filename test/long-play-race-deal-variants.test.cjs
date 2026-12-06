'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/race');
const Deal=require('../src/engines/deal');
for(const variant of ['ludo','jackaroo','jackaroo-complex']){
 test('race long-play invariant and legal bot choices: '+variant,()=>{
  const s=Race.create({variant,rand:()=>0.43});
  for(let i=0;i<1000&&s.phase!=='over';i++){
   const p=s.turn,choices=Race.choices(s,p);
   assert.ok(choices.length>0,variant+' has no legal choices');
   assert.ok(choices.every(x=>typeof x.id==='string'));
   Race.bot(s);
   assert.ok(s.turn>=0&&s.turn<4);
   assert.ok(s.positions.every(a=>a.length===4&&a.every(n=>Number.isInteger(n)&&n>=-1&&n<=Race.finish(s))));
   if(s.jack)assert.ok(s.hands.every(Array.isArray));
  }
  assert.ok(s.moves>=1);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
for(const variant of ['saudi-deal','monopo-deal','bank']){
 test('property deal long-play legal bot actions: '+variant,()=>{
  const s=Deal.create({variant,rand:()=>0.43});
  for(let i=0;i<1000&&s.phase!=='over';i++){
   const choices=Deal.choices(s);
   assert.ok(choices.length>0,variant+' stuck in phase '+s.phase);
   Deal.bot(s);
   assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<4);
   assert.ok(s.hands.every(Array.isArray));
  }
  assert.ok(s.moves>0);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
