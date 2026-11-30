'use strict';
/* Game42 Jawaker published Sheesh Besh rules — independent home/bar/dice acceptance.
 https://blog.jawaker.com/sheeshbeesh-rules/
 https://blog.jawaker.com/en/sheeshbeesh-rules-en/
*/
const {test}=require('node:test'),assert=require('node:assert/strict');
const B=require('../src/engines/backgammon.js');
const {harness}=require('./harness.cjs');
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
function verify(s,seed){
 assert.equal(s.kind,'backgammon');assert.equal(s.variant,'shesh');
 assert.equal(s.points.length,24);assert.ok([0,1].includes(s.turn));
 for(const p of [0,1]){
  assert.equal(s.points.flat().filter(x=>x===p).length+s.bar[p]+s.off[p],15,'checker conservation seed '+seed+' p '+p);
  assert.ok(s.bar[p]>=0&&s.off[p]>=0);
 }
 for(const point of s.points)assert.ok(!point.some(x=>x===0)||!point.some(x=>x===1),'Shesh-Besh must hit and remove, not stack mixed opponents');
 assert.ok(Array.isArray(s.openingRolls)&&s.openingRolls.length>=1);
 const last=s.openingRolls.at(-1);
 assert.ok(last[0]!==last[1]);
 assert.equal(s.startTurn,last[0]>last[1]?0:1);
 for(const d of s.openingRolls.slice(0,-1))assert.equal(d[0],d[1]);
 if(s.phase==='over')assert.equal(s.off[s.winners[0]],15);
}
function fixture(){
 const s=B.create({variant:'shesh',rand:seeded(42001)});
 s.points=Array.from({length:24},()=>[]);s.bar=[0,0];s.off=[0,0];
 s.turn=0;s.phase='move';s.dice=[1];s.remaining=[1];return s;
}
test('Game42: 24 points, exactly 15 stones each in published backgammon starting setup',()=>{
 const starts=[0,0],ties=new Set();
 for(let seed=1;seed<=250;seed++){
  const s=B.create({variant:'shesh',rand:seeded(seed*919)});
  verify(s,seed);starts[s.startTurn]++;
  assert.deepEqual([0,11,16,18].map(i=>s.points[i].filter(x=>x===0).length),[2,5,3,5]);
  assert.deepEqual([23,12,7,5].map(i=>s.points[i].filter(x=>x===1).length),[2,5,3,5]);
  if(s.openingRolls.length>1)ties.add(true);
 }
 assert.ok(starts.every(x=>x>=60),'both seats win initiative');
 assert.ok(ties.size>0,'ties must reroll');
});
test('Game42: one-die-per-player contest, higher begins, repeated ties do not consume the opening move',()=>{
 const roll=[.1,.1,.2,.9];let i=0;
 const s=B.create({variant:'shesh',rand:()=>roll[i++]});
 assert.deepEqual(s.openingRolls,[[1,1],[2,6]]);
 assert.equal(s.turn,1);assert.equal(s.startTurn,1);
 assert.equal(s.phase,'roll');assert.deepEqual(s.dice,[]);
});
test('Game42: hit lone opposing checker; never hit a double-occupied point; bar reentry priority',()=>{
 const s=fixture();s.off=[14,14];s.points[10]=[0];s.points[11]=[1];
 const h=B.choices(s,0).find(m=>m.from===10&&m.to===11);
 assert.ok(h);B.act(s,0,h.id);
 assert.deepEqual(s.points[11],[0]);assert.deepEqual(s.bar,[0,1]);verify(s,42);
 s.turn=1;s.phase='move';s.remaining=[1,2];s.dice=[1,2];
 const legal=B.legal(s,1);
 assert.ok(legal.length>0,'opponent must have legal bar entry');
 assert.ok(legal.every(m=>m.from===-1),'bar must be entered before moving other checkers');
 const blocked=fixture();blocked.turn=1;blocked.phase='move';blocked.remaining=[1,2];blocked.dice=[1,2];
 blocked.bar=[0,1];blocked.off=[13,14];blocked.points[22]=[0,0];blocked.points[23]=[0,0];
 assert.deepEqual(B.legal(blocked,1),[],'entry onto two opponent checkers is blocked');
 const safe=fixture();safe.points[10]=[0];safe.points[11]=[1,1];safe.off=[14,13];
 assert.ok(!B.raw(safe,0,1).some(x=>x.from===10&&x.to===11));
});
test('Game42: two dice maximize played moves; when only one can be used choose the larger',()=>{
 const s=fixture();s.off=[14,15];s.points[23]=[0];
 s.remaining=[2,6];s.dice=[2,6];
 assert.deepEqual(B.legal(s).map(m=>m.die),[6]);
 const doubles=B.create({variant:'shesh',rand:seeded(423)});
 B.roll(doubles,doubles.turn,()=>.72);
 if(doubles.phase==='move')assert.deepEqual(doubles.remaining,[5,5,5,5]);
});
test('Game42: optional home moves, exact removal and farthest-only oversize',()=>{
 const s=fixture();s.off=[13,15];s.points[20]=[0];s.points[23]=[0];s.dice=[1];s.remaining=[1];
 assert.equal(B.allHome(s,0),true);
 assert.ok(B.choices(s,0).some(m=>m.from===20&&m.to===21),'home move must remain allowed');
 assert.ok(B.choices(s,0).some(m=>m.from===23&&m.to===24),'exact bearing must remain allowed');
 s.remaining=[5];s.dice=[5];
 const moves=B.choices(s,0);
 assert.ok(moves.some(m=>m.from===20&&m.to===24));
 assert.ok(!moves.some(m=>m.from===23&&m.to===24),'farther checker must be borne off first with oversized die');
 const outside=fixture();outside.off=[14,15];outside.points[17]=[0];outside.dice=[6];outside.remaining=[6];
 assert.equal(B.allHome(outside,0),false);
 assert.ok(!B.choices(outside,0).some(m=>m.to===24));
});
test('Game42: bearing off fifteenth checker determines winner and keeps 15 total stones',()=>{
 const s=fixture();s.off=[14,15];s.points[23]=[0];
 B.act(s,0,'23:24:1');
 assert.equal(s.phase,'over');assert.deepEqual(s.winners,[0]);assert.equal(s.off[0],15);
 verify(s,42);
});
test('Game42: original web DOM exposes opening dice, 24 points and localStorage resume',()=>{
 const h=harness();h.click('[data-page="library"]');h.click('[data-launch="shesh"]');
 const s=h.state();verify(s,42);
 assert.equal(h.document.querySelectorAll('.bg-board .bg-point').length,24);
 assert.ok(h.document.querySelector('.shesh-opening'));
 const restored=harness(h.storage);
 assert.deepEqual(restored.state().openingRolls,s.openingRolls);
 restored.click('[data-action="resume"]');
 assert.ok(restored.document.querySelector('.bg-board'));
});
test('Game42: 500 deterministic full legal matches, 15 checkers each, bar priority, no mixed points and JSON restore',{timeout:450000},()=>{
 let games=0,actions=0,restores=0,draws=0,seatStarts=[0,0],maxSteps=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+42)>>>0),original=Math.random;
  Math.random=rand;let s=B.create({variant:'shesh',rand}),t=0;
  seatStarts[s.startTurn]++;
  try{
   while(s.phase!=='over'&&t<8000){
    if(s.phase==='move'&&s.bar[s.turn]>0){
     assert.ok(B.choices(s).every(m=>m.from===-1),'bar entry compulsory');
    }
    B.bot(s);t++;actions++;
    if(t%33===0){verify(s,seed);const packed=JSON.stringify(s);s=JSON.parse(packed);assert.equal(JSON.stringify(s),packed);restores++;}
   }
  }finally{Math.random=original;}
  assert.equal(s.phase,'over','stalled shesh seed '+seed);verify(s,seed);
  assert.ok(s.winners?.length===1);games++;maxSteps=Math.max(maxSteps,t);draws+=!!s.draw;
 }
 assert.equal(games,500);assert.ok(actions>90000&&restores>1000);
 assert.ok(seatStarts.every(n=>n>100));
 console.log(JSON.stringify({game:42,games,actions,restores,draws,maxSteps,seatStarts}));
});
