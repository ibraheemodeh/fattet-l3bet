'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {run,loadBoard}=require('../bin/tasks.cjs');
const root=path.join(__dirname,'..','memory');
const {board,lessons}=loadBoard(root);
test('repo task board validates with real verified-lesson index',()=>{
 const result=run(['check'],{board,lessons});
 assert.equal(result.ok,true);assert.equal(result.tasks,10);
 assert.equal(result.zeroPaidApiBudgetUsd,0);
});
test('reports honest statuses and separate game/Brain next steps',()=>{
 const report=run(['report'],{board,lessons});
 assert.equal(report.status,'REVIEW_ONLY');
 assert.equal(report.summary.done,0);
 assert.equal(report.summary.blocked,1);
 assert.equal(report.next.games[0].id,'GAME-006');
 assert.equal(report.next.brain[0].id,'BRIAN-008');
 assert.ok(report.next.games[0].qualityChecks.some(x=>x.lessonId==='BL-021'));
});
test('next subcommand selects only ready tasks in the requested area',()=>{
 assert.deepEqual(run(['next','brain'],{board,lessons}).tasks.map(t=>t.id),['BRIAN-008']);
 const games=run(['next','games'],{board,lessons}).tasks.map(t=>t.id);
 assert.deepEqual(games,['GAME-006','GAME-002','GAME-004']);
});
test('propose produces an owner-review-only copy and cannot write evidence or GitHub',()=>{
 const before=JSON.stringify(board);
 const report=run(['propose','GAME-002','in_progress'],{board,lessons});
 assert.equal(report.ok,true);
 assert.equal(report.proposalOnly,true);assert.equal(report.requiresOwnerReview,true);
 assert.equal(report.task.status,'in_progress');
 assert.equal(report.githubWrites,false);
 assert.equal(JSON.stringify(board),before);
});
test('proposing closure or paid execution fails closed',()=>{
 const result=run(['propose','BRIAN-008','done'],{board,lessons});
 assert.equal(result.ok,false);
 const denied=run(['propose','GAME-002','blocked','Need verified source evidence'],{board,lessons});
 assert.equal(denied.ok,true);
 assert.equal(denied.task.blocker,'Need verified source evidence');
 assert.throws(()=>run(['spend','10'],{board,lessons}),/Usage/);
 assert.throws(()=>run(['next','external'],{board,lessons}),/area/);
});
test('always rejects a modified paid budget and never hides validation errors',()=>{
 const copy=JSON.parse(JSON.stringify(board));
 copy.zeroPaidApiBudgetUsd=10;
 assert.throws(()=>run(['report'],{board:copy,lessons}),/Invalid task board/);
});
