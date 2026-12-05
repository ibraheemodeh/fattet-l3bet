'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/solitaire-race');
const Solitaire=require('../src/engines/puzzles').Solitaire;
const START=1_000_000,clone=s=>JSON.parse(JSON.stringify(s));
const seeded=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
function check(s){
 assert.equal(s.variant,'jawaker-duel-local');
 assert.equal(s.kind,'solitaire');assert.equal(s.boards.length,2);
 assert.ok(s.timeRemaining>=0&&s.timeRemaining<=240);
 for(let p=0;p<2;p++){
  const x=s.boards[p],b=x.board;
  assert.equal(b.kind,'solitaire');
  assert.equal(b.stock.length+b.waste.length+
   b.tableau.reduce((n,c)=>n+c.length,0)+b.foundations.reduce((n,c)=>n+c.length,0),52,'52 cards seat '+p);
  assert.equal(new Set([...b.stock,...b.waste,...b.tableau.flat(),...b.foundations.flat()].map(c=>c.s+':'+c.r)).size,52,'unique pack');
  assert.equal(x.score,10*Race.foundationCount(b)-(b.penalty||0));
  assert.equal(s.scores[p],x.done?x.totalScore:x.score);
  if(x.done){
   assert.equal(x.board.phase,'over');
   assert.equal(x.totalScore,x.score+x.timeBonus);
   assert.ok(['timeout','submitted','solved'].includes(x.reason));
  }
 }
 if(s.phase==='over'){
  assert.equal(s.draw,s.scores[0]===s.scores[1]);
  assert.deepEqual(s.winners,s.draw?[]:[s.scores[0]>s.scores[1]?0:1]);
 }
}
test('Game46: two separate 52-card Solitaire decks, no opponent information/mutation leaks',()=>{
 const s=Race.create({now:START,rand:seeded(11)});
 check(s);assert.equal(s.deadlineAt,START+240000);
 const opponent=clone(s.boards[1]);
 Race.draw(s,0,START+1000);
 assert.equal(s.boards[0].board.waste.length,3);
 assert.deepEqual(s.boards[1],opponent);
 check(s);
});
test('Game46: official stock three-card draw and three free stock recycles; local score includes 20-point penalty',()=>{
 const s=Race.create({now:START,rand:seeded(17)});
 for(let i=0;i<8;i++)Race.draw(s,0,START+1000+i);
 assert.equal(s.boards[0].board.stock.length,0);
 assert.equal(s.boards[0].board.waste.length,24);
 for(let r=1;r<=4;r++){
  Race.draw(s,0,START+2000+r*100);
  for(let i=0;i<8;i++)Race.draw(s,0,START+3000+r*100+i);
 }
 assert.equal(s.boards[0].board.recycles,4);
 assert.equal(s.boards[0].board.penalty,20);
 assert.equal(s.scores[0],-20);
 check(s);
 const before=clone(s.boards[1]);
 Race.undo(s,0,START+4000);check(s);
 assert.deepEqual(s.boards[1],before);
 assert.equal(s.boards[0].board.penalty,20);
});
test('Game46: early human submission freezes own board and bot continues to deadline',()=>{
 const s=Race.create({now:START,rand:seeded(31)});
 Race.draw(s,0,START+2000);
 Race.finish(s,0,START+120000);
 assert.equal(s.boards[0].done,true);
 assert.equal(s.boards[0].reason,'submitted');
 assert.equal(s.boards[0].timeBonus,0,'zero foundations must earn zero time bonus');
 assert.equal(s.boards[0].totalScore,0);
 assert.equal(s.phase,'play','other contestant must be allowed to finish');
 const frozen=clone(s.boards[0]);
 for(let step=1;step<=8;step++)Race.bot(s,START+120000+step*1000);
 assert.deepEqual(s.boards[0],frozen);
 assert.ok(s.botActions>0);
 check(s);
 Race.tick(s,START+240000);
 assert.equal(s.phase,'over');
 assert.equal(s.boards[1].reason,'timeout');
 assert.equal(s.boards[1].timeBonus,0);
 check(s);
});
test('Game46: early double submission closes immediately with an objective points comparison',()=>{
 const s=Race.create({now:START,rand:seeded(37)});
 Race.finish(s,0,START+30000);
 Race.finish(s,1,START+45000);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[0,0],'instant no-progress submission cannot win by time');
 assert.deepEqual(s.winners,[]);
 assert.equal(s.draw,true);
 const before=JSON.stringify(s);
 Race.tick(s,START+500000);Race.bot(s,START+500000);Race.draw(s,1,START+500000);
 assert.equal(JSON.stringify(s),before,'completed race cannot be changed');
 check(s);
});
test('Game46: same-deadline tie, timeout winner, invalid seat and safe JSON replay',()=>{
 const s=Race.create({now:START,rand:seeded(41)});
 const copy=clone(s);
 Race.draw(s,2,START+1000);
 assert.deepEqual(s,copy,'invalid seat must not mutate');
 Race.tick(s,START+240000);
 assert.equal(s.phase,'over');assert.equal(s.draw,true);
 assert.deepEqual(s.scores,[0,0]);
 check(s);
});
test('Game46: 120 complete seeded four-minute local CPU sessions, card conservation and deterministic score oracle',()=>{
 let sessions=0,botActions=0,submissions=0,nonzeroScores=0;
 for(let seed=1;seed<=120;seed++){
  const rand=seeded(seed*3317),s=Race.create({now:START,rand});
  for(let t=1;t<=160&&s.phase==='play';t++){
   const at=START+t*1000;
   if(t%3===0&&!s.boards[0].done)Race.draw(s,0,at);
   if(t===80&&seed%3===0){Race.finish(s,0,at);submissions++;}
   if(s.phase==='play')Race.bot(s,at);
   if(t%27===0){check(s);assert.deepEqual(clone(s),s);}
  }
  if(s.phase==='play')Race.tick(s,START+240000);
  assert.equal(s.phase,'over');
  check(s);sessions++;botActions+=s.botActions;
  if(s.scores.some(v=>v!==0))nonzeroScores++;
 }
 assert.equal(sessions,120);
 assert.ok(botActions>1000);
 assert.ok(submissions>=35);
 assert.ok(nonzeroScores>0,'bot must sometimes score');
 console.log(JSON.stringify({game:46,sessions,botActions,submissions,nonzeroScores,mode:'local-proxy-not-official-Jawaker-scoring'}));
});

test('Game46 anti-exploit: time bonus never rewards zero foundations or exceeds elapsed remaining budget',()=>{
 const shape=n=>({foundations:[Array(n),[],[],[]]});
 assert.equal(Race.localTimeBonus(shape(0),240),0);
 assert.equal(Race.localTimeBonus(shape(1),240),4);
 assert.equal(Race.localTimeBonus(shape(1),120),2);
 assert.equal(Race.localTimeBonus(shape(52),240),240);
 assert.equal(Race.localTimeBonus(shape(52),0),0);
 for(let n=0;n<=52;n++)for(const remaining of [0,1,23,120,240]){
  const b=Race.localTimeBonus(shape(n),remaining);
  assert.ok(Number.isInteger(b)&&b>=0&&b<=remaining);
  if(n===0)assert.equal(b,0);
 }
});
