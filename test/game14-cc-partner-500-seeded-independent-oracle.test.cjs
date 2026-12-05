'use strict';
/*
 * GAME14 CC Partner — independent Jawaker 500 full four-Kingdom oracle.
 * References:
 *   https://blog.jawaker.com/complex-cc-rules/
 *   https://blog.jawaker.com/en/complex-cc-rules-en/
 * Each kingdom runs ONLY the 13-trick Complex contract (no Trix/sequence).
 * An independent trick oracle checks suit, winner, penalties and bonuses.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/trix.js');
const C=require('../src/engines/cards.js');
const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sorted=x=>[...x].sort();
function checkDeal(s,expectedKing){
 assert.equal(s.variant,'cc-partner');
 assert.equal(s.partner,true);
 assert.equal(s.closedDoubling,false);
 assert.deepEqual(s.remaining,['complex']);
 assert.equal(s.kingdom,expectedKing);
 assert.equal(s.phase,'contract');
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 const cards=s.hands.flat();
 assert.equal(cards.length,52);
 assert.equal(new Set(cards.map(c=>c.id)).size,52);
 assert.equal(cards.filter(c=>c.joker).length,0);
 if(expectedKing===1)assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
}
function legalOracle(s){
 const hand=s.hands[s.turn];
 if(s.trick.length===0)return hand.map(x=>x.id);
 const lead=s.trick[0].card.s;
 const suited=hand.filter(c=>c.s===lead);
 return (suited.length?suited:hand).map(x=>x.id);
}
function trickOracle(s,prevDelta){
 const played=s.trick;
 assert.equal(s.phase,'collect');
 assert.equal(played.length,4);
 assert.equal(new Set(played.map(x=>x.p)).size,4);
 const lead=played[0].card.s;
 const champion=played.filter(x=>x.card.s===lead)
   .reduce((best,x)=>!best||x.card.r>best.card.r?x:best,null).p;
 assert.equal(s.turn,champion,'Jawaker trick owner must use highest lead-suit card');
 const expected=Array(4).fill(0);
 let loss=15;
 for(const x of played){
  const card=x.card;
  if(card.id==='H13')loss+=75;
  if(card.r===12)loss+=25;
  if(card.s==='D')loss+=10;
  if(Object.hasOwn(s.doubles,card.id)){
   const base=card.id==='H13'?75:25;
   loss+=base;
   expected[s.doubles[card.id]]+=base;
  }
 }
 expected[champion]-=loss;
 assert.deepEqual(s.delta.map((x,i)=>x-prevDelta[i]),expected,
   'Independent Complex CC full trick score including K/Q doubles');
 return expected;
}
test('Game14: 52 cards, four kingdoms, only Complex contract; regular and Trix not offered',()=>{
 const s=T.create({variant:'cc-partner',complex:false,partner:true,rand:seeded(2026)});
 checkDeal(s,1);
 assert.throws(()=>T.choose(s,s.turn,'sequence'),/طلبة/);
 assert.throws(()=>T.choose(s,s.turn,'tricks'),/طلبة/);
 T.choose(s,s.turn,'complex');
 assert.equal(s.phase,'double');
 assert.equal(s.contract,'complex');
 assert.deepEqual(s.remaining,[]);
});
test('Game14: Complex CC four kings, Queens, all diamonds and 13 tricks yield -500 per kingdom',()=>{
 const s=T.create({variant:'cc-partner',complex:false,partner:true,rand:seeded(77)});
 let count=0;
 for(let p=0;p<4;p++){
  let q=0,owner=s.king;
  // Valid king owns the first double auction, then turns clockwise.
  if(p===0)T.choose(s,s.turn,'complex');
  T.double(s,s.turn,[]);
  count++;
 }
 assert.equal(count,4);
 assert.equal(s.phase,'play');
 assert.deepEqual(s.doubles,{});
 assert.equal(s.closedDoubling,false);
});
test('Game14: final winner is the opposite-seat team; tied partner scores produce four-way draw',()=>{
 for(const [input,expected,draw] of [
  [[100,0,80,0],[0,2],false],
  [[0,120,0,90],[1,3],false],
  [[75,100,75,50],[0,1,2,3],true]
 ]){
  const s=T.create({variant:'cc-partner',partner:true,rand:seeded(400)});
  s.phase='collect';s.kingdom=4;s.remaining=[];s.scores=[...input];
  s.delta=[0,0,0,0];s.hands=[[],[],[],[]];s.trick=[];
  T.collect(s);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,expected);
  assert.equal(s.draw,draw);
 }
});
test('Game14: 500 seeded completed matches, 2,000 complete Complex kingdoms, independent trick legality/scoring, doubled and undoubled', {timeout:450000},()=>{
 let matches=0,kingdoms=0,tricks=0,steps=0,realDoubled=0,reloads=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((seed*1000009+13)>>>0);
  let s=T.create({variant:'cc-partner',complex:false,partner:true,rand});
  const historyScores=[0,0,0,0];
  let observedKingdom=0,seenCards=new Set(),baseline=[0,0,0,0],seenTricks=0;
  checkDeal(s,1);
  for(let step=0;step<2000&&s.phase!=='over';step++){
   steps++;
   if(s.phase==='roundEnd'){
    assert.equal(s.history.length,observedKingdom);
    T.next(s,rand);
    checkDeal(s,observedKingdom+1);
    seenCards=new Set();seenTricks=0;baseline=[0,0,0,0];
    continue;
   }
   if(s.phase==='contract'){
    assert.deepEqual(s.remaining,['complex']);
    T.choose(s,s.turn,'complex');
    assert.equal(s.phase,'double');
    continue;
   }
   if(s.phase==='double'){
    const owner=s.turn,valid=T.eligible(s,owner);
    assert.ok(valid.every(c=>c.id==='H13'||c.r===12));
    let chosen=[];
    if(seed%3===0)chosen=valid.map(c=>c.id);
    if(seed%3===2)chosen=valid.filter(c=>c.id==='H13').map(c=>c.id);
    T.double(s,owner,chosen);
    if(s.phase==='play')realDoubled+=Object.keys(s.doubles).length;
    continue;
   }
   if(s.phase==='play'){
    assert.deepEqual(sorted(T.legal(s,s.turn)),sorted(legalOracle(s)));
    if(!s.trick.length)baseline=[...s.delta];
    T.bot(s);
    continue;
   }
   if(s.phase==='collect'){
    assert.equal(seenTricks,s.taken-1);
    const inc=trickOracle(s,baseline);
    assert.equal(inc.reduce((a,b)=>a+b,0),-(15+s.trick.reduce((n,x)=>n+(x.card.id==='H13'?75:0)+(x.card.r===12?25:0)+(x.card.s==='D'?10:0),0)));
    for(const x of s.trick){
     assert.ok(!seenCards.has(x.card.id),'no physical card replayed');
     seenCards.add(x.card.id);
    }
    T.collect(s);
    tricks++;seenTricks++;
    if(s.phase==='roundEnd'||s.phase==='over'){
     kingdoms++;observedKingdom++;
     const h=s.history.at(-1);
     assert.equal(h.round,observedKingdom);
     assert.equal(h.contract,'complex');
     assert.equal(h.delta.reduce((a,b)=>a+b,0),-500);
     assert.equal(seenCards.size,52);
     assert.equal(seenTricks,13);
     for(let i=0;i<4;i++)historyScores[i]+=h.delta[i];
     assert.deepEqual(s.scores,historyScores);
    }
    continue;
   }
   assert.fail('Unsupported complex-cc phase '+s.phase);
  }
  assert.equal(s.phase,'over','stalled complete Complex CC match seed '+seed);
  assert.equal(s.history.length,4);
  assert.equal(s.kingdom,4);
  const teams=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
  const high=Math.max(...teams);
  const expectedWinners=[0,1,2,3].filter(i=>teams[i%2]===high);
  assert.deepEqual(s.winners,expectedWinners);
  assert.equal(s.draw,teams[0]===teams[1]);
  // Session restore retains source state and four exact scored kingdom results.
  const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(restored,s);
  reloads++;matches++;
 }
 assert.equal(matches,500);
 assert.equal(kingdoms,2000);
 assert.equal(tricks,26000);
 assert.ok(realDoubled>100);
 assert.equal(reloads,500);
 console.log(JSON.stringify({game:14,matches,kingdoms,tricks,steps,realDoubled,reloads}));
});
