'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');
const {Domino,Sevens}=require('../src/engines/table');
function rng(seed){return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
for(const seed of [1,2,3,4,5]){
 test('complete snakes and ladders match seed '+seed,()=>{
  const s=Snakes.create(),rand=rng(seed);
  for(let i=0;i<30000&&s.phase!=='over';i++){
   Snakes.roll(s,s.turn,1+Math.floor(rand()*6));
   assert.ok(s.positions.every(p=>Number.isInteger(p)&&p>=0&&p<=100));
  }
  assert.equal(s.phase,'over','snakes match failed to terminate');
  assert.equal(s.winners.length,1);
  assert.equal(s.positions[s.winners[0]],100);
 });
}
for(const variant of ['domino','domino-partner']){
 test('complete domino match '+variant,()=>{
  const s=Domino.create({partner:variant==='domino-partner'}),count=s.count;
  for(let i=0;i<30000&&s.phase!=='over';i++){
   if(s.phase==='roundEnd'){Domino.next(s);continue;}
   Domino.bot(s);
   assert.ok(s.turn>=0&&s.turn<count);
   assert.ok(s.scores.every(Number.isFinite));
  }
  assert.equal(s.phase,'over','domino match failed to terminate');
  assert.ok(s.scores.some(n=>n>=100));
  assert.ok(s.history.length>=1);
 });
}
test('complete sevens round reaches roundEnd or match end',()=>{
 const s=Sevens.create();
 for(let i=0;i<1000&&!['roundEnd','over'].includes(s.phase);i++){
  Sevens.bot(s);
  assert.ok(s.turn>=0&&s.turn<4);
 }
 assert.ok(['roundEnd','over'].includes(s.phase),'sevens round failed to finish');
 assert.equal(s.history.length,1);
});
