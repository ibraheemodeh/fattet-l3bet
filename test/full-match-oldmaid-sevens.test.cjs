'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Oldmaid,Sevens}=require('../src/engines/table');
for(const [name,engine,max] of [['oldmaid',Oldmaid,15000],['sevens',Sevens,25000]]){
 test('full multi-round match '+name,()=>{
  const s=engine.create();
  let previousHistory=0;
  for(let step=0;step<max&&s.phase!=='over';step++){
   if(s.phase==='roundEnd'){
    assert.ok(s.history.length>previousHistory,'round ended without recorded result');
    previousHistory=s.history.length;
    engine.next(s);
   }else engine.bot(s);
   assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<4);
   assert.ok(s.scores.every(Number.isFinite));
   assert.ok(s.hands.every(Array.isArray));
  }
  assert.equal(s.phase,'over',name+' full match failed to terminate');
  assert.ok(s.history.length>0);
  assert.ok(s.winners.length>0);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
