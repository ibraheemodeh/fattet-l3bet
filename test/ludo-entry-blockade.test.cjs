const {test}=require('node:test');
const assert=require('node:assert/strict');
const Race=require('../src/engines/race');
function start(){const s=Race.create({variant:'ludo'});s.phase='move';s.dice=6;s.turn=0;return s;}
test('Ludo cannot enter a start square fortified by two opposing pieces',()=>{
 const s=start();s.positions[1]=[39,39,-1,-1];
 const before=JSON.stringify(s.positions);
 assert.equal(Race.enter(s,0,0),null);
 assert.equal(JSON.stringify(s.positions),before);
 assert.deepEqual(Race.choices(s,0).map(x=>x.id),['pass']);
});
test('a single opponent on a safe start square is preserved when entering',()=>{
 const s=start();s.positions[1]=[39,-1,-1,-1];
 const move=Race.enter(s,0,0);assert.ok(move);assert.equal(move[0][0],0);assert.equal(move[1][0],39);
});
test('a player may enter alongside their own pieces on the start square',()=>{
 const s=start();s.positions[0]=[0,0,-1,-1];
 const move=Race.enter(s,0,2);assert.ok(move);assert.deepEqual(move[0],[0,0,0,-1]);
});
