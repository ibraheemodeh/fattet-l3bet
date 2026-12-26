'use strict';
// Produce owner-reviewable next steps from pinned CI; no code execution or AI inference.
const {WATCHED,normalizeAudit}=require('./audit-snapshot.cjs');
const {validateDirectives,decideAction}=require('./owner-gate.cjs');
const SHA=/^[a-f0-9]{40}$/;
const STATES=new Set(['PASS','FAILED','CANCELLED','PENDING','MISSING','INVALID']);
function planFromAudit(report,directives){
 const policy=validateDirectives(directives);
 if(!policy.ok)throw Error('Invalid owner directives: '+policy.errors.join('; '));
 if(!report||report.repository!=='ibraheemodeh/fattet-l3bet'||report.readOnly!==true)
  throw Error('Expected read-only GitHub audit for the pinned repository');
 if(!Array.isArray(report.branches)||report.branches.length!==WATCHED.length)
  throw Error('Expected exactly the watched branches');
 const checked=normalizeAudit(report);
 const proposals=[];
 for(const target of WATCHED){
  const matches=checked.branches.filter(b=>b&&b.branch===target.branch);
  if(matches.length!==1)throw Error('Missing, unexpected or duplicate watched branch');
  const b=matches[0];
  if(!SHA.test(b.headSha||''))throw Error('Invalid branch HEAD SHA');
  if(!Array.isArray(b.evidence)||b.evidence.length!==target.workflows.length)
   throw Error('Unexpected workflow count');
  for(const workflow of target.workflows){
   const evidence=b.evidence.filter(e=>e&&e.name===workflow);
   if(evidence.length!==1)throw Error('Unexpected workflow evidence');
   const e=evidence[0];
   if(!STATES.has(e.state))throw Error('Unknown workflow evidence state');
   if(e.state==='MISSING'){
    if(e.headSha!==null)throw Error('MISSING evidence must have null SHA');
   }else if(e.headSha!==b.headSha)throw Error('Workflow evidence SHA mismatch');
   if(e.state==='PASS'&&e.conclusion!=='success')throw Error('Inconsistent passing workflow conclusion');
   if(e.state==='PASS')continue;
   const pending=e.state==='PENDING';
   const nextOperation=pending?'read':'analyze';
   const observe=decideAction(directives,{kind:nextOperation});
   const patch=decideAction(directives,{kind:'edit-code',approved:true});
   if(!observe.allowed||patch.allowed)throw Error('Proposal would bypass owner gate');
   proposals.push({
    id:target.branch.split('/')[0]+'-'+b.headSha.slice(0,12)+'-'+e.state.toLowerCase(),
    branch:target.branch,sourceSha:b.headSha,workflow,
    evidenceState:e.state,
    priority:pending?'P2':'P1',
    nextOperation,
    instruction:pending?'Check the same-SHA workflow again after it finishes':
     e.state==='MISSING'?'Locate the missing test workflow on exact branch HEAD':e.state==='INVALID'?'Investigate inconsistent workflow evidence before any proposal':
     'Inspect latest run logs, reproduce the failure and propose the smallest tested repair',
    autonomousActionAllowed:true,codeChangeAllowed:false,
    ownerApprovalRequiredForCodeChange:patch.requiresOwnerApproval
   });
  }
 }
 return {
  schemaVersion:1,mode:'proposal-only',
  status:proposals.length?'NEEDS_REVIEW':'NO_ACTION',
  executionEnabled:false,ownerRole:directives.ownerRole,
  repository:'ibraheemodeh/fattet-l3bet',
  proposals,
  notice:'Evidence does not approve games. No LLM, patching, PR creation, merge, deployment, or automatic owner approval is performed.'
 };
}
module.exports={planFromAudit};
