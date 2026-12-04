#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {buildOverview}=require('../core/overview.cjs');
const {searchLessons,adviceForTask}=require('../core/lesson-search.cjs');
const {scorecard}=require('../core/quality-scorecard.cjs');
const {auditGithub}=require('../adapters/github-live.cjs');
const MEMORY=path.join(__dirname,'..','memory');
function readMemory(folder=MEMORY){
 const file=name=>JSON.parse(fs.readFileSync(path.join(folder,name),'utf8'));
 return {board:file('task-board.json'),lessons:file('lessons.json'),attempts:file('attempts.json')};
}
async function execute(args,opts={}){
 const a=Array.isArray(args)?args:[];
 const memory=opts.memory||readMemory();
 if(a.length===1&&a[0]==='overview')return buildOverview(memory);
 if(a.length===1&&a[0]==='quality')return scorecard(memory.attempts);
 if(a.length===2&&a[0]==='search')
  return {query:a[1],matches:searchLessons(memory.lessons,a[1]),
   warning:'Text retrieval only, not a verified solution or trained AI.'};
 if(a.length===2&&a[0]==='lessons'){
  const t=memory.board.tasks.find(t=>t.id===a[1]);
  if(!t)throw Error('Unknown task ID');
  return adviceForTask(t,memory.lessons);
 }
 if(a.length===1&&a[0]==='monitor'){
  const audit=opts.audit||auditGithub;
  const result=await audit({token:opts.token||''});
  if(result?.readOnly!==true||result?.repository!=='ibraheemodeh/fattet-l3bet')
   throw Error('Invalid read-only GitHub monitoring result');
  return {mode:'one-shot-GitHub-readonly-monitor',report:result,
   notice:'Runs on command or in existing push CI; not an always-on worker or an owner notification.'};
 }
 throw Error('Usage: operations.cjs overview | quality | search "query" | lessons TASK_ID | monitor');
}
async function main(args=process.argv.slice(2),env=process.env){
 const result=await execute(args,{token:env.GITHUB_TOKEN||''});
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 return result;
}
if(require.main===module)main().catch(e=>{
 console.error('Brian operations failed: '+e.message);process.exitCode=1;
});
module.exports={readMemory,execute,main};
