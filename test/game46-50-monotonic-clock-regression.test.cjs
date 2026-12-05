'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Mines,Solitaire}=require('../src/engines/puzzles.js');
const Duel=require('../src/engines/mines-duel.js');
const START=1000000;
const clone=v=>JSON.parse(JSON.stringify(v));
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};

test('Game50 Mines solo: a device clock rollback never awards lost seconds or score bonus',()=>{
 let s=Mines.create({variant:'jawaker-timed-practice',now:START});
 Mines.tick(s,START+120000);
 assert.equal(s.timeRemaining,180);
 Mines.tick(s,START+20000);
 assert.equal(s.timeRemaining,180,'older timestamps must not return elapsed seconds');
 s=clone(s);
 Mines.tick(s,START+200000);
 assert.equal(s.timeRemaining,100);
 Mines.tick(s,START+1000);
 assert.equal(s.timeRemaining,100);
 Mines.finish(s,START+150000);
 assert.equal(s.phase,'over');
 assert.equal(s.timeRemaining,100);
 assert.equal(s.timeBonus,100);
 assert.equal(s.totalScore,100);
 const final=JSON.stringify(s);
 Mines.tick(s,START+999);
 assert.equal(JSON.stringify(s),final,'terminal must remain frozen');
});

test('Game50 Mines duel: older events and bot decisions cannot rewind shared deadline',()=>{
 let s=Duel.create({now:START,rand:seeded(510)});
 Duel.tick(s,START+70000);
 assert.equal(s.timeRemaining,230);
 Duel.tick(s,START+1000);
 assert.equal(s.timeRemaining,230);
 s=clone(s);s.cells=s.boards[0].cells;
 Duel.tick(s,START+120000);
 assert.equal(s.timeRemaining,180);
 Duel.bot(s,START+45000,seeded(511));
 assert.equal(s.timeRemaining,180,'a valid bot action must not restore expired time');
 const safe=s.boards[0].cells.findIndex(c=>!c.open&&!c.mine&&!c.flag);
 assert.ok(safe>=0);
 Duel.open(s,0,safe,START+20000);
 assert.equal(s.timeRemaining,180,'a valid human reveal must preserve the monotonic timer');
 Duel.tick(s,START+300000);
 assert.equal(s.phase,'over');
 assert.equal(s.timeRemaining,0);
 const before=JSON.stringify(s);
 Duel.tick(s,START+8000);
 assert.equal(JSON.stringify(s),before,'finished duel cannot be resurrected');
});

test('Game46 Solitaire: out-of-order ticks, draw and undo preserve monotonic time',()=>{
 let s=Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:seeded(460)});
 Solitaire.tick(s,START+130000);
 assert.equal(s.timeRemaining,110);
 Solitaire.tick(s,START+20000);
 assert.equal(s.timeRemaining,110);
 s=clone(s);
 Solitaire.draw(s,START+50000);
 assert.equal(s.timeRemaining,110);
 assert.equal(s.waste.length,3);
 Solitaire.undo(s,START+30000);
 assert.equal(s.timeRemaining,110);
 assert.equal(s.stock.length,24);
 assert.equal(s.waste.length,0);
 Solitaire.tick(s,START+239000);
 assert.equal(s.timeRemaining,1);
 Solitaire.tick(s,START+100000);
 assert.equal(s.timeRemaining,1);
 Solitaire.finish(s,START+230000);
 assert.equal(s.phase,'over');
 assert.equal(s.remainingAtFinish,1,'finish cannot invent extra seconds after clock rollback');
 const frozen=JSON.stringify(s);
 Solitaire.tick(s,START+100);
 assert.equal(JSON.stringify(s),frozen);
});

test('Clock recovery: legacy saves missing timeRemaining use absolute deadline without NaN',()=>{
 const cases=[
  [Mines,Mines.create({variant:'jawaker-timed-practice',now:START}),300],
  [Solitaire,Solitaire.create({variant:'jawaker-timed-practice',now:START,rand:seeded(46)}),240],
  [Duel,Duel.create({now:START,rand:seeded(50)}),300]
 ];
 for(const [engine,s,duration] of cases){
  delete s.timeRemaining;
  engine.tick(s,START+1000);
  assert.equal(s.timeRemaining,duration-1);
  engine.tick(s,START);
  assert.equal(s.timeRemaining,duration-1,'reconstructed save must also be monotonic');
 }
});
