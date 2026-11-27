'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Domino}=require('../src/engines/table');

function seeded(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function tiles(s){return [...s.hands.flat(),...s.stock,...s.chain];}
function verifyTiles(s,seed){
 const all=tiles(s);
 assert.equal(all.length,28,'lost a domino stone seed '+seed+' round '+s.round);
 assert.equal(new Set(all.map(t=>t.id)).size,28,'duplicate domino stone seed '+seed+' round '+s.round);
 for(let k=0;k<s.chain.length-1;k++)
  assert.equal(s.chain[k].b,s.chain[k+1].a,'broken board chain seed '+seed);
 assert.ok(s.scores.length===2&&s.scores.every(Number.isFinite));
 assert.ok(Number.isInteger(s.turn)&&s.turn>=0&&s.turn<s.count);
}
function officialRoundOracle(s){
 const pips=s.hands.map(h=>h.reduce((v,t)=>v+t.a+t.b,0));
 const empty=s.hands.findIndex(h=>h.length===0);
 let team=null;
 if(empty>=0)team=s.partner?empty%2:empty;
 else if(s.partner){
  const x=pips[0]+pips[2],y=pips[1]+pips[3];
  if(x!==y)team=x<y?0:1;
 }else if(pips[0]!==pips[1])team=pips[0]<pips[1]?0:1;
 const delta=[0,0];
 if(team!==null)for(let p=0;p<pips.length;p++)
  if(s.partner?p%2!==team:p!==team)delta[team]+=pips[p];
 return delta;
}
function complete(partner,seed){
 const rand=seeded(seed),count=partner?4:2;
 let s=Domino.create({partner,rand}),steps=0,rounds=0;
 const LIMIT=25000;
 verifyTiles(s,seed);
 while(s.phase!=='over'&&steps++<LIMIT){
  if(s.phase==='roundEnd'){
   const before=s.scores.slice(),old=s.round;
   Domino.next(s,rand);
   assert.deepEqual(s.scores,before);
   assert.equal(s.round,old+1);
   rounds++;
   verifyTiles(s,seed);
   continue;
  }
  assert.equal(s.phase,'play');
  const previousScores=s.scores.slice(),history=s.history.length;
  Domino.bot(s);
  verifyTiles(s,seed);
  if(s.history.length!==history){
   assert.equal(s.history.length,history+1);
   const expected=officialRoundOracle(s),row=s.history.at(-1);
   assert.deepEqual(row.delta,expected,'scoring oracle disagrees seed '+seed+' round '+s.round);
   assert.deepEqual(s.scores,previousScores.map((v,i)=>v+expected[i]));
   assert.deepEqual(row.scores,s.scores);
  }
  if(steps%37===0){
   assert.deepEqual(JSON.parse(JSON.stringify(s)),s,'JSON persistence mismatch seed '+seed);
   s=JSON.parse(JSON.stringify(s));
  }
 }
 assert.equal(s.phase,'over','Domino '+(partner?'partner':'solo')+' seed '+seed+' did not finish after '+steps+' moves');
 assert.ok(s.scores.some(x=>x>=100),'100-point finish missing seed '+seed);
 assert.equal(s.history.length,rounds+1);
 assert.deepEqual(s.winners,partner?(s.scores[0]>s.scores[1]?[0,2]:[1,3]):[s.scores[0]>s.scores[1]?0:1]);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 return {scores:s.scores,winners:s.winners,history:s.history,steps};
}
for(const partner of [false,true]){
 test('Domino '+(partner?'partnership':'two-player')+': 50 complete 100-point seeded matches with independent score oracle',()=>{
  for(let seed=1;seed<=50;seed++){
   const n=(partner?700000:300000)+seed*7919;
   const first=complete(partner,n);
   if(seed<=5)assert.deepEqual(first,complete(partner,n),'fixed-seed replay differs '+n);
  }
 });
}
test('Domino refuses a premature next round without losing the saved board',()=>{
 for(const partner of [false,true]){
  const s=Domino.create({partner,rand:seeded(24)});
  const before=JSON.stringify(s);
  assert.throws(()=>Domino.next(s,seeded(25)),/الجولة لم تنته/);
  assert.equal(JSON.stringify(s),before);
  Domino.bot(s);
  const playing=JSON.stringify(s);
  if(s.phase==='play'){
   assert.throws(()=>Domino.next(s),/الجولة لم تنته/);
   assert.equal(JSON.stringify(s),playing);
  }
 }
});
