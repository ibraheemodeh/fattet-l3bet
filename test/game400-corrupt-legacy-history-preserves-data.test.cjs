'use strict';
// A pre-owner-ruling 400 save with a forged tiebreak marker and missing/null
// history must never destroy unrelated stored matches or the user's settings.
// Regression: restoreData previously called decideWinner(old) first, which
// dereferenced old.history.length and aborted the *entire* storage restore.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Individual=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');
const KEY='fattet-l3bet-v1';

const saved=(historical)=>({
 version:1,profile:{name:'إعداداتي الحقيقية',roomTheme:'2',speed:350},
 records:[
  {id:'400',key:'older-match',won:true,draw:false,summary:'previous complete'},
  {id:'syrian',key:'another-game',won:false,draw:false}
 ],favorites:['400','syrian'],
 active:{id:'400',key:'corrupt-match',recorded:true,
  state:{kind:'individual',variant:'400',phase:'over',draw:true,
   winners:[0,1,2,3],scores:[43,42,5,6],tieBreakAfter:1,
   ...(historical.hasOwnProperty('history')?{history:historical.history}:{})}
 }
});

for(const historical of [
 {label:'missing history'},
 {label:'null history',history:null},
 {label:'boolean history',history:false},
 {label:'object history',history:{length:1}},
 {label:'text history',history:'1'}
]){
 test('400: malformed legacy '+historical.label+' discards only active game, retaining records and profile',()=>{
  const raw=saved(historical);
  const h=harness(new Map([[KEY,JSON.stringify(raw)]]));
  const current=JSON.parse(h.eval('JSON.stringify(data)'));
  assert.equal(h.eval('storageOK'),true,'restore must not throw/mark storage unavailable');
  assert.equal(current.active,null,'only the forged saved round must be rejected');
  assert.equal(current.profile.name,'إعداداتي الحقيقية');
  assert.equal(current.profile.roomTheme,'2');
  assert.equal(current.profile.speed,350);
  assert.deepEqual(current.records,raw.records,'legitimate match records must remain');
  assert.deepEqual(current.favorites,raw.favorites);
  assert.deepEqual(h.errors,[]);
 });
}
test('400: ordinary valid new game still restores with unchanged records and custom profile',()=>{
 const s=Individual.create({variant:'400',dealer:3,rand:()=>{
  // A deterministic value in the legal range is sufficient for a valid deck.
  return 0.273;
 }});
 assert.equal(Individual.validSaved(s),true);
 const raw=saved({history:null});
 raw.active.state=s;
 const h=harness(new Map([[KEY,JSON.stringify(raw)]]));
 const current=JSON.parse(h.eval('JSON.stringify(data)'));
 assert.equal(h.eval('storageOK'),true);
 assert.equal(current.active.state.phase,'bid');
 assert.equal(current.active.state.variant,'400');
 assert.equal(Individual.validSaved(current.active.state),true);
 assert.deepEqual(current.records,raw.records);
 assert.equal(current.profile.roomTheme,'2');
 assert.deepEqual(h.errors,[]);
});
