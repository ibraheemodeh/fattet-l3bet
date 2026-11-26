const {test}=require('node:test');
const assert=require('node:assert/strict');
const Backgammon=require('../src/engines/backgammon');

test('opening dice resolve ties and select the starter in the three variants',()=>{
 for(const variant of ['shesh','mahbooseh','tawla31']){
  const rolls=[0,0,0.25,0.9];
  const s=Backgammon.create({variant,rand:()=>rolls.shift()});
  assert.deepEqual(s.openingDice,[2,6]);
  assert.equal(s.turn,1);
  assert.equal(s.phase,'roll');
 }
});

test('Mahbooseh ends when the last starting checker is trapped, even if the captor has a starting checker',()=>{
 const s=Backgammon.create({variant:'mahbooseh'});
 s.points=Array.from({length:24},()=>[]);
 s.points[0]=[0];s.points[22]=[0];s.points[23]=[1];
 s.turn=0;s.phase='move';s.remaining=[1];
 Backgammon.act(s,0,'22:23:1');
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[0]);
});

test('Mahbooseh cannot bear off with a trapped checker in the home board',()=>{
 const s=Backgammon.create({variant:'mahbooseh'});
 s.points=Array.from({length:24},()=>[]);
 s.points[18]=[0,1];s.points[23]=[0];
 s.turn=0;s.phase='move';s.remaining=[1];
 assert.equal(Backgammon.allHome(s,0),false);
 assert.ok(Backgammon.legal(s).every(m=>m.to!==24));
});
