'use strict';
// Regression: owner-approved simultaneous-qualification rules must migrate
// pre-rule saved draws AND their existing record even when provisional is absent.
// The historical score rows below are mathematically legal synthetic fixtures;
// the final hand/trick uses actual Individual engine card play, not UI simulation.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Individual=require('../src/engines/individual.js');
const {harness}=require('./harness.cjs');
const KEY='fattet-l3bet-v1';
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const copy=object=>JSON.parse(JSON.stringify(object));

function legacyTerminal(scenario){
 const last=scenario==='team-b'?[4,4,2,3]:[4,4,3,2];
 const s=Individual.create({variant:'400',dealer:3,rand:rng(4)}),random=rng(54);
 for(let i=0;i<4;i++)Individual.bid(s,s.turn,last[s.turn],random);
 let steps=0;
 while(['play','collect'].includes(s.phase)&&steps++<100){
  Individual.bot(s,random);
 }
 assert.equal(s.phase,'roundEnd','played physical final hand must score');
 assert.ok(steps<100);

 const scores=[0,0,0,0],history=[];
 for(let i=0;i<11;i++){
  const bids=i===10?last:i===9&&scenario==='tie'?[4,4,2,3]:
   i===9&&scenario==='team-a'?[4,4,3,2]:[4,4,2,2];
  const extra=13-bids.reduce((a,b)=>a+b,0);
  const tricks=[bids[0]+extra,...bids.slice(1)];
  const before=[...scores];
  const delta=bids.map((n,p)=>Individual.points({variant:'400',bids,scores:before},p));
  for(let p=0;p<4;p++)scores[p]+=delta[p];
  history.push({round:i+1,bids:[...bids],tricks:[...tricks],delta,scores:[...scores]});
 }
 Object.assign(s,{round:11,redeals:0,bids:[...last],tricks:[...last],
   scores,history,phase:'over',draw:true,winners:[0,1,2,3]});
 assert.deepEqual(Individual.decideWinner(s).qualifying,[0,1]);
 const decision=Individual.decideWinner(s);
 const repaired=decision.tiePending?
  {...s,phase:'roundEnd',tieBreakAfter:history.length}:
  {...s,draw:false,winners:decision.winners};
 if(decision.tiePending){delete repaired.draw;delete repaired.winners;}
 assert.equal(Individual.validSaved(repaired),true,
  'migration fixture must represent a restorable state before entering app');
 return s;
}
function startSaved(s,recordExtra={}){
 const key='legacy-400';
 const older={id:'400',key,at:'2026-11-01',won:false,draw:true,summary:'legacy draw',...recordExtra};
 const others=[{id:'400',key:'other-400',at:'2026-11-02',won:true,draw:false},
               {id:'syrian',key:'other-syrian',at:'2026-11-03',won:false,draw:false}];
 const raw={version:1,profile:{name:'Legacy QA'},favorites:['400'],
  records:[older,...others],active:{id:'400',key,state:s,recorded:true}};
 const h=harness(new Map([[KEY,JSON.stringify(raw)]]));
 return {h,others,key};
}
const state=h=>JSON.parse(h.eval('JSON.stringify(data)'));
test('400: upgrading a historically final tied draw re-opens one hand and removes stale non-provisional record',()=>{
 const {h,others,key}=startSaved(legacyTerminal('tie'));
 const data=state(h);
 assert.equal(data.active.state.phase,'roundEnd');
 assert.equal(data.active.state.tieBreakAfter,11);
 assert.equal(data.active.recorded,false);
 assert.equal(data.records.filter(r=>r.id==='400'&&r.key===key).length,0,
  'unfinished match must not retain its old final draw');
 assert.deepEqual(data.records,others,'other saved matches must survive migration');
 assert.equal(data.profile.name,'Legacy QA');
 assert.deepEqual(data.favorites,['400']);
 assert.deepEqual(h.errors,[]);
 // The owner-approved single additional scored hand is still playable.
 h.eval("openWebPage('game')");
 h.click('[data-action="next-round"]');
 assert.equal(h.state().phase,'bid');
 assert.equal(h.state().tieBreakAfter,11);
 assert.equal(state(h).records.length,others.length);
 assert.deepEqual(h.errors,[]);
});
for(const [scenario,winners] of [['team-a',[0,2]],['team-b',[1,3]]]){
 test('400: old non-provisional draw record is corrected for '+scenario,()=>{
  const {h,others,key}=startSaved(legacyTerminal(scenario));
  const data=state(h);
  assert.equal(data.active.state.phase,'over');
  assert.equal(data.active.recorded,true);
  assert.deepEqual(data.active.state.winners,winners);
  assert.equal(data.active.state.draw,false);
  const corrected=data.records.find(r=>r.id==='400'&&r.key===key);
  assert.ok(corrected);
  assert.equal(corrected.draw,false);
  assert.equal(corrected.won,scenario==='team-a');
  assert.equal('provisional' in corrected,false);
  assert.deepEqual(data.records.filter(r=>r.key!==key),others);
  assert.equal(data.records.length,3,'do not create a new record');
  assert.deepEqual(h.errors,[]);
 });
}
test('400: malformed historical final draw is rejected without modifying old match records',()=>{
 const bad=legacyTerminal('tie');
 bad.lastTrick[0].card.id='forged-card-id';
 const {h,others,key}=startSaved(bad),data=state(h);
 assert.equal(data.active,null);
 assert.deepEqual(data.records.map(r=>r.key),[key,...others.map(r=>r.key)]);
 assert.equal(data.records[0].draw,true);
 assert.deepEqual(h.errors,[]);
});

