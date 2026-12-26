'use strict';
// This module creates a proposal identity, NOT an approval or permission check.
const {createHash}=require('node:crypto');
const FIELDS=Object.freeze([
 'purposeAndScope','completeModuleTree','userJourneysAndScreens','featureBehaviors',
 'dataModelAndLifecycle','servicesAndInterfaces','platformAndPermissions','securityPrivacyAbuse',
 'usabilityAccessibility','competitorsAndAlternatives','qualityAcceptance','deploymentAndRollback',
 'risksUnknownsAndDecisions','exclusionsAndLocks'
]);
const SCHEMA='brian-program-tree-v3';
const proper=v=>v&&typeof v==='object'&&!Array.isArray(v);
function normalizeTree(tree){
 if(!proper(tree)||Object.keys(tree).length!==FIELDS.length||
   !FIELDS.every(k=>Object.hasOwn(tree,k)&&typeof tree[k]==='string'&&tree[k].trim()&&Buffer.byteLength(tree[k],'utf8')<=480))
  throw Error('Incomplete program tree');
 return Object.fromEntries(FIELDS.map(k=>[k,tree[k]])); // canonical fixed ordering, exact original text
}
function candidatePacket(job){
 // Only exact final, successful, structurally valid team output. No fixture can be owner-ready.
 const required=require('./roles.json').stages.flat();
 if(job.mode!=='team'||!job.outputs||!required.every(r=>job.outputs[r]?.decision==='OK'&&typeof job.outputs[r]?.summary==='string'&&job.outputs[r].summary.trim()&&job.outputs[r].summary.length<=1800))return null;
 const tree=normalizeTree(job.outputs.brian.tree);
 const draft=normalizeTree(job.outputs.architect.tree);
 const reports=Object.fromEntries(required.map(r=>[r,{decision:job.outputs[r].decision,summary:job.outputs[r].summary}]));
 const content={schema:SCHEMA,jobId:job.id,source:job.source,task:job.task,round:job.round,scope:job.scope,model:job.model,identity:job.identity,workflowVersion:job.workflowVersion,correctionObjections:job.feedback??[],draft,tree,reports};
 const digest=createHash('sha256').update(JSON.stringify(content),'utf8').digest('hex');
 return {schema:SCHEMA,version:'sha256:'+digest,content};
}
function reviewPacket(job){
 const packet=candidatePacket(job);if(!packet)return null;
 const specialists=require('./roles.json').roles.map(r=>r.id);
 if(!specialists.every(r=>job.reviews?.[r]?.decision==='OK'&&job.reviews[r].reviewVersion===packet.version&&typeof job.reviews[r].summary==='string'&&job.reviews[r].summary.trim()))return null;
 return {...packet,reviews:Object.fromEntries(specialists.map(r=>[r,job.reviews[r]])),
  status:job.model==='fixture'?'FIXTURE_ONLY':'PENDING_EXPLICIT_OWNER_APPROVAL',
  ownerApproved:false,implementationAuthorized:false,releaseAuthorized:false};
}
module.exports={SCHEMA,FIELDS,normalizeTree,candidatePacket,reviewPacket};
