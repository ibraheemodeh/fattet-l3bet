'use strict';
/**
 * Game 06 — Trix Partner (NOT Trix Complex Partner).
 * Independent oracle against Jawaker public Trix Partner rules:
 * https://blog.jawaker.com/trix-rules/
 * 4 kingdoms x 5 separate contracts = 20 contracts per full match.
 * Scoring: King -75; queens 4x-25; diamonds 13x-10;
 * tricks 13x-15; sequence 200/150/100/50.
 * Opposite seats 0+2 and 1+3 are teammates.
 */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/trix.js');
const C=require('../src/engines/cards.js');
const CONTRACTS=['king','queens','diamonds','tricks','sequence'];
const TOTAL={king:-75,queens:-100,diamonds:-130,tricks:-195,sequence:500};
function seeded(n){return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function legalIndependent(s){
 const hand=s.hands[s.turn];
 if(s.phase==='sequence')return hand.filter(c=>{
  const line=s.board[c.s];return line?(c.r===line.lo-1||c.r===line.hi+1):c.r===11;
 }).map(c=>c.id);
 const lead=s.trick[0]?.card.s;
 return (lead&&hand.some(c=>c.s===lead)?hand.filter(c=>c.s===lead):hand).map(c=>c.id);
}
function scoreTrickIndependent(s,previous){
 const trick=s.trick,lead=trick[0].card.s;
 const winner=trick.filter(x=>x.card.s===lead).reduce((x,y)=>x.card.r>y.card.r?x:y).p;
 let penalty=s.contract==='tricks'?15:0;
 const expected=[...previous];
 for(const {card} of trick){
  if(s.contract==='king'&&card.id==='H13')penalty+=75;
  if(s.contract==='queens'&&card.r===12)penalty+=25;
  if(s.contract==='diamonds'&&card.s==='D')penalty+=10;
  if(Object.prototype.hasOwnProperty.call(s.doubles,card.id)){
   const amount=card.id==='H13'?75:25;
   expected[s.doubles[card.id]]+=amount;
   penalty+=amount;
  }
 }
 expected[winner]-=penalty;
 return {winner,expected};
}
test('Game06: 500 full seeded partner matches, 10000 contracts, independent tricks + doubling + team winner',()=>{
 let totalTricks=0,doubled=0,passed=0,sequences=0,king=0,queens=0;
 for(let seed=1;seed<=500;seed++){
  const rand=seeded(Math.imul(seed,982451653));
  const s=T.create({variant:'trix-partner',complex:false,partner:true,closedDoubling:false,rand});
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  assert.equal(s.partner,true);assert.equal(s.closedDoubling,false);
  assert.deepEqual(s.remaining,CONTRACTS);assert.equal(s.hands.flat().length,52);
  let steps=0,completed=0;const observed=new Map(CONTRACTS.map(k=>[k,0]));
  while(s.phase!=='over'&&steps++<16000){
   if(s.phase==='roundEnd'){
    assert.equal(s.history.length,completed+1,'missing history after scoring');
    completed++;
    const h=s.history.at(-1);
    assert.equal(h.delta.reduce((a,x)=>a+x,0),TOTAL[h.contract],
      'wrong contract total '+h.contract);
    T.next(s,rand);
    assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
    assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
    continue;
   }
   if(s.phase==='contract'){
    assert.equal(s.turn,s.king);
    if(s.remaining.length===5){
      assert.deepEqual([...s.remaining].sort(),[...CONTRACTS].sort());
    }
    const choice=s.remaining[Math.floor(rand()*s.remaining.length)];
    observed.set(choice,observed.get(choice)+1);
    T.choose(s,s.turn,choice);
    assert.equal(s.phase,choice==='king'||choice==='queens'?'double':choice==='sequence'?'sequence':'play');
    continue;
   }
   if(s.phase==='double'){
    const p=s.turn,eligible=s.hands[p].filter(c=>s.contract==='king'?
      c.id==='H13':c.r===12).map(c=>c.id);
    assert.deepEqual(T.eligible(s,p).map(c=>c.id),eligible);
    const chosen=eligible.filter(()=>rand()<0.65);
    T.double(s,p,chosen);doubled+=chosen.length;
    for(const id of chosen)assert.equal(s.doubles[id],p,'open doubling must be visible to all players');
    assert.deepEqual(s.pendingDoubles,{});
    if(s.contract==='king')king+=chosen.length;else queens+=chosen.length;
    continue;
   }
   if(s.phase==='collect'){T.collect(s);continue;}
   if(s.phase==='play'){
    const options=legalIndependent(s);
    assert.deepEqual([...T.legal(s,s.turn)].sort(),[...options].sort());
    const before=[...s.delta],move=options[Math.floor(rand()*options.length)];
    T.play(s,s.turn,move);
    if(s.phase==='collect'){
      const oracle=scoreTrickIndependent(s,before);
      assert.equal(s.turn,oracle.winner);
      assert.deepEqual(s.delta,oracle.expected,'independent trick score disagreed');
      totalTricks++;
    }
    continue;
   }
   if(s.phase==='sequence'){
    const options=legalIndependent(s);
    assert.deepEqual([...T.legal(s,s.turn)].sort(),[...options].sort());
    if(options.length)T.play(s,s.turn,options[Math.floor(rand()*options.length)]);
    else{T.pass(s,s.turn);passed++;}
    for(let n=0;n<s.finished.length;n++)
      assert.equal(s.delta[s.finished[n]],200-50*n,'incorrect sequence placement score');
    if(['over','roundEnd'].includes(s.phase))sequences++;
    continue;
   }
   throw Error('unexpected phase '+s.phase);
  }
  assert.equal(s.phase,'over','seed='+seed+' stalled');
  assert.equal(s.history.length,20,'expected 4 kingdoms x 5 contracts');
  for(const name of CONTRACTS)assert.equal(observed.get(name),4,'missing contract '+name);
  for(let i=0;i<20;i++){
    const h=s.history[i];
    assert.equal(h.delta.reduce((a,x)=>a+x,0),TOTAL[h.contract]);
    assert.equal(h.scores.reduce((a,x)=>a+x,0),s.history.slice(0,i+1)
      .reduce((sum,row)=>sum+TOTAL[row.contract],0));
  }
  assert.equal(s.scores.reduce((a,x)=>a+x,0),0,'full partner game must be zero sum');
  const teams=[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]];
  assert.equal(teams[0]+teams[1],0);
  assert.deepEqual(s.winners,teams[0]===teams[1]?[0,1,2,3]:teams[0]>teams[1]?[0,2]:[1,3]);
  assert.equal(s.draw,teams[0]===teams[1]);
 }
 assert.ok(totalTricks>=100000,'not enough separate contract tricks');
 assert.ok(doubled>=1200,'not enough open doubled cards');
 assert.ok(king>=250&&queens>=900,'both king and queens doubling not exercised');
 assert.ok(passed>=200&&sequences===2000,'sequence pass/place cases missing');
});
test('Game06: all 3 team endings, exactly four kingdoms and 20 contracts',()=>{
 function finish(scores){
  const s=T.create({variant:'trix-partner',complex:false,partner:true});
  s.kingdom=4;s.remaining=[];s.contract='sequence';s.phase='sequence';
  s.scores=[...scores];s.finished=[0,1,2];s.delta=[200,150,100,0];
  s.board={};s.turn=3;
  s.hands=[[],[],[],[{id:'S11',s:'S',r:11}]];
  T.play(s,3,'S11');
  assert.equal(s.phase,'over');assert.equal(s.delta[3],50);
  return s;
 }
 const a=finish([0,0,0,0]);
 assert.deepEqual(a.winners,[0,2]);assert.equal(a.draw,false);
 const b=finish([-120,120,0,0]);
 assert.deepEqual(b.winners,[1,3]);assert.equal(b.draw,false);
 const draw=finish([-50,0,0,50]);
 assert.deepEqual(draw.winners,[0,1,2,3]);assert.equal(draw.draw,true);
});
test('Game06: separate open K and Q doubles, cannot double unrelated owned cards or another player card',()=>{
 for(const contract of ['king','queens']){
  const s=T.create({variant:'trix-partner',complex:false,partner:true,closedDoubling:false});
  T.choose(s,s.king,contract);assert.equal(s.phase,'double');
  const owners={},count=contract==='king'?1:4;
  for(let i=0;i<4;i++){
   const p=s.turn;
   const eligible=s.hands[p].filter(c=>contract==='king'?c.id==='H13':c.r===12).map(c=>c.id);
   if(eligible.length){
    const invalid=s.hands[p].find(c=>!eligible.includes(c.id));
    if(invalid)assert.throws(()=>T.double(s,p,[invalid.id]));
   }
   assert.deepEqual(T.eligible(s,p).map(c=>c.id),eligible);
   T.double(s,p,eligible);
   for(const id of eligible)owners[id]=p;
   assert.deepEqual(s.doubles,owners,'Trix Partner doubling must be publicly revealed');
   assert.deepEqual(s.pendingDoubles,{});
  }
  assert.equal(Object.keys(owners).length,count);
  assert.equal(s.phase,'play');
 }
});
