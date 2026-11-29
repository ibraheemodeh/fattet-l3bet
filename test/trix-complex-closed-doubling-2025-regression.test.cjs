'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Trix=require('../src/engines/trix.js');
const make=(variant='trix-complex')=>{const s=Trix.create({variant,complex:true,partner:variant.endsWith('partner'),rand:()=>0.5});Trix.choose(s,s.king,'complex');return s;};

for(const variant of ['trix-complex','trix-complex-partner']){
 test('Jawaker November 2025 closed doubling — '+variant+': sealed until fourth declaration',()=>{
  const s=make(variant),expected={};
  assert.equal(s.closedDoubling,true);
  for(let n=0;n<4;n++){
   const p=s.turn,ids=Trix.eligible(s,p).map(c=>c.id);
   for(const id of ids)expected[id]=p;
   Trix.double(s,p,ids);
   if(n<3){assert.equal(s.phase,'double');assert.deepEqual(s.doubles,{});}
  }
  assert.equal(s.phase,'play');assert.deepEqual(s.doubles,expected);
  assert.deepEqual(s.pendingDoubles,{});assert.equal(s.turn,s.king);
 });
}
test('closed declarations persist through JSON reload without early reveal',()=>{
 let s=make(),expected={};
 for(let n=0;n<4;n++){
  const p=s.turn,ids=Trix.eligible(s,p).map(c=>c.id);
  for(const id of ids)expected[id]=p;
  Trix.double(s,p,ids);
  s=JSON.parse(JSON.stringify(s));
  if(n<3)assert.deepEqual(s.doubles,{});
 }
 assert.deepEqual(s.doubles,expected);
});
test('legacy ordinary Trix doubling still keeps existing immediate declaration semantics',()=>{
 const s=Trix.create({variant:'trix',rand:()=>0.5});
 Trix.choose(s,s.king,'queens');
 const p=s.turn,ids=Trix.eligible(s,p).map(c=>c.id);
 Trix.double(s,p,ids);
 for(const id of ids)assert.equal(s.doubles[id],p);
 assert.equal(s.closedDoubling,false);
});
