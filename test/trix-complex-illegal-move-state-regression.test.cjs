'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');
function c(s,r){return {id:s+r,s,r};}
test('sequence: illegal move and illegal pass do not mutate board, hands or scores',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 Trix.choose(s,s.turn,'sequence');
 s.turn=0;s.hands=[[c('S',10),c('S',11)],[],[],[]];
 const before=JSON.stringify({hands:s.hands,board:s.board,turn:s.turn,scores:s.scores,delta:s.delta});
 assert.throws(()=>Trix.play(s,0,'S10'));
 assert.throws(()=>Trix.pass(s,0));
 assert.equal(JSON.stringify({hands:s.hands,board:s.board,turn:s.turn,scores:s.scores,delta:s.delta}),before);
});
test('sequence: a player with no legal move may pass without discarding cards',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 Trix.choose(s,s.turn,'sequence');
 s.turn=0;s.hands=[[c('S',10)],[],[],[]];
 Trix.pass(s,0);
 assert.equal(s.turn,1);assert.deepEqual(s.hands[0],[c('S',10)]);
 assert.deepEqual(s.board,{});
});
test('complex: follow suit enforced and rejected off-suit move preserves state',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 s.phase='play';s.contract='complex';s.turn=1;
 s.trick=[{p:0,card:c('H',8)}];
 s.hands=[[],[c('H',2),c('S',14)],[],[]];
 assert.deepEqual(Trix.legal(s,1),['H2']);
 const before=JSON.stringify({hands:s.hands,trick:s.trick,turn:s.turn});
 assert.throws(()=>Trix.play(s,1,'S14'));
 assert.equal(JSON.stringify({hands:s.hands,trick:s.trick,turn:s.turn}),before);
});
