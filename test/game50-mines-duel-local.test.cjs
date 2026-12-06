'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../src/engines/mines-duel');
const START=1000000,clone=x=>JSON.parse(JSON.stringify(x));
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function oracle(s){
 assert.equal(s.variant,'jawaker-duel-local');
 assert.equal(s.width,10);assert.equal(s.height,25);assert.equal(s.bombs,40);
 assert.equal(s.boards.length,2);assert.equal(s.cells,s.boards[0].cells);
 assert.ok(s.timeRemaining>=0&&s.timeRemaining<=300);
 for(const [seat,b] of s.boards.entries()){
  assert.equal(b.cells.length,250);
  assert.equal(b.cells.filter(x=>x.mine).length,40,'mine count '+seat);
  assert.equal(b.cells.filter(x=>x.open&&!x.mine).length,b.opened);
  assert.equal(b.cells.filter(x=>x.open&&x.mine).length,b.hits);
  assert.equal(b.lives,3-b.hits);
  assert.equal(b.score,10*(b.opened-b.initialOpened)-100*b.hits);
  assert.equal(b.initialOpened,s.sharedOpening.length);
  for(let i=0;i<250;i++){
   const c=b.cells[i],near=D.adjacent(i);
   assert.equal(c.n,near.filter(j=>b.cells[j].mine).length,'mine number '+seat+'/'+i);
  }
  if(b.done)assert.equal(b.totalScore,b.score+b.bonus);
  assert.equal(s.scores[seat],b.done?b.totalScore:b.score);
 }
 for(let i=0;i<250;i++)assert.equal(s.boards[0].cells[i].mine,s.boards[1].cells[i].mine);
 for(const i of s.sharedOpening)assert.ok(s.boards.every(p=>p.cells[i].open&&!p.cells[i].mine));
 if(s.phase==='over'){
  assert.equal(s.draw,s.scores[0]===s.scores[1]);
  assert.deepEqual(s.winners,s.draw?[]:[s.scores[0]>s.scores[1]?0:1]);
 }
}
test('Game50 duel: seeded identical mines and identical shared opening; two boards are independent',()=>{
 const s=D.create({now:START,rand:seeded(7)});oracle(s);
 assert.ok(s.sharedOpening.length>=9);
 const index=s.boards[0].cells.findIndex(c=>!c.open&&!c.mine);
 assert.ok(index>=0);
 const old=clone(s.boards[1]);
 D.open(s,0,index,START+1000);
 assert.deepEqual(s.boards[1],old,'opponent board must not be changed');
 assert.ok(s.boards[0].score>=10);
 oracle(s);
});
test('Game50 duel: flags and chord operate only on the chosen seat',()=>{
 const s=D.create({now:START,rand:seeded(11)});
 const i=s.boards[0].cells.findIndex(c=>!c.open);
 const before=clone(s.boards[1]);
 D.flag(s,0,i,START+1000);assert.equal(s.boards[0].cells[i].flag,true);
 assert.deepEqual(s.boards[1],before);
 D.open(s,0,i,START+1100);assert.equal(s.boards[0].cells[i].flag,true);
 D.flag(s,0,i,START+1200);assert.equal(s.boards[0].cells[i].flag,false);
 assert.deepEqual(s.boards[1],before);
 oracle(s);
});
test('Game50 duel: three mine hits subtract 300, protect opponent score, and freeze dead seat',()=>{
 const s=D.create({now:START,rand:seeded(13)});
 const mines=s.boards[0].cells.flatMap((c,i)=>c.mine?[i]:[]).slice(0,3);
 const before=clone(s.boards[1]);
 mines.forEach((i,j)=>D.open(s,0,i,START+(j+1)*1000));
 assert.equal(s.boards[0].lives,0);
 assert.equal(s.boards[0].score,-300);
 assert.equal(s.boards[0].reason,'lives');
 assert.equal(s.boards[0].done,true);
 assert.equal(s.boards[0].bonus,297,'remaining seconds are included when the player run ends on life exhaustion');
 assert.equal(s.boards[0].totalScore,-3,'-300 mine penalty plus 297 remaining-time points');
 assert.deepEqual(s.boards[1],before);
 assert.equal(s.phase,'over','opponent already leads the saved total score');
 assert.deepEqual(s.winners,[1]);
 const frozen=JSON.stringify(s);
 D.open(s,1,mines[0],START+4000);D.tick(s,START+300000);
 assert.equal(JSON.stringify(s),frozen,'terminal must be immutable');
 oracle(s);
});
test('Game50 duel: simultaneous deadline compares points, determines tie, never grants timeout bonus',()=>{
 const s=D.create({now:START,rand:seeded(17)});
 D.tick(s,START+300000);
 assert.equal(s.phase,'over');assert.equal(s.draw,true);
 assert.deepEqual(s.winners,[]);assert.deepEqual(s.scores,[0,0]);
 assert.deepEqual(s.boards.map(b=>b.reason),['timeout','timeout']);
 const old=JSON.stringify(s);D.bot(s,START+301000);assert.equal(JSON.stringify(s),old);
 oracle(s);
});
test('Game50 duel: 250 seeded full 5-minute local bot sessions, independent score oracle and save/resume',()=>{
 let matches=0,draws=0,playerWins=0,botWins=0,saves=0;
 for(let seed=1;seed<=250;seed++){
  const random=seeded(5000+seed*71),botRand=seeded(8000+seed*89);
  let s=D.create({now:START,rand:random});
  for(let step=1;step<=305&&s.phase==='play';step++){
   const t=START+1000*step;
   const candidates=s.boards[0].cells.flatMap((c,i)=>!c.open&&!c.flag?[i]:[]);
   if(candidates.length&&!s.boards[0].done){
    const choice=candidates[Math.floor(random()*candidates.length)];
    D.open(s,0,choice,t);
   }
   if(s.phase==='play')D.bot(s,t,botRand);
   if(step%35===0){s=clone(s);s.cells=s.boards[0].cells;saves++;}
   D.tick(s,t);
  }
  if(s.phase==='play')D.tick(s,START+300000);
  assert.equal(s.phase,'over','full game terminal '+seed);
  assert.equal(s.scores.length,2);
  oracle(s);
  const old=JSON.stringify(s);
  D.flag(s,0,12,START+400000);D.bot(s,START+400000,botRand);
  assert.equal(JSON.stringify(s),old);
  matches++;if(s.draw)draws++;else if(s.winners.includes(0))playerWins++;else botWins++;
 }
 assert.equal(matches,250);
 assert.ok(playerWins+botWins+draws===250);
 console.log(JSON.stringify({mode:'shared-seed-two-board-local',matches,playerWins,botWins,draws,saves,scope:'not online Jawaker parity'}));
});

