'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix');

// Sources: https://blog.jawaker.com/trix-rules/
//          https://blog.jawaker.com/trix-complex-rules/
// Scope: scoring for concrete finished tricks, plus finishing order. Does not certify full parity.
const card=(s,r)=>({id:s+r,s,r});
for(const [label,contract,doubles,expected] of [
  ['king caught without doubling','king',{},[-75,0,0,0]],
  ['king caught with opponent doubling','king',{H13:1},[-150,75,0,0]],
  ['queen caught with opponent doubling','queens',{H12:1},[-50,25,0,0]],
  ['complex trick with doubled king and queen plus diamond','complex',{H13:1,C12:2},[-225,75,25,0]]
]){
 test('Jawaker Trix official scoring: '+label,()=>{
  const s=Trix.create({rand:()=>0.2});
  s.contract=contract;s.phase='play';s.turn=3;s.trump=null;s.doubles={...doubles};s.delta=[0,0,0,0];
  s.trick=[{p:0,card:card('H',14)},{p:1,card:card('H',contract==='queens'?12:13)},{p:2,card:card(contract==='complex'?'C':'S',contract==='complex'?12:7)}];
  s.hands[3]=[card('D',contract==='complex'?10:7)];
  Trix.play(s,3,s.hands[3][0].id);
  assert.equal(s.phase,'collect');
  assert.equal(s.turn,0,'ace of the led suit wins this trick');
  assert.deepEqual(s.delta,expected);
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s);
 });
}
test('Jawaker Trix: sequence finishing order pays 200, 150, 100, 50 points',()=>{
 const s=Trix.create({rand:()=>0.2});
 s.phase='sequence';s.contract='sequence';s.kingdom=4;s.remaining=[];s.turn=2;
 s.finished=[0,1];s.delta=[200,150,0,0];s.hands[2]=[card('S',11)];s.hands[3]=[card('D',11)];
 Trix.play(s,2,'S11');
 assert.equal(s.phase,'over');assert.deepEqual(s.delta,[200,150,100,50]);
 assert.deepEqual(s.scores,[200,150,100,50]);assert.deepEqual(s.winners,[0]);
});

test('Jawaker Trix partnership: opposite seats add their finish scores for team victory',()=>{
 const s=Trix.create({partner:true,rand:()=>0.2});
 s.phase='sequence';s.contract='sequence';s.kingdom=4;s.remaining=[];s.turn=2;
 s.finished=[0,1];s.delta=[200,150,0,0];s.hands[2]=[card('S',11)];s.hands[3]=[card('D',11)];
 Trix.play(s,2,'S11');
 assert.equal(s.phase,'over');assert.deepEqual(s.scores,[200,150,100,50]);
 assert.deepEqual(s.winners,[0,2],'team 0+2 must win with 300 to 200');
});
