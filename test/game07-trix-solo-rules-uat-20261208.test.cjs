'use strict';
// Game07 — SOLO Trix independent rules UAT (official Jawaker)
const test=require('node:test'),assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');
const contracts=['king','queens','diamonds','tricks','sequence'];
const sorted=v=>[...v].sort();
function rng(seed){let v=seed>>>0;return ()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296);}
function game(seed){
 const random=rng(770000+seed),s=Trix.create({variant:'trix',partner:false,complex:false,rand:random}),firstKing=s.king;
 let actions=0;
 while(s.phase!=='over'&&actions++<2900){
  if(s.phase==='roundEnd'){Trix.next(s,random);continue;}
  if(s.phase==='contract'){
   const available=sorted(s.remaining);
   Trix.choose(s,s.turn,available[Math.floor(random()*available.length)]);
  }else if(s.phase==='double'){
   const eligible=Trix.eligible(s,s.turn).filter(()=>random()<.5).map(x=>x.id);
   Trix.double(s,s.turn,eligible);
  }else if(s.phase==='play'||s.phase==='sequence'){
   const opts=Trix.legal(s,s.turn);
   if(opts.length)Trix.play(s,s.turn,opts[Math.floor(random()*opts.length)]);
   else{
    assert.equal(s.phase,'sequence','only Trix may pass');
    Trix.pass(s,s.turn);
   }
  }else if(s.phase==='collect')Trix.collect(s);
  else throw Error('Stalled at '+s.phase);
 }
 assert.ok(actions<2900);
 return {s,firstKing,actions};
}
test('Game07 solo starts 52 distinct cards, 13 per player, heart-seven first kingdom',()=>{
 for(let seed=1;seed<=100;seed++){
  const s=Trix.create({variant:'trix',partner:false,complex:false,rand:rng(seed)});
  assert.equal(s.variant,'trix');
  assert.equal(s.partner,false);
  assert.equal(s.closedDoubling,true);
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
  assert.deepEqual(s.remaining,contracts);
  assert.deepEqual(s.scores,[0,0,0,0]);
 }
});
test('Game07 choose requests in custom order, never use a request twice per kingdom',()=>{
 for(const contract of contracts){
  const s=Trix.create({variant:'trix',partner:false,rand:rng(12)});
  Trix.choose(s,s.king,contract);
  assert.equal(s.contract,contract);
  assert.equal(s.remaining.length,4);
  assert.ok(!s.remaining.includes(contract));
  assert.throws(()=>Trix.choose(s,s.king,s.remaining[0]),/غير متاحة/);
 }
});
test('Game07 closed King/Queen doubling stays private and rejects nonexistent or repeated cards',()=>{
 for(const contract of ['king','queens']){
  const s=Trix.create({variant:'trix',partner:false,rand:rng(91)});
  Trix.choose(s,s.turn,contract);
  let chosen=[];
  for(let i=0;i<4;i++){
   const p=s.turn,available=Trix.eligible(s,p).map(x=>x.id);
   if(i===0){
    assert.throws(()=>Trix.double(s,p,['C9']),/ورقة لا يمكن تدبيلها/);
    if(available.length)assert.throws(()=>Trix.double(s,p,[available[0],available[0]]),/ورقة لا يمكن تدبيلها/);
   }
   Trix.double(s,p,available);chosen.push(...available);
   if(i<3){
    assert.equal(s.phase,'double');
    assert.deepEqual(s.doubles,{});
    assert.equal(Object.keys(s.pendingDoubles).length,chosen.length);
   }
  }
  assert.equal(s.phase,'play');
  assert.deepEqual(sorted(Object.keys(s.doubles)),sorted(chosen));
  assert.deepEqual(s.pendingDoubles,{});
  assert.equal(chosen.length,contract==='king'?1:4);
 }
});
test('Game07 doubled King of Hearts: taker -150 and declared card owner +75 only',()=>{
 const s=Trix.create({variant:'trix',partner:false,rand:rng(31)});
 s.phase='play';s.contract='king';s.turn=3;s.trick=[
  {p:0,card:{id:'H2',s:'H',r:2}},{p:1,card:{id:'H13',s:'H',r:13}},
  {p:2,card:{id:'H14',s:'H',r:14}}];
 s.hands[3]=[{id:'H7',s:'H',r:7}];s.doubles={H13:1};
 Trix.play(s,3,'H7');
 assert.equal(s.turn,2);assert.equal(s.phase,'collect');
 assert.deepEqual(s.delta,[0,75,-150,0]);
});
test('Game07 doubled Queen: taker -50 and declaring card owner +25 only',()=>{
 const s=Trix.create({variant:'trix',partner:false,rand:rng(20)});
 s.phase='play';s.contract='queens';s.turn=3;s.trick=[
  {p:0,card:{id:'S2',s:'S',r:2}},{p:1,card:{id:'S12',s:'S',r:12}},
  {p:2,card:{id:'S14',s:'S',r:14}}];
 s.hands[3]=[{id:'S7',s:'S',r:7}];s.doubles={S12:1};
 Trix.play(s,3,'S7');assert.equal(s.turn,2);
 assert.deepEqual(s.delta,[0,25,-50,0]);
});
test('Game07 Trix sequence starts at Jack, follows each suit chain and passes only if no legal card',()=>{
 const s=Trix.create({variant:'trix',partner:false,rand:rng(122)});
 Trix.choose(s,s.king,'sequence');
 const p=s.hands.findIndex(hand=>hand.some(c=>c.id==='D11'));
 s.turn=p;assert.ok(Trix.legal(s,p).includes('D11'));
 assert.throws(()=>Trix.pass(s,p),/لديك ورقة متاحة/);
 Trix.play(s,p,'D11');
 assert.deepEqual(s.board.D,{lo:11,hi:11});
});
test('Game07 must follow lead suit in all four trick-taking requests',()=>{
 for(const contract of ['king','queens','diamonds','tricks']){
  const s=Trix.create({variant:'trix',partner:false,rand:rng(12)});
  s.phase='play';s.contract=contract;s.turn=0;
  s.trick=[{p:3,card:{id:'D2',s:'D',r:2}}];
  s.hands[0]=[{id:'D5',s:'D',r:5},{id:'H14',s:'H',r:14}];
  assert.deepEqual(Trix.legal(s,0),['D5']);
  assert.throws(()=>Trix.play(s,0,'H14'),/ورقة غير متاحة/);
 }
});
test('Game07 bot can make a private, defensive double without changing Game06 bot decisions',()=>{
 const s=Trix.create({variant:'trix',partner:false,rand:rng(12)});
 s.contract='queens';s.phase='double';s.turn=1;s.doubledTurns=0;s.hands[1]=[
  {id:'C2',s:'C',r:2},{id:'C5',s:'C',r:5},{id:'C7',s:'C',r:7},{id:'C12',s:'C',r:12},{id:'C14',s:'C',r:14}];
 Trix.bot(s);
 assert.deepEqual(s.doubles,{});
 assert.deepEqual(s.pendingDoubles,{C12:1});
 assert.equal(s.turn,2);
});
test('Game07: 500 complete shuffled matches (4 kingdoms × 5 unique requests)',()=>{
 const totals={king:-75,queens:-100,diamonds:-130,tricks:-195,sequence:500};
 for(let seed=1;seed<=500;seed++){
  const {s,firstKing}=game(seed);
  assert.equal(s.phase,'over','seed='+seed);
  assert.equal(s.history.length,20);
  assert.equal(s.kingdom,4);
  assert.equal(s.king,(firstKing+3)%4);
  assert.equal(s.scores.reduce((a,b)=>a+b,0),0,'sum zero across independent seats');
  for(let i=0;i<4;i++){
   const rounds=s.history.slice(i*5,i*5+5);
   assert.deepEqual(sorted(rounds.map(x=>x.contract)),sorted(contracts));
   for(const h of rounds){
    assert.equal(h.delta.length,4);
    assert.equal(h.delta.reduce((a,b)=>a+b,0),totals[h.contract]);
   }
  }
  const top=Math.max(...s.scores);
  assert.deepEqual(sorted(s.winners),sorted(s.scores.flatMap((v,p)=>v===top?[p]:[])),
   'individual champion(s), no team aggregate');
  assert.equal(s.draw,s.scores.filter(x=>x===top).length>1);
 }
});
test('Game07 explicit final outcome: solo champion can win while opposite-seat team sum loses',()=>{
 const s=Trix.create({variant:'trix',partner:false,rand:rng(3)});
 // One legal final Trix card closes the 20th request and triggers real end().
 s.kingdom=4;s.remaining=[];s.phase='sequence';s.contract='sequence';
 s.finished=[0,1,2];s.turn=3;s.hands=[[],[],[],[{id:'D2',s:'D',r:2}]];
 s.board={D:{lo:3,hi:14}};s.delta=[0,0,0,0];
 s.scores=[200,190,-700,100];
 Trix.play(s,3,'D2');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[200,190,-700,150]);
 assert.deepEqual(s.winners,[0]);assert.equal(s.draw,false);
 assert.ok(s.scores[0]+s.scores[2]<s.scores[1]+s.scores[3],
  'seat 0 wins solo despite seats 0+2 losing by combined score');
});
test('Game07 explicit final draw: two highest individuals tie regardless of team totals',()=>{
 const s=Trix.create({variant:'trix',partner:false,rand:rng(4)});
 s.kingdom=4;s.remaining=[];s.phase='sequence';s.contract='sequence';
 s.finished=[0,1,2];s.turn=3;s.hands=[[],[],[],[{id:'H2',s:'H',r:2}]];
 s.board={H:{lo:3,hi:14}};s.delta=[0,0,0,0];
 s.scores=[200,200,-700,50];
 Trix.play(s,3,'H2');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0,1]);
 assert.equal(s.draw,true);
 assert.notEqual(s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]);
});