test('Game50 duel regression: live unfinished opponent score determines early winner',()=>{
 const s=D.create({now:START,rand:seeded(31)});
 const mines=s.boards[0].cells.flatMap((c,i)=>c.mine?[i]:[]).slice(0,3);
 D.open(s,1,mines[0],START+1000);
 D.open(s,1,mines[1],START+2000);
 assert.equal(s.boards[1].score,-200);
 assert.equal(s.boards[1].done,false);
 mines.forEach((i,j)=>D.open(s,0,i,START+299000+j));
 assert.equal(s.boards[0].bonus,1,'the exhausted seat receives only the one second still available');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[-299,-200]);
 assert.deepEqual(s.winners,[1]);
 oracle(s);
});

test('Game50 duel: a safe move immediately ends the match when it overtakes a finished opponent score',()=>{
 const s=D.create({now:START,rand:seeded(37)});
 // A completed player's saved score is immutable while the other seat keeps playing.
 Object.assign(s.boards[0],{done:true,reason:'lives',score:5,bonus:0,totalScore:5});
 s.scores=[5,0];
 const safe=s.boards[1].cells.findIndex(c=>!c.open&&!c.mine&&!c.flag);
 assert.ok(safe>=0);
 D.open(s,1,safe,START+1000);
 assert.ok(s.boards[1].score>5,'the safe reveal overtakes the saved score');
 assert.equal(s.phase,'over','resolve on the same action, not on a later clock tick');
 assert.deepEqual(s.winners,[1]);
 assert.deepEqual(s.scores,[5,s.boards[1].score]);
});

test('Game50 duel: a life-exhausted seat keeps its frozen time-bonused score while the opponent catches up',()=>{
 const s=D.create({now:START,rand:seeded(41)});
 const dead=s.boards[0],live=s.boards[1];
 dead.cells.filter(c=>!c.mine&&!c.open).slice(0,40).forEach(c=>c.open=true);
 dead.cells.filter(c=>c.mine).slice(0,3).forEach(c=>c.open=true);
 Object.assign(dead,{opened:dead.initialOpened+40,hits:3,lives:0,score:100,done:true,reason:'lives',bonus:200,totalScore:300});
 live.cells.filter(c=>!c.mine&&!c.open).slice(0,30).forEach(c=>c.open=true);
 Object.assign(live,{opened:live.initialOpened+30,hits:0,lives:3,score:300,done:false,reason:null,bonus:0,totalScore:0});
 s.scores=[300,300];
 D.tick(s,START+100000);
 assert.equal(s.timeRemaining,200);
 assert.equal(s.phase,'play','equal scores do not prematurely end the match');
 const frozen=dead.totalScore;
 D.tick(s,START+110000);
 assert.equal(dead.totalScore,frozen,"the finished player's time bonus and score cannot decay");
 assert.equal(s.phase,'play','the unfinished opponent can continue');
 const next=live.cells.findIndex(c=>!c.mine&&!c.open&&!c.flag);
 D.open(s,1,next,START+111000);
 assert.ok(live.score>frozen);
 assert.equal(s.phase,'over','the match ends as soon as the live score exceeds the saved score');
 assert.deepEqual(s.winners,[1]);
 assert.equal(dead.totalScore,frozen);
});

