'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function independentDelta(row){
 const contractTeam=row.bidder%2,opponent=1-contractTeam;
 const tricks=row.tricks;
 assert.equal(tricks.length,2);
 assert.equal(tricks[0]+tricks[1],13,'one round must have exactly 13 tricks');
 assert.ok(Array.isArray(row.personalTricks)&&row.personalTricks.length===4);
 assert.equal(row.personalTricks[0]+row.personalTricks[2],tricks[0]);
 assert.equal(row.personalTricks[1]+row.personalTricks[3],tricks[1]);
 const sweep=team=>tricks[team]===13?
  (row.personalTricks.some((n,p)=>p%2===team&&n===13)?26:16):tricks[team];
 const result=[0,0];
 if(tricks[contractTeam]>=row.bid){
  result[contractTeam]=sweep(contractTeam);
 }else{
  result[contractTeam]=row.bid===13?-16:-row.bid;
  result[opponent]=sweep(opponent);
 }
 return result;
}
function wholeGame(target,seed){
 const random=seeded(seed);
 let s=Tarneeb.create({target,rand:random});
 let actions=0,checked=0,dealt=0;
 const max=30000;
 while(s.phase!=='over'&&actions++<max){
  if(s.phase==='roundEnd'){Tarneeb.next(s,random);dealt++;continue;}
  const before=s.round;
  Tarneeb.bot(s,random);
  if(s.round>before)dealt++;
  if(s.history.length>checked){
   const row=s.history.at(-1);
   const expected=independentDelta(row);
   assert.deepEqual(row.delta,expected,'Tarneeb score oracle failed at seed '+seed+' round '+row.round);
   assert.deepEqual(row.scores,s.scores,'score snapshot mismatch seed '+seed);
   assert.equal(row.tricks.reduce((v,n)=>v+n,0),13);
   checked++;
  }
  assert.ok(s.scores.every(Number.isFinite));
  assert.ok(s.turn>=0&&s.turn<=3);
  if(actions%61===0)s=JSON.parse(JSON.stringify(s));
 }
 assert.equal(s.phase,'over','Tarneeb stalled at target '+target+' seed '+seed+' actions '+actions);
 assert.ok(s.history.length>=1);
 assert.equal(s.history.length,checked);
 assert.ok(Math.max(...s.scores)>=target,'target never reached');
 assert.deepEqual(s.winners,s.scores[0]>s.scores[1]?[0,2]:[1,3]);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 return {scores:s.scores,history:s.history,winners:s.winners,actions,rounds:dealt};
}
for(const target of [31,41,61]){
 test('Tarneeb: 50 full seeded matches, independent scoring and exact '+target+'-point victory',()=>{
  for(let seed=1;seed<=50;seed++){
   const n=target*10007+seed*797;
   const a=wholeGame(target,n);
   if(seed<=3)assert.deepEqual(a,wholeGame(target,n),'Tarneeb RNG replay failed '+n);
  }
 });
}
