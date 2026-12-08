'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {execute,readMemory}=require('../bin/operations.cjs');
const memory=readMemory();
test('overview retrieves next tasks and lessons with no paid AI execution',async()=>{
 const output=await execute(['overview'],{memory});
 assert.equal(output.summary.total,10);
 assert.equal(output.nextActions[0].id,'GAME-006');
 assert.equal(output.quality.attempts,0);
 assert.equal(output.paidCallsMade,0);
});
test('read-only searches and scorecards work without a model',async()=>{
 const matches=await execute(['search','kaboot'],{memory});
 assert.ok(matches.matches.some(x=>x.lessonId==='BL-001'));
 const direct=await execute(['lessons','GAME-002'],{memory});
 assert.ok(direct.direct.some(x=>x.lessonId==='BL-021'));
 const q=await execute(['quality'],{memory});
 assert.equal(q.recordedPasses,0);
});
test('one-shot monitor accepts only read-only evidence and makes no writes',async()=>{
 let calls=0;
 const report=await execute(['monitor'],{memory,token:'fake-readonly-test-token',audit:async ({token})=>{
  calls++;assert.equal(token,'fake-readonly-test-token');
  return {readOnly:true,repository:'ibraheemodeh/fattet-l3bet',branches:[],accepted:false};
 }});
 assert.equal(calls,1);assert.equal(report.report.accepted,false);
 assert.match(report.notice,/not an always-on/);
});
test('unknown commands and untrusted monitoring sources fail closed',async()=>{
 await assert.rejects(execute(['publish'],{memory}),/Usage/);
 await assert.rejects(execute(['monitor'],{memory,audit:async()=>({readOnly:false})}),/Invalid/);
});
