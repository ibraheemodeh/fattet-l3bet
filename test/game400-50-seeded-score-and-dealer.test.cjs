'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const E=require('../src/engines/individual');
const app=fs.readFileSync(path.join(__dirname,'../src/app.js'),'utf8');
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const point=(bid,score)=>bid<=4?bid:bid<=6?(score>=30?bid:bid*2):bid<=8?bid*2:bid===9?27:40;
const threshold=(scores)=>Math.max(...scores)>=50?14:Math.max(...scores)>=40?13:Math.max(...scores)>=30?12:11;
const minimum=score=>score>=50?5:score>=40?4:score>=30?3:2;

test('Jawaker 400: first dealer is random by default in web launcher',()=>{
 assert.match(app,/\['syrian','400'\]\.includes\(id\)\?\{randomDealer:options\.randomDealer!==false\}/);
 for(const [n,expected] of [[.01,0],[.26,1],[.51,2],[.76,3]]){
  let calls=0;const s=E.create({variant:'400',randomDealer:true,rand:()=>calls++?0.32:n});
  assert.equal(s.dealer,expected);assert.equal(s.turn,(expected+1)%4);
  assert.equal(s.trump,'H');
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 }
});

test('Jawaker 400: all 12 official bids and pre/post-30-point values',()=>{
 const before={2:2,3:3,4:4,5:10,6:12,7:14,8:16,9:27,10:40,11:40,12:40,13:40};
 const after={...before,5:5,6:6};
 for(const score of [0,29,30,39,40,49,50])for(let bid=2;bid<=13;bid++){
  const s=E.create({variant:'400',dealer:3,rand:()=>.3});
  s.bids=[bid,2,2,2];s.scores=[score,0,0,0];
  assert.equal(E.points(s,0),(score>=30?after:before)[bid]);
 }
});

test('Jawaker 400: 50 complete independent-oracle matches with dynamic bid thresholds',()=>{
 let checked=0;
 for(let seed=1;seed<=50;seed++){
  const rand=random(seed*13131),s=E.create({variant:'400',randomDealer:true,rand});
  let steps=0,seen=0,scores=[0,0,0,0];
  while(s.phase!=='over'&&steps++<90000){
   if(s.phase==='roundEnd')E.next(s,rand);
   else E.bot(s,rand);
   if(s.history.length>seen){
    const row=s.history.at(-1);
    const delta=row.bids.map((n,p)=>(row.tricks[p]>=n?1:-1)*point(n,scores[p]));
    assert.equal(row.tricks.reduce((a,b)=>a+b,0),13);
    assert.ok(row.bids.every((n,p)=>n>=minimum(scores[p])&&n<=13));
    assert.ok(row.bids.reduce((a,b)=>a+b,0)>=threshold(scores));
    assert.deepEqual(row.delta,delta);
    assert.deepEqual(row.scores,scores.map((n,p)=>n+delta[p]));
    scores=[...row.scores];seen++;checked++;
   }
  }
  assert.equal(s.phase,'over','400 stalled seed '+seed+' actions '+steps);
  const teams=[0,1].filter(t=>[t,t+2].some(p=>s.scores[p]>=41&&s.scores[(p+2)%4]>0));
  assert.ok(teams.length>=1,'no winner for seed '+seed);
  assert.equal(s.history.length,seen);
 }
 assert.ok(checked>=50);
});
