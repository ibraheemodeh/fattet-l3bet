'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Dama=require('../src/engines/dama');
const Ronda=require('../src/engines/ronda');
const Penalties=require('../src/engines/penalties');
for(const [name,engine,variant,max] of [
 ['dama',Dama,null,15000],
 ['ronda',Ronda,null,200],
 ['leekha',Penalties,'leekha',20000],
 ['bent',Penalties,'bent',20000]
]){
 test('complete automated match: '+name,()=>{
  const s=engine.create(variant?{variant,rand:()=>0.42}:{rand:()=>0.42});
  for(let step=0;step<max&&s.phase!=='over';step++){
   if(s.phase==='roundEnd'&&typeof engine.next==='function')engine.next(s);
   else engine.bot(s);
   assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<(s.hands?.length||2)+(name==='dama'?0:2));
   if(Array.isArray(s.scores))assert.ok(s.scores.every(Number.isFinite));
  }
  assert.equal(s.phase,'over',name+' match did not terminate');
  assert.ok(Array.isArray(s.winners));
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
