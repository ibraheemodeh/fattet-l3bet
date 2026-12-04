'use strict';
// A narrowly-scoped textual change contract. It grants NO GitHub write permission.
// Apply only inside a disposable workspace, and never to a real checkout.
const fs=require('node:fs');
const path=require('node:path');
const SHA=/^[0-9a-f]{40}$/;
const FILE=/^brain\/(?:core|adapters|bin)\/[a-z][a-z0-9-]*\.cjs$/;
const DENIED=new Set([
 'brain/core/owner-gate.cjs',
 'brain/core/experiment-gate.cjs',
 'brain/core/sandbox-evaluate.cjs',
 'brain/bin/sandbox-evaluate.cjs',
 'brain/bin/brain.cjs',
 'brain/bin/proposals.cjs',
 'brain/bin/scout.cjs',
 'brain/core/model-candidate.cjs',
 'brain/core/repair-pipeline.cjs',
 'brain/bin/repair-lab.cjs',
 'brain/core/local-brain.cjs',
 'brain/adapters/ollama-local.cjs',
 'brain/bin/local-brain.cjs',
 'brain/core/decision-cycle.cjs',
 'brain/adapters/docker-candidate.cjs',
 'brain/bin/brain-cycle.cjs',
 'brain/core/task-board.cjs',
 'brain/bin/tasks.cjs',
 'brain/core/lesson-search.cjs',
 'brain/core/quality-scorecard.cjs',
 'brain/core/overview.cjs',
 'brain/bin/operations.cjs',
 'brain/bin/serve-dashboard.cjs',
 'brain/bin/free-ai-check.cjs',
 'brain/core/monitor-loop.cjs',
 'brain/bin/watch.cjs',
 'brain/bin/dashboard-api.cjs',
 'brain/core/agent-queue.cjs',
 'brain/core/agent-history.cjs',
 'brain/core/agent-runner.cjs',
 'brain/bin/agent.cjs'
]);
function validateCandidate(candidate,sourceSha){
 const errors=[];
 if(!candidate||typeof candidate!=='object'||Array.isArray(candidate))
  return {ok:false,errors:['candidate must be an object']};
 if(candidate.schemaVersion!==1)errors.push('invalid candidate schema');
 if(candidate.repository!=='ibraheemodeh/fattet-l3bet')errors.push('wrong repository');
 if(candidate.branch!=='brain/independent-lab')errors.push('unapproved branch');
 if(!SHA.test(sourceSha||'')||candidate.baseSha!==sourceSha)
  errors.push('candidate not pinned to exact source SHA');
 if(!Array.isArray(candidate.changes)||candidate.changes.length===0||candidate.changes.length>8){
  errors.push('expected 1..8 changes');
  return {ok:false,errors};
 }
 const seen=new Set();
 for(const c of candidate.changes){
  if(!c||typeof c!=='object'||Array.isArray(c)){errors.push('invalid change record');continue;}
  if(typeof c.path!=='string'||!FILE.test(c.path)||DENIED.has(c.path))
   errors.push('path not allowed');
  if(seen.has(c.path))errors.push('duplicate target path');
  seen.add(c.path);
  if(typeof c.before!=='string'||c.before.length<8||c.before.length>2000)
   errors.push('invalid before text');
  if(typeof c.after!=='string'||c.after.length===0||c.after.length>10000||c.after===c.before)
   errors.push('invalid replacement text');
 }
 return {ok:errors.length===0,errors};
}
function applyCandidate(candidate,root,sourceSha){
 const gate=validateCandidate(candidate,sourceSha);
 if(!gate.ok)throw Error('Candidate rejected: '+gate.errors.join('; '));
 const realRoot=fs.realpathSync(root);
 const prepared=[];
 for(const change of candidate.changes){
  const target=path.join(root,change.path);
  const entry=fs.lstatSync(target);
  if(entry.isSymbolicLink()||!entry.isFile())throw Error('Target must be a regular file, not a symlink');
  const resolved=fs.realpathSync(target);
  if(!resolved.startsWith(realRoot+path.sep))throw Error('Target symlink or path escapes workspace');
  const oldText=fs.readFileSync(target,'utf8');
  if(oldText.length>1024*1024)throw Error('Target exceeds file size limit');
  const occurrences=oldText.split(change.before).length-1;
  if(occurrences!==1)throw Error('expected exactly once: before text not uniquely present');
  prepared.push({target,path:change.path,text:oldText.replace(change.before,change.after)});
 }
 // Prepare all changes first; no mutation occurs if an input or target was rejected.
 for(const item of prepared)fs.writeFileSync(item.target,item.text,{flag:'w'});
 return {changedPaths:prepared.map(x=>x.path),codeAppliedToDisposableWorkspaceOnly:true};
}
module.exports={validateCandidate,applyCandidate};
