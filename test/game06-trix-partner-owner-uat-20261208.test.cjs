'use strict';
// Game06 — Trix Partner. Jawaker official: 4 kingdoms x 5 distinct contracts.
// https://blog.jawaker.com/trix-rules/
// https://blog.jawaker.com/en/closed-doubling-en/
const test=require('node:test'),assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');
const contracts=['king','queens','diamonds','tricks','sequence'];
function rng(n){let x=n>>>0;return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);}
function create(n=1){return Trix.create({variant:'trix-partner',partner:true,complex:false,rand:rng(n)});}
function norm(a){return Array.from(a).sort();}
function playGame(seed){
 const random=rng(seed+140900),s=Trix.create({variant:'trix-partner',partner:true,complex:false,rand:random});
 const firstKing=s.king,perKingdom=Array.from({length:4},()=>[]);
 let attempts=0;
 while(s.phase!=='over'){
  assert.ok(attempts++<2600,'Game06 complete match should not stall at seed '+seed+', phase '+s.phase);
  if(s.phase==='roundEnd'){Trix.next(s,random);continue;}
  if(s.phase==='contract'){
   const options=norm(s.remaining);
   const selected=options[Math.floor(random()*options.length)];
   perKingdom[s.kingdom-1].push(selected);Trix.choose(s,s.turn,selected);
  }else if(s.phase==='double'){
   // All players decide; declarations must be private until the fourth.
   const ids=Trix.eligible(s,s.turn).filter(()=>random()<.5).map(c=>c.id);
   Trix.double(s,s.turn,ids);
  }else if(s.phase==='play'||s.phase==='sequence'){
   const legal=Trix.legal(s,s.turn);
   if(legal.length)Trix.play(s,s.turn,legal[Math.floor(random()*legal.length)]);
   else{assert.equal(s.phase,'sequence');Trix.pass(s,s.turn);}
  }else if(s.phase==='collect')Trix.collect(s);
  else throw Error('Unknown phase '+s.phase);
 }
 return {s,firstKing,perKingdom,attempts};
}
test('Game06 starts with 52 unique cards, H7 first kingdom, four seats and opposite partnerships',()=>{
 for(let seed=1;seed<=100;seed++){
  const s=create(seed);
  assert.equal(s.variant,'trix-partner');assert.equal(s.partner,true);assert.equal(s.complex,false);
  assert.equal(s.closedDoubling,true);
  assert.equal(s.king,s.hands.findIndex(h=>h.some(c=>c.id==='H7')));
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
  assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
  assert.deepEqual(s.remaining,contracts);
 }
});
test('Game06 each kingdom supports 5 single-use contracts in owner-chosen order',()=>{
 for(const requested of contracts){
  const s=create(105);Trix.choose(s,s.turn,requested);
  assert.equal(s.contract,requested);
  assert.equal(s.remaining.includes(requested),false);
  assert.equal(s.remaining.length,4);
  assert.throws(()=>Trix.choose(s,s.king,s.remaining[0]),/غير متاحة/);
 }
});
test('Game06 closed doubling hides K hearts and queens until all 4 players finish',()=>{
 for(const contract of ['king','queens']){
  const s=create(199);Trix.choose(s,s.turn,contract);
  assert.equal(s.phase,'double');
  const ids=[];
  for(let i=0;i<4;i++){
   const p=s.turn,legal=Trix.eligible(s,p).map(c=>c.id);
   assert.ok(legal.every(id=>contract==='king'?id==='H13':/^[SHDC]12$/.test(id)));
   if(i===0)assert.throws(()=>Trix.double(s,p,['S4']),/لا يمكن تدبيلها/);
   Trix.double(s,p,legal);ids.push(...legal);
   if(i!==3){assert.equal(s.phase,'double');assert.equal(Object.keys(s.doubles).length,0);}
  }
  assert.equal(s.phase,'play');
  assert.deepEqual(norm(Object.keys(s.doubles)),norm(ids));
  assert.equal(Object.keys(s.pendingDoubles).length,0);
  assert.equal(ids.length,contract==='king'?1:4);
 }
});
test('Game06 double K hearts: taker loses 150, owner gains 75',()=>{
 const s=create(21);s.phase='play';s.contract='king';s.turn=3;
 s.trick=[{p:0,card:{id:'H2',s:'H',r:2}},{p:1,card:{id:'H13',s:'H',r:13}},{p:2,card:{id:'H14',s:'H',r:14}}];
 s.hands[3]=[{id:'H7',s:'H',r:7}];s.doubles={H13:1};
 Trix.play(s,3,'H7');
 assert.equal(s.phase,'collect');assert.equal(s.turn,2);
 assert.deepEqual(Array.from(s.delta),[0,75,-150,0]);
});
test('Game06 doubled queen: taker loses 50, declarer gains 25',()=>{
 const s=create(29);s.phase='play';s.contract='queens';s.turn=3;
 s.trick=[{p:0,card:{id:'S2',s:'S',r:2}},{p:1,card:{id:'S12',s:'S',r:12}},{p:2,card:{id:'S14',s:'S',r:14}}];
 s.hands[3]=[{id:'S7',s:'S',r:7}];s.doubles={S12:1};
 Trix.play(s,3,'S7');
 assert.equal(s.phase,'collect');assert.equal(s.turn,2);
 assert.deepEqual(Array.from(s.delta),[0,25,-50,0]);
});
test('Game06 Trix sequence can start only at a Jack and pass only when blocked',()=>{
 const s=create(37);s.phase='contract';Trix.choose(s,s.king,'sequence');
 const holder=s.hands.findIndex(h=>h.some(c=>c.id==='D11'));s.turn=holder;
 assert.ok(Trix.legal(s,holder).includes('D11'));
 assert.throws(()=>Trix.pass(s,holder),/لديك ورقة متاحة/);
 Trix.play(s,holder,'D11');
 assert.deepEqual({lo:s.board.D.lo,hi:s.board.D.hi},{lo:11,hi:11});
});
test('Game06 follows suit in all 4 trick-taking contracts',()=>{
 for(const contract of ['king','queens','diamonds','tricks']){
  const s=create(20);s.phase='play';s.contract=contract;s.turn=0;
  s.trick=[{p:3,card:{id:'H2',s:'H',r:2}}];
  s.hands[0]=[{id:'H7',s:'H',r:7},{id:'S14',s:'S',r:14}];
  assert.deepEqual(Trix.legal(s,0),['H7']);
  assert.throws(()=>Trix.play(s,0,'S14'),/غير متاحة/);
 }
});
test('Game06: 250 complete random 20-deal / 4-kingdom partnership matches',()=>{
 const expected={king:-75,queens:-100,diamonds:-130,tricks:-195,sequence:500};
 for(let seed=1;seed<=250;seed++){
  const {s,firstKing,perKingdom}=playGame(seed);
  assert.equal(s.phase,'over','seed='+seed);
  assert.equal(s.history.length,20,'20 contracts (4x5)');
  assert.equal(s.king,(firstKing+3)%4,'kingdom ownership cycles');
  assert.equal(s.kingdom,4);
  assert.equal(s.scores.reduce((a,b)=>a+b,0),0);
  for(let i=0;i<4;i++){
   assert.deepEqual(norm(perKingdom[i]),norm(contracts),'each kingdom 5 unique contracts');
   const rounds=s.history.slice(i*5,i*5+5);
   assert.equal(rounds.length,5);
   assert.deepEqual(norm(rounds.map(h=>h.contract)),norm(contracts));
   for(const h of rounds){
    assert.equal(h.delta.length,4);
    assert.equal(h.delta.reduce((a,b)=>a+b,0),expected[h.contract],'contract sum '+h.contract);
   }
  }
  const ours=s.scores[0]+s.scores[2],theirs=s.scores[1]+s.scores[3];
  assert.equal(s.draw,ours===theirs);
  assert.deepEqual(norm(s.winners),norm(ours===theirs?[0,1,2,3]:ours>theirs?[0,2]:[1,3]));
 }
});


