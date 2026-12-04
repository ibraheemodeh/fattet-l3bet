'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {validateJobs,readyJobs}=require('../core/agent-queue.cjs');
const config=require('../memory/agent-jobs.json');
const board=require('../memory/task-board.json');
const lessons=require('../memory/lessons.json');
const copy=x=>JSON.parse(JSON.stringify(x));
test('fixed no-spend Brain job queue validates and chooses one allowed task',()=>{
 assert.deepEqual(validateJobs(config,board,lessons),{ok:true,errors:[]});
 const tasks=readyJobs({config,board,lessons});
 assert.deepEqual(tasks.map(x=>x.taskId),['BRIAN-008']);
});
test('rejects paid API, game writes, privileged branch and self-modification',()=>{
 for(const mutation of [
  c=>c.paidApiBudgetUsd=1,c=>c.allowGameWrites=true,c=>c.autoMerge=true,
  c=>c.branch='main',c=>c.jobs[0].taskId='GAME-002',
  c=>c.jobs[0].targetPath='brain/core/agent-queue.cjs',
  c=>c.jobs[0].targetPath='../../main.js',
  c=>c.jobs[0].approve=true
 ]){
  const c=copy(config);mutation(c);
  assert.equal(validateJobs(c,board,lessons).ok,false);
 }
});
test('no job is executable if its task is blocked or a prerequisite unfinished',()=>{
 const b=copy(board);b.tasks.find(t=>t.id==='BRIAN-008').status='blocked';
 b.tasks.find(t=>t.id==='BRIAN-008').blocker='Local model unavailable to this machine';
 assert.deepEqual(readyJobs({config,board:b,lessons}),[]);
 const c=copy(config);c.jobs[0].taskId='BRIAN-009';
 assert.deepEqual(readyJobs({config:c,board,lessons}),[]);
});
