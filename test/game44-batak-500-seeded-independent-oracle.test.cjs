'use strict';
/* Game44: Batak Ihale official Jawaker published rules, independently verified:
   https://blog.jawaker.com/en/batak-rules/ (official article is Turkish).
   4 individual seats, 13 tricks per hand, forced dealer four, 5 rounds, score
   per tricks/bid without a fabricated 10x multiplier. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../src/engines/auction');
const rng=x=>()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
function independentlyLegal(s){
 const h=s.hands[s.turn];if(s.phase!=='play')return [];
 const led=s.trick[0]?.card.s;
 if(!led){
  if(!s.played.some(c=>c.s===s.trump)){
   const non=h.filter(c=>c.s!==s.trump);if(non.length)return non.map(c=>c.id);
  }
  return h.map(c=>c.id);
 }
 const follow=h.filter(c=>c.s===led);
 if(follow.length){
  const high=Math.max(...s.trick.filter(x=>x.card.s===led).map(x=>x.card.r));
  const over=follow.filter(c=>c.r>high);
  return (over.length?over:follow).map(c=>c.id);
 }
 const trumps=h.filter(c=>c.s===s.trump);
 if(!trumps.length)return h.map(c=>c.id);
 const seen=s.trick.filter(x=>x.card.s===s.trump);
 const over=seen.length?trumps.filter(c=>c.r>Math.max(...seen.map(x=>x.card.r))):trumps;
 return (over.length?over:trumps).map(c=>c.id);
}
const expectedScore=s=>s.taken.map((n,p)=>p===s.bidder?(n>=s.bid?n:-s.bid):s.auctionPassed.includes(p)&&n===0?-s.bid:n);
function validate(s,seed){
 assert.equal(s.variant,'batak');
 assert.equal(s.count,4);assert.equal(s.partner,false);
 assert.ok([0,1,2,3].includes(s.turn));assert.ok([0,1,2,3].includes(s.dealer));
 assert.ok(s.scores.length===4&&s.scores.every(Number.isFinite));
 const cards=[...s.hands.flat(),...s.trick.map(t=>t.card),...s.played];
 assert.equal(cards.length,52,'lost Batak cards seed '+seed+' round '+s.round);
 assert.equal(new Set(cards.map(c=>c.id)).size,52,'duplicate Batak cards seed '+seed);
 assert.ok(cards.every(c=>!c.joker));
 assert.ok(s.taken.reduce((a,b)=>a+b,0)<=13);
 if(s.phase==='play')assert.deepEqual(A.legal(s),independentlyLegal(s),'Batak illegal choices seed '+seed);
}
test('Game44 dealer is random across four seats, rightward rotation, no joker, 13 each',()=>{
 const starts=[0,0,0,0];
 for(let seed=1;seed<=240;seed++){
  const id=seed*397+44,expect=Math.floor(rng(id)()*4);
  const s=A.create({variant:'batak',rand:rng(id)});
  starts[s.dealer]++;assert.equal(s.dealer,expect);
  assert.equal(s.turn,(expect+1)%4);
  assert.deepEqual(s.hands.map(x=>x.length),[13,13,13,13]);
  validate(s,seed);
  s.phase='roundEnd';A.next(s,rng(id+1));
  assert.equal(s.dealer,(expect+1)%4);
 }
 assert.ok(starts.every(n=>n>40));
});
test('Game44 follow suit and overtake previous highest led card even if another player trumped',()=>{
 const c=(s,r)=>({id:s+r,s,r}),s=A.create({variant:'batak',rand:rng(44)});
 Object.assign(s,{phase:'play',turn:2,trump:'S',trick:[{p:0,card:c('H',9)},{p:1,card:c('S',14)}],played:[]});
 s.hands[2]=[c('H',7),c('H',10),c('S',2)];
 assert.deepEqual(A.legal(s),['H10']);
 const old=JSON.stringify(s);assert.throws(()=>A.play(s,2,'H7'));
 assert.equal(JSON.stringify(s),old);
 s.hands[2]=[c('S',6),c('S',10),c('C',14)];
 assert.deepEqual(A.legal(s),['S6','S10'],'cannot overtrump S14, but trump must be played');
 s.trick=[{p:0,card:c('H',9)},{p:1,card:c('S',8)}];
 assert.deepEqual(A.legal(s),['S10'],'must overtrump S8 when possible');
});
test('Game44 forced dealer four, zero-trick pass penalty, and ordinary unscaled winning score',()=>{
 for(const [bid,winner,taken,passed,expected] of [
  [6,0,[7,0,0,6],[1,2],[7,-6,-6,6]],
  [8,0,[4,0,5,4],[1,2,3],[-8,-8,5,4]],
  [4,3,[0,4,5,4],[0,1,2,3],[-4,4,5,4]]
 ]){
  const s=A.create({variant:'batak',rand:rng(bid)});
  s.bid=bid;s.bidder=winner;s.taken=taken;s.auctionPassed=passed;
  A.end(s);assert.deepEqual(s.history.at(-1).delta,expected);
 }
 const forced=A.create({variant:'batak',rand:rng(4544)});
 for(let i=0;i<4;i++)A.act(forced,forced.turn,'pass');
 assert.equal(forced.bidder,forced.dealer);
 assert.equal(forced.bid,4);assert.equal(forced.phase,'trump');
});
test('Game44 500 complete deterministic 5-round matches, independent trick and bid scoring, 52 cards and JSON restores',{timeout:600000},()=>{
 let games=0,actions=0,tricks=0,rounds=0,restores=0,passPenalties=0,starts=[0,0,0,0];
 for(let seed=1;seed<=500;seed++){
  const rand=rng((Math.imul(seed,1000009)+44)>>>0);
  let s=A.create({variant:'batak',rand}),steps=0;starts[s.dealer]++;
  while(s.phase!=='over'&&steps<20000){
   if(s.phase==='roundEnd'){
    const dealer=s.dealer,old=[...s.scores];
    A.next(s,rand);
    assert.equal(s.dealer,(dealer+1)%4);
    assert.deepEqual(s.scores,old);
   }else{
    const oldLen=s.history.length,oldScore=[...s.scores],p=s.turn;
    if(s.phase==='collect'){
     assert.equal(s.trick.length,4);
     const lead=s.trick[0].card.s;
     const score=x=>x.card.s===s.trump?200+x.card.r:x.card.s===lead?x.card.r:0;
     const best=s.trick.reduce((a,b)=>score(b)>score(a)?b:a);
     assert.equal(p,best.p,'independent trick winner seed '+seed);
     tricks++;
    }
    A.bot(s,rand);
    if(s.history.length>oldLen){
     rounds++;
     assert.equal(s.taken.reduce((a,b)=>a+b,0),13);
     const delta=expectedScore(s);
     assert.deepEqual(s.history.at(-1).delta,delta,'score mismatch seed '+seed);
     assert.deepEqual(s.scores,oldScore.map((x,i)=>x+delta[i]));
     passPenalties+=delta.filter(x=>x<0).length;
    }
   }
   steps++;actions++;
   if(steps%31===0){
    validate(s,seed);const saved=JSON.stringify(s);s=JSON.parse(saved);
    assert.equal(JSON.stringify(s),saved);restores++;
   }
  }
  assert.equal(s.phase,'over','stalled game seed '+seed);
  assert.equal(s.history.length,5);
  validate(s,seed);
  const high=Math.max(...s.scores);
  assert.deepEqual(s.winners,s.scores.map((x,p)=>x===high?p:-1).filter(p=>p>=0));
  games++;
 }
 assert.equal(games,500);assert.equal(rounds,2500);assert.equal(tricks,500*5*13);
 assert.ok(actions>100000&&restores>1000);
 assert.ok(starts.every(n=>n>=75));
 console.log(JSON.stringify({game:44,games,actions,rounds,tricks,restores,passPenalties,starts}));
});
