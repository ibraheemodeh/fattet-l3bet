'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Tarneeb=require('../src/engines/tarneeb');

const valid=()=>0.42;
const snapshot=state=>JSON.stringify(state);
const lateInvalid=()=>{
 let draws=0;
 return ()=>++draws===17?1:0.42;
};
const validFinishedRound=()=>{
 const s=Tarneeb.create({dealer:3,rand:valid});
 Tarneeb.bid(s,0,13);
 Tarneeb.trump(s,0,'S');
 s.tricks=[7,6];  // Deliberate score checkpoint after a completed round.
 Tarneeb.scoreRound(s);
 assert.equal(s.phase,'roundEnd');
 return s;
};

test('Tarneeb rejects invalid shuffle draws before creating corrupt hands',()=>{
 for(const value of [-0.01,1,NaN,Infinity,-Infinity,'bad',null]){
  assert.throws(()=>Tarneeb.create({dealer:3,rand:()=>value}),
   /نتيجة خلط الأوراق غير صالحة/,String(value));
 }
 assert.throws(()=>Tarneeb.create({dealer:3,rand:'not-a-function'}),
  /مولد خلط الأوراق غير صالح/);
 assert.throws(()=>Tarneeb.create({dealer:3,rand:lateInvalid()}),
  /نتيجة خلط الأوراق غير صالحة/,'invalid draw after partial shuffle');
 const state=Tarneeb.create({dealer:3,rand:valid});
 assert.equal(state.hands.flat().length,52);
 assert.equal(new Set(state.hands.flat().map(c=>c.id)).size,52);
 assert.ok(state.hands.every(hand=>hand.length===13&&hand.every(Boolean)));
});

test('Tarneeb next round is atomic if random source is invalid or throws',()=>{
 const bads=[
  ()=>1,()=>-0.01,()=>NaN,()=>Infinity,()=>null,
  lateInvalid(),
  ()=>{throw Error('RNG unavailable');}
 ];
 for(const rng of bads){
  const s=validFinishedRound(),before=snapshot(s);
  assert.throws(()=>Tarneeb.next(s,rng));
  assert.equal(snapshot(s),before,'failed shuffle must preserve complete round result');
 }
});

test('Tarneeb fourth pass is atomic if an all-pass redeal cannot shuffle',()=>{
 const bads=[
  ()=>1,()=>-0.01,()=>NaN,()=>Infinity,()=>null,
  lateInvalid(),
  ()=>{throw Error('RNG unavailable');}
 ];
 for(const rng of bads){
  const s=Tarneeb.create({dealer:3,rand:valid});
  for(let player=0;player<3;player++)Tarneeb.bid(s,player,null);
  assert.equal(s.phase,'bid');assert.equal(s.turn,3);
  const before=snapshot(s);
  assert.throws(()=>Tarneeb.bid(s,3,null,rng));
  assert.equal(snapshot(s),before,
   'failed all-pass redeal must not record the last pass or rotate dealer');
 }
});

test('Tarneeb successful next-round and all-pass redeals rotate dealer once',()=>{
 const s=validFinishedRound(),dealer=s.dealer,round=s.round;
 Tarneeb.next(s,valid);
 assert.equal(s.round,round+1);
 assert.equal(s.dealer,(dealer+1)%4);
 assert.equal(s.phase,'bid');
 assert.deepEqual(s.hands.map(hand=>hand.length),[13,13,13,13]);
 assert.equal(s.history.length,1,'new round preserves scored history');
 const all=Tarneeb.create({dealer:3,rand:valid});
 for(let n=0;n<4;n++)Tarneeb.bid(all,all.turn,null,valid);
 assert.equal(all.round,2);assert.equal(all.dealer,0);
 assert.equal(all.history.length,0,'unscored all-pass redeal is not a scored round');
 assert.equal(all.phase,'bid');
});


test('Tarneeb random-dealer rejects non-callable and invalid random sources consistently',()=>{
 for(const value of ['not-a-function',null,0,false,{}]){
  assert.throws(()=>Tarneeb.create({randomDealer:true,rand:value}),
   /مولد خلط الأوراق غير صالح/,'invalid random-dealer RNG: '+String(value));
 }
 for(const value of [-0.01,1,NaN,Infinity,-Infinity,'bad']){
  assert.throws(()=>Tarneeb.create({randomDealer:true,rand:()=>value}),
   /نتيجة القرعة غير صالحة/,'invalid random-dealer draw: '+String(value));
 }
 for(let seat=0;seat<4;seat++){
  const s=Tarneeb.create({randomDealer:true,rand:()=>((seat+0.5)/4)});
  assert.equal(s.dealer,seat);
  assert.equal(s.turn,(seat+1)%4);
  assert.equal(s.hands.flat().length,52);
  assert.equal(new Set(s.hands.flat().map(c=>c.id)).size,52);
 }
});


test('Tarneeb restore rejects an exhausted play phase after the thirteenth trick',()=>{
 const s=Tarneeb.create({dealer:3,rand:valid});
 Tarneeb.bid(s,0,13);
 Tarneeb.trump(s,0,'S');
 // Play a complete real deal; the last trick is still awaiting collection.
 let steps=0;
 while(!(s.phase==='collect'&&s.tricks[0]+s.tricks[1]===13)){
  assert.ok(++steps<100,'complete round must terminate');
  if(s.phase==='collect')Tarneeb.collect(s);
  else Tarneeb.bot(s);
 }
 assert.equal(Tarneeb.validSaved(s),true,'valid final collect must restore');
 const forged=JSON.parse(JSON.stringify(s));
 forged.lastTrick=[...forged.trick];
 forged.trick=[];
 forged.phase='play';
 assert.equal(forged.hands.flat().length,0);
 assert.equal(Tarneeb.validSaved(forged),false,
  'thirteen completed tricks cannot return to play with empty hands');
 Tarneeb.collect(s);
 assert.equal(Tarneeb.validSaved(s),true,'scored round must restore');
});
