const test=require('node:test');
const assert=require('node:assert/strict');
const Hand=require('../src/engines/rummy');
function scenario(variant='hand', handWin=false){
 const s=Hand.create({variant});
 s.hands=[[],[{id:'a',r:14,s:'S'},{id:'j',r:16,s:'R',joker:true}],[{id:'k',r:13,s:'H'}],[{id:'q',r:12,s:'D'}]];
 s.opened=[true,false,true,false];s.turnNumber=8;s.openedTurn=[handWin?8:2,null,3,null];s.added=[false,false,false,false];
 Hand.finish(s,0);return s.history.at(-1).delta;
}
test('unopened players pay a fixed 100 rather than their hand value as well',()=>{
 assert.deepEqual(scenario(),[-30,100,10,100]);
});
test('hand win doubles unopened and opened penalties',()=>{
 assert.deepEqual(scenario('hand',true),[-60,200,20,200]);
});
test('partnership scores opponents and excludes the winners partner',()=>{
 assert.deepEqual(scenario('hand-partner'),[-30,100,0,100]);
 assert.deepEqual(scenario('hand-saudi-partner',true),[-60,200,0,200]);
});
