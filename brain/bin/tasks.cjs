#!/usr/bin/env node
'use strict';
// Read-only task manager. It never modifies GitHub, the registry or owner approvals.
const fs=require('node:fs'),path=require('node:path');
const {validateBoard,summarizeBoard,rankTasks,proposeTransition}=require('../core/task-board.cjs');
const MEMORY_DIR=path.join(__dirname,'..','memory');
const USAGE='Usage: tasks.cjs check | report | next [games|brain] | propose TASK_ID todo|in_progress|blocked|done [reason]';
function loadBoard(directory=MEMORY_DIR){
 return {
  board:JSON.parse(fs.readFileSync(path.join(directory,'task-board.json'),'utf8')),
  lessons:JSON.parse(fs.readFileSync(path.join(directory,'lessons.json'),'utf8'))
 };
}
function run(args,{board,lessons}=loadBoard()){
 if(!Array.isArray(args)||args.length===0)throw Error(USAGE);
 const check=validateBoard(board,lessons);
 if(!check.ok)throw Error('Invalid task board: '+check.errors.join('; '));
 const action=args[0];
 if(action==='check'&&args.length===1)
  return {ok:true,mode:'read-only',tasks:board.tasks.length,
   linkedLessons:board.tasks.reduce((sum,t)=>sum+t.lessonIds.length,0),
   zeroPaidApiBudgetUsd:board.zeroPaidApiBudgetUsd,errors:[]};
 if(action==='next'&&args.length<=2){
  if(args[1]&&args[1]!=='games'&&args[1]!=='brain')throw Error('Unknown task area');
  return {mode:'read-only',area:args[1]||'all',tasks:rankTasks(board,lessons,args[1])};
 }
 if(action==='report'&&args.length===1){
  return {schemaVersion:1,status:'REVIEW_ONLY',summary:summarizeBoard(board),
   next:{games:rankTasks(board,lessons,'games'),brain:rankTasks(board,lessons,'brain')},
   blocked:board.tasks.filter(t=>t.status==='blocked').map(t=>({
    id:t.id,area:t.area,reason:t.blocker})),
   warnings:[
    'Task registry statuses are not live GitHub facts.',
    'No game is automatically accepted without independent owner approval.',
    'No paid AI API calls, repository writes, merges or releases are performed.'
   ]};
 }
 if(action==='propose'&&args.length>=3&&args.length<=25){
  const [_,id,to,...rest]=args;
  if(!['todo','in_progress','blocked','done'].includes(to))throw Error(USAGE);
  const result=proposeTransition(board,id,to,{reason:rest.join(' ')||undefined,lessons});
  return {...result,githubWrites:false,paidCalls:0};
 }
 throw Error(USAGE);
}
function main(argv=process.argv.slice(2)){
 const report=run(argv);
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 if(report.ok===false)process.exitCode=1;
 return report;
}
if(require.main===module){
 try{main();}catch(e){console.error('Brian tasks rejected: '+e.message);process.exitCode=1;}
}
module.exports={loadBoard,run,main};
