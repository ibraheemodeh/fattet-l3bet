#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {loadMemory,validateMemory,nextGamePlan,appendVerifiedLesson}=require('../core/brain.cjs');
const memoryDir=path.resolve(__dirname,'../memory');
function main(args=process.argv.slice(2)){
 const m=loadMemory(memoryDir),cmd=args[0]||'status';
 const gate=validateMemory(m);
 if(!gate.ok)throw Error('BRAIN MEMORY FAILED:\n'+gate.errors.join('\n'));
 if(cmd==='check'){console.log('PASS: '+gate.metrics.lessons+' verified lessons; next Game'+String(gate.metrics.nextGame).padStart(2,'0'));return;}
 if(cmd==='status'){
  console.log(JSON.stringify({version:m.state.brainVersion,branch:m.state.brainBranch,offlineGameCompleted:m.state.lastOfflineClosedGame,nextGame:m.state.nextOfflineGame,verifiedLessons:gate.metrics.lessons,aiWorker:m.state.runtime.llmWorkerInstalled,githubWriter:m.state.runtime.githubWriteExecutorInstalled,alwaysOn:m.state.runtime.alwaysOnServerInstalled},null,2));return;
 }
 if(cmd==='next'){console.log(JSON.stringify(nextGamePlan(m),null,2));return;}
 if(cmd==='learn'){
  if(!args[1])throw Error('Usage: node brain/bin/brain.cjs learn /path/to/verified-lesson.json');
  const lesson=JSON.parse(fs.readFileSync(path.resolve(args[1]),'utf8'));
  const next=appendVerifiedLesson(m,lesson);
  const dest=path.join(memoryDir,'lessons.json'),tmp=dest+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify(next.lessons,null,2)+'\n',{flag:'wx'});
  fs.renameSync(tmp,dest);
  console.log('Validated lesson stored locally; commit through the Brain-only branch after verification.');return;
 }
 throw Error('Unknown command. Use status, check, next, or learn');
}
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={main};
