const {test}=require('node:test');const assert=require('node:assert/strict');
const P=require('../src/engines/penalties');
function endRound(variant,scores,delta=[0,0,0,0]){const s=P.create({variant});Object.assign(s,{scores,delta,phase:'collect',hands:[[],[],[],[]],taken:[1,1,1,1]});return P.collect(s);}
test('Bint Al Sbeet continues after the 151 threshold if lowest players tie',()=>{
 const s=endRound('bent',[150,151,5,5],[1,0,0,0]);assert.equal(s.phase,'roundEnd');assert.deepEqual(s.scores,[151,151,5,5]);
 P.next(s);assert.equal(s.phase,'exchange');assert.equal(s.round,2);
});
test('Bint Al Sbeet ends at the threshold when the lowest score is unique',()=>{
 const s=endRound('bent',[150,100,120,130],[1,0,0,0]);assert.equal(s.phase,'over');assert.deepEqual(s.winners,[1]);
});
test('Leekha team of the only player above threshold loses even with fewer team points',()=>{
 const s=endRound('leekha',[101,90,0,90]);assert.equal(s.phase,'over');assert.deepEqual(s.winners,[1,3]);
});
test('Leekha compares team totals when both teams cross threshold',()=>{
 const s=endRound('leekha',[101,102,0,0]);assert.equal(s.phase,'over');assert.deepEqual(s.winners,[0,2]);
});
