#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {loadMemory,validateMemory,nextGamePlan,proposeLesson}=require('../core/brain.cjs');
const {loadPin,validatePin}=require('../core/owner-reference-audit.cjs');
const {loadIncidents,validateIncidents}=require('../core/incident-register.cjs');
const memoryDir=path.resolve(__dirname,'../memory');
function main(args=process.argv.slice(2)){
 const m=loadMemory(memoryDir),cmd=args[0]||'status';
 const gate=validateMemory(m);
 if(!gate.ok)throw Error('BRAIN MEMORY FAILED:\n'+gate.errors.join('\n'));
 const ownerPin=loadPin(),pinErrors=validatePin(ownerPin);
 if(pinErrors.length)throw Error('BRAIN OWNER PIN FAILED: '+pinErrors.join('; '));
 const incidentGate=validateIncidents(loadIncidents(),m.lessons);
 if(!incidentGate.ok)throw Error('BRAIN INCIDENTS FAILED: '+incidentGate.errors.join('; '));
 if(cmd==='check'){console.log('PASS: '+gate.metrics.lessons+' recorded lessons (CI metadata not checked); owner pin next Game'+String(ownerPin.expected.nextUnapprovedGame).padStart(2,'0')+' (live source not checked). Run owner-reference-audit.cjs to verify GitHub.');return;}
 if(cmd==='status'){
  console.log(JSON.stringify({version:m.state.brainVersion,branch:m.state.brainBranch,ownerApprovedOfflineGames:ownerPin.expected.approvedOfflineGames,nextGame:ownerPin.expected.nextUnapprovedGame,game07Status:'PENDING_OWNER_APPROVAL',ownerReferenceBlobSha:ownerPin.sourceBlobSha,ownerReferenceVerifiedLive:false,legacySnapshot:{lastClosedGame:m.state.lastOfflineClosedGame,nextGame:m.state.nextOfflineGame},recordedLessons:gate.metrics.lessons,lessonEvidenceVerifiedLive:false,openIncidents:incidentGate.openCount,aiWorker:m.state.runtime.llmWorkerInstalled,githubWriter:m.state.runtime.githubWriteExecutorInstalled,alwaysOn:m.state.runtime.alwaysOnServerInstalled},null,2));return;
 }
 if(cmd==='next'){
  const historic=nextGamePlan(m);
  console.log(JSON.stringify({...historic,game:ownerPin.expected.nextUnapprovedGame,phase:'owner-uat-finalization',readFromBranch:m.state.gameDevelopmentBranch,ownerReferenceBranch:ownerPin.sourceBranch,ownerReferenceBlobSha:ownerPin.sourceBlobSha,ownerReferenceVerifiedLive:false,historicalMemoryNextGame:historic.game,notice:'Game07 is pending owner approval. Pin-only plan; verify live GitHub owner source before code changes. No auto-approval, game writes, main merge or release.'},null,2));return;
 }
 if(cmd==='learn'){
  if(args.length!==2||!args[1])throw Error('Usage: node brain/bin/brain.cjs learn /path/to/lesson-proposal.json');
  const source=path.resolve(args[1]),info=fs.statSync(source);
  if(!info.isFile()||info.size>65536)throw Error('Expected a bounded lesson proposal JSON file');
  const lesson=JSON.parse(fs.readFileSync(source,'utf8'));
  console.log(JSON.stringify(proposeLesson(m,lesson),null,2));return;
 }
 throw Error('Unknown command. Use status, check, next, or learn');
}
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={main};
