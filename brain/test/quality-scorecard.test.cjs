'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {scorecard,validateAttempts}=require('../core/quality-scorecard.cjs');
const source=require('../memory/attempts.json');
const SHA='a'.repeat(40);
function make(id,result='FAIL'){
 return {id,taskId:'BRIAN-008',branch:'brain/independent-lab',sourceSha:SHA,
  ciRun:'https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/'+(100+Number(id.slice(-4))),
  result,recordedAt:'2026-12-04T09:00:00Z',note:'Recorded isolated regression with matching test suite'};
}
test('history starts with no fabricated successes',()=>{
 assert.deepEqual(validateAttempts(source),{ok:true,errors:[]});
 const s=scorecard(source);
 assert.equal(s.attempts,0);assert.equal(s.recordedPassRatePercent,null);
 assert.equal(s.externalEvidenceVerified,false);
});
test('repeated failures produce a review recommendation, not self-training claim',()=>{
 const r=scorecard({schemaVersion:1,attempts:[make('ATT-0001'),make('ATT-0002'),make('ATT-0003','PASS')]});
 assert.equal(r.recordedPasses,1);assert.equal(r.recordedFailures,2);
 assert.equal(r.repeatedFailures[0].taskId,'BRIAN-008');
 assert.equal(r.externalEvidenceVerified,false);
});
test('rejects duplicates, fake provenance, unauthorized cost fields and wrong branch',()=>{
 for(const mutate of [
  x=>x.attempts.push(make('ATT-0001')),
  x=>x.attempts[0].ciRun='https://evil.com/fake',
  x=>x.attempts[0].branch='main',
  x=>x.attempts[0].result='ACCEPTED',
  x=>x.attempts[0].paidApiKey='secret'
 ]){
  const value={schemaVersion:1,attempts:[make('ATT-0001')]};mutate(value);
  assert.equal(validateAttempts(value).ok,false);
 }
});
