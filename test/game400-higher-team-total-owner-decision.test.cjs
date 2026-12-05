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
test('400: exact qualifying team-total tie opens exactly one additional scored hand',()=>{
 const s=finish([39,39,10,10]);
 assert.deepEqual(s.scores,[43,43,6,6]);
 assert.equal(s.phase,'roundEnd');
 assert.equal(s.tieBreakAfter,1);
 assert.equal(s.draw,undefined);
 assert.equal(s.winners,undefined);
 assert.throws(()=>E.next({...s,phase:'over'},rng(19)),/الجولة لم تنته/);
 E.next(s,rng(19));
 assert.equal(s.phase,'bid');
 assert.equal(s.tieBreakAfter,1);
 assert.equal(s.history.length,1);
 // A new deal alone is not a second scored hand; low-bid redeals do not
 // consume the single extra hand either.
 assert.equal(E.decideWinner(s).tiePending,true);
 s.bids=[4,4,3,3];s.tricks=[4,4,3,2];
 E.scoreRound(s);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[47,47,9,3]);
 assert.deepEqual(s.winners,[0,2]); // A=56, B=50
 assert.equal(s.draw,false);
 assert.equal(s.history.length,2);
 assert.throws(()=>E.next(s,rng(11)),/الجولة لم تنته/);
});
test('400: the sole additional scored hand may award team B instead',()=>{
 const s=finish([39,39,10,10]);
 E.next(s,rng(29));
 s.bids=[4,4,3,3];s.tricks=[4,4,2,3];
 E.scoreRound(s);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[47,47,3,9]);
 assert.deepEqual(s.winners,[1,3]); // A=50, B=56
 assert.equal(s.draw,false);
 assert.equal(s.history.length,2);
});
test('400: equal totals after first extra scored hand trigger a SECOND hand, not an early terminal draw',()=>{
 const s=finish([39,39,10,10]);
 E.next(s,rng(31));
 s.bids=[4,4,4,4];s.tricks=[4,4,3,2];
 E.scoreRound(s);
 assert.equal(s.phase,'roundEnd');
 assert.deepEqual(s.scores,[47,47,2,2]); // 49 vs 49
 assert.equal(s.winners,undefined);
 assert.equal(s.draw,undefined);
 assert.equal(s.history.length,2);
 assert.equal(E.decideWinner(s).tiePending,true);
 E.next(s,rng(32));
 assert.equal(s.history.length,2,'re-dealing never scores the second extra hand');
 s.bids=[4,4,4,4];s.tricks=[4,4,3,2];
 E.scoreRound(s);
 assert.equal(s.phase,'over');
 assert.deepEqual(s.scores,[51,51,-2,-2]); // 49 vs 49 still tied
 assert.deepEqual(s.winners,[0,1,2,3]);
 assert.equal(s.draw,true);
 assert.equal(s.history.length,3);
 assert.equal(E.decideWinner(s).pendingOwnerRuling,undefined,'owner-approved tie is final');
 assert.throws(()=>E.next(s,rng(33)),/الجولة لم تنته/,'do not invent a third extra hand');
});
test('400: second extra hand can settle the winner after a tied first extra',()=>{
 const s=finish([39,39,10,10]);
 E.next(s,rng(36));
 s.bids=[4,4,4,4];s.tricks=[4,4,3,2]; E.scoreRound(s);
 assert.equal(s.phase,'roundEnd');
 E.next(s,rng(37));
 s.bids=[4,4,3,3];s.tricks=[4,4,3,2];
 E.scoreRound(s);
 assert.equal(s.phase,'over');assert.equal(s.draw,false);
 assert.deepEqual(s.winners,[0,2]);
 assert.equal(E.decideWinner(s).pendingOwnerRuling,undefined);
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
