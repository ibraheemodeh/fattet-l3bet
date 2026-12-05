const {test}=require('node:test');
const assert=require('node:assert/strict');
const Individual=require('../src/engines/individual');
// Source: https://blog.jawaker.com/tarneeb400-rules/
const regular={2:2,3:3,4:4,5:10,6:12,7:14,8:16,9:27,10:40,11:40,12:40,13:40};
const high={2:2,3:3,4:4,5:5,6:6,7:14,8:16,9:27,10:40,11:40,12:40,13:40};

test('Jawaker 400: exhaustive points chart from bids 2-13 at scores 0, 29, 30, 39, 40, 49 and 50',()=>{
 for(const current of [0,29,30,39,40,49,50])for(let bid=2;bid<=13;bid++){
  const s=Individual.create({variant:'400'});s.scores=[current,0,0,0];s.bids=[bid,2,2,2];
  assert.equal(Individual.points(s,0),(current>=30?high:regular)[bid],`score=${current}, bid=${bid}`);
 }
});

test('Jawaker 400: score milestones impose correct individual minimum bids and table minimum totals',()=>{
 for(const [score,minBid,minTotal] of [[0,2,11],[29,2,11],[30,3,12],[39,3,12],[40,4,13],[49,4,13],[50,5,14]]){
  const s=Individual.create({variant:'400'});s.scores=[score,0,0,0];
  assert.equal(Individual.minBid(s,0),minBid);
  assert.equal(Individual.minTotal(s),minTotal);
 }
});

test('Jawaker 400: round scoring uses bids, not overtricks, and loss is negative',()=>{
 const s=Individual.create({variant:'400'});
 s.scores=[0,0,0,0];s.bids=[5,3,4,2];s.tricks=[6,2,4,1];
 Individual.scoreRound(s);
 assert.deepEqual(s.scores,[10,-3,4,-2]);
 assert.equal(s.history.at(-1).tricks.reduce((a,b)=>a+b,0),13);
});

test('Jawaker Syrian 41: first bid is two, individual score difference equals signed bid',()=>{
 const s=Individual.create({variant:'syrian'});
 assert.equal(Individual.minBid(s,0),2);
 s.bids=[2,3,4,5];s.tricks=[3,2,5,3];s.scores=[0,0,0,0];
 Individual.scoreRound(s);
 assert.deepEqual(s.scores,[2,-3,4,-5]);
});
