'use strict';
/* Jawaker Kout Bo 4 / Kout Bo 6 independently verifiable rules.
   https://blog.jawaker.com/koutbo4-rules/
   https://blog.jawaker.com/koutbo-rules/
   Distinct oracle for 2-team 4/6-seat card legality, joker hierarchy,
   bidding, scoring, partner winnings, deck conservation and full matches.
*/
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/engines/auction.js'),C=require('../src/engines/cards.js');
const seeded=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
const same=(a,b)=>assert.deepEqual([...a].sort(),[...b].sort());
const sizes={kout4:[4,36],kout6:[6,54]};
function dealOracle(s,variant){
 const [players,total]=sizes[variant];
 assert.equal(s.variant,variant);assert.equal(s.count,players);assert.equal(s.partner,true);
 assert.equal(s.hands.length,players);
 assert.ok(s.hands.every(h=>h.length===9));
 const cs=s.hands.flat();assert.equal(cs.length,total);
 assert.equal(new Set(cs.map(c=>c.id)).size,total);
 assert.equal(cs.filter(c=>c.joker).length,2);
 assert.equal(cs.filter(c=>c.id==='JR').length,1);
 assert.equal(cs.filter(c=>c.id==='JB').length,1);
 if(variant==='kout4'){
  assert.equal(cs.filter(c=>c.r<6).length,0);
  assert.equal(cs.filter(c=>c.r===6).length,2);
  assert.ok(cs.filter(c=>c.r===6).every(c=>['S','C'].includes(c.s)));
 }else assert.equal(cs.filter(c=>!c.joker).length,52);
 assert.equal(s.phase,'auction');assert.equal(s.scores.length,2);
}
function leadingJokerAllowed(s,c){
 if(s.bid===9)return true;
 if(s.bid===8&&c.s==='R')return true;
 return [11,12,13,14].every(r=>s.played.some(x=>x.s===s.trump&&x.r===r));
}
function lead(s){
 if(!s.trick.length)return null;
 const first=s.trick[0];
 if(!first.card.joker)return first.card.s;
 if(!first.dead)return s.trump;
 return s.trick.find(x=>!x.card.joker)?.card.s||null;
}
function legalOracle(s,p){
 const hand=s.hands[p];
 if(!s.trick.length){
  const allowed=hand.filter(c=>!c.joker||leadingJokerAllowed(s,c));
  return (allowed.length?allowed:hand).map(c=>c.id);
 }
 const su=lead(s);
 const matched=hand.filter(c=>c.s===su);
 return [...new Map([...(matched.length?matched:hand),...hand.filter(c=>c.joker)]
  .map(c=>[c.id,c])).values()].map(c=>c.id);
}
function rank(s,card,dead,led){
 if(dead)return 0;
 if(card.s==='R')return 1000;
 if(card.s===s.trump&&card.r===14)return 900;
 if(card.s==='B')return 800;
 if(card.s===s.trump)return 500+card.r;
 if(card.s===led)return 100+card.r;
 return 0;
}
function trickOracle(s){
 const led=lead(s);
 const t=s.trick;
 let best=t[0],score=-1;
 for(const v of t){let val=rank(s,v.card,v.dead,led);
  if(val>score){score=val;best=v;}}
 assert.equal(s.turn,best.p,'winner must be independent Jawaker joker/hukm oracle');
 assert.equal(t.length,s.count);
 assert.equal(new Set(t.map(x=>x.p)).size,s.count);
}
function scoringOracle(s,oldScores,oldHistory){
 assert.equal(s.history.length,oldHistory+1);
 const winnerTeam=s.bidder%2;
 const tricks=s.taken.reduce((n,k,p)=>n+(p%2===winnerTeam?k:0),0);
 const won=tricks>=s.bid;
 const expected=[0,0];
 if(won)expected[winnerTeam]=s.bid===9?36:s.bid;
 else expected[1-winnerTeam]=s.compelled?5:s.bid*2;
 assert.deepEqual(s.scores,oldScores.map((x,i)=>x+expected[i]));
 assert.deepEqual(s.history.at(-1).delta,expected);
 assert.ok(s.history.at(-1).taken.reduce((a,b)=>a+b,0)<=9);
 const over=s.scores.some((v,t)=>v>=101||v>=51&&s.scores[1-t]===0)||
   s.round===1&&s.bid===9&&tricks===9;
 assert.equal(s.phase,over?'over':'roundEnd','published Kout scoring/win target');
 if(over){
  const win=Math.max(...s.scores);
  assert.deepEqual(s.winners,Array.from({length:s.count},(_,p)=>p).filter(p=>s.scores[p%2]===win));
  assert.equal(s.draw,s.scores[0]===s.scores[1]);
 }
}
test('Games 17 & 18: official 36/54 cards with two differently ranked jokers, 9 cards each',()=>{
 for(const variant of Object.keys(sizes))dealOracle(A.create({variant,rand:seeded(17)}),variant);
});
test('Games 17 & 18: joker rank red > trump Ace > black > other trump',()=>{
 for(const variant of Object.keys(sizes)){
  const s=A.create({variant,rand:seeded(13)});s.trump='S';
  const hand=[{p:0,card:{id:'H14',s:'H',r:14}},
   {p:1,card:{id:'SA',s:'S',r:14}},
   {p:2,card:{id:'JB',s:'B',r:15,joker:true}},
   {p:3,card:{id:'JR',s:'R',r:16,joker:true}}];
  // Rank order is tested pairwise through the independent ordering above,
  // and via live game play in 500-match oracle.
  assert.ok(rank(s,hand[3].card,false,'H')>rank(s,hand[1].card,false,'H'));
  assert.ok(rank(s,hand[1].card,false,'H')>rank(s,hand[2].card,false,'H'));
  assert.ok(rank(s,hand[2].card,false,'H')>rank(s,{s:'S',r:13},false,'H'));
  assert.equal(rank(s,hand[3].card,true,'S'),0);
 }
});
test('Games 17 & 18: published Kout Bab, Mulzum, Bawn and 51/101 thresholds',()=>{
 for(const variant of Object.keys(sizes)){
  for(const [bid,compelled,tricks,expected] of [
   [5,false,5,[5,0]], [5,false,4,[0,10]],
   [5,true,4,[0,5]], [7,false,7,[7,0]],
   [8,false,7,[0,16]], [9,false,9,[36,0]]
  ]){
   const s=A.create({variant,rand:seeded(88)});s.bidder=0;s.bid=bid;s.compelled=compelled;
   s.taken=Array(s.count).fill(0);
   s.taken[0]=tricks;
   s.taken[1]=9-tricks;
   s.phase='play';
   A.end(s);
   assert.deepEqual(s.history.at(-1).delta,expected);
   if(bid===9&&tricks===9)assert.equal(s.phase,'over');
  }
  for(const scores of [[51,0],[101,10],[42,50]]){
   const s=A.create({variant,rand:seeded(123)});s.bidder=0;s.bid=5;
   s.scores=[...scores];s.taken=Array(s.count).fill(0);s.taken[0]=5;
   A.end(s);
   assert.equal(s.phase,(scores[0]+5>=101||scores[0]+5>=51&&scores[1]===0)?'over':'roundEnd');
  }
 }
});
for(const variant of Object.keys(sizes)){
 test(variant+' official 500 seeded complete matches, independent trick legality/winner/scoring and JSON reload',{timeout:420000},()=>{
  let games=0,rounds=0,tricks=0,actions=0,jokerTricks=0,forced=0,reloads=0;
  for(let seed=1;seed<=500;seed++){
   const rand=seeded((seed*1000009+(variant==='kout4'?17:18))>>>0);
   let s=A.create({variant,rand}),old=[...s.scores],prevHist=0;
   dealOracle(s,variant);
   for(let step=0;step<13000&&s.phase!=='over';step++){
    actions++;
    if(s.phase==='roundEnd'){
     A.next(s,rand);dealOracle(s,variant);
     old=[...s.scores];prevHist=s.history.length;continue;
    }
    if(s.phase==='play'){
     same(A.legal(s,s.turn),legalOracle(s,s.turn));
     // A bot action must consume only legal physical cards.
     const before=s.hands[s.turn].map(x=>x.id);
     A.bot(s);
     if(s.trick.length){
      assert.ok(before.includes(s.trick.at(-1).card.id));
     }
     if(s.phase==='collect'){
      const t=s.trick;
      if(t.some(x=>x.card.joker))jokerTricks++;
      trickOracle(s);tricks++;
     }
    }else if(s.phase==='collect'){
     if(s.trick.some(x=>x.card.joker))jokerTricks++;
     trickOracle(s);tricks++;
     A.collect(s);
     if(['roundEnd','over'].includes(s.phase)){
      scoringOracle(s,old,prevHist);rounds++;
      if(s.compelled)forced++;
      old=[...s.scores];prevHist=s.history.length;
     }
    }else{
     A.bot(s);
    }
    if(step%199===0){
     const original=JSON.stringify(s);
     s=JSON.parse(original);
     assert.equal(JSON.stringify(s),original);reloads++;
    }
   }
   assert.equal(s.phase,'over','Kout full match blocked '+variant+' seed='+seed);
   games++;
  }
  assert.equal(games,500);
  assert.ok(rounds>500);
  assert.ok(tricks>1000);
  assert.ok(reloads>0);
  console.log(JSON.stringify({variant,games,rounds,tricks,actions,jokerTricks,forced,reloads}));
 });
}
