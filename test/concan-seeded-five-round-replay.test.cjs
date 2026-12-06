'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Rummy=require('../src/engines/rummy');

function rng(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function run({players,partner=false,openingThreshold},seed){
 const random=rng(seed);
 let s=Rummy.create({variant:'concan',players,partner,openingThreshold,rand:random});
 let steps=0,transitions=0;
 const MAX=25000;
 while(s.phase!=='over'&&steps++<MAX){
  if(s.phase==='roundEnd'){
   Rummy.next(s,random);
   transitions++;
  }else{
   Rummy.bot(s,random);
  }
  if(steps%73===0){
   assert.deepEqual(JSON.parse(JSON.stringify(s)),s,'non-serializable game state at seed '+seed);
   s=JSON.parse(JSON.stringify(s));
  }
  assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<players,'illegal turn seed '+seed);
  assert.ok(s.scores.every(Number.isFinite),'invalid score seed '+seed);
 }
 assert.equal(s.phase,'over','Concan stalled at seed '+seed+' with '+players+' players and '+openingThreshold+' opening');
 assert.equal(s.round,5);
 assert.equal(transitions,4);
 assert.equal(s.history.length,5);
 assert.ok(s.history.every(h=>h.delta.length===players&&h.scores.length===players));
 assert.ok(s.draw||s.winners.length>0);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 return {rounds:s.history,scores:s.scores,winners:s.winners,draw:s.draw,steps,final:s};
}

for(const players of [2,3,4,5]){
 for(const openingThreshold of [51,71]){
  test('Concan 50 complete 5-round solo games: '+players+' solo players / '+openingThreshold+' points',()=>{
   for(let seed=1;seed<=50;seed++){
    const options={players,openingThreshold,partner:false};
    const n=players*100000+openingThreshold*100+seed;
    const first=run(options,n);if(seed<=5)assert.deepEqual(first,run(options,n),'different result on replay seed '+n);
   }
  });
 }
}
for(const openingThreshold of [51,71]){
 test('Concan 50 complete 5-round four-player partnership games / '+openingThreshold+' points',()=>{
  for(let seed=1;seed<=50;seed++){
   const options={players:4,openingThreshold,partner:true};
   const n=400000+openingThreshold*100+seed;
   const a=run(options,n);
   if(seed<=5)assert.deepEqual(a,run(options,n),'different team result on replay seed '+n);
   if(!a.draw){
    assert.equal(a.winners.length,2);
    assert.equal(a.winners[1],a.winners[0]+2);
   }
  }
 });
}
