'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');

function c(s,r){return {id:s+r,s,r};}
test('Trix Complex sequence: only jacks may open an empty suit and adjacent ranks follow',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 Trix.choose(s,s.turn,'sequence');
 s.turn=0;s.hands=[[c('S',10),c('S',11),c('S',12),c('D',9)],[],[],[]];
 assert.deepEqual(Trix.legal(s,0),['S11']);
 Trix.play(s,0,'S11');
 s.turn=0;
 assert.deepEqual(Trix.legal(s,0).sort(),['S10','S12']);
 assert.throws(()=>Trix.pass(s,0),/ورقة متاحة/);
});
test('Trix Complex sequence: first three finishers receive 200/150/100 and last receives 50',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 s.phase='sequence';s.contract='sequence';s.turn=0;s.board={S:{lo:10,hi:12}};
 s.hands=[[c('S',9)],[c('S',8)],[c('S',7)],[c('S',6)]];
 for(let p=0;p<3;p++){
   assert.equal(s.turn,p);
   Trix.play(s,p,'S'+(9-p));
 }
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.delta,[200,150,100,50]);
 assert.deepEqual(s.finished,[0,1,2,3]);
 assert.equal(s.history.at(-1).delta.reduce((a,b)=>a+b,0),500);
});
