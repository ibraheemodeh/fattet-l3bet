'use strict';
// Validates physical Tawla31 saves only. The undocumented official six-point
// home-closure verdict is deliberately NOT inferred from local terminal scoring.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../src/engines/backgammon.js');
const {harness}=require('./harness.cjs');
const KEY='fattet-l3bet-v1';
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const copy=s=>JSON.parse(JSON.stringify(s));
const stones=s=>[0,1].map(p=>s.points.flat().filter(v=>v===p).length+s.bar[p]+s.off[p]);
const opening=()=>B.create({variant:'tawla31',rand:rng(400191)});
function load(state){
 const raw={version:1,profile:{name:'Tawla 31 QA'},favorites:['tawla31'],
   records:[{id:'tawla31',key:'historic',at:'2026-12-01',won:true,draw:false}],
   active:{id:'tawla31',key:'current',state,recorded:false}};
 return harness(new Map([[KEY,JSON.stringify(raw)]]));
}
test('Game40: a real opening round resumes without losing profile, result records or stones',()=>{
 const s=opening();
 assert.equal(B.validSaved(s),true);
 const h=load(s);
 assert.equal(h.eval('data.active.id'),'tawla31');
 assert.equal(h.eval('data.active.state.variant'),'tawla31');
 assert.equal(h.eval('data.profile.name'),'Tawla 31 QA');
 assert.equal(h.eval('data.records.length'),1);
 assert.deepEqual(JSON.parse(h.eval('JSON.stringify(data.favorites)')),['tawla31']);
 assert.deepEqual(h.errors,[]);
});

test('Game40: 24 physical points/30 stones, opening initiative, dice and terminal forgeries are rejected without dropping user data',()=>{
 const original=opening();
 const variants={
  'duplicate checker':s=>s.points[0].push(0),
  'missing checker':s=>s.points[0].pop(),
  'mixed player stacks':s=>{s.points[0][0]=1;},
  'wrong number of board points':s=>s.points.pop(),
  'invalid bar for no-hit variant':s=>{s.bar[0]=1;},
  'negative borne-off counter':s=>{s.off[1]=-1;},
  'forged starter result':s=>{s.startTurn=1-s.startTurn;},
  'unresolved opening die tie':s=>{s.openingRolls[s.openingRolls.length-1]=[3,3];},
  'invalid older opening reroll':s=>{s.openingRolls.unshift([1,6]);},
  'invalid move phase without a roll':s=>{s.phase='move';s.remaining=[2];},
  'remaining dice in roll phase':s=>{s.remaining=[1];},
  'early forged winner':s=>{s.winners=[0];},
  'early forged draw':s=>{s.draw=true;},
  'invented six-point outcome':s=>{s.phase='over';s.winners=[0];s.pointsWon=6;},
  'forged stalled draw':s=>{s.phase='over';s.draw=true;s.winners=[];s.stalled=1;},
  'forged last move':s=>{s.last={from:50,to:24,die:4};}
 };
 for(const [name,poison] of Object.entries(variants)){
  const s=copy(original);
  poison(s);
  assert.equal(B.validSaved(s),false,name);
  const h=load(s);
  assert.equal(h.eval('data.active'),null,name+' must discard only active game');
  assert.equal(h.eval('data.profile.name'),'Tawla 31 QA',name+' lost profile');
  assert.equal(h.eval('data.records.length'),1,name+' lost records');
  assert.deepEqual(JSON.parse(h.eval('JSON.stringify(data.favorites)')),['tawla31'],name+' lost favorites');
  assert.deepEqual(h.errors,[],name+' must not crash browser');
 }
 assert.equal(B.validSaved(original),true,'invalid clones must not poison source game');
});

