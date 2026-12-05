'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/race');
const {harness}=require('./harness.cjs');
function expected(n){return n===2?[0,2]:n===3?[0,1,2]:[0,1,2,3];}

test('Game 37 Jawaker Ludo supports two, three and four active seats without phantom turns',()=>{
 for(const n of [2,3,4]){
  for(const quick of [false,true]){
   const s=Race.create({variant:'ludo',players:n,quick});
   const seats=expected(n);
   assert.equal(s.players,n);
   assert.deepEqual(Race.seats(s),seats);
   assert.ok(s.positions.every((a,p)=>seats.includes(p)?quick&&a[0]===0||!quick&&a[0]===-1:a.every(v=>v===-1)));
   for(let i=0;i<seats.length*4;i++){
    const current=s.turn;
    assert.ok(seats.includes(current),'inactive seat turn');
    assert.equal(s.phase,'roll');
    Race.act(s,current,'roll',()=>0.01);
    assert.equal(s.dice,1);
    const options=Race.choices(s,current);
    const picked=options.find(o=>o.id==='move:0')||options.find(o=>o.id==='pass');
    assert.ok(picked,'missing move/pass');
    Race.act(s,current,picked.id);
    assert.equal(s.turn,seats[(seats.indexOf(current)+1)%seats.length]);
   }
  }
 }
});

test('Game 37: third consecutive six rotates only through active seats',()=>{
 for(const n of [2,3,4]){
  const s=Race.create({variant:'ludo',players:n,quick:true});
  s.turn=expected(n).at(-1);s.phase='roll';s.sixes=2;
  const before=JSON.stringify(s.positions);
  Race.act(s,s.turn,'roll',()=>0.999);
  assert.equal(s.turn,expected(n)[0]);
  assert.equal(s.phase,'roll');
  assert.equal(s.sixes,0);
  assert.equal(JSON.stringify(s.positions),before);
 }
});

test('Game 37: Ludo UI switches 2/3/4 players, preserves quick mode on restart and localStorage reload',()=>{
 const store=new Map(),h=harness(store);
 h.click('[data-launch="ludo"]');
 assert.equal(h.state().players,4);
 h.click('[data-ludo-mode="quick"]');
 h.click('[data-new-ludo-mode="quick"]');
 h.click('[data-ludo-players="2"]');
 h.click('[data-new-ludo-players="2"]');
 assert.equal(h.state().players,2);
 assert.equal(h.state().quick,true);
 assert.deepEqual(h.state().positions[1],[-1,-1,-1,-1]);
 assert.deepEqual(h.state().positions[2],[0,-1,-1,-1]);
 h.click('[data-action="restart"]');
 h.click('[data-new-game="ludo"]');
 assert.equal(h.state().players,2);
 assert.equal(h.state().quick,true);
 const restored=harness(store);
 assert.equal(restored.state().players,2);
 assert.equal(restored.state().quick,true);
 restored.click('[data-action="resume"]');
 assert.ok(restored.document.querySelector('[data-ludo-players="3"]'));
});

test('Game 37: 60 seeded full games for each of two and three players terminate legally',()=>{
 for(const n of [2,3]){
  const allowed=expected(n);
  for(let seed=1;seed<=60;seed++){
   let value=(seed*1315423911+n)>>>0;
   const rand=()=>{value^=value<<13;value^=value>>>17;value^=value<<5;return(value>>>0)/4294967296;};
   const s=Race.create({variant:'ludo',players:n,quick:true});
   for(let i=0;i<6000&&s.phase!=='over';i++){
    assert.ok(allowed.includes(s.turn),'inactive player');
    assert.ok(Race.choices(s).length,'no legal turn options');
    Race.bot(s,rand);
    if(i%60===0) assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
   }
   assert.equal(s.phase,'over','game did not finish seed '+seed+' players '+n);
   assert.ok(allowed.includes(s.winners[0]));
   assert.ok(s.positions[s.winners[0]].some(v=>v===56));
  }
 }
});
