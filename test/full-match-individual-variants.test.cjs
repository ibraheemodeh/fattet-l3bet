'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Individual=require('../src/engines/individual');
for(const variant of ['syrian','400']){
 test('full automated match for '+variant,()=>{
  const s=Individual.create({variant,rand:()=>0.41});
  for(let step=0;step<25000&&s.phase!=='over';step++){
   if(s.phase==='roundEnd')Individual.next(s);
   else Individual.bot(s);
   assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<4);
   assert.ok(s.scores.every(Number.isFinite));
   assert.ok(s.hands.every(Array.isArray));
   assert.ok(['bid','play','collect','roundEnd','over'].includes(s.phase));
  }
  assert.equal(s.phase,'over',variant+' did not complete within 25000 actions');
  assert.ok(s.history.length>0);
  assert.ok(s.winners.length>=2);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
