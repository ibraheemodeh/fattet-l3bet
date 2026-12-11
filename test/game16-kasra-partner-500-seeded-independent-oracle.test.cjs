'use strict';
/*
 * Game 16 Kasra Partner: independent, seeded, complete-match scoring oracle.
 * Official rules: https://blog.jawaker.com/kasra-rules/
 * Four individual kingdoms, each Complex, Tarneeb, Last Two, Trix.
 * The oracle deliberately does not call Cards.legal, Cards.winner or Trix.bot.
 * Browser/native localStorage acceptance is a SEPARATE gate.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/trix.js');
const TYPES=['complex','tarneeb','lasttwo','sequence'];
const seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const sorted=xs=>[...xs].sort();
const sum=xs=>xs.reduce((a,b)=>a+b,0);

function dealCheck(s) {
 assert.equal(s.variant,'kasra-partner');
 assert.equal(s.partner,true,'Kasra Partner 16 requires opposite-seat teams');
 assert.equal(s.closedDoubling,false);
 assert.equal(s.hands.length,4);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
 const cards=s.hands.flat();
 assert.equal(cards.length,52);
 assert.equal(new Set(cards.map(c=>c.id)).size,52);
 assert.ok(cards.every(c=>['S','H','D','C'].includes(c.s)&&c.r>=2&&c.r<=14));
 assert.equal(s.phase,'contract');
}
function legalOracle(s){
 const hand=s.hands[s.turn];
 if(s.phase==='sequence')return hand.filter(c=>{
  const edge=s.board[c.s];
  return edge?(c.r===edge.lo-1||c.r===edge.hi+1):c.r===11;
 }).map(c=>c.id);
 assert.equal(s.phase,'play');
 if(s.trick.length===0)return hand.map(c=>c.id);
 const lead=s.trick[0].card.s;
 const follow=hand.filter(c=>c.s===lead);
 return (follow.length?follow:hand).map(c=>c.id);
}
function scoreTrick(s,before){
 const trick=s.trick;
 assert.equal(s.phase,'collect');
 assert.equal(trick.length,4);
 assert.equal(new Set(trick.map(x=>x.p)).size,4);
 const lead=trick[0].card.s;
 const trump=s.contract==='tarneeb'?s.trump:null;
 const trumps=trump?trick.filter(x=>x.card.s===trump):[];
 const eligible=trumps.length?trumps:trick.filter(x=>x.card.s===lead);
 const winner=eligible.reduce((best,x)=>!best||x.card.r>best.card.r?x:best,null).p;
 assert.equal(s.turn,winner,'Independent lead/trump trick winner');
 const points=[0,0,0,0];
 let loss=0;
 if(s.contract==='complex') {
  loss=15;
  for(const x of trick){
   const c=x.card;
   if(c.id==='H13')loss+=75;
   if(c.r===12)loss+=25;
   if(c.s==='D')loss+=10;
   if(Object.hasOwn(s.doubles,c.id)){
    assert.ok(c.id==='H13'||c.r===12);
    const extra=c.id==='H13'?75:25;
    loss+=extra;
    points[s.doubles[c.id]]+=extra;
   }
  }
 }
 if(s.contract==='tarneeb')points[winner]+=10;
 if(s.contract==='lasttwo')loss=s.taken===12?60:s.taken===13?70:0;
 points[winner]-=loss;
 assert.deepEqual(s.delta.map((v,i)=>v-before[i]),points,'Independent trick score');
 return {winner,points};
}
function recordRound(s,history,counts){
 const h=s.history.at(-1);
 const n=s.history.length;
 assert.equal(h.round,n);
 assert.equal(s.round,n);
 assert.ok(TYPES.includes(h.contract));
 assert.deepEqual(h.scores,history.map((v,i)=>v+h.delta[i]));
 for(let i=0;i<4;i++)history[i]+=h.delta[i];
 assert.deepEqual(s.scores,history);
 const contractTotal={complex:-500,tarneeb:130,lasttwo:-130,sequence:500};
 assert.equal(sum(h.delta),contractTotal[h.contract],'Per-contract conservation from official Jawaker score table');
 counts[h.contract]++;
}
test('Game16: Kasra partnership uses opposite-seat teams, with four different contracts per kingdom and first 7-heart owner',()=>{
 const s=T.create({variant:'kasra-partner',partner:true,rand:seeded(15)});
 dealCheck(s);
 assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
 assert.deepEqual(s.remaining,TYPES);
 assert.throws(()=>T.choose(s,(s.turn+1)%4,'complex'),/طلبة/);
 assert.throws(()=>T.choose(s,s.turn,'king'),/طلبة/);
 T.choose(s,s.turn,'complex');
 assert.equal(s.phase,'double');
 assert.deepEqual(s.remaining,['tarneeb','lasttwo','sequence']);
});
test('Game16: 500 seeded complete matches, four kingdoms each, independent move/trick/score oracle and JSON restore', {timeout:450000},()=>{
 const total={matches:0,kingdoms:0,contracts:0,tricks:0,steps:0,doubles:0,jsonRestores:0,passes:0};
 for(let seed=1;seed<=500;seed++){
  const rand=seeded((Math.imul(seed,1000009)+15)>>>0);
  let s=T.create({variant:'kasra-partner',partner:true,rand});
  const firstKing=s.king;
  let previousKingdom=1,history=[0,0,0,0],counts={complex:0,tarneeb:0,lasttwo:0,sequence:0};
  let before=[0,0,0,0],played=new Set(),seqPlayed=new Set();
  dealCheck(s);
  for(let step=0;step<6000&&s.phase!=='over';step++){
   total.steps++;
   if(s.phase==='roundEnd'){
    const oldKingdom=s.kingdom,oldRound=s.round;
    T.next(s,rand);
    dealCheck(s);
    assert.equal(s.round,oldRound+1);
    assert.equal(s.kingdom,oldKingdom+(oldRound%4===0?1:0));
    if(s.kingdom!==previousKingdom){
     previousKingdom=s.kingdom;
     total.kingdoms++;
     assert.equal(s.king,(firstKing+s.kingdom-1)%4);
    }
    assert.deepEqual(sorted(s.remaining),sorted(TYPES.filter(c=>counts[c]<(s.kingdom))));
    played=new Set();seqPlayed=new Set();
    continue;
   }
   if(s.phase==='contract'){
    assert.equal(s.turn,s.king);
    const selected=s.remaining[(seed+s.round)%s.remaining.length];
    T.choose(s,s.turn,selected);
    assert.equal(s.contract,selected);
    assert.equal(s.phase,selected==='sequence'?'sequence':selected==='tarneeb'?'trump':selected==='complex'?'double':'play');
    continue;
   }
   if(s.phase==='trump'){
    assert.equal(s.contract,'tarneeb');
    const lead=['S','H','D','C'][(seed+s.round)%4];
    T.trump(s,s.turn,lead);
    assert.equal(s.trump,lead);
    continue;
   }
   if(s.phase==='double'){
    const p=s.turn;
    const expected=s.hands[p].filter(c=>c.id==='H13'||c.r===12).map(c=>c.id);
    assert.deepEqual(sorted(T.eligible(s,p).map(c=>c.id)),sorted(expected));
    const doubled=expected.filter((id,i)=>(seed+s.round+i)%3===0);
    T.double(s,p,doubled);
    if(s.phase==='play'){
     total.doubles+=Object.keys(s.doubles).length;
     assert.ok(Object.keys(s.doubles).every(id=>id==='H13'||['S12','H12','D12','C12'].includes(id)));
    }
    continue;
   }
   if(s.phase==='play'||s.phase==='sequence'){
    const p=s.turn;
    const options=legalOracle(s);
    assert.deepEqual(sorted(T.legal(s,p)),sorted(options),'Independent legal-move oracle');
    if(!options.length){
     assert.equal(s.phase,'sequence');
     T.pass(s,p);
     total.passes++;
     continue;
    }
    const chosen=options[(seed+s.round+step)%options.length];
    const prevContract=s.contract;
    const priorFinished=s.finished.length;
    const prevScore=[...s.delta];
    const oldCard=s.hands[p].find(c=>c.id===chosen);
    assert.ok(oldCard);
    const oldEdge=s.phase==='sequence'?s.board[oldCard.s]:null;
    if(s.phase==='play'&&s.trick.length===0)before=[...s.delta];
    T.play(s,p,chosen);
    assert.ok(!s.hands[p].some(c=>c.id===chosen),'played card leaves hand');
    if(prevContract==='sequence'){
     assert.ok(!seqPlayed.has(chosen),'sequence card played only once');
     seqPlayed.add(chosen);
     const next=s.board[oldCard.s];
     assert.deepEqual(next,oldEdge?
      {lo:Math.min(oldEdge.lo,oldCard.r),hi:Math.max(oldEdge.hi,oldCard.r)}:{lo:11,hi:11});
     if(!s.hands[p].length){
      assert.equal(s.delta[p],200-priorFinished*50);
     }else assert.deepEqual(s.delta,prevScore);
     if(s.phase==='roundEnd'||s.phase==='over'){
      assert.equal(s.finished.length,4);
      assert.deepEqual(sorted(s.finished),[0,1,2,3]);
     }
    }
    if(s.phase==='play'||s.phase==='sequence')continue;
   }
   if(s.phase==='collect'){
    const t=s.trick;
    assert.equal(t.length,4);
    assert.equal(s.taken,played.size/4+1);
    scoreTrick(s,before);
    for(const x of t){
     assert.ok(!played.has(x.card.id),'a card must never be used in two tricks');
     played.add(x.card.id);
    }
    T.collect(s);
    total.tricks++;
    if(s.phase==='roundEnd'||s.phase==='over')assert.equal(played.size,52);
    if(s.phase==='play')continue;
   }
   if(s.phase==='roundEnd'||s.phase==='over'){
    const expectedHistory=s.round;
    assert.equal(s.history.length,expectedHistory);
    recordRound(s,history,counts);
    total.contracts++;
    s=JSON.parse(JSON.stringify(s));
    assert.deepEqual(s.scores,history);
    total.jsonRestores++;
    continue;
   }
   assert.fail('Unknown or stalled Kasra phase '+s.phase+' seed '+seed);
  }
  assert.equal(s.phase,'over','Complete game did not finish, seed '+seed);
  assert.equal(s.kingdom,4);
  assert.equal(s.history.length,16);
  assert.deepEqual(counts,{complex:4,tarneeb:4,lasttwo:4,sequence:4});
  assert.equal(sum(s.scores),0,'Complete Kasra match points must balance (no partnership)');
  const teamTotals=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
  const max=Math.max(...teamTotals);
  const winners=[0,1,2,3].filter(i=>teamTotals[i%2]===max);
  assert.deepEqual(s.winners,winners,'Opposite-seat partnership winning pair');
  assert.equal(s.draw,teamTotals[0]===teamTotals[1]);
  total.kingdoms++;
  total.matches++;
 }
 assert.equal(total.matches,500);
 assert.equal(total.kingdoms,2000);
 assert.equal(total.contracts,8000);
 assert.equal(total.tricks,500*4*3*13);
 assert.ok(total.doubles>100,'Doubled Queen/King coverage');
 assert.equal(total.jsonRestores,8000);
 assert.ok(total.passes>100,'Trix pass coverage');
 console.log(JSON.stringify({game:16,...total}));
});


test('Game16: partner teams 0+2 and 1+3, both winners on tie, and no solo winner',()=>{
 for(const [values,expected,draw] of [
  [[300,0,100,0],[0,2],false],
  [[0,200,0,400],[1,3],false],
  [[100,100,50,50],[0,1,2,3],true]
 ]){
  const s=T.create({variant:'kasra-partner',partner:true,rand:seeded(1600)});
  s.phase='collect';s.kingdom=4;s.remaining=[];s.scores=[...values];
  s.delta=[0,0,0,0];s.hands=[[],[],[],[]];s.trick=[];
  T.collect(s);
  assert.equal(s.phase,'over');
  assert.deepEqual(s.winners,expected);
  assert.equal(s.draw,draw);
 }
});
