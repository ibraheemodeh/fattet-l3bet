'use strict';
/* Game40 Tawla31, independent golden checkpoints from:
 * https://blog.jawaker.com/31-rules/
 * https://blog.jawaker.com/en/31-rules-en/
 * Note: unpublished rare 6-point home-closure outcome cannot be independently settled from blog text.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../src/engines/backgammon.js');
const {harness}=require('./harness.cjs');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const counts=s=>[0,1].map(p=>s.points.flat().filter(x=>x===p).length+s.off[p]+s.bar[p]);
function valid(s){
 assert.equal(s.kind,'backgammon');assert.equal(s.variant,'tawla31');
 assert.equal(s.points.length,24);assert.deepEqual(s.bar,[0,0],'31 never hits checkers');
 assert.deepEqual(counts(s),[15,15]);
 assert.ok(s.turn===0||s.turn===1);
 assert.ok(Array.isArray(s.openingRolls)&&s.openingRolls.length>0);
 for(const d of s.openingRolls)assert.ok(d.every(x=>Number.isInteger(x)&&x>=1&&x<=6));
 const last=s.openingRolls.at(-1);
 assert.notEqual(last[0],last[1]);assert.equal(s.startTurn,last[0]>last[1]?0:1);
 for(const pair of s.openingRolls.slice(0,-1))assert.equal(pair[0],pair[1]);
 for(const p of [0,1])for(const a of s.points)assert.ok(a.every(x=>x===p)||!a.includes(p),
  'a 31 point may never contain different players together');
 if(s.phase==='over'&&!s.draw)assert.equal(s.off[s.winners[0]],15);
}
function fixture({turn=0,die=1}={}){
 const s=B.create({variant:'tawla31',rand:seeded(40009)});
 s.points=Array.from({length:24},()=>[]);s.bar=[0,0];s.off=[0,0];s.turn=turn;s.phase='move';s.dice=[die];s.remaining=[die];return s;
}
test('Game40: exactly 15 opposite-corner stones and contest first move with tied-reroll support',()=>{
 const seats=new Set(),ties=new Set();
 for(let seed=1;seed<=200;seed++){
  const s=B.create({variant:'tawla31',rand:seeded(seed*223)});
  valid(s);assert.equal(s.phase,'roll');assert.deepEqual(s.points[0],Array(15).fill(0));
  assert.deepEqual(s.points[12],Array(15).fill(1));
  seats.add(s.startTurn);if(s.openingRolls.length>1)ties.add('tie');
 }
 assert.deepEqual([...seats].sort(),[0,1]);assert.equal(ties.size,1);
 const rolls=[.1,.1,.2,.9];let i=0;
 const s=B.create({variant:'tawla31',rand:()=>rolls[i++]});
 assert.deepEqual(s.openingRolls,[[1,1],[2,6]]);assert.equal(s.turn,1);
});
test('Game40: both players progress in the same physical direction across opposite corners',()=>{
 const s=B.create({variant:'tawla31',rand:seeded(404)});
 for(const p of [0,1])for(let r=0;r<24;r++)
  assert.equal(B.progress(s,p,B.index(s,p,r)),r);
 assert.equal(B.index(s,0,0),0);assert.equal(B.index(s,1,0),12);
 assert.equal(B.index(s,0,1),1);assert.equal(B.index(s,1,1),13);
});
test('Game40: first checker unlocks the head only on entry into opposing half, not before',()=>{
 const s=fixture();s.points[0]=Array(14).fill(0);s.points[11]=[0];
 s.points[23]=Array(15).fill(1);
 s.released=[false,false];
 let moves=B.choices(s,0);
 assert.ok(!moves.some(m=>m.from===0),'cannot release other head stones with first already on board');
 const entry=moves.find(m=>m.from===11&&m.to===12);
 assert.ok(entry,'first checker may reach opposite half');
 B.act(s,0,entry.id);
 assert.equal(s.released[0],true,'opposing half reached at progress 12');
 s.turn=0;s.phase='move';s.remaining=[1];s.dice=[1];
 moves=B.choices(s,0);
 assert.ok(moves.some(m=>m.from===0),'remaining head checkers become legal after first entered opposing side');
 valid(s);
});
test('Game40: no hitting, even a single opposing checker closes a landing point',()=>{
 const s=fixture();s.points[10]=[0];s.points[11]=[1];
 s.off=[14,14];s.released=[true,true];
 assert.ok(!B.raw(s,0,1).some(m=>m.to===11));
 assert.ok(!B.raw(s,1,1).some(m=>m.to===10));
 valid(s);
});
test('Game40: fifth distinct point in opponent zone is allowed absent a published 4-point cap',()=>{
 const s=fixture({die:5});s.released=[true,true];
 s.off=[10,15];
 for(const i of [11,12,13,14,15])s.points[i]=[0];
 const toFifth=B.choices(s,0).find(m=>m.from===11&&m.to===16&&m.die===5);
 assert.ok(toFifth,'fifth occupied destination in opposing quarter must remain legal');
 B.act(s,0,toFifth.id);assert.deepEqual(counts(s),[15,15]);
 assert.equal(s.points.filter((a,i)=>i>=12&&i<18&&a.includes(0)).length,5);
});
test('Game40: doubles give four moves, one-die-only move prioritizes the higher die',()=>{
 const s=B.create({variant:'tawla31',rand:seeded(4010)});const p=s.turn;
 B.roll(s,p,()=>.72);if(s.phase==='move')assert.deepEqual(s.remaining,[5,5,5,5]);
 const one=fixture();one.off=[14,15];one.points[23]=[0];one.released=[true,true];
 one.remaining=[2,5];one.dice=[2,5];
 const opt=B.choices(one,0);
 assert.ok(opt.length>0);
 assert.ok(opt.every(x=>x.die===5));
});
test('Game40: bearing off requires all checkers in final quarter; oversize only from farthest',()=>{
 const s=fixture();s.off=[13,15];s.points[18]=[0];s.points[23]=[0];s.released=[true,true];
 s.remaining=[6];s.dice=[6];
 assert.equal(B.allHome(s,0),true);
 assert.ok(B.choices(s,0).some(x=>x.from===18&&x.to===24));
 assert.ok(!B.choices(s,0).some(x=>x.from===23&&x.to===24));
 const outside=fixture();outside.off=[14,15];outside.points[17]=[0];outside.released=[true,true];
 assert.equal(B.allHome(outside,0),false);
 assert.ok(!B.choices(outside,0).some(x=>x.to===24));
});
test('Game40: both seats must not unlock head before crossing half, including after JSON reload',()=>{
 for(const p of [0,1]){
  const q=1-p,s=fixture({turn:p,die:1});
  const head=B.index(s,p,0),advanced=B.index(s,p,11),entry=B.index(s,p,12);
  s.points[head]=Array(14).fill(p);
  s.points[advanced]=[p];
  s.points[B.index(s,q,11)]=Array(15).fill(q);
  s.released=[false,false];
  valid(s);
  assert.equal(s.released[p],false);
  assert.ok(!B.choices(s,p).some(m=>m.from===head),'head still locked for seat '+p);
  const snap=JSON.stringify(s),forbidden=[head,B.index(s,p,1),1].join(':');
  assert.throws(()=>B.act(s,p,forbidden),/استخدم أكبر عدد/);
  assert.equal(JSON.stringify(s),snap,'blocked head move must not alter saved state');
  const advancing=B.choices(s,p).find(m=>m.from===advanced&&m.to===entry);
  assert.ok(advancing,'the first stone should be able to cross for seat '+p);
  B.act(s,p,advancing.id);
  assert.equal(s.released[p],true);
  let resumed=JSON.parse(JSON.stringify(s));
  assert.equal(resumed.released[p],true);
  resumed.turn=p;resumed.phase='move';resumed.dice=[1];resumed.remaining=[1];
  assert.ok(B.choices(resumed,p).some(m=>m.from===head),
   'the 14 remaining head stones must unlock after first reaches opposite half');
  valid(resumed);
 }
});

test('Game40: both seats must play larger die when only one move can be used',()=>{
 for(const p of [0,1]){
  const s=fixture({turn:p,die:5}),from=B.index(s,p,23);
  s.off=[15,15];s.off[p]=14;s.points[from]=[p];s.released=[true,true];
  s.dice=[2,5];s.remaining=[2,5];
  valid(s);
  const choices=B.choices(s,p);
  assert.deepEqual(choices.map(m=>m.die),[5],'forced larger die for seat '+p);
  const snap=JSON.stringify(s);
  assert.throws(()=>B.act(s,p,[from,24,2].join(':')),/استخدم أكبر عدد/);
  assert.equal(JSON.stringify(s),snap,'smaller die rejection must be atomic');
  B.act(s,p,choices[0].id);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,[p]);assert.equal(s.off[p],15);
  valid(s);
 }
});

test('Game40: both seats must use smaller die first when it enables both moves',()=>{
 for(const p of [0,1]){
  const s=fixture({turn:p,die:2}),from=B.index(s,p,19);
  s.off=[15,15];s.off[p]=14;s.points[from]=[p];s.released=[true,true];
  s.dice=[2,5];s.remaining=[2,5];
  valid(s);
  const choices=B.choices(s,p);
  assert.deepEqual(choices.map(m=>m.die),[2],
   'the first move must permit both dice for seat '+p);
  const saved=JSON.stringify(s);
  assert.throws(()=>B.act(s,p,[from,24,5].join(':')),/استخدم أكبر عدد/);
  assert.equal(JSON.stringify(s),saved,'invalid direct bear-off must not alter state');
  B.act(s,p,choices[0].id);
  assert.deepEqual(s.remaining,[5]);
  const second=B.choices(s,p);
  assert.equal(second.length,1);assert.equal(second[0].die,5);
  B.act(s,p,second[0].id);
  assert.equal(s.phase,'over');assert.deepEqual(s.winners,[p]);
  assert.equal(s.off[p],15);
  valid(s);
 }
});

test('Game40: original DOM presents initiative, 24 points and persists exact game state',()=>{
 const store=new Map(),h=harness(store);
 h.click('[data-page="library"]');h.click('[data-launch="tawla31"]');
 const s=h.state();valid(s);assert.equal(s.turn,s.startTurn);
 assert.ok(h.document.querySelector('.tawla31-opening'));
 assert.equal(h.document.querySelectorAll('.bg-board .bg-point').length,24);
 const restored=harness(store);
 assert.deepEqual(restored.state().openingRolls,s.openingRolls);
 restored.click('[data-action="resume"]');
 assert.ok(restored.document.querySelector('.bg-board'));
});
test('Game40: 500 full seeded legal 31 games conserve 30 stones through 24 points and JSON reloads',{timeout:450000},()=>{
 let games=0,actions=0,restores=0,max=0,draws=0,seatCounts=[0,0];
 for(let seed=1;seed<=500;seed++){
  const r=seeded((seed*1000009+40)>>>0),original=Math.random;let s=B.create({variant:'tawla31',rand:r});
  seatCounts[s.startTurn]++;let steps=0;
  Math.random=r;
  try{
   for(;steps<6500&&s.phase!=='over';steps++){
    B.bot(s);actions++;
    if(steps%37===0){
     valid(s);
     const packed=JSON.stringify(s);s=JSON.parse(packed);
     assert.equal(JSON.stringify(s),packed);restores++;
    }
   }
  }finally{Math.random=original;}
  assert.equal(s.phase,'over','game40 did not finish seed='+seed);
  assert.ok(s.draw||s.winners?.length===1);
  valid(s);games++;max=Math.max(max,steps);draws+=!!s.draw;
 }
 assert.equal(games,500);assert.ok(actions>50000&&restores>1000);
 assert.ok(seatCounts.every(x=>x>=100),'both players must win initiative in seeded games');
 console.log(JSON.stringify({game:40,games,actions,restores,max,draws,seatCounts}));
});
