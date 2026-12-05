const {test}=require('node:test');const assert=require('node:assert/strict');
const R=require('../src/engines/race');
test('Complex player can replace a linked own base stone by entering',()=>{
 const s=R.create({variant:'jackaroo-complex'});s.positions[0]=[0,63,-1,-1];
 const next=R.enter(s,0,2);assert.ok(next);assert.deepEqual(next[0],[-1,63,0,-1]);assert.deepEqual(s.positions[0],[0,63,-1,-1]);
});
test('an ordinary base remains protected in both variants',()=>{
 for(const variant of ['jackaroo','jackaroo-complex']){
  const s=R.create({variant});s.positions[0]=[0,-1,-1,-1];assert.equal(R.enter(s,0,1),null);
  s.positions[0]=[3,-1,-1,-1];s.positions[1]=[0,-1,-1,-1];assert.equal(R.step(s,0,0,0,13,true),null);
 }
});
test('Complex king captures an opponent linked base stone and its predecessor',()=>{
 const s=R.create({variant:'jackaroo-complex'});s.positions[0]=[3,-1,-1,-1];s.positions[1]=[0,63,-1,-1];
 const result=R.step(s,0,0,0,13,true);assert.ok(result);assert.equal(result[0][0],16);assert.deepEqual(result[1],[-1,-1,-1,-1]);
});
test('ordinary moves cannot capture a linked base',()=>{
 const s=R.create({variant:'jackaroo-complex'});s.positions[0]=[14,-1,-1,-1];s.positions[1]=[0,63,-1,-1];
 assert.equal(R.step(s,0,0,0,2,false),null);
});