test('400: migrating provisional legacy metadata into a decided winner removes the obsolete ruling flag',()=>{
 for(const [scenario,winners] of [['team-a',[0,2]],['team-b',[1,3]]]){
  const {h,key}=startSaved(legacyTerminal(scenario),
   {provisional:true,rulingStatus:'OWNER_RULING_PENDING'});
  const data=state(h);
  assert.equal(data.active.state.phase,'over');
  assert.deepEqual(data.active.state.winners,winners);
  const record=data.records.find(r=>r.id==='400'&&r.key===key);
  assert.ok(record);
  assert.equal(record.draw,false);
  assert.equal(record.won,scenario==='team-a');
  assert.equal(Object.hasOwn(record,'provisional'),false);
  assert.equal(Object.hasOwn(record,'rulingStatus'),false,
   'resolved owner ruling must never be left as pending after legacy migration');
  assert.deepEqual(h.errors,[]);
 }
});


test('400: authenticated legacy pending record after TWO tied extra hands migrates to final draw',()=>{
 // Start from the existing physically played final hand fixture with valid
 // 11-round bidding/score history. Append two mathematically legal all-failed
 // 13-bid rounds; each team loses the same aggregate total (-80 per round).
 const s=legacyTerminal('tie');
 const firstTie=s.history.length;
 s.tieBreakAfter=firstTie;
 for(let round=firstTie+1;round<=firstTie+2;round++){
  const bids=[13,13,13,13],tricks=[4,4,3,2],before=[...s.scores];
  const delta=bids.map((n,p)=>-Individual.points({variant:'400',bids,scores:before},p));
  s.scores=before.map((n,p)=>n+delta[p]);
  s.history.push({round,bids,tricks,delta,scores:[...s.scores]});
 }
 s.round=firstTie+2;
 s.bids=[13,13,13,13];s.tricks=[4,4,3,2];
 s.phase='over';s.draw=true;s.winners=[0,1,2,3];
 assert.equal(s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]);
 assert.equal(Individual.validSaved(s),true,'authentic completed save with exactly two extra scored hands');
 const {h,key,others}=startSaved(s,{provisional:true,rulingStatus:'OWNER_RULING_PENDING'});
 const data=state(h);
 assert.equal(data.active.state.phase,'over');
 assert.equal(data.active.recorded,true);
 const record=data.records.find(x=>x.id==='400'&&x.key===key);
 assert.ok(record,'previous match must not disappear');
 assert.equal(record.draw,true);
 assert.equal(record.won,false);
 assert.equal(Object.hasOwn(record,'provisional'),false);
 assert.equal(Object.hasOwn(record,'rulingStatus'),false);
 assert.deepEqual(data.records.filter(x=>x.key!==key),others,'unrelated results stay untouched');
 assert.deepEqual(h.errors,[]);
 h.click('[data-page="records"]');
 assert.equal(h.document.querySelector('[data-record-summary="draw"] dd')?.textContent,h.eval('displayNumber.format(1)'));
 assert.equal(h.document.querySelector('[data-record-summary="pending"] dd')?.textContent,h.eval('displayNumber.format(0)'));
});
