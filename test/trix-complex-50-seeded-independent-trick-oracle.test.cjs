'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/trix.js');
function rnd(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function moves(s){
 const hand=s.hands[s.turn];
 if(s.phase==='sequence')return hand.filter(c=>{const b=s.board[c.s];return b?c.r===b.lo-1||c.r===b.hi+1:c.r===11;}).map(c=>c.id);
 const lead=s.trick[0]?.card.s;
 return (lead&&hand.some(c=>c.s===lead)?hand.filter(c=>c.s===lead):hand).map(c=>c.id);
}
function trickOracle(trick,doubles,before){
 const lead=trick[0].card.s;
 const win=trick.filter(x=>x.card.s===lead).reduce((a,b)=>a.card.r>b.card.r?a:b).p;
 let fine=15;const scores=[...before];
 for(const {card} of trick){
  if(card.id==='H13')fine+=75;
  if(card.r===12)fine+=25;
  if(card.s==='D')fine+=10;
  if(Object.prototype.hasOwnProperty.call(doubles,card.id)){
   const bonus=card.id==='H13'?75:25;
   scores[doubles[card.id]]+=bonus;fine+=bonus;
  }
 }
 scores[win]-=fine;return {win,scores};
}
test('Trix Complex: independent oracle for moves, tricks, doubling and sequence over 500 complete randomized matches',()=>{
 let totalTricks=0,totalDoubles=0,totalPasses=0,totalSequences=0;
 for(let seed=1;seed<=500;seed++){
  const rand=rnd(seed*982451653);
  const s=T.create({variant:'trix-complex',complex:true,partner:false,rand});
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  let steps=0,seen=0;
  while(s.phase!=='over'&&steps++<12000){
   if(s.phase==='roundEnd'){
    assert.equal(s.history.length,seen+1);seen++;
    const row=s.history.at(-1);
    assert.equal(row.delta.reduce((a,b)=>a+b,0),row.contract==='complex'?-500:500);
    T.next(s,rand);
    assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
   }else if(s.phase==='contract'){
    T.choose(s,s.turn,s.remaining[Math.floor(rand()*s.remaining.length)]);
   }else if(s.phase==='double'){
    const p=s.turn,eligible=s.hands[p].filter(c=>c.id==='H13'||c.r===12).map(c=>c.id);
    const chosen=eligible.filter(()=>rand()<0.6);totalDoubles+=chosen.length;
    T.double(s,p,chosen);
    for(const id of chosen){if(s.phase==='double')assert.equal(s.pendingDoubles[id],p);else assert.equal(s.doubles[id],p);}if(s.phase==='double')assert.deepEqual(s.doubles,{});
   }else if(s.phase==='collect')T.collect(s);
   else if(s.phase==='play'){
    const options=moves(s);
    assert.deepEqual([...T.legal(s,s.turn)].sort(),[...options].sort());
    const before=[...s.delta];
    T.play(s,s.turn,options[Math.floor(rand()*options.length)]);
    if(s.phase==='collect'){
     const expected=trickOracle(s.trick,s.doubles,before);
     assert.equal(s.turn,expected.win);
     assert.deepEqual(s.delta,expected.scores);
     totalTricks++;
    }
   }else if(s.phase==='sequence'){
    const options=moves(s);
    assert.deepEqual([...T.legal(s,s.turn)].sort(),[...options].sort());
    if(options.length)T.play(s,s.turn,options[Math.floor(rand()*options.length)]);
    else {T.pass(s,s.turn);totalPasses++;}
    for(let k=0;k<s.finished.length;k++)assert.equal(s.delta[s.finished[k]],200-50*k);
    if(s.phase==='roundEnd'||s.phase==='over')totalSequences++;
   }else throw Error('phase '+s.phase);
  }
  assert.equal(s.phase,'over','seed '+seed+' stalled');
  assert.equal(s.history.length,8);
  assert.equal(s.history.filter(x=>x.contract==='complex').length,4);
  assert.equal(s.history.filter(x=>x.contract==='sequence').length,4);
  assert.equal(s.scores.reduce((a,b)=>a+b,0),0);
 }
 assert.ok(totalTricks>=2500,'expected 2600 complex tricks');
 assert.ok(totalDoubles>=300,'doubling not exercised sufficiently');
 assert.ok(totalPasses>=100,'sequence passes not exercised sufficiently');
 assert.equal(totalSequences,2000,'four sequence contracts per match');
});
