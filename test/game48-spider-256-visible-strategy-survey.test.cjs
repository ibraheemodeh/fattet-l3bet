'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {audit}=require('../scripts/qa/game48_spider_seed_survey.cjs');
test('Game48: 256 naturally shuffled one-suit deals measured via face-up-only policy and independent card/timer invariants',()=>{
 const r=audit(256);
 assert.equal(r.sample.seedCount,256);
 assert.equal(r.foundationHistogram.reduce((a,b)=>a+b,0),256);
 assert.deepEqual(r.foundationHistogram,[32,54,67,67,29,2,4,0,1]);
 assert.equal(r.wins,1);
 assert.deepEqual(r.winningSeeds,[{seed:111,moves:498,stockDeals:5,remainingSeconds:98}]);
 assert.equal(r.playedActions,134280);
 assert.ok(r.checkedPublicDecisions>=r.playedActions);
 assert.ok(r.checkedPublicDecisions<=r.playedActions+256);
 assert.equal(r.totalMoves+r.totalStockDeals,r.playedActions);
 assert.equal(r.observedWinFraction,1/256);
 console.log(JSON.stringify({game:48,sample:256,policyWins:r.wins,winningSeeds:r.winningSeeds,
  foundationHistogram:r.foundationHistogram,legalActions:r.playedActions,maskedDecisions:r.checkedPublicDecisions,
  warning:'Observed heuristic policy success is NOT general deal solvability rate'}));
});
test('Game48: seed-survey count bounds and provenance statement',()=>{
 for(const bad of [0,1025,1.5,-1,NaN])assert.throws(()=>audit(bad),/Count/);
 const s=audit(1);
 assert.equal(s.foundationHistogram.reduce((a,b)=>a+b,0),1);
 assert.match(s.interpretation,/NOT deal solvability rate/);
});
