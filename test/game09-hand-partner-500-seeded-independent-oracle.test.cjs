'use strict';
/**
 * Game09 — Hand Partnership (not Saudi), independent acceptance gates.
 * Rules: https://blog.jawaker.com/hand-rules/
 * Partner seats are (0,2) versus (1,3); only the team of the player
 * who goes out earns -30 (or -60 for hand). Opponents' hand values sum.
 * Never use the production scoring helper to calculate expected values.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
const {harness}=require('./harness.cjs');
const seeded=x=>()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};
const clone=s=>JSON.parse(JSON.stringify(s));
const physical=s=>[...s.hands.flat(),...s.stock,...s.discard,
 ...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];
const cardValue=c=>c.joker?15:c.r===14?11:c.r>=10?10:c.r;
function conservation(s){
 const arr=physical(s);
 assert.equal(arr.length,106,'all 106 physical cards must survive');
 assert.equal(new Set(arr.map(c=>c.id)).size,106,'duplicate physical cards');
 assert.equal(arr.filter(c=>c.joker).length,2);
}
function checkDeal(s){
 assert.equal(s.variant,'hand-partner');
 assert.equal(s.partner,true);
 assert.equal(s.hands.length,4);
 assert.equal(s.players,4);
 assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),[14,14,14,15]);
 assert.equal(s.hands[s.turn].length,15);
 assert.equal(s.phase,'discardFirst');
 assert.equal(s.threshold,51);
 conservation(s);
}
function checkHistory(s,previous,expectedRound){
 const h=s.history.at(-1);
 assert.equal(h.round,expectedRound);
 assert.equal(h.delta.length,4);
 assert.deepEqual(s.scores,previous.map((v,p)=>v+h.delta[p]));
 if(h.winner===null){assert.deepEqual(h.delta,[0,0,0,0]);return;}
 const w=h.winner,mult=s.openedTurn[w]===s.turnNumber&&!s.added[w]?2:1;
 const independent=s.hands.map((hand,p)=>p===w?-30*mult:
  p%2===w%2?0:
  (s.opened[p]?hand.reduce((sum,c)=>sum+cardValue(c),0):100)*mult);
 assert.deepEqual(h.delta,independent,'published Jawaker partnership score');
 assert.equal(h.delta[w]+h.delta[(w+2)%4],-30*mult,'winner TEAM gets reward only once');
 const opponents=[(w+1)%4,(w+3)%4];
 assert.equal(h.delta[opponents[0]]+h.delta[opponents[1]],
  independent[opponents[0]]+independent[opponents[1]]);
}
test('Game09: 500 full five-round partnership matches, independent scoring and conservation',{timeout:480000},()=>{
 let matches=0,rounds=0,actions=0,reloads=0,winnerTeam0=0,winnerTeam1=0,completed=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded(1097*seed+910009);
  let s=R.create({variant:'hand-partner',rand});
  checkDeal(s);
  let oldScores=[0,0,0,0],seen=0,steps=0;
  while(s.phase!=='over'&&steps++<30000){
   if(s.phase==='roundEnd'){
    R.next(s,rand);checkDeal(s);oldScores=[...s.scores];
    continue;
   }
   R.bot(s,rand);actions++;
   assert.equal(s.partner,true);
   assert.ok(s.turn>=0&&s.turn<4);
   if(steps%121===0){
    conservation(s);s=clone(s);reloads++;
   }
   if(s.history.length>seen){
    checkHistory(s,oldScores,seen+1);
    const w=s.history.at(-1).winner;
    if(w!==null){completed++;if(w%2===0)winnerTeam0++;else winnerTeam1++;}
    seen=s.history.length;rounds++;
   }
  }
  assert.equal(s.phase,'over','match stalled seed='+seed);
  assert.equal(s.history.length,5);
  assert.equal(s.round,5);
  const sums=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
  const min=Math.min(...sums);
  assert.deepEqual(s.winners,[0,1,2,3].filter(p=>sums[p%2]===min));
  assert.equal(s.draw,sums[0]===sums[1]);
  conservation(s);matches++;
 }
 assert.equal(matches,500);assert.equal(rounds,2500);
 assert.ok(actions>15000);assert.ok(reloads>0);
 assert.ok(winnerTeam0>0&&winnerTeam1>0&&completed>0);
 console.log(JSON.stringify({matches,rounds,actions,reloads,winnerTeam0,winnerTeam1,completed}));
});
test('Game09: independent golden partnership totals, hand doubles, opposite winners and draw',()=>{
 const cases=[
  {winner:0,instant:false,expected:[-30,100,0,26],team:[-30,126],winners:[0,2]},
  {winner:0,instant:true, expected:[-60,200,0,52],team:[-60,252],winners:[0,2]},
  {winner:3,instant:false,expected:[26,0,100,-30],team:[126,-30],winners:[1,3]}
 ];
 for(const c of cases){
  const s=R.create({variant:'hand-partner',rand:seeded(53)});
  s.hands=[
   c.winner===0?[]:[{id:'A',r:14,s:'D'},{id:'J',joker:true,r:16,s:'R'}],
   [{id:'2',r:2,s:'S'}],
   [{id:'5',r:5,s:'H'}],
   c.winner===3?[]:[{id:'A3',r:14,s:'C'},{id:'J3',joker:true,r:15,s:'B'}]
  ];
  s.opened=c.winner===0?[true,false,false,true]:[true,false,false,true];
  s.openedTurn=[null,null,null,null];
  s.openedTurn[c.winner]=c.instant?8:7;
  s.turnNumber=8;
  s.added=[false,false,false,false];
  s.round=5;
  R.finish(s,c.winner);
  assert.deepEqual(s.history[0].delta,c.expected);
  assert.deepEqual([s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]],c.team);
  assert.deepEqual(s.winners,c.winners);
  assert.equal(s.draw,false);
 }
 const tie=R.create({variant:'hand-partner'});
 tie.round=5;tie.turnNumber=3;tie.openedTurn=[1,null,null,null];
 tie.hands=[[],[{id:'x',r:8,s:'S'}],[{id:'y',r:5,s:'H'}],[{id:'z',r:5,s:'D'}]];
 tie.opened=[true,false,false,false];tie.scores=[30,-200,0,0];
 R.finish(tie,0);
 assert.deepEqual(tie.winners,[0,1,2,3]);
 assert.equal(tie.draw,true);
});
test('Game09: real local DOM exposes two team scores, four seats and preserved round state',()=>{
 const h=harness();
 h.click('[data-page="library"]');h.click('[data-launch="hand-partner"]');
 let s=h.state();
 assert.equal(s.variant,'hand-partner');
 assert.equal(s.partner,true);
 assert.equal(s.hands.length,4);
 assert.equal(h.document.querySelectorAll('.scoreboard .score-team').length,2);
 assert.match(h.document.querySelector('.scoreboard').textContent,/أنت وليان/);
 assert.match(h.document.querySelector('.scoreboard').textContent,/عمر وسامي/);
 assert.equal(h.document.querySelectorAll('[data-hand-players]').length,0);
 assert.deepEqual(h.errors,[]);
 const copy=harness(h.storage);
 copy.click('[data-action="resume"]');
 assert.deepEqual(copy.state(),s);
 assert.equal(copy.document.querySelectorAll('.scoreboard .score-team').length,2);
 copy.eval("active.state.scores=[10,20,30,40];after();");
 assert.match(copy.document.querySelector('.scoreboard').textContent,/40/);
 assert.match(copy.document.querySelector('.scoreboard').textContent,/60/);
 assert.deepEqual(copy.errors,[]);
});
test('Game09: partner cannot pool 51 opening points across teammates',()=>{
 const s=R.create({variant:'hand-partner'});
 const mk=(id,r,suit)=>({id,r,s:suit});
 s.turn=0;s.phase='meld';s.opened[2]=true;
 s.hands[0]=[mk('a',10,'H'),mk('b',11,'H'),mk('c',12,'H'),mk('d',2,'S')];
 R.stage(s,0,['a','b','c']);
 assert.throws(()=>R.commit(s,0),/51|٥١/);
 assert.equal(s.opened[0],false);
});