test('Game50 duel: life-exit score and remaining-time bonus are persisted while the opponent continues',()=>{
 const s=D.create({now:START,rand:seeded(43)});
 const dead=s.boards[0];
 dead.cells.filter(c=>!c.mine&&!c.open).slice(0,40).forEach(c=>c.open=true);
 dead.cells.filter(c=>c.mine).slice(0,2).forEach(c=>c.open=true);
 Object.assign(dead,{opened:dead.initialOpened+40,hits:2,lives:1,score:200});
 const finalMine=dead.cells.findIndex(c=>c.mine&&!c.open);
 assert.ok(finalMine>=0);
 D.open(s,0,finalMine,START+100000);
 assert.equal(dead.done,true);
 assert.equal(dead.score,100);
 assert.equal(dead.bonus,200);
 assert.equal(dead.totalScore,300);
 assert.equal(s.phase,'play','the opponent still has a chance to beat the saved total');
 assert.deepEqual(s.scores,[300,0],'the aggregate scoreboard must be saved immediately');
 oracle(s);
 D.tick(s,START+110000);
 assert.equal(dead.totalScore,300,'time passing cannot change a finished seat');
 assert.deepEqual(s.scores,[300,0],'the saved aggregate total remains frozen');
 oracle(s);
});

test('Game50 duel: invalid bot RNG leaves the entire live match untouched, including its clock',()=>{
 const invalid=[
  null,
  ()=>Number.NaN,
  ()=>Infinity,
  ()=>-0.01,
  ()=>1,
  ()=>('0.5'),
  ()=>{throw Error('bot source failed');}
 ];
 for(const [caseNumber,random] of invalid.entries()){
  const s=D.create({now:START,rand:seeded(330+caseNumber)});
  const before=JSON.stringify(s);
  assert.throws(()=>D.bot(s,START+60000,random),'bad RNG must throw in case '+caseNumber);
  assert.equal(JSON.stringify(s),before,'failed RNG must not change time, scores or revealed cells in case '+caseNumber);
  D.bot(s,START+60000,seeded(410+caseNumber));
  assert.equal(s.timeRemaining,240,'valid retry should advance the clock once');
  assert.equal(s.botActions,1,'valid retry should open exactly one target');
  oracle(s);
 }
});

test('Game50 duel: timeout settles without drawing RNG, and terminal bot calls are immutable',()=>{
 const s=D.create({now:START,rand:seeded(601)});
 const unavailable=()=>{throw Error('RNG should not run after timeout');};
 D.bot(s,START+300000,unavailable);
 assert.equal(s.phase,'over');
 assert.equal(s.timeRemaining,0);
 assert.deepEqual(s.boards.map(p=>p.reason),['timeout','timeout']);
 const terminal=JSON.stringify(s);
 D.bot(s,START+300001,unavailable);
 assert.equal(JSON.stringify(s),terminal);
 oracle(s);
});

test('Game50 duel: invalid seat or cell actions never advance clock, including past the deadline',()=>{
 const invalidCells=[undefined,null,-1,250,1.5,Number.NaN,'42'];
 const actions=['open','flag','chord'];
 for(const action of actions){
  const s=D.create({now:START,rand:seeded(900+actions.indexOf(action))});
  const validCell=action==='chord'?s.boards[0].cells.findIndex(c=>c.open&&c.n>0):s.boards[0].cells.findIndex(c=>!c.open&&!c.flag);
  assert.ok(validCell>=0);
  const before=JSON.stringify(s);
  for(const seat of [-1,2,null,'0',Number.NaN]){
   D[action](s,seat,validCell,START+300000);
   assert.equal(JSON.stringify(s),before,action+' invalid seat='+seat);
  }
  for(const cell of invalidCells){
   D[action](s,0,cell,START+300000);
   assert.equal(JSON.stringify(s),before,action+' invalid cell='+cell);
  }
  // A valid action at the deadline still finalizes the match without
  // revealing a mine, awarding points, or consuming a flag.
  D[action](s,0,validCell,START+300000);
  assert.equal(s.phase,'over',action+' must settle expired clock on valid action');
  assert.equal(s.timeRemaining,0);
  assert.deepEqual(s.boards.map(x=>x.reason),['timeout','timeout']);
  oracle(s);
 }
});
