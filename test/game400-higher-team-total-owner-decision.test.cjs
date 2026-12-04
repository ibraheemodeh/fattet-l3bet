'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../src/engines/individual.js');

const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};

function finish(scores,variant='400'){
 const s=E.create({variant,dealer:3,rand:rng(3001)});
 s.scores=[...scores];
 s.bids=[4,4,4,4];s.tricks=[4,4,3,2]; // 13 tricks, deltas +4,+4,-4,-4
 E.scoreRound(s);
 return s;
}
test('400 owner ruling: both qualify; team B wins 50 to 48 (43+5 vs 42+8)',()=>{
 const s=finish([39,38,9,12]);
 assert.deepEqual(s.scores,[43,42,5,8]);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.winners,[1,3]);
 assert.equal(s.draw,false);
 assert.deepEqual(E.decideWinner(s).qualifying,[0,1]);
});
test('400 owner ruling: both qualify; team A wins the higher aggregate',()=>{
 const s=finish([39,38,12,9]);
 assert.deepEqual(s.scores,[43,42,8,5]);
 assert.deepEqual(s.winners,[0,2]);
 assert.equal(s.draw,false);
});
test('400: exact total tie remains provisional, not an invented winner',()=>{
 const s=finish([39,39,10,10]);
 assert.deepEqual(s.scores,[43,43,6,6]);
 assert.equal(43+6,43+6);
 assert.deepEqual(s.winners,[0,1,2,3]);
 assert.equal(s.draw,true);
});
test('400: exactly one team qualifies; its winner is unchanged',()=>{
 const s=finish([39,12,9,1]);
 assert.deepEqual(s.scores,[43,16,5,-3]);
 assert.deepEqual(s.winners,[0,2]);
 assert.equal(s.draw,false);
});
test('Syrian 41: do not copy the newly approved 400 tiebreak to a different game',()=>{
 const s=finish([39,38,9,12],'syrian');
 assert.deepEqual(s.scores,[43,42,5,8]);
 assert.deepEqual(s.winners,[0,1,2,3]);
 assert.equal(s.draw,true);
});
test('400: saved fully played matches reject forged winners and wrong draw flags',()=>{
 for(let seed=1;seed<=8;seed++){
  const random=rng(seed*1511);
  const s=E.create({variant:'400',randomDealer:true,rand:random});
  let steps=0;
  while(s.phase!=='over'&&steps++<90000){
   if(s.phase==='roundEnd')E.next(s,random);else E.bot(s,random);
  }
  assert.equal(s.phase,'over','seed '+seed);
  assert.equal(E.validSaved(s),true,'completed match must be restorable, seed '+seed);
  const expected=E.decideWinner(s);
  assert.deepEqual(s.winners,expected.winners);
  assert.equal(s.draw,expected.draw);
  const forged={...s,winners:s.winners.length===4?[0,2]:s.winners[0]===0?[1,3]:[0,2]};
  assert.equal(E.validSaved(forged),false,'wrong winning team must not be accepted, seed '+seed);
  const forgedDraw={...s,draw:!s.draw};
  assert.equal(E.validSaved(forgedDraw),false,'wrong draw flag must not be accepted, seed '+seed);
 }
});
