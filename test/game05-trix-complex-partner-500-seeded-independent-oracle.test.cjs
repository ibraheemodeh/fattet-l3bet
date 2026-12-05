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
test('Game 05 Trix Complex Partnership: independent oracle for moves, tricks, doubling and sequence over 500 complete randomized matches',()=>{
 let totalTricks=0,totalDoubles=0,totalPasses=0,totalSequences=0;
 for(let seed=1;seed<=500;seed++){
  const rand=rnd(seed*982451653);
  const s=T.create({variant:'trix-complex-partner',complex:true,partner:true,closedDoubling:true,rand});
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  assert.equal(s.partner,true);
  assert.equal(s.variant,'trix-complex-partner');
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
  const team=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
  assert.equal(team[0]+team[1],0,'team scores are not conserved');
  const winners=team[0]===team[1]?[0,1,2,3]:team[0]>team[1]?[0,2]:[1,3];
  assert.deepEqual(s.winners,winners,'winner seats must contain both teammates');
  assert.equal(s.draw,team[0]===team[1], 'draw requires team score tie');
 }
 assert.ok(totalTricks>=2500,'expected 2600 complex tricks');
 assert.ok(totalDoubles>=300,'doubling not exercised sufficiently');
 assert.ok(totalPasses>=100,'sequence passes not exercised sufficiently');
 assert.equal(totalSequences,2000,'four sequence contracts per match');
});


test('Game 05: partnership result aggregates opposite seats, including ties',()=>{
 function complete(lastScore){
  const s=T.create({variant:'trix-complex-partner',complex:true,partner:true,
    closedDoubling:true,rand:rnd(420)});
  s.kingdom=4;s.round=8;s.remaining=[];s.phase='sequence';s.contract='sequence';
  s.scores=lastScore;
  s.finished=[0,1,2];s.delta=[200,150,100,0];s.board={};s.turn=3;
  s.hands=[[],[],[],[{id:'S11',s:'S',r:11}]];
  T.play(s,3,'S11');
  assert.equal(s.phase,'over');
  assert.equal(s.delta[3],50);
  const scores=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
  return {s,scores};
 }
 const teamA=complete([0,0,0,0]);
 assert.deepEqual(teamA.s.winners,[0,2]);assert.equal(teamA.s.draw,false);
 assert.deepEqual(teamA.scores,[300,200]);
 const teamB=complete([-120,120,0,0]);
 assert.deepEqual(teamB.s.winners,[1,3]);assert.equal(teamB.s.draw,false);
 assert.deepEqual(teamB.scores,[180,320]);
 const tie=complete([-50,0,0,50]);
 assert.deepEqual(tie.s.winners,[0,1,2,3]);assert.equal(tie.s.draw,true);
 assert.deepEqual(tie.scores,[250,250]);
});

test('Game 05: partnership teams and ownership of doubled King/Queens stay seat-specific',()=>{
 const s=T.create({variant:'trix-complex-partner',complex:true,partner:true,
   closedDoubling:true,rand:rnd(3002)});
 T.choose(s,s.king,'complex');
 assert.equal(s.phase,'double');
 let count=0,owners={};
 for(let i=0;i<4;i++){
  const p=s.turn, cards=s.hands[p].filter(c=>c.id==='H13'||c.r===12).map(c=>c.id);
  T.double(s,p,cards);count+=cards.length;
  for(const id of cards)owners[id]=p;
  if(i<3){
   assert.deepEqual(s.doubles,{});
   for(const id of cards)assert.equal(s.pendingDoubles[id],p);
  }
 }
 assert.equal(count,5);
 assert.deepEqual(s.doubles,owners);
 assert.deepEqual(s.pendingDoubles,{});
 assert.equal(s.phase,'play');
 assert.equal(s.partner,true);
 assert.equal(s.scores.length,4,'partnership does not collapse seat-level scores');
});
