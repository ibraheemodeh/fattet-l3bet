'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {buildOverview}=require('../core/overview.cjs');
const board=require('../memory/task-board.json'),lessons=require('../memory/lessons.json'),attempts=require('../memory/attempts.json');
test('owner overview joins dependencies, historic lessons and attempts with zero-cost policy',()=>{
 const report=buildOverview({board,lessons,attempts});
 assert.equal(report.summary.total,10);
 assert.equal(report.summary.done,0);
 assert.equal(report.summary.zeroPaidApiBudgetUsd,0);
 assert.deepEqual(report.nextActions.map(x=>x.id),['GAME-006','GAME-002','BRIAN-008']);
 assert.ok(report.nextActions[0].priorLessons.direct.some(x=>x.lessonId==='BL-007'));
 assert.equal(report.quality.attempts,0);
 assert.equal(report.githubWrites,false);
 assert.equal(report.modelConnected,false);
});
test('invalid task evidence cannot generate credible reports',()=>{
 const broken=JSON.parse(JSON.stringify(board));broken.tasks[0].status='done';
 assert.throws(()=>buildOverview({board:broken,lessons,attempts}),/Invalid task board/);
});
