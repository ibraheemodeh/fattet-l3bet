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
test('Game07 ordinary Trix now defaults to official closed doubling until all four declare',()=>{
 const s=Trix.create({variant:'trix',rand:()=>0.5});
 Trix.choose(s,s.king,'queens');
 assert.equal(s.closedDoubling,true);
 const expected={};
 for(let n=0;n<4;n++){
  const p=s.turn,ids=Trix.eligible(s,p).map(c=>c.id);
  for(const id of ids)expected[id]=p;
  Trix.double(s,p,ids);
  if(n<3){
   assert.equal(s.phase,'double');
   assert.deepEqual(s.doubles,{});
  }
 }
 assert.equal(s.phase,'play');
 assert.deepEqual(s.pendingDoubles,{});
 assert.deepEqual(s.doubles,expected);
});
test('Game07 old saved explicitly open-doubling matches retain their recorded reveal rule',()=>{
 const old=Trix.create({variant:'trix',closedDoubling:false,rand:()=>0.5});
 Trix.choose(old,old.king,'queens');
 assert.equal(old.closedDoubling,false);
 const p=old.turn,ids=Trix.eligible(old,p).map(c=>c.id);
 Trix.double(old,p,ids);
 for(const id of ids)assert.equal(old.doubles[id],p);
 assert.deepEqual(old.pendingDoubles,{});
});

test('closed doubling: invalid declaration cannot mutate sealed decisions',()=>{
 const s=make();const first=s.turn;
 Trix.double(s,first,Trix.eligible(s,first).map(c=>c.id));
 const before=JSON.stringify(s);
 assert.throws(()=>Trix.double(s,s.turn,['BAD']));
 assert.equal(JSON.stringify(s),before);
});
test('closed doubling: reset clears sealed declarations for the next contract',()=>{
 const s=make();
 Trix.double(s,s.turn,Trix.eligible(s,s.turn).map(c=>c.id));
 s.phase='roundEnd';Trix.next(s,()=>0.4);
 assert.deepEqual(s.pendingDoubles,{});
 assert.deepEqual(s.doubles,{});
 assert.equal(s.doubledTurns,0);
});
test('closed doubling: reload after one, two or three declarations preserves secrecy',()=>{
 for(let k=1;k<=3;k++){
  let s=make();
  for(let i=0;i<k;i++)Trix.double(s,s.turn,Trix.eligible(s,s.turn).map(c=>c.id));
  s=JSON.parse(JSON.stringify(s));
  assert.deepEqual(s.doubles,{});
  for(let i=k;i<4;i++)Trix.double(s,s.turn,Trix.eligible(s,s.turn).map(c=>c.id));
  assert.equal(s.phase,'play');
  assert.deepEqual(s.pendingDoubles,{});
 }
});
