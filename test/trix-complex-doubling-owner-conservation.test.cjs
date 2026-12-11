'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');

test('complex: doubled card owner is credited even when owner wins the trick',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 s.phase='play';s.contract='complex';s.turn=3;s.trump=null;
 s.hands=[[],[],[],[{id:'C2',s:'C',r:2}]];
 s.trick=[
  {p:0,card:{id:'H13',s:'H',r:13}},
  {p:1,card:{id:'S12',s:'S',r:12}},
  {p:2,card:{id:'D12',s:'D',r:12}}
 ];
 s.doubles={H13:0,S12:1,D12:2};
 // Seat 3 is the legal fourth player; C2 adds no second diamond penalty.
 Trix.play(s,3,'C2');
 // Independent oracle: base 15+75+25+25+10=150; doubled 75+25+25=125.
 assert.equal(s.phase,'collect');
 assert.deepEqual(s.delta,[-200,25,25,0]);
 assert.equal(s.delta.reduce((a,b)=>a+b,0),-150);
});

test('complex: rejects repeated or unowned doubling without mutating state',()=>{
 const s=Trix.create({variant:'trix-complex',complex:true,rand:()=>0.5});
 Trix.choose(s,s.turn,'complex');
 const p=s.turn;
 const before=JSON.stringify({doubles:s.doubles,turn:s.turn,doubledTurns:s.doubledTurns});
 assert.throws(()=>Trix.double(s,p,['H13','H13']));
 assert.throws(()=>Trix.double(s,p,['NOT_A_CARD']));
 assert.equal(JSON.stringify({doubles:s.doubles,turn:s.turn,doubledTurns:s.doubledTurns}),before);
});
