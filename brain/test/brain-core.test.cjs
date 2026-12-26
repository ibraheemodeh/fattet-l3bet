'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loadMemory,validateMemory,nextGamePlan,authorize,appendVerifiedLesson,proposeLesson}=require('../core/brain.cjs');
const {main}=require('../bin/brain.cjs');
const deep=o=>JSON.parse(JSON.stringify(o));
const m=loadMemory();
test('Brain migrated operational memory is valid and source-pinned',()=>{
 const v=validateMemory(m);
 assert.deepEqual(v.errors,[]);
 assert.equal(v.metrics.lessons,m.lessons.lessons.length);
 assert.ok(v.metrics.lessons>=m.manifest.memoryCopies[0].lessonCount,'migrated lessons must remain intact');
 assert.equal(v.metrics.nextGame,m.state.lastOfflineClosedGame+1);
 assert.equal(v.metrics.nextGame,7,'Games01-06 owner-approved offline; Game07 pending');
});
test('Brain preserves 6 owner-approved offline games and plans pending Game07',()=>{
 const plan=nextGamePlan(m);
 assert.equal(plan.game,7);
 assert.deepEqual(m.state.currentOwnerApproval.approvedOfflineGames,[1,2,3,4,5,6]);
 assert.equal(m.state.currentOwnerApproval.nextPendingGame,7);
 assert.equal(m.state.latestEvidence.game02.status,'OFFLINE_WEB_CLOSED_OWNER_ACCEPTED');
 assert.equal(plan.scope,'offline-web-only');
 assert.equal(plan.writeToBranch,'brain/independent-lab');
 assert.equal(plan.checklist.length,m.lessons.lessons.length,'plan must include all verified lessons as the memory grows');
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
test('Brian validates lesson proposals without inventing authenticated evidence or changing memory',()=>{
 const invalid={...deep(m.lessons.lessons[0]),id:'BL-999',signature:'new-incident',verified:{sourceSha:'0'.repeat(40),ciRun:'bad',result:'UNKNOWN'}};
 assert.throws(()=>proposeLesson(m,invalid),/malformed lesson/);
 const valid={...invalid,verified:deep(m.lessons.lessons[0].verified)};
 const out=proposeLesson(m,valid);
 assert.equal(out.status,'REVIEW_REQUIRED');assert.equal(out.recorded,false);assert.equal(out.externalEvidenceVerified,false);
 assert.throws(()=>appendVerifiedLesson(m,valid),/unverified lesson/);
 assert.ok(m.lessons.lessons.every(lesson=>lesson.id!=='BL-999'));
});
test('Brain CLI exports callable entrypoint; tests never write memory',()=>{
 assert.equal(typeof main,'function');
});

test('Brain rejects null or non-object lesson records without crashing',()=>{
 for(const invalid of [null,42,[], 'invalid']){
  const corrupted=deep(m);
  corrupted.lessons.lessons[0]=invalid;
  assert.doesNotThrow(()=>validateMemory(corrupted),'validator must return errors for malformed lesson entries');
  assert.equal(validateMemory(corrupted).ok,false);
 }
});
