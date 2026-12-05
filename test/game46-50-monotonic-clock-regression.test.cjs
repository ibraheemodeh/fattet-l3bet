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


test('Game48 Spider timed clock stays monotonic through rollback, save and voluntary finish',()=>{
 const Spider=require('../src/engines/spider.js');
 let s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(480)});
 Spider.tick(s,START+120000);assert.equal(s.timeRemaining,480);
 Spider.tick(s,START+1000);assert.equal(s.timeRemaining,480);
 s=clone(s);
 Spider.tick(s,START+200000);assert.equal(s.timeRemaining,400);
 Spider.stop(s,START+50000);
 assert.equal(s.phase,'over');assert.equal(s.timeRemaining,400);
 const frozen=JSON.stringify(s);
 Spider.tick(s,START+30000);assert.equal(JSON.stringify(s),frozen);
 const legacy=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(481)});
 delete legacy.timeRemaining;
 Spider.tick(legacy,START+1000);assert.equal(legacy.timeRemaining,599);
 Spider.tick(legacy,START);assert.equal(legacy.timeRemaining,599);
});

test('Game46 Solitaire local race cannot gain points or seconds after clock rollback',()=>{
 const Race=require('../src/engines/solitaire-race.js');
 let s=Race.create({now:START,rand:seeded(4600)});
 Race.tick(s,START+130000);assert.equal(s.timeRemaining,110);
 Race.tick(s,START+1000);assert.equal(s.timeRemaining,110);
 s=clone(s);
 Race.finish(s,0,START+5000);
 assert.equal(s.timeRemaining,110);
 assert.equal(s.boards[0].timeBonus,0);
 Race.tick(s,START+239000);assert.equal(s.timeRemaining,1);
 Race.tick(s,START+1000);assert.equal(s.timeRemaining,1);
 Race.tick(s,START+240000);
 assert.equal(s.phase,'over');assert.equal(s.timeRemaining,0);
 const frozen=JSON.stringify(s);
 Race.tick(s,START+9000);assert.equal(JSON.stringify(s),frozen);
 const legacy=Race.create({now:START,rand:seeded(4601)});
 delete legacy.timeRemaining;
 Race.tick(legacy,START+1000);assert.equal(legacy.timeRemaining,239);
 Race.tick(legacy,START);assert.equal(legacy.timeRemaining,239);
});

test('Game48 Spider rejects malformed undo checkpoints without consuming history or ticking the clock',()=>{
 const Spider=require('../src/engines/spider.js');
 const s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(482)});
 const cards=[...s.stock,...s.tableau.flat()];
 s.stock=cards.slice(1);
 s.tableau=Array.from({length:10},(_,i)=>i===0?[{...cards[0],up:true}]:[]);
 s.completed=[];
 Spider.move(s,0,0,1,START+3000);
 const valid=s.undos.at(-1);
 const runBad=raw=>{
  s.undos[s.undos.length-1]=raw;
  const before=clone(s);
  assert.throws(()=>Spider.undo(s,START+11000),/سجل تراجع العنكبوت غير صالح/);
  assert.deepEqual(s,before,'rejected undo must preserve both cards and saved clock');
 };
 runBad('{broken json');
 runBad('null');
 const duplicate=JSON.parse(valid);
 duplicate.stock[0]={...duplicate.stock[1]};
 runBad(JSON.stringify(duplicate));
 s.undos[s.undos.length-1]=valid;
 Spider.undo(s,START+12000);
 assert.equal(s.moves,0);assert.equal(s.undos.length,0);
 assert.equal(s.timeRemaining,588,'legitimate undo must not rewind the ten-minute clock');
 assert.equal(s.tableau[0].length,1);
 assert.equal(s.tableau[1].length,0);
});


test('Game48 Spider invalid moves and stock deals do not mutate a timed saved match',()=>{
 const Spider=require('../src/engines/spider.js');
 const s=Spider.create({variant:'jawaker-timed-practice',now:START,rand:seeded(483)});
 let before=clone(s);
 assert.throws(()=>Spider.move(s,0,0,0,START+601000),/انقل تسلسلًا/);
 assert.deepEqual(s,before,'illegal same-column move must not expire the match');
 s.stock.push(...s.tableau[0]);
 s.tableau[0]=[];
 before=clone(s);
 assert.throws(()=>Spider.draw(s,START+601000),/املأ الأعمدة الفارغة/);
 assert.deepEqual(s,before,'illegal stock deal must not consume the clock or mutate the deck');
});

test('Game48 Spider classic completed win cannot be undone into a live match',()=>{
 const Spider=require('../src/engines/spider.js');
 const s=Spider.create({rand:seeded(484)});
 const all=[...s.stock,...s.tableau.flat()];
 const rank=c=>c.r===14?1:c.r;
 const groups=Array.from({length:13},(_,i)=>all.filter(c=>rank(c)===i+1));
 const foundations=Array.from({length:8},(_,j)=>Array.from({length:13},(_,k)=>({...groups[12-k][j],up:true})));
 s.completed=foundations.slice(0,7);
 s.tableau=[foundations[7].slice(0,12),[foundations[7][12]],...Array.from({length:8},()=>[])];
 s.stock=[];s.undos=[];s.moves=0;
 Spider.move(s,1,0,0);
 assert.equal(s.phase,'over');assert.deepEqual(s.winners,[0]);
 assert.equal(s.undos.length,1);
 const frozen=clone(s);
 Spider.undo(s);
 assert.deepEqual(s,frozen,'terminal classic score and history must stay immutable');
});
