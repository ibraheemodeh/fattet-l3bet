'use strict';
/* Game39 Jawaker published Mahbooseh rules and official mandatory-higher-die correction.
 * https://blog.jawaker.com/mahboseh-rules/
 * https://blog.jawaker.com/en/mahboseh-rules-en/
 * https://blog.jawaker.com/tawla-fix/
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../src/engines/backgammon.js');
const {harness}=require('./harness.cjs');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const conserve=s=>{
 assert.equal(s.points.length,24);
 assert.equal(s.points.reduce((n,a)=>n+a.length,0)+s.off[0]+s.off[1]+s.bar[0]+s.bar[1],30);
 for(const p of [0,1])assert.equal(s.points.flat().filter(v=>v===p).length+s.off[p]+s.bar[p],15);
 assert.deepEqual(s.bar,[0,0],'Mahbooseh must trap rather than hit');
};
const fixture=()=>{
 const s=B.create({variant:'mahbooseh',rand:seeded(3907)});
 s.points=Array.from({length:24},()=>[]);s.bar=[0,0];s.off=[0,0];s.turn=0;s.phase='move';s.remaining=[1];s.dice=[1];
 return s;
};
test('Game39: 24 points, 15 stones each, separate 1-die initiative, reroll ties and either seat can begin',()=>{
 const outcomes=new Set(),retries=new Set();
 for(let seed=1;seed<=200;seed++){
  const s=B.create({variant:'mahbooseh',rand:seeded(seed*137)});
  conserve(s);
  assert.equal(s.startTurn,s.turn);
  assert.ok(s.openingRolls.length>=1);
  for(const pair of s.openingRolls.slice(0,-1))assert.equal(pair[0],pair[1],'tie should reroll');
  const last=s.openingRolls.at(-1);assert.notEqual(last[0],last[1]);
  assert.equal(s.startTurn,last[0]>last[1]?0:1);
  outcomes.add(s.startTurn);if(s.openingRolls.length>1)retries.add('tie');
 }
 assert.deepEqual([...outcomes].sort(),[0,1]);assert.ok(retries.size>=1);
 const values=[.1,.1,.2,.9];let i=0;
 const retry=B.create({variant:'mahbooseh',rand:()=>values[i++]});
 assert.deepEqual(retry.openingRolls,[[1,1],[2,6]]);
 assert.equal(retry.startTurn,1);
});
test('Game39: single opponent checker is trapped, not hit; two opponents block, trapped piece cannot move',()=>{
 const s=fixture();s.off=[14,14];
 s.points[10]=[0];s.points[11]=[1];
 const choice=B.choices(s,0).find(x=>x.from===10&&x.to===11);
 assert.ok(choice,'legal move onto single opponent checker');
 B.act(s,0,choice.id);
 assert.deepEqual(s.points[11],[1,0],'opponent remains pinned beneath mover');
 assert.deepEqual(s.bar,[0,0]);
 conserve(s);
 // On opponent turn the lower checker must not be a legal source.
 s.phase='move';s.turn=1;s.remaining=[1];s.dice=[1];
 assert.ok(!B.choices(s,1).some(x=>x.from===11));
 const blocked=fixture();blocked.off=[14,13];blocked.points[10]=[0];blocked.points[11]=[1,1];
 assert.ok(!B.choices(blocked,0).some(x=>x.to===11),'two same-color opposing stones are safe');
});
test('Game39: a trapped home checker blocks ALL bearing off, while remaining legal internal home moves are possible',()=>{
 const s=fixture();s.off=[13,14];
 s.points[B.index(s,0,20)]=[0,1];s.points[B.index(s,0,22)]=[0];
 assert.equal(B.allHome(s,0),true);
 assert.equal(B.pinnedHome(s,0),true);
 assert.ok(B.choices(s,0).some(m=>m.to===B.index(s,0,23)),'other home checker should move');
 assert.ok(!B.choices(s,0).some(m=>m.to===24),'must not bear off with pinned stone in home');
 const free=fixture();free.off=[14,15];free.points[B.index(free,0,23)]=[0];
 assert.ok(B.choices(free,0).some(m=>m.to===24),'unblocked exact home bearing should remain legal');
});
test('Game39: exact and oversized bear-off checks respect farthest checker rule',()=>{
 const s=fixture();s.off=[13,15];s.points[B.index(s,0,20)]=[0];s.points[B.index(s,0,23)]=[0];
 s.remaining=[5];s.dice=[5];
 assert.ok(!B.choices(s,0).some(m=>m.to===24&&m.from===B.index(s,0,23)),'cannot bear a nearer checker while farther remains');
 assert.ok(B.choices(s,0).some(m=>m.to===24&&m.from===B.index(s,0,20)),'may bear off farthest checker with oversized die');
});
test('Game39: holding last opposing checker on original start ends game even if captor still has start checkers',()=>{
 const s=fixture();s.off=[13,14];
 s.points[B.index(s,0,0)]=[0];
 s.points[B.index(s,0,22)]=[0];
 s.points[B.index(s,1,0)]=[1];
 const m=B.choices(s,0).find(x=>x.from===B.index(s,0,22)&&x.to===B.index(s,1,0));
 assert.ok(m);
 B.act(s,0,m.id);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0]);
 assert.equal(s.heldStart,1);
 assert.equal(s.off[0],13,'must win without bearing off all 15');
 conserve(s);
});
test('Game39: held-start sudden win and non-start pinning are symmetric for both seats',()=>{
 for(const p of [0,1]){
  const q=1-p;
  const setup=(progressFrom,opponentProgress)=>{
   const s=B.create({variant:'mahbooseh',rand:seeded(39071+p)});
   s.points=Array.from({length:24},()=>[]);
   s.off=[14,14];s.bar=[0,0];s.turn=p;s.phase='move';
   s.dice=[1];s.remaining=[1];
   s.points[B.index(s,p,progressFrom)].push(p);
   s.points[B.index(s,q,opponentProgress)].push(q);
   conserve(s);
   return s;
  };
  const held=setup(22,0),start=B.index(held,q,0);
  const before=JSON.stringify(held),capture=B.choices(held,p)
   .find(m=>m.to===start&&m.die===1);
  assert.ok(capture,'last start checker should be trappable for seat '+p);
  assert.equal(held.phase,'move');
  assert.equal(JSON.stringify(held),before,'listing moves must not mutate state');
  // Persistence just before the winning action must produce the same result.
  const resumed=JSON.parse(JSON.stringify(held));
  B.act(held,p,capture.id);
  B.act(resumed,p,capture.id);
  assert.deepEqual(resumed,held);
  assert.equal(held.phase,'over');
  assert.deepEqual(held.winners,[p]);
  assert.equal(held.heldStart,q);
  assert.equal(held.pointsWon,2);
  assert.equal(held.off[p],14,'sudden victory must not require bearing all 15 off');
  conserve(held);

  const ordinary=setup(21,1),nonStart=B.index(ordinary,q,1);
  assert.notEqual(nonStart,B.index(ordinary,q,0));
  const pin=B.choices(ordinary,p).find(m=>m.to===nonStart&&m.die===1);
  assert.ok(pin,'ordinary lone opponent checker must be trappable');
  B.act(ordinary,p,pin.id);
  assert.notEqual(ordinary.phase,'over',
   'a checker trapped away from its start must not award sudden victory');
  assert.deepEqual(ordinary.points[nonStart],[q,p]);
  assert.equal(ordinary.heldStart,undefined);
  assert.equal(ordinary.winners,undefined);
  conserve(ordinary);
 }
});

test('Game39: double dice yield 4 legal steps; higher die mandatory if only 1 can move',()=>{
 const s=B.create({variant:'mahbooseh',rand:seeded(39)});
 const p=s.turn;
 B.roll(s,p,()=>.72);
 assert.deepEqual(s.dice,[5,5]);
 if(s.phase==='move')assert.deepEqual(s.remaining,[5,5,5,5]);
 const single=fixture();single.off=[14,15];single.points[B.index(single,0,22)]=[0];
 single.remaining=[2,5];single.dice=[2,5];
 const list=B.choices(single,0);
 assert.ok(list.length>0);
 assert.ok(list.every(m=>m.die===5),'larger die must be preferred when both cannot be played');
});
test('Game39: browser DOM exposes winner/initiative, native save restores original board',()=>{
 const storage=new Map(),h=harness(storage);
 h.click('[data-page="library"]');h.click('[data-launch="mahbooseh"]');
 assert.equal(h.state().kind,'backgammon');
 assert.equal(h.state().variant,'mahbooseh');
 assert.equal(h.state().startTurn,h.state().turn);
 assert.ok(h.document.querySelector('.mahbooseh-opening'));
 assert.equal(h.document.querySelectorAll('.bg-point').length,24);
 conserve(h.state());
 const restored=harness(storage);
 assert.equal(restored.state().startTurn,h.state().startTurn);
 assert.deepEqual(restored.state().openingRolls,h.state().openingRolls);
 restored.click('[data-action="resume"]');
 assert.ok(restored.document.querySelector('.bg-board'));
});
test('Game39: 500 seeded complete legal Mahbooseh matches, conserved stones, no forbidden bearing, native save/replay',{timeout:450000},()=>{
 let completed=0,win=0,draw=0,turns=0,restores=0,max=0;
 for(let seed=1;seed<=500;seed++){
  const random=seeded((seed*1000009+39)>>>0),original=Math.random;
  let s=B.create({variant:'mahbooseh',rand:random}),t=0;
  Math.random=random;
  try{
   for(;t<6000&&s.phase!=='over';t++){
    const before=s.turn,phase=s.phase;
    if(phase==='move'){
     const opts=B.choices(s,s.turn);
     if(B.pinnedHome(s,s.turn))assert.ok(!opts.some(m=>m.to===24),'pinned player bearing off');
    }
    B.bot(s);
    turns++;
    if(t%31===0){conserve(s);const snap=JSON.stringify(s);s=JSON.parse(snap);assert.equal(JSON.stringify(s),snap);restores++;}
    if(before!==s.turn)assert.ok(s.turn===0||s.turn===1);
   }
  }finally{Math.random=original;}
  assert.equal(s.phase,'over','match stalled seed '+seed);
  assert.ok(s.draw||s.winners?.length===1,'missing final winner/draw');
  conserve(s);completed++;win+=!s.draw;draw+=!!s.draw;max=Math.max(max,t);
 }
 assert.equal(completed,500);assert.ok(turns>10000&&restores>=500);
 console.log(JSON.stringify({game:39,matches:completed,actions:turns,wins:win,draws:draw,restores,maxSteps:max}));
});
