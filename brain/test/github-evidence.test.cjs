'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {evaluateRuns,assessLearningCandidate}=require('../adapters/github-evidence.cjs');
const sha='c0d9d3d9e467a31a341b729b0bacd24e53a77281';
const other='b32a7429b69d1144f1f2cb10633f6037b23ae6c8';
const name='Game 02 - Jawaker Syrian 41 Offline Rules and Browsers';
const success={id:47059856397,name,head_sha:sha,status:'completed',conclusion:'success',run_attempt:1};
test('accepts only completed success for the exact full SHA and named workflow',()=>{
 const v=evaluateRuns([success],[name],sha);
 assert.equal(v.accepted,true);
 assert.equal(v.evidence[0].state,'PASS');
});
test('never treats a cancelled run from the previous SHA as success',()=>{
 const cancelled={...success,id:47059842222,head_sha:other,conclusion:'cancelled'};
 const v=evaluateRuns([cancelled],[name],sha);
 assert.equal(v.accepted,false);
 assert.equal(v.evidence[0].state,'MISSING');
});
test('pending or cancelled required workflows block acceptance even if another gate passed',()=>{
 const pending={...success,name:'Tested Rules-Audit Web Preview',status:'in_progress',conclusion:null};
 const v=evaluateRuns([success,pending],[name,pending.name],sha);
 assert.equal(v.accepted,false);
 assert.equal(v.evidence[1].state,'PENDING');
});
test('a later failed attempt supersedes older success of the same named workflow',()=>{
 const failed={...success,id:success.id+1,run_attempt:2,conclusion:'failure'};
 const v=evaluateRuns([success,failed],[name],sha);
 assert.equal(v.accepted,false);
 assert.equal(v.evidence[0].state,'FAILED');
});
test('missing workflows and malformed SHAs cannot pass',()=>{
 assert.equal(evaluateRuns([],['A'],sha).evidence[0].state,'MISSING');
 assert.throws(()=>evaluateRuns([success],[name],'c0d9d3d9e'),/40-character/);
 assert.throws(()=>evaluateRuns([success],[],sha),/nonempty/);
});
test('new lesson is blocked if required workflows are missing or source is inconsistent',()=>{
 const lesson={fixSha:other,verified:{sourceSha:other}};
 assert.equal(assessLearningCandidate(lesson,sha,[success],[name]).accepted,false);
 assert.equal(assessLearningCandidate({...lesson,verified:{sourceSha:sha}},sha,[success],[name]).accepted,true);
 assert.equal(assessLearningCandidate({...lesson,verified:{sourceSha:sha}},sha,[],[name]).accepted,false);
});
