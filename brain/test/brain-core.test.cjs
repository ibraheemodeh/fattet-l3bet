'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadMemory,validateMemory,nextGamePlan,authorize,appendVerifiedLesson}=require('../core/brain.cjs');
const {main}=require('../bin/brain.cjs');
const deep=o=>JSON.parse(JSON.stringify(o));
const m=loadMemory();
test('Brain migrated operational memory is valid and source-pinned',()=>{
 const v=validateMemory(m);
 assert.deepEqual(v.errors,[]);
 assert.equal(v.metrics.lessons,10);
 assert.equal(v.metrics.nextGame,2);
});
test('Brain preserves Game01 and schedules only next offline Game02',()=>{
 const plan=nextGamePlan(m);
 assert.equal(plan.game,2);
 assert.equal(plan.scope,'offline-web-only');
 assert.equal(plan.writeToBranch,'brain/independent-lab');
 assert.equal(plan.checklist.length,10);
 assert.equal(plan.checklist[0].priority,'P0');
});
test('Brian cannot write into main or the active game branch',()=>{
 for(const b of ['main','feature/rules-audit-50-20261126']){
  assert.equal(authorize(m,{kind:'edit-brain-memory',branch:b,path:'brain/memory/lessons.json'}).allowed,false);
 }
 assert.equal(authorize(m,{kind:'edit-brain-memory',branch:'brain/independent-lab',path:'brain/memory/lessons.json'}).allowed,true);
});
test('Brian blocks path traversal and non-Brain writes',()=>{
 for(const p of ['src/app.js','brain/../src/app.js','brain\\memory\\lessons.json','docs/BRIAN_CURRENT_STATE.json']){
  assert.equal(authorize(m,{kind:'edit-brain-memory',branch:'brain/independent-lab',path:p}).allowed,false);
 }
});
test('Brian cannot merge, deploy, publish network, or edit games automatically',()=>{
 for(const kind of ['merge','deploy','edit-game','run-network','purchase','push-other-branch']){
  assert.equal(authorize(m,{kind}).allowed,false);
 }
});
test('Brian fails closed on duplicate, unverifiable and damaged learning memory',()=>{
 const a=deep(m);a.lessons.lessons[1].signature=a.lessons.lessons[0].signature;
 assert.equal(validateMemory(a).ok,false);
 const b=deep(m);b.lessons.lessons[0].verified.ciRun='unverified';
 assert.equal(validateMemory(b).ok,false);
 const c=deep(m);c.state.ownerApprovals.mergeToMain=true;
 assert.equal(validateMemory(c).ok,false);
});
test('Brian rejects learning records without a unique ID and successful evidence',()=>{
 const invalid={...deep(m.lessons.lessons[0]),id:'BL-999',signature:'new-incident',verified:{sourceSha:'0'.repeat(40),ciRun:'bad',result:'UNKNOWN'}};
 assert.throws(()=>appendVerifiedLesson(m,invalid),/unverified lesson/);
 const valid={...invalid,verified:deep(m.lessons.lessons[0].verified)};
 const out=appendVerifiedLesson(m,valid);
 assert.equal(out.lessons.lessons.length,11);
 assert.equal(m.lessons.lessons.length,10);
});
test('Brain CLI exports callable entrypoint; tests never write memory',()=>{
 assert.equal(typeof main,'function');
});


test('Brain Game02 trick-provenance lesson cites successful tests on exact fix SHA',()=>{
 const lesson=m.lessons.lessons.find(x=>x.id==='BL-010');
 assert.ok(lesson,'verified lesson must exist');
 assert.equal(lesson.stage,'save');
 assert.equal(lesson.fixSha,lesson.verified.sourceSha);
 assert.equal(lesson.testPath,'test/game02-syrian41-forged-trick-provenance.test.cjs');
 assert.equal(lesson.verified.ciRun,'https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/47163118548');
 assert.equal(lesson.verified.result,'SUCCESS');
});
