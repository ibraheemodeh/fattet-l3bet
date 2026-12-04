'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validateBoard,summarizeBoard,rankTasks,proposeTransition}=require('../core/task-board.cjs');
const SHA='a'.repeat(40);
function board(){
 return {schemaVersion:1,repository:'ibraheemodeh/fattet-l3bet',branch:'brain/independent-lab',
  zeroPaidApiBudgetUsd:0,tasks:[
   {id:'GAME-002',area:'games',title:'Audit game two rules and evidence',priority:'P1',status:'todo',dependsOn:[],lessonIds:['BL-009'],blocker:null,evidence:null},
   {id:'GAME-003',area:'games',title:'Test game two matches end to end',priority:'P1',status:'todo',dependsOn:['GAME-002'],lessonIds:[],blocker:null,evidence:null},
   {id:'BRIAN-008',area:'brain',title:'Build the task management core',priority:'P1',status:'in_progress',dependsOn:[],lessonIds:[],blocker:null,evidence:null},
   {id:'BRIAN-009',area:'brain',title:'Report review decisions to owner',priority:'P2',status:'blocked',dependsOn:['BRIAN-008'],lessonIds:[],blocker:'Await task board acceptance and review',evidence:null}
  ]};
}
const lessons={schemaVersion:1,lessons:[{id:'BL-009',reuseCheck:'Were the new game tests actually run in CI?',testPath:'test/game02-syrian41-collected-trick-save-regression.test.cjs'}]};
test('validates task registry and groups honest statuses',()=>{
 const value=board();assert.deepEqual(validateBoard(value,lessons),{ok:true,errors:[]});
 const report=summarizeBoard(value);
 assert.equal(report.total,4);assert.equal(report.done,0);
 assert.equal(report.blocked,1);assert.equal(report.inProgress,1);
 assert.equal(report.zeroPaidApiBudgetUsd,0);
});
test('next tasks cannot skip unfinished dependencies',()=>{
 const tasks=rankTasks(board(),lessons,'games');
 assert.deepEqual(tasks.map(t=>t.id),['GAME-002']);
 assert.deepEqual(tasks[0].qualityChecks.map(x=>x.lessonId),['BL-009']);
 assert.deepEqual(rankTasks(board(),lessons,'brain').map(x=>x.id),['BRIAN-008']);
});
test('rejects cycles, unknown dependencies, duplicate IDs and unknown lesson IDs',()=>{
 for(const mutate of [
  b=>b.tasks[0].dependsOn=['GAME-003'],
  b=>b.tasks[0].dependsOn=['MISSING-999'],
  b=>b.tasks[1].id='GAME-002',
  b=>b.tasks[0].lessonIds=['BL-777'],
  b=>b.tasks[0].dependsOn=['GAME-002']
 ]){
  const b=board();mutate(b);
  assert.equal(validateBoard(b,lessons).ok,false);
 }
});
test('rejects false completion, invalid costs, missing blockers and bad statuses',()=>{
 for(const mutate of [
  b=>b.tasks[0].status='done',
  b=>b.tasks[0].evidence={sha:SHA},
  b=>b.tasks[3].blocker=null,
  b=>b.zeroPaidApiBudgetUsd=1,
  b=>b.tasks[2].status='approved',
  b=>b.tasks[0].priority='urgent'
 ]){
  const b=board();mutate(b);
  assert.equal(validateBoard(b,lessons).ok,false);
 }
});
test('completion proposals require a full pinned CI trace and owner review',()=>{
 const b=board(),bad=proposeTransition(b,'BRIAN-008','done',{lessons});
 assert.equal(bad.ok,false);
 const evidence={sha:SHA,branch:'brain/independent-lab',
  ciRun:'https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/12345',result:'SUCCESS'};
 const proposal=proposeTransition(b,'BRIAN-008','done',{lessons,evidence});
 assert.equal(proposal.ok,true);
 assert.equal(proposal.requiresOwnerReview,true);
 assert.equal(proposal.proposalOnly,true);
 assert.equal(proposal.task.status,'done');
 assert.equal(b.tasks[2].status,'in_progress');
 assert.equal(proposal.evidenceExternallyVerified,false);
});
test('cannot mark game tasks complete from editable board evidence',()=>{
 const b=board();
 const evidence={sha:SHA,branch:'feature/rules-audit-50-20261126',
  ciRun:'https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/12345',result:'SUCCESS'};
 const result=proposeTransition(b,'GAME-002','done',{lessons,evidence});
 assert.equal(result.ok,false);
 assert.match(result.reason,/owner acceptance/i);
});
test('block/unblock require a meaningful reason and remain proposals only',()=>{
 const b=board();
 assert.equal(proposeTransition(b,'GAME-002','blocked',{lessons}).ok,false);
 const proposed=proposeTransition(b,'GAME-002','blocked',{lessons,reason:'Need verified Jawaker scoring evidence'});
 assert.equal(proposed.ok,true);
 assert.equal(proposed.task.status,'blocked');
 assert.equal(b.tasks[0].status,'todo');
 assert.equal(proposeTransition(b,'BRIAN-009','todo',{lessons}).ok,true);
});
test('unknown IDs, invalid transitions and extra fields cannot be silently accepted',()=>{
 const b=board();
 assert.equal(proposeTransition(b,'BOGUS-999','done',{lessons}).ok,false);
 assert.equal(proposeTransition(b,'GAME-002','in_progress',{lessons}).ok,true);
 assert.equal(proposeTransition(b,'GAME-002','done',{lessons}).ok,false);
 b.tasks[0].shell='rm -rf';
 assert.equal(validateBoard(b,lessons).ok,false);
});
