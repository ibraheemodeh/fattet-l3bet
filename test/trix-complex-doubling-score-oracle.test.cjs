'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');

function card(id,s,r){return {id,s,r};}
function scoreTrick({contract='complex', winner=0, doubled={}}={}){
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 s.phase='play';s.contract=contract;s.turn=(winner+3)%4;s.taken=0;
 s.hands=[[],[],[],[]];
 s.trick=[
  {p:winner,card:card('H13','H',13)},
  {p:(winner+1)%4,card:card('S12','S',12)},
  {p:(winner+2)%4,card:card('D12','D',12)},
 ];
 s.doubles={...doubled};
 // The winner is forced by leading hearts and no trump.
 s.hands[(winner+3)%4]=[card('C2','C',2)];
 Trix.play(s,(winner+3)%4,'C2');
 assert.equal(s.phase,'collect');
 return s.delta;
}
test('undoubled complex: 15 trick + 75 king + 2*25 queens + 10 diamond',()=>{
 assert.deepEqual(scoreTrick(),[-150,0,0,0]);
});
test('doubled heart king: when taker is also owner, bonus offsets extra penalty',()=>{
 assert.deepEqual(scoreTrick({doubled:{H13:0}}),[-150,0,0,0]);
});
test('two doubled queens: each owner receives 25, taker loses extra 50',()=>{
 assert.deepEqual(scoreTrick({doubled:{S12:1,D12:2}}),[-200,25,25,0]);
});
