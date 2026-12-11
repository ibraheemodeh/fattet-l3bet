'use strict';
// Rule checkpoints from Jawaker's official Tarneeb page:
// https://blog.jawaker.com/tarneeb-rules/
// Covers 1..7 display through HTML separately; engine uses trick counts 7..13.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../src/engines/tarneeb');
const card=(s,r)=>({id:s+r,s,r});

test('Tarneeb: invalid or out-of-turn auction and trump actions never mutate state',()=>{
 const s=T.create({rand:()=>0.42});
 const original=JSON.stringify(s);
 for(const [player,bid] of [[1,7],[0,6],[0,14],[0,7.5]]){
  assert.throws(()=>T.bid(s,player,bid));
  assert.equal(JSON.stringify(s),original);
 }
 assert.throws(()=>T.trump(s,0,'H'));
 assert.equal(JSON.stringify(s),original);
 T.bid(s,0,7);
 const after=JSON.stringify(s);
 assert.throws(()=>T.bid(s,0,8),'cannot bid twice in a row');
 assert.equal(JSON.stringify(s),after);
});

test('Tarneeb: pass excludes player, highest bid selects trump and leads first trick',()=>{
 const s=T.create({rand:()=>0.42});
 T.bid(s,0,7);T.bid(s,1,null);T.bid(s,2,8);T.bid(s,3,null);T.bid(s,0,null);
 assert.equal(s.bid,8);assert.equal(s.bidder,2);assert.equal(s.turn,2);assert.equal(s.phase,'trump');
 const before=JSON.stringify(s);
 assert.throws(()=>T.trump(s,0,'H'));
 assert.equal(JSON.stringify(s),before);
 T.trump(s,2,'S');
 assert.equal(s.trump,'S');assert.equal(s.turn,2);assert.equal(s.phase,'play');
});

test('Tarneeb: bidding all 13 tricks ends auction immediately (Kabbout)',()=>{
 const s=T.create({rand:()=>0.42});
 T.bid(s,0,13);
 assert.equal(s.bidder,0);assert.equal(s.bid,13);assert.equal(s.phase,'trump');
 assert.equal(s.turn,0);
});

test('Tarneeb: following led suit is mandatory; trump wins when led suit is missing',()=>{
 const s=T.create({rand:()=>0.42});
 Object.assign(s,{phase:'play',turn:0,trump:'S',bidder:0,bid:7,trick:[],tricks:[0,0]});
 s.hands=[
  [card('H',2)], [card('H',14),card('S',14)],
  [card('S',2),card('D',9)], [card('H',9),card('S',13)]
 ];
 T.play(s,0,'H2');
 const before=JSON.stringify(s);
 assert.deepEqual(T.legal(s,1),['H14']);
 assert.throws(()=>T.play(s,1,'S14'));
 assert.equal(JSON.stringify(s),before,'illegal off-suit action must be atomic');
 T.play(s,1,'H14');T.play(s,2,'S2');
 assert.deepEqual(T.legal(s,3),['H9']);
 T.play(s,3,'H9');
 assert.equal(s.phase,'collect');assert.equal(s.turn,2,'player 2 trump beats ace of led suit');
 assert.deepEqual(s.tricks,[1,0]);
 assert.equal(s.trick.length,4);
});

test('Tarneeb: highest trump, not the most recently played trump, wins the trick',()=>{
 const s=T.create({rand:()=>0.42});
 Object.assign(s,{phase:'play',turn:0,trump:'S',bidder:0,bid:7,trick:[],tricks:[0,0]});
 s.hands=[[card('H',2)],[card('S',14)],[card('S',2)],[card('D',14)]];
 T.play(s,0,'H2');T.play(s,1,'S14');T.play(s,2,'S2');T.play(s,3,'D14');
 assert.equal(s.phase,'collect');assert.equal(s.turn,1);
 assert.deepEqual(s.tricks,[0,1]);
});

test('Tarneeb: all four passes triggers a new deal without recording a scored round',()=>{
 const s=T.create({rand:()=>0.42}),firstRound=s.round,originalDealer=s.dealer;
 for(let p=0;p<4;p++)T.bid(s,s.turn,null,()=>0.42);
 assert.equal(s.round,firstRound+1);assert.equal(s.dealer,(originalDealer+1)%4);
 assert.equal(s.phase,'bid');assert.deepEqual(s.history,[]);
 assert.deepEqual(s.hands.map(h=>h.length),[13,13,13,13]);
});