test('Game06 opponent bots may privately double safe queens or heart king; accepted Game05 bot behavior stays isolated',()=>{
 const s=create(88);
 s.phase='double';s.contract='queens';s.turn=1;s.doubledTurns=0;
 s.hands[1]=[{id:'D2',s:'D',r:2},{id:'D5',s:'D',r:5},
  {id:'D7',s:'D',r:7},{id:'D12',s:'D',r:12},{id:'D14',s:'D',r:14}];
 Trix.bot(s);
 assert.equal(s.turn,2);
 assert.deepEqual(s.pendingDoubles,{D12:1},'positive doubling decision is private before all seats finish');
 assert.equal(Object.keys(s.doubles).length,0);
 Trix.double(s,2,[]);Trix.double(s,3,[]);Trix.double(s,0,[]);
 assert.equal(s.phase,'play');
 assert.deepEqual(s.doubles,{D12:1},'revealed only after last declaration');
 const weak=create(90);
 weak.phase='double';weak.contract='queens';weak.turn=1;
 weak.hands[1]=[{id:'S12',s:'S',r:12},{id:'D2',s:'D',r:2}];
 Trix.bot(weak);
 assert.deepEqual(weak.pendingDoubles,{},'an undefended singleton queen should not be doubled');
 const prior=Trix.create({variant:'trix-complex-partner',complex:true,partner:true,rand:rng(10)});
 prior.phase='double';prior.contract='complex';prior.turn=1;
 prior.hands[1]=[{id:'D2',s:'D',r:2},{id:'D5',s:'D',r:5},{id:'D7',s:'D',r:7},{id:'D12',s:'D',r:12},{id:'D14',s:'D',r:14}];
 Trix.bot(prior);
 assert.deepEqual(prior.pendingDoubles,{},'previously accepted Game05 bot must not change');
});
