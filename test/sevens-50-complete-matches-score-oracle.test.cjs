'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Sevens}=require('../src/engines/table');
const C=require('../src/engines/cards');

function rng(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
const roundtrip=s=>JSON.parse(JSON.stringify(s));
const points=c=>c.r===14?20:[11,12,13].includes(c.r)?10:0;
function assertDeck(s,id){
 const cards=[...s.hands.flat()];
 for(const [suit,span] of Object.entries(s.board)){
  assert.equal(span.lo,7,'Sequence in wrong direction: '+id);
  for(let r=7;r<=span.hi;r++)cards.push({id:suit+r,s:suit,r});
 }
 assert.equal(cards.length,32,'lost a Seven of Diamonds card '+id+' round '+s.round);
 assert.equal(new Set(cards.map(c=>c.id)).size,32,'duplicated card '+id+' round '+s.round);
 assert.ok(cards.every(c=>c.r>=7&&c.r<=14));
 assert.ok(s.scores.length===2&&s.scores.every(Number.isFinite));
}
function playFull(id){
 const rand=rng(id);
 let s=Sevens.create({rand}),steps=0,finishedRounds=0;
 const LIMIT=30000;
 assertDeck(s,id);
 while(s.phase!=='over'&&steps++<LIMIT){
  if(s.phase==='roundEnd'){
   const prev=s.round,score=[...s.scores];
   Sevens.next(s,rand);
   assert.equal(s.round,prev+1);
   assert.deepEqual(s.scores,score);
   assertDeck(s,id);
   continue;
  }
  const oldLen=s.history.length,oldScore=[...s.scores],player=s.turn;
  let finalCard=null;
  if(s.phase==='play'&&s.hands[player].length===1){
   const legal=Sevens.legal(s,player);
   if(legal.length)finalCard=s.hands[player].find(c=>c.id===legal[0]);
  }
  Sevens.bot(s);
  assertDeck(s,id);
  if(s.history.length>oldLen){
   finishedRounds++;
   assert.equal(s.history.length,oldLen+1);
   const winner=player,team=winner%2,other=1-team;
   assert.ok(finalCard,'round finished without last played card');
   const losers=s.hands.filter((_,p)=>p%2===other).flat();
   const base=losers.reduce((sum,c)=>sum+points(c),0);
   const bonus=finalCard.r===7?200:0;
   const expected=[0,0];expected[team]=(base+bonus)*s.multiplier;
   const row=s.history.at(-1);
   assert.equal(row.winner,winner);
   assert.equal(row.multiplier,s.multiplier);
   assert.deepEqual(row.delta,expected,'independent score mismatch seed '+id+' round '+s.round);
   assert.deepEqual(s.scores,oldScore.map((n,p)=>n+expected[p]));
   assert.equal(row.points,base);
   assert.equal(row.bonus,bonus);
  }
  if(steps%49===0)s=roundtrip(s);
 }
 assert.equal(s.phase,'over','Seven of Diamonds failed to reach 500 points seed '+id);
 assert.ok(s.scores.some(n=>n>=500));
 assert.equal(s.history.length,finishedRounds);
 assert.ok(s.history.length>=1);
 const win=s.scores[0]>=500?0:1;
 assert.deepEqual(s.winners,[win,win+2]);
 assert.deepEqual(roundtrip(s),s);
 return {scores:s.scores,history:s.history,steps,rounds:s.round,winners:s.winners};
}

test('Seven of Diamonds: 50 full seeded 500-point matches with independent scoring oracle',()=>{
 for(let seed=1;seed<=50;seed++){
  const id=900000+seed*2377;
  const result=playFull(id);
  if(seed<=5)assert.deepEqual(result,playFull(id),'random-seed replay unstable '+id);
 }
});

test('Seven of Diamonds: 7♦ must open; impossible play/pass rejected atomically',()=>{
 const s=Sevens.create({rand:rng(149)});
 for(let i=0;i<4;i++)Sevens.bid(s,s.turn,'pass');
 assert.equal(s.phase,'play');
 assert.ok(s.hands[s.turn].some(c=>c.id==='D7'));
 assert.deepEqual(Sevens.legal(s),['D7']);
 const before=JSON.stringify(s);
 assert.throws(()=>Sevens.play(s,s.turn,'H8'),/الورقة لا تكمل السلسلة/);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>Sevens.pass(s,s.turn),/يجب لعب ورقة متاحة/);
 assert.equal(JSON.stringify(s),before);
 Sevens.play(s,s.turn,'D7');
 assert.equal(s.opening,false);
 assertDeck(s,149);
});

test('Seven of Diamonds: 7 as last card scores 200 bonus, then applies double/triple',()=>{
 for(const multiplier of [1,2,3]){
  const s=Sevens.create({rand:rng(30+multiplier)});
  const deck=C.deck();
  const card=id=>deck.find(c=>c.id===id);
  s.phase='play';s.turn=0;s.opening=false;s.board={D:{lo:7,hi:7}};
  s.hands=[[card('S7')],[card('H14'),card('H13')],[card('C7')],[card('C11')]];
  s.scores=[0,0];s.multiplier=multiplier;
  Sevens.play(s,0,'S7');
  const expected=(20+10+10+200)*multiplier;
  assert.equal(s.scores[0],expected);
  assert.deepEqual(s.history[0].delta,[expected,0]);
  assert.equal(s.history[0].points,40);
  assert.equal(s.history[0].bonus,200);
  assert.equal(s.history[0].multiplier,multiplier);
  assert.equal(s.phase,multiplier===3?'over':'roundEnd');
 }
});
