'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Mines}=require('../src/engines/puzzles');

test('Mines five-minute practice: 25×10 board, 40 bombs, 3 lives and absolute saved deadline',()=>{
 const s=Mines.create({variant:'jawaker-timed-practice',now:100000});
 assert.equal(s.kind,'mines');
 assert.equal(s.variant,'jawaker-timed-practice');
 assert.equal(s.width,10);assert.equal(s.height,25);
 assert.equal(s.bombs,40);assert.equal(s.lives,3);
 assert.equal(s.deadlineAt,400000);assert.equal(s.timeRemaining,300);
 Mines.tick(s,159001);
 assert.equal(s.timeRemaining,241);
 const restored=JSON.parse(JSON.stringify(s));
 Mines.tick(restored,399001);
 assert.equal(restored.timeRemaining,1);
 Mines.tick(restored,400000);
 assert.equal(restored.timeRemaining,0);
 assert.equal(restored.phase,'over');
 assert.equal(restored.timedOut,true);
 assert.equal(restored.timeBonus,0);
 assert.equal(restored.totalScore,0);
 assert.deepEqual(restored.winners,[]);
 const before=JSON.stringify(restored);
 Mines.open(restored,10,401000);
 Mines.flag(restored,11,401000);
 Mines.chord(restored,10,401000);
 Mines.finish(restored,401000);
 assert.equal(JSON.stringify(restored),before,'expired game must remain immutable');
});

test('Mines five-minute practice: safe squares +10, early finish adds exactly one point per remaining second',()=>{
 const s=Mines.create({variant:'jawaker-timed-practice',now:100000});
 s.started=true;
 s.cells[40].n=1;
 Mines.open(s,40,110000);
 assert.equal(s.opened,1);
 assert.equal(s.score,10);
 assert.equal(s.timeRemaining,290);
 Mines.open(s,40,110000);
 assert.equal(s.score,10,'already opened square must not double score');
 Mines.finish(s,160000);
 assert.equal(s.phase,'over');
 assert.equal(s.finishedEarly,true);
 assert.equal(s.timedOut,false);
 assert.equal(s.timeRemaining,240);
 assert.equal(s.timeBonus,240);
 assert.equal(s.totalScore,250);
 assert.deepEqual(s.winners,[],'solo practice cannot declare a competitive winner');
 Mines.finish(s,161000);
 assert.equal(s.totalScore,250,'finish cannot add bonus twice');
});

test('Mines five-minute practice: third mine consumes last life and records remaining-time bonus once',()=>{
 const s=Mines.create({variant:'jawaker-timed-practice',now:0});
 s.started=true;
 for(let i=0;i<3;i++)s.cells[i].mine=true;
 Mines.open(s,0,100000);
 Mines.open(s,1,100000);
 Mines.open(s,2,100000);
 assert.equal(s.hits,3);
 assert.equal(s.lives,0);
 assert.equal(s.score,-300);
 assert.equal(s.phase,'over');
 assert.equal(s.timeRemaining,200);
 assert.equal(s.timeBonus,200);
 assert.equal(s.totalScore,-100);
 assert.equal(s.finishedEarly,false);
 Mines.open(s,3,101000);
 assert.equal(s.score,-300);
});

test('Mines five-minute practice: revealing last safe square records victory and clock bonus',()=>{
 const s=Mines.create({variant:'jawaker-timed-practice',now:0});
 s.started=true;
 for(let i=0;i<40;i++)s.cells[i].mine=true;
 for(let i=40;i<249;i++){s.cells[i].open=true;s.opened++;s.score+=10;}
 s.cells[249].n=1;
 Mines.open(s,249,120000);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0]);
 assert.equal(s.opened,210);
 assert.equal(s.score,2100);
 assert.equal(s.timeRemaining,180);
 assert.equal(s.timeBonus,180);
 assert.equal(s.totalScore,2280);
});

test('Mines classic and untimed Jawaker practice remain untimed and unchanged',()=>{
 for(const opts of [{},{variant:'jawaker-competitive'}]){
  const s=Mines.create(opts);
  assert.equal(s.deadlineAt,undefined);
  assert.equal(s.timeRemaining,undefined);
  assert.equal(s.totalScore,undefined);
  Mines.tick(s,999999999);
  Mines.finish(s,999999999);
  assert.equal(s.phase,'play');
 }
});

test('Mines timed practice refuses malformed clock input',()=>{
 const s=Mines.create({variant:'jawaker-timed-practice',now:0});
 assert.throws(()=>Mines.tick(s,Number.NaN),/وقت/);
 s.deadlineAt=Number.NaN;
 assert.throws(()=>Mines.open(s,0,1000),/وقت/);
});

test('Mines five-minute practice: invalid cell actions cannot expire the match or change saved time',()=>{
 const start=100000,deadline=400000;
 const badCells=[undefined,null,-1,250,0.5,Number.NaN,'10'];
 for(const action of ['open','flag','chord']){
  const s=Mines.create({variant:'jawaker-timed-practice',now:start});
  if(action==='chord'){
   s.started=true;
   s.cells[42].open=true;
   s.cells[42].n=1;
  }
  const before=JSON.stringify(s);
  for(const index of badCells){
   Mines[action](s,index,deadline);
   assert.equal(JSON.stringify(s),before,action+' rejected invalid index '+index);
  }
  // Explicit timer ticks still expire the game without requiring any click.
  Mines.tick(s,deadline);
  assert.equal(s.phase,'over');
  assert.equal(s.timeRemaining,0);
  assert.equal(s.timedOut,true);
 }
});

test('Mines five-minute practice: corrupt initial clock is rejected before an unusable game can be saved',()=>{
 const bad=[Number.NaN,Infinity,-Infinity,'100000',true,{},()=>100000];
 for(const now of bad){
  assert.throws(()=>Mines.create({variant:'jawaker-timed-practice',now}),/وقت بداية/);
 }
 const valid=Mines.create({variant:'jawaker-timed-practice',now:100000});
 assert.equal(valid.deadlineAt,400000);
 assert.equal(valid.timeRemaining,300);
 // Untimed classic/competitive modes do not interpret optional timed options.
 for(const variant of ['classic','jawaker-competitive']){
  assert.equal(Mines.create({variant,now:'unused'}).deadlineAt,undefined);
 }
});