test('Game40: 100 complete real seeded games keep valid saves after every legal bot action and JSON restore',()=>{
 let games=0,actions=0,roundtrips=0,initial0=0,initial1=0;
 for(let seed=1;seed<=100;seed++){
  const random=rng(seed*400039),savedMathRandom=Math.random;
  let s=B.create({variant:'tawla31',rand:random});
  if(s.startTurn===0)initial0++;else initial1++;
  Math.random=random;
  try{
   for(let step=0;step<6000&&s.phase!=='over';step++){
    assert.equal(B.validSaved(s),true,'real game invalid before action seed '+seed+' step '+step+' phase '+s.phase);
    assert.deepEqual(stones(s),[15,15]);
    B.bot(s);actions++;
    if(step%31===0){
     s=copy(s);roundtrips++;
     assert.equal(B.validSaved(s),true,'saved game did not restore seed '+seed+' step '+step);
    }
   }
   assert.equal(s.phase,'over','real match failed to finish seed '+seed);
   assert.equal(B.validSaved(s),true,'real final result invalid seed '+seed);
   assert.deepEqual(stones(s),[15,15]);
   assert.equal(s.draw===true||s.winners?.length===1,true);
   games++;
  }finally{Math.random=savedMathRandom;}
 }
 assert.equal(games,100);
 assert.ok(actions>10000,'must play actual rounds');
 assert.ok(roundtrips>250,'must deserialize actual turns');
 assert.ok(initial0>20&&initial1>20,'both player starting seats must be sampled');
});

test('Game40: authentic finished game cannot be rewritten as a fabricated six-point win or forged draw',()=>{
 const random=rng(400093),before=Math.random;
 let s=B.create({variant:'tawla31',rand:random});
 Math.random=random;
 try{for(let i=0;i<6000&&s.phase!=='over';i++)B.bot(s);}
 finally{Math.random=before;}
 assert.equal(s.phase,'over');
 assert.equal(B.validSaved(s),true);
 if(s.draw!==true){
  for(const corruption of [
   t=>{t.pointsWon=6;},
   t=>{t.off[t.winners[0]]=14;},
   t=>{t.winners=[1-t.winners[0]];},
   t=>{t.draw=true;t.winners=[];}
  ]){
   const bad=copy(s);corruption(bad);
   assert.equal(B.validSaved(bad),false,'forged terminal must not be restored');
  }
 }
});


test('Game40: blocked dice must pass the turn; never resume a forged zero-legal-move phase',()=>{
 // One opponent checker on either potential landing point blocks both dice.
 // The official Tawla31 rule permits no landing on an occupied opponent point.
 // This tests save-state integrity only, NOT the unsettled rare 6-point finish.
 const starters=[0.999,0],s=B.create({variant:'tawla31',rand:()=>starters.shift()});
 assert.equal(s.turn,0);
 const home=B.index(s,1,0);
 s.points[home].splice(-2,2);
 s.points[B.index(s,0,1)].push(1);
 s.points[B.index(s,0,2)].push(1);
 s.released[1]=true;
 s.moves=2;
 assert.deepEqual(stones(s),[15,15]);
 assert.equal(B.validSaved(s),true,'legal roll phase with a blocked landing remains restorable');
 const impossible=copy(s);
 impossible.phase='move';impossible.dice=[1,2];impossible.remaining=[1,2];
 assert.deepEqual(B.legal(impossible),[],'neither die has any legal landing');
 assert.equal(B.validSaved(impossible),false,'a real roll would have advanced, not left this phase');
 const h=load(impossible);
 assert.equal(h.eval('data.active'),null,'discard only the forged active state');
 assert.equal(h.eval('data.records.length'),1,'unrelated history must survive');
 assert.equal(h.eval('data.profile.name'),'Tawla 31 QA','profile must survive');
 assert.deepEqual(h.errors,[]);

 const dice=[0,0.2];
 B.roll(s,0,()=>dice.shift());
 assert.equal(s.phase,'roll','blocked dice must pass immediately');
 assert.equal(s.turn,1);
 assert.equal(s.stalled,1);
 assert.equal(B.validSaved(s),true,'actual skipped turn stays restorable');
 const openDice=[0.999,0];
 const playable=B.create({variant:'tawla31',rand:()=>openDice.shift()});
 const rollDice=[0,0.2];
 B.roll(playable,0,()=>rollDice.shift());
 assert.equal(playable.phase,'move');
 assert.equal(B.validSaved(playable),true,'a real active move must remain accepted');
});
