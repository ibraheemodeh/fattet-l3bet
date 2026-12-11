'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/race');
const {harness}=require('./harness.cjs');

const seeded=seed=>{let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};};

test('Game 37 Jawaker quick Ludo initializes one pawn outside the base for each player',()=>{
 const normal=Race.create({variant:'ludo'});
 const quick=Race.create({variant:'ludo',quick:true});
 assert.equal(normal.quick,undefined);
 assert.ok(normal.positions.every(a=>a.every(p=>p===-1)));
 assert.equal(quick.quick,true);
 assert.equal(quick.phase,'roll');
 assert.ok(quick.positions.every(a=>a.length===4&&a[0]===0&&a.slice(1).every(p=>p===-1)));
 assert.deepEqual(quick.positions.map((a,p)=>Race.absolute(quick,p,a[0])),[0,13,26,39]);
});

test('Game 37 quick first single pawn reaching exact finish wins; regular mode still requires all four',()=>{
 const quick=Race.create({variant:'ludo',quick:true});
 quick.positions[0][0]=55;quick.phase='move';quick.turn=0;quick.dice=1;
 assert.ok(Race.choices(quick).some(o=>o.id==='move:0'));
 Race.act(quick,0,'move:0');
 assert.equal(quick.phase,'over');
 assert.deepEqual(quick.winners,[0]);
 assert.equal(quick.positions[0][0],56);

 const normal=Race.create({variant:'ludo'});
 normal.positions[0][0]=55;normal.phase='move';normal.turn=0;normal.dice=1;
 Race.act(normal,0,'move:0');
 assert.notEqual(normal.phase,'over');
 assert.deepEqual(normal.positions[0],[56,-1,-1,-1]);

 const tooFar=Race.create({variant:'ludo',quick:true});
 tooFar.positions[0][0]=54;tooFar.phase='move';tooFar.turn=0;tooFar.dice=4;
 assert.equal(Race.step(tooFar,0,0,0,4),null);
});

test('Game 37 third consecutive six forfeits the move in quick Ludo',()=>{
 const s=Race.create({variant:'ludo',quick:true});
 for(let i=0;i<2;i++){
  Race.act(s,0,'roll',()=>0.999);
  assert.equal(s.dice,6);
  Race.act(s,0,'move:0');
  assert.equal(s.turn,0);
 }
 const before=JSON.stringify(s.positions);
 Race.act(s,0,'roll',()=>0.999);
 assert.equal(JSON.stringify(s.positions),before);
 assert.equal(s.turn,1);
 assert.equal(s.sixes,0);
 assert.equal(s.phase,'roll');
});

test('Game 37 quick-mode selection, restart and saved localStorage state survive DOM reload',()=>{
 const storage=new Map(),h=harness(storage);
 h.click('[data-launch="ludo"]');
 assert.equal(h.state().quick,undefined);
 h.click('[data-ludo-mode="quick"]');
 h.click('[data-new-ludo-mode="quick"]');
 assert.equal(h.state().quick,true);
 assert.ok(h.state().positions.every(a=>a[0]===0));
 h.click('[data-action="restart"]');
 h.click('[data-new-game="ludo"]');
 assert.equal(h.state().quick,true);
 const fresh=harness(storage);
 assert.equal(fresh.state().quick,true);
 fresh.click('[data-action="resume"]');
 assert.ok(fresh.document.querySelector('[data-ludo-mode="normal"]'));
});

test('Game 37: 500 seeded full quick matches, four seats, legal terminal outcomes and JSON persistence',()=>{
 let steps=0;
 for(let seed=1;seed<=500;seed++){
  const s=Race.create({variant:'ludo',quick:true}),rand=seeded(seed);
  for(let i=0;i<5000&&s.phase!=='over';i++){
   const options=Race.choices(s);
   assert.ok(options.length>0,'no choices seed '+seed+' step '+i);
   assert.ok(options.every(o=>typeof o.id==='string'));
   Race.bot(s,rand);
   steps++;
   assert.ok(s.positions.every(a=>a.length===4&&a.every(v=>Number.isInteger(v)&&v>=-1&&v<=56)));
   assert.equal(JSON.parse(JSON.stringify(s)).quick,true);
   if(i%37===0){const saved=JSON.parse(JSON.stringify(s));assert.deepEqual(saved,s);}
  }
  assert.equal(s.phase,'over','quick match never completed seed '+seed);
  assert.equal(s.winners.length,1);
  assert.ok(s.winners[0]>=0&&s.winners[0]<4);
  assert.ok(s.positions[s.winners[0]].some(v=>v===56),'winner without finished pawn seed '+seed);
 }
 assert.ok(steps>500,'seeded match coverage');
});