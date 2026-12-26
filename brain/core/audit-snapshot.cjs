'use strict';
const {validSha,positive}=require('../adapters/github-evidence.cjs');
const REPOSITORY='ibraheemodeh/fattet-l3bet';
const WATCHED=Object.freeze([
 Object.freeze({branch:'brain/independent-lab',workflows:Object.freeze(['Brian Independent Core CI'])}),
 Object.freeze({branch:'feature/rules-audit-50-20261126',workflows:Object.freeze(['Game 02 - Jawaker Syrian 41 Offline Rules and Browsers'])})
]);
const states=new Set(['PASS','FAILED','CANCELLED','PENDING','MISSING','INVALID']);
function normalizeAudit(report){
 if(report?.repository!==REPOSITORY||report.readOnly!==true||!Array.isArray(report.branches)||report.branches.length!==WATCHED.length)
  throw Error('Expected exactly two watched branches and read-only GitHub audit');
 const recommendations=[];
 const branches=WATCHED.map(target=>{
  const matches=report.branches.filter(b=>b?.branch===target.branch);
  if(matches.length!==1)throw Error('Missing or duplicate watched branch');
  const b=matches[0];
  if(!validSha(b.headSha)||!Array.isArray(b.evidence)||b.evidence.length!==target.workflows.length)
   throw Error('Invalid branch HEAD or workflow count');
  const evidence=target.workflows.map(name=>{
   const found=b.evidence.filter(e=>e?.name===name);
   if(found.length!==1)throw Error('Unexpected workflow evidence');
   const e=found[0],state=e.state;
   if(!states.has(state))throw Error('Unknown workflow evidence state');
   if(state==='MISSING'){
    if(e.headSha!==null||e.runId!=null||e.conclusion!=null)throw Error('MISSING workflow must have null evidence');
   }else{
    if(e.headSha!==b.headSha)throw Error('Workflow evidence SHA mismatch');
    if(state!=='INVALID'&&!positive(e.runId))throw Error('Workflow run ID missing or invalid');
    if(state==='INVALID'&&(e.runId!=null||e.conclusion!=null))throw Error('INVALID workflow cannot claim verified run evidence');
   }
   if((state==='PASS'&&e.conclusion!=='success')||(state==='CANCELLED'&&e.conclusion!=='cancelled')||
    (state==='FAILED'&&!['failure','skipped','neutral','timed_out','action_required','stale','startup_failure'].includes(e.conclusion))||
    (state==='PENDING'&&e.conclusion!=null))throw Error('Inconsistent workflow conclusion');
   if(state!=='PASS')recommendations.push({branch:target.branch,headSha:b.headSha,workflow:name,state,
    action:state==='PENDING'?'Verify pending run on the exact HEAD SHA':state==='MISSING'?'Locate exact-HEAD workflow':state==='INVALID'?'Investigate malformed or conflicting workflow metadata':'Inspect latest failed or cancelled workflow'});
   return {name,state,runId:e.runId??null,headSha:e.headSha,conclusion:e.conclusion??null};
  });
  return {branch:target.branch,headSha:b.headSha,accepted:evidence.every(e=>e.state==='PASS'),evidence};
 });
 return {accepted:branches.every(b=>b.accepted),branches,recommendations};
}
module.exports={normalizeAudit,WATCHED,REPOSITORY};
