'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

const random=()=>0.42;
const clone=state=>structuredClone(state);

// Use a legal auction and then a deterministic score checkpoint, as in the
// existing saved-state and shuffle atomicity regression fixtures.
function finishSoloRound(state,seat=0){
 while(state.turn!==seat)Tarneeb.bid(state,state.turn,null);
 Tarneeb.bid(state,seat,13);
 Tarneeb.trump(state,seat,'S');
 state.tricks=[13,0];
 state.personalTricks=[13,0,0,0];
 state.hands=[[],[],[],[]];
 state.trick=[];
 // This is a synthetic score checkpoint; preserve the real final-trick
 // shape required by terminal save validation.
 state.lastTrick=[
  {p:0,card:{id:'S14',s:'S',r:14}},
  {p:1,card:{id:'H2',s:'H',r:2}},
  {p:2,card:{id:'D3',s:'D',r:3}},
  {p:3,card:{id:'C4',s:'C',r:4}}
 ];
 state.turn=0;
 Tarneeb.scoreRound(state);
}

test('Tarneeb saved roundEnd and over must reference the most recent scored round',()=>{
 const state=Tarneeb.create({dealer:3,rand:random});
 finishSoloRound(state);
 assert.equal(state.phase,'roundEnd');
 assert.equal(Tarneeb.validSaved(state),true,'legitimate roundEnd must restore');
 const forgedEnd=clone(state);
 forgedEnd.round++;
 assert.equal(Tarneeb.validSaved(forgedEnd),false,
  'roundEnd must not refer to a fictitious later deal');

 Tarneeb.next(state,random);
 assert.equal(Tarneeb.validSaved(state),true,'legitimate next deal must restore');
 finishSoloRound(state);
 assert.equal(state.phase,'over');
 assert.equal(Tarneeb.validSaved(state),true,'legitimate over must restore');
 const forgedOver=clone(state);
 forgedOver.round++;
 assert.equal(Tarneeb.validSaved(forgedOver),false,
  'finished game must not refer to a fictitious later deal');
});

test('Tarneeb unscored active deal must be strictly newer than scored history',()=>{
 const state=Tarneeb.create({dealer:3,rand:random});
 finishSoloRound(state);
 Tarneeb.next(state,random);
 assert.equal(state.phase,'bid');
 assert.equal(state.history.at(-1).round,state.round-1);
 assert.equal(Tarneeb.validSaved(state),true,'legitimate next deal must restore');

 const forged=clone(state);
 forged.round=forged.history.at(-1).round;
 assert.equal(Tarneeb.validSaved(forged),false,
  'active auction must not reuse the round number of its scored history');

 // An all-pass redeal can skip an unscored round in the history.
 for(let i=0;i<4;i++)Tarneeb.bid(state,state.turn,null,random);
 assert.equal(state.round,3);
 assert.equal(Tarneeb.validSaved(state),true,
  'all-pass redeal remains a valid active snapshot');
});

test('Tarneeb cannot restore a scored terminal match as roundEnd',()=>{
 const state=Tarneeb.create({dealer:3,rand:random});
 finishSoloRound(state);
 Tarneeb.next(state,random);
 finishSoloRound(state);
 assert.equal(state.phase,'over');
 assert.equal(Tarneeb.validSaved(state),true,'genuine completed match must restore');
 const forged=clone(state);
 forged.phase='roundEnd';
 delete forged.winners;
 assert.equal(Tarneeb.validSaved(forged),false,
  'a target-reaching match must not be downgraded to roundEnd');
});


test('Tarneeb restored scored deal must match its history and retain its final trick',()=>{
 const state=Tarneeb.create({dealer:3,target:61,rand:random});
 Tarneeb.bid(state,0,13);
 Tarneeb.trump(state,0,'S');
 let actions=0;
 while(!['roundEnd','over'].includes(state.phase)&&++actions<100){
  if(state.phase==='collect')Tarneeb.collect(state);
  else Tarneeb.play(state,state.turn,Tarneeb.legal(state)[0]);
 }
 assert.equal(state.phase,'roundEnd');
 assert.equal(Tarneeb.validSaved(state),true,'real terminal round must remain loadable');
 for(const mutate of [
  s=>{s.trump='H';},
  s=>{s.lastTrick=[];},
  s=>{s.turn=(s.turn+1)%4;},
  s=>{s.tricks=[s.tricks[1],s.tricks[0]];},
  s=>{s.personalTricks[0]++;},
 ]){
  const forged=clone(state);
  mutate(forged);
  assert.equal(Tarneeb.validSaved(forged),false,
   'completed deal must not diverge from its scored round: '+mutate);
 }
});
