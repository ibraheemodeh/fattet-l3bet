'use strict';
/* Game29 Concan / Jawaker 2026 official published rules.
 * https://blog.jawaker.com/concan-rules/
 * https://blog.jawaker.com/en/concan-rules-en/
 * 106 cards, 2-5 solo or 4 partner, 14/15 opening, five rounds, 51/71
 * opening threshold, Joker 15 points, Hand doubles and final Concan.
 * Separate 500 fully played matches; independent physical and score oracle.
 */
const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/engines/rummy.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
function allCards(s){
 return [...s.hands.flat(),...s.stock,...s.discard,
 ...s.melds.flatMap(g=>g.cards),...s.pending.flatMap(g=>g.cards)];
}
const pts=c=>c.joker?15:c.r===14?11:Math.min(10,c.r);
function physical(s,players){
 assert.equal(s.kind,'rummy');assert.equal(s.variant,'concan');
 assert.equal(s.hands.length,players);assert.equal(s.players,players);
 assert.ok(s.turn>=0&&s.turn<players);
 assert.ok(s.opened.length===players&&s.scores.length===players);
 const all=allCards(s);
 assert.equal(all.length,106,'Every two-deck Concan card must be owned');
 assert.equal(new Set(all.map(c=>c.id)).size,106,'No duplicated physical card in Concan');
 assert.equal(all.filter(c=>c.joker).length,2);
 assert.ok(s.scores.every(Number.isFinite));
}
function scoreOracle(s,previousScores){
 const h=s.history.at(-1),winner=h.winner,hand=winner!==null&&
   s.openedTurn[winner]===s.turnNumber&&!s.added[winner];
 const expected=s.hands.map((cards,p)=>{
  if(winner===null)return s.opened[p]?cards.reduce((n,c)=>n+pts(c),0):100;
  if(p===winner)return -30;
  if(s.partner&&p%2===winner%2)return 0;
  return s.opened[p]?cards.reduce((n,c)=>n+pts(c),0):100;
 }).map(x=>hand?x*2:x);
 if(winner!==null&&h.concan&&s.round<5){
  for(let p=0;p<expected.length;p++)
   expected[p]=p===winner?-60:s.partner&&p%2===winner%2?0:200;
 }
 assert.deepEqual(h.delta,expected,'Independent Jawaker Concan card-score oracle');
 assert.deepEqual(s.scores,previousScores.map((n,p)=>n+expected[p]));
 assert.equal(h.round,s.round);
 assert.deepEqual(h.scores,s.scores);
 if(s.round===5&&s.phase==='over'){
  if(h.concan&&winner!==null&&s.concanDeclared?.[winner]){
   const w=s.partner?[winner%2,winner%2+2]:[winner];
   assert.deepEqual(s.winners,w);
  }else{
   const scores=s.partner?[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]]:s.scores;
   const min=Math.min(...scores);
   assert.deepEqual(s.winners,s.scores.map((_,p)=>scores[s.partner?p%2:p]===min?p:-1).filter(p=>p>=0));
  }
 }
}
test('Game29: physical 106-card Concan with four solo sizes or 4-seat partner and two thresholds',()=>{
 for(const players of [2,3,4,5])for(const openingThreshold of [51,71]){
  const s=R.create({variant:'concan',players,partner:false,openingThreshold,rand:seeded(players*100+openingThreshold)});
  physical(s,players);
  assert.equal(s.phase,'discardFirst');assert.equal(s.round,1);assert.equal(s.threshold,openingThreshold);
  assert.deepEqual(s.hands.map(h=>h.length).sort((a,b)=>a-b),
   Array(players-1).fill(14).concat([15]));
  assert.equal(s.stock.length,106-players*14-1);
 }
 for(const openingThreshold of [51,71]){
  const s=R.create({variant:'concan',players:4,partner:true,openingThreshold,rand:seeded(444+openingThreshold)});
  assert.equal(s.partner,true);physical(s,4);
 }
});
test('Game29: invalid Concan player count, partner size and threshold rejected',()=>{
 assert.throws(()=>R.create({variant:'concan',players:1}),/لاعبين|عدد/);
 assert.throws(()=>R.create({variant:'concan',players:6}),/لاعبين|عدد/);
 assert.throws(()=>R.create({variant:'concan',players:3,partner:true}),/أربعة/);
 assert.throws(()=>R.create({variant:'concan',players:4,openingThreshold:72}),/٥١|٧١/);
});
test('Game29: 500 complete five-round Concan matches across solo 2-5 and partnership, 51/71 thresholds',{timeout:450000},()=>{
 let matches=0,rounds=0,turns=0,restores=0,draws=0,totalScores=0,concanFinishes=0;
 const scenarios=[];
 for(const players of [2,3,4,5])for(const threshold of [51,71])
  scenarios.push({players,openingThreshold:threshold,partner:false});
 for(const openingThreshold of [51,71])
  scenarios.push({players:4,openingThreshold,partner:true});
 for(let j=0;j<scenarios.length;j++)for(let seed=1;seed<=50;seed++){
  const conf=scenarios[j],rand=seeded((seed*1000009+j*1009+29)>>>0);
  let s=R.create({...conf,variant:'concan',rand}),oldScores=[...s.scores],step=0,checked=0;
  physical(s,conf.players);
  for(;step<25000&&s.phase!=='over';step++){
   if(s.phase==='roundEnd'){
    R.next(s,rand);
    physical(s,conf.players);
    assert.equal(s.round,checked+1);
    oldScores=[...s.scores];continue;
   }
   const priorPhase=s.phase,priorRound=s.round;
   R.bot(s,rand);
   if(step%73===0){const json=JSON.stringify(s);s=JSON.parse(json);assert.equal(JSON.stringify(s),json);restores++;}
   if(step%19===0||['roundEnd','over'].includes(s.phase))physical(s,conf.players);
   if(['roundEnd','over'].includes(s.phase)){
    checked++;
    rounds++;scoreOracle(s,oldScores);
    oldScores=[...s.scores];
    if(s.history.at(-1).concan)concanFinishes++;
   }
   turns++;
  }
  assert.equal(s.phase,'over','Concan stuck scenario '+j+' seed '+seed);
  assert.equal(checked,5,'Concan must finish five complete rounds');
  assert.equal(s.history.length,5);
  assert.equal(s.round,5);
  assert.ok(s.draw||s.winners.length>0);
  if(s.draw)draws++;
  matches++;totalScores+=s.scores.reduce((a,b)=>a+b,0);
 }
 assert.equal(matches,500);assert.equal(rounds,2500);assert.ok(restores>500);
 console.log(JSON.stringify({game:29,matches,rounds,turns,restores,draws,totalScores,concanFinishes}));
});
