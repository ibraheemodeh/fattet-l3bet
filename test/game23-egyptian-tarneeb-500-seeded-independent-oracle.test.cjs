'use strict';
/* Game23 Egyptian Tarneeb (مصراوي) official Jawaker:
   https://blog.jawaker.com/tarneeb-egyptian-rules/
   4 players, partner 0+2 and 1+3; 52 cards, 7-13 trick
   ranked-suit bids (clubs > spades > hearts > diamonds),
   special Dakak/Out of Call, doubles, 13 all 16/26,
   31/41 score to win. 500 independent full match oracles.
*/
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/engines/auction.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const suitRank=['D','H','S','C'];
function start(s,target){
 assert.equal(s.variant,'egyptian');assert.equal(s.partner,true);
 assert.equal(s.count,4);assert.equal(s.target,target);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 assert.ok(s.hands.flat().every(c=>!c.joker));
 assert.equal(s.phase,'auction');
}
function legal(s,p=s.turn){
 if(!s.trick.length)return s.hands[p].map(c=>c.id);
 const follow=s.hands[p].filter(c=>c.s===s.trick[0].card.s);
 return (follow.length?follow:s.hands[p]).map(c=>c.id);
}
function winner(s){
 const t=s.trick,lead=t[0].card.s;
 let best=t[0],power=-1;
 for(const x of t){
  const weight=x.card.s===s.trump?100+x.card.r:x.card.s===lead?x.card.r:0;
  if(weight>power){power=weight;best=x;}
 }
 return best.p;
}
function finish(s,oldScores,h,goal){
 const team=h.bidder%2,took=h.taken.reduce((n,v,p)=>n+(p%2===team?v:0),0);
 const expected=[0,0],enemy=1-team;
 if(took>=h.bid)expected[team]=took===13?(h.bid===13?26:16):took;
 else {expected[team]=h.bid===13?-16:-h.bid;expected[enemy]=13-took===13?16:13-took;}
 for(let p=0;p<2;p++)expected[p]*=h.multiplier;
 assert.deepEqual(s.history.at(-1).delta,expected,'Independent Egyptian Tarneeb scoring');
 assert.deepEqual(s.scores,oldScores.map((n,p)=>n+expected[p]));
 assert.equal(s.history.at(-1).bid,h.bid);
 assert.deepEqual(s.history.at(-1).taken,h.taken);
 const over=Math.max(...s.scores)>=goal;
 assert.equal(s.phase,over?'over':'roundEnd');
 if(over){
  const win=Math.max(...s.scores);
  assert.deepEqual(s.winners,[0,1,2,3].filter(p=>s.scores[p%2]===win));
 }
}
test('Game23: 52-card Egyptian Tarneeb, official 31 and selectable 41 goals, optional random dealer',()=>{
 for(const target of [31,41]){
  const s=A.create({variant:'egyptian',target,randomDealer:true,rand:seeded(100+target)});
  start(s,target);assert.ok(s.dealer>=0&&s.dealer<4);
  assert.equal(s.randomDealer,true);
 }
 const s=A.create({variant:'egyptian',target:61});
 assert.equal(s.target,31,'Egyptian official only 31/41, unlike Syrian 61');
});
test('Game23: same-amount suit ranking C > S > H > D; Dakak and out-of-call constraints',()=>{
 const s=A.create({variant:'egyptian',rand:seeded(204)});
 s.turn=0;s.phase='auction';s.bid=7;s.trump='D';s.bidder=1;
 s.dakak=[false,false,false,false];s.out=[false,false,false,false];
 const ids=A.choices(s,0).map(x=>x.id);
 for(const su of ['H','S','C'])assert.ok(ids.includes('bid:7:'+su));
 assert.ok(!ids.includes('bid:7:D'));
 s.trump='S';
 const ids2=A.choices(s,0).map(x=>x.id);
 assert.ok(ids2.includes('bid:7:C'));assert.ok(!ids2.includes('bid:7:H'));
 s.dakak[2]=true;
 const ids3=A.choices(s,0).map(x=>x.id);
 assert.ok(!ids3.includes('bid:7:C'));
 assert.ok(ids3.includes('bid:8:C'));
 s.out[0]=true;
 assert.ok(!A.choices(s,0).some(x=>x.id.startsWith('bid:')));
});
test('Game23: 13-trick shutout, bidder 13 special and doubling golden scores',()=>{
 for(const [bid,took,multiplier,expected] of [
  [7,7,1,[7,0]],[7,6,1,[-7,7]],
  [13,13,1,[26,0]],[13,12,1,[-16,1]],
  [9,13,1,[16,0]],[7,0,1,[-7,16]],
  [8,9,2,[18,0]]
 ]){
  const s=A.create({variant:'egyptian',rand:seeded(325)});
  s.bid=bid;s.bidder=0;s.trump='C';s.multiplier=multiplier;
  s.taken=[took,13-took,0,0];s.phase='play';s.scores=[0,0];
  A.end(s);
  assert.deepEqual(s.history.at(-1).delta,expected);
 }
});
test('Game23: 500 seeded complete Egyptian Tarneeb matches with independent bid, suit, trick and score oracle',{timeout:450000},()=>{
 let matches=0,rounds=0,tricks=0,actions=0,redraws=0,restores=0;
 for(let seed=1;seed<=500;seed++){
  const goal=seed%2?31:41,rnd=seeded((seed*1000009+23)>>>0);
  let s=A.create({variant:'egyptian',rand:rnd,target:goal,randomDealer:true});
  start(s,goal);
  let prevScore=[...s.scores],lastHistory=0;
  for(let step=0;step<21000&&s.phase!=='over';step++){
   actions++;
   if(s.phase==='roundEnd'){
    A.next(s,rnd);start(s,goal);prevScore=[...s.scores];
    lastHistory=s.history.length;
    continue;
   }
   if(s.phase==='play'){
    assert.deepEqual([...A.legal(s,s.turn)].sort(),[...legal(s)].sort());
    const hand=[...s.hands[s.turn]],player=s.turn;
    A.bot(s,rnd);
    const card=s.trick.at(-1)?.card;
    if(card)assert.ok(hand.some(c=>c.id===card.id));
    if(s.phase==='collect'){
     assert.equal(s.turn,winner(s));
     assert.equal(s.trick.length,4);
     tricks++;
    }
   }else if(s.phase==='collect'){
    const h={bid:s.bid,bidder:s.bidder,multiplier:s.multiplier,taken:[...s.taken]};
    A.collect(s);
    if(['roundEnd','over'].includes(s.phase)){
     assert.equal(s.history.length,lastHistory+1);
     finish(s,prevScore,h,goal);prevScore=[...s.scores];
     lastHistory=s.history.length;rounds++;
    }
   }else {
    const priorRound=s.round;
    A.bot(s,rnd);
    if(s.round>priorRound)redraws++;
   }
   if(step%331===0){
    const json=JSON.stringify(s);s=JSON.parse(json);
    assert.equal(JSON.stringify(s),json);restores++;
   }
  }
  assert.equal(s.phase,'over','Egyptian Tarneeb stalled seed '+seed);
  matches++;
 }
 assert.equal(matches,500);assert.ok(rounds>500);assert.ok(tricks>6500);assert.ok(restores>0);
 console.log(JSON.stringify({game:23,matches,rounds,tricks,actions,redraws,restores}));
});
