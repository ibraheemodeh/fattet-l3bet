'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Solitaire}=require('../src/engines/puzzles');
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const cards=s=>[...s.stock,...s.waste,...s.tableau.flat(),...s.foundations.flat()];
const now=1_000_000;

test('Solitaire timed practice: 240-second deadline survives serialization and expires exactly',()=>{
 const s=Solitaire.create({variant:'jawaker-timed-practice',now,rand:seeded(7)});
 assert.equal(s.deadlineAt,now+240000);
 assert.equal(s.timeRemaining,240);
 assert.equal(s.phase,'play');
 Solitaire.tick(s,now+999);
 assert.equal(s.timeRemaining,240);
 Solitaire.tick(s,now+1000);
 assert.equal(s.timeRemaining,239);
 Solitaire.tick(s,now+239001);
 assert.equal(s.timeRemaining,1);
 assert.equal(s.phase,'play');
 const saved=JSON.parse(JSON.stringify(s));
 Solitaire.tick(saved,now+240000);
 assert.equal(saved.timeRemaining,0);
 assert.equal(saved.phase,'over');
 assert.equal(saved.timedOut,true);
 assert.deepEqual(saved.winners,[]);
 assert.equal(cards(saved).length,52);
 const before=JSON.parse(JSON.stringify(saved));
 Solitaire.draw(saved,now+250000);
 Solitaire.undo(saved,now+250000);
 assert.deepEqual(saved,before,'expired trial must not be resurrected by move or undo');
});

test('Solitaire timed practice: undo reverses cards but never turns the clock backwards',()=>{
 const s=Solitaire.create({variant:'jawaker-timed-practice',now,rand:seeded(11)});
 const initialCards=cards(s).map(c=>c.id).sort();
 Solitaire.draw(s,now+3000);
 assert.equal(s.moves,1);
 assert.equal(s.waste.length,3);
 assert.equal(s.timeRemaining,237);
 Solitaire.undo(s,now+5500);
 assert.equal(s.moves,0);
 assert.equal(s.waste.length,0);
 assert.equal(s.stock.length,24);
 assert.equal(s.timeRemaining,235);
 assert.equal(s.deadlineAt,now+240000);
 assert.deepEqual(cards(s).map(c=>c.id).sort(),initialCards);
 Solitaire.draw(s,now+10000);
 assert.equal(s.timeRemaining,230);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
});

test('Solitaire timed practice: early finish records exact seconds but not invented score points',()=>{
 const s=Solitaire.create({variant:'jawaker-timed-practice',now});
 Solitaire.draw(s,now+3000);
 Solitaire.finish(s,now+220000);
 assert.equal(s.phase,'over');
 assert.equal(s.finishedEarly,true);
 assert.equal(s.timedOut,false);
 assert.equal(s.timeRemaining,20);
 assert.equal(s.remainingAtFinish,20);
 assert.deepEqual(s.winners,[]);
 const previous=JSON.parse(JSON.stringify(s));
 Solitaire.tick(s,now+240000);
 Solitaire.undo(s,now+240000);
 assert.deepEqual(s,previous);
});

test('Solitaire classic mode remains untimed: undo works in play, never after completion',()=>{
 const s=Solitaire.create({rand:seeded(81)});
 assert.equal(s.variant,undefined);
 assert.equal(s.deadlineAt,undefined);
 Solitaire.draw(s,now);
 assert.equal(s.phase,'play');
 assert.equal(s.waste.length,3);
 Solitaire.undo(s,now+1000);
 assert.equal(s.phase,'play');
 assert.equal(s.waste.length,0);
 assert.equal(s.stock.length,24);
 assert.equal(s.moves,0);
 Solitaire.draw(s,now+2000);
 s.phase='over';s.winners=[0];
 const finished=JSON.parse(JSON.stringify(s));
 Solitaire.undo(s,now+300000);
 assert.deepEqual(s,finished,'a completed Solitaire match must not be reopened by undo');
 assert.equal(s.timeRemaining,undefined);
});

test('Solitaire timed practice rejects malformed startup clocks before dealing or saving',()=>{
 const invalid=[Number.NaN,Infinity,-Infinity,'1000000',true,{},()=>1000000];
 for(const start of invalid){
  let calls=0;
  assert.throws(()=>Solitaire.create({variant:'jawaker-timed-practice',now:start,rand:()=>{calls++;return .5;}}),/وقت بداية السوليتير غير صالح/);
  assert.equal(calls,0,'invalid initial time must be rejected before shuffling');
 }
 const valid=Solitaire.create({variant:'jawaker-timed-practice',now,rand:seeded(46)});
 assert.equal(valid.deadlineAt,now+240000);
 assert.equal(valid.timeRemaining,240);
 assert.equal(valid.stock.length+valid.waste.length+valid.tableau.flat().length,52);
 for(const variant of ['classic',undefined]){
  const untimed=Solitaire.create({variant,now:'unused',rand:seeded(47)});
  assert.equal(untimed.deadlineAt,undefined,'untimed modes must remain unchanged');
 }
});
