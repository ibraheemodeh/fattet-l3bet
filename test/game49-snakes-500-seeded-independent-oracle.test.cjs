'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Snakes}=require('../src/engines/puzzles');
const seedRand=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const clone=s=>JSON.parse(JSON.stringify(s));
// These fixtures pin the *local training layout* and do NOT claim the
// unpublished Jawaker board locations match these square numbers.
const jump={1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100,
 16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78};
const obstacle={13:'thorn',27:'trap',39:'push',58:'thorn',74:'trap',89:'push'};
const powers={7:'advance',18:'shield',32:'double',45:'storm',53:'reverse',69:'swap',83:'red'};
const allowed=Object.values(powers);
function oracle(s,p,from,land){
 if(land>100)return {to:from,obstacle:null,card:null};
 let to=land,seen=null,card=null;
 if(jump[land]>land&&!s.storm)to=jump[land];
 else if(jump[land]<land&&!s.shield)to=jump[land];
 if(obstacle[to]&&!s.shield){
  seen=obstacle[to];
  to=seen==='thorn'?Math.max(1,to-1):seen==='push'?Math.min(100,to+1):Math.max(1,to-5);
 }
 if(powers[to]&&!s.held[p])card=powers[to];
 return {to,obstacle:seen,card};
}
function check(s){
 const n=s.positions.length;
 assert.ok([2,4].includes(n));
 assert.equal(s.variant,'jawaker-practice');
 assert.ok(s.turn>=0&&s.turn<n);
 assert.ok(s.positions.every(x=>Number.isInteger(x)&&x>=0&&x<=100));
 assert.ok(s.held.length===n&&s.held.every(x=>x===null||allowed.includes(x)));
 assert.equal(s.phase==='over',Array.isArray(s.winners));
 if(s.phase==='over'){
  assert.equal(s.winners.length,1);
  assert.equal(s.positions[s.winners[0]],100);
 }
}
test('Game49: 500 complete 2/4 player practice matches with independent square/power oracle',()=>{
 const counts={};let totalRolls=0,totalPowers=0,totalSaves=0,finishes=0;
 for(let i=1;i<=500;i++){
  const players=i<=250?2:4,rand=seedRand(49000+i*1031);
  let s=Snakes.create({variant:'jawaker-practice',players});
  check(s);assert.deepEqual(s.positions,Array(players).fill(0));
  let rounds=0;
  while(s.phase==='play'&&rounds<15000){
   const p=s.turn;
   if(s.held[p]&&!s.usedPower){
    const power=s.held[p],steps=power==='advance'?1+Math.floor(rand()*3):1;
    const previous=clone(s);
    let prediction=power==='advance'?oracle({...s,held:s.held.map((x,k)=>k===p?null:x)},p,s.positions[p],s.positions[p]+steps):null;
    Snakes.activate(s,p,power,steps,rand);
    totalPowers++;counts[power]=(counts[power]||0)+1;
    assert.equal(s.usedPower,true);
    if(power==='advance'){
     const last=s.moves.at(-1);
     assert.deepEqual(last,{p,n:0,from:previous.positions[p],land:previous.positions[p]+steps,to:prediction.to,power,obstacle:prediction.obstacle,card:prediction.card});
     assert.equal(s.positions[p],prediction.to);
    }
    if(power==='red')assert.ok(s.held.every(x=>x===null));
    if(power==='swap')assert.deepEqual([...s.positions].sort((a,b)=>a-b),[...previous.positions].sort((a,b)=>a-b));
    if(s.phase==='over'){check(s);break;}
   }
   const from=s.positions[p],n=1+Math.floor(rand()*6),oldTurn=s.turn;
   const land=from+(s.activePower==='double'?2*n:n);
   const expected=oracle(s,p,from,land);
   const used=s.activePower??null;
   Snakes.roll(s,p,n);rounds++;totalRolls++;
   assert.deepEqual(s.moves.at(-1),{p,n,from,land,to:expected.to,obstacle:expected.obstacle,card:expected.card,power:used});
   assert.equal(s.positions[p],expected.to);
   if(expected.card)assert.equal(s.held[p],expected.card);
   if(s.phase==='play'){
    const next=(oldTurn+(used==='reverse'?-1:1)+players)%players;
    assert.equal(s.turn,next);
    assert.equal(s.usedPower,false);
    assert.equal(s.activePower,null);
    assert.equal(s.shield,false);
    assert.equal(s.storm,false);
    assert.equal(s.reverse,false);
   }
   check(s);
   if(rounds%43===0){s=clone(s);check(s);totalSaves++;}
  }
  assert.equal(s.phase,'over','no completed match at seed '+i);
  check(s);finishes++;
  assert.deepEqual(clone(s),s,'final save failed');
  const frozen=clone(s);
  assert.throws(()=>Snakes.roll(s,s.turn,1),/رمية غير صالحة/);
  assert.deepEqual(s,frozen,'terminal game was mutated');
 }
 for(const name of allowed)assert.ok(counts[name]>0,'untested power '+name);
 assert.equal(finishes,500);
 assert.ok(totalRolls>5000&&totalPowers>100&&totalSaves>100);
 console.log(JSON.stringify({game:49,matches:finishes,totalRolls,totalPowers,totalSaves,powers:counts}));
});
test('Game49: invalid player, dice, and power activations cannot mutate state',()=>{
 for(const players of [2,4]){
  const s=Snakes.create({variant:'jawaker-practice',players});
  const frozen=clone(s);
  for(const n of [0,7,1.5,NaN,Infinity,-2]){
   assert.throws(()=>Snakes.roll(s,0,n),/رمية غير صالحة/);
   assert.deepEqual(s,frozen);
  }
  assert.throws(()=>Snakes.activate(s,0,'double'),/لا يمكن/);
  assert.throws(()=>Snakes.activate(s,1,'shield'),/لا يمكن/);
  assert.deepEqual(s,frozen);
  s.held[0]='advance';
  const before=clone(s);
  for(const n of [0,4,2.5,NaN]){assert.throws(()=>Snakes.activate(s,0,'advance',n));assert.deepEqual(s,before);}
 }
});
