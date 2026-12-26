'use strict';
/* Offline game closure assessor. Pure decision gate; no GitHub writes or approvals. */
const {evaluateRuns,validSha}=require('../adapters/github-evidence.cjs');
const SHA=/^[a-f0-9]{40}$/;
const workflowNames=[
 'Game 02 - Jawaker Syrian 41 Offline Rules and Browsers',
 'Tested Rules-Audit Web Preview',
 'Test and build desktop'
];
function assessOffline(candidate,runs){
 const blocked=[];
 if(!candidate||!Number.isInteger(candidate.game)||candidate.game<1||candidate.game>50)blocked.push('game ID invalid');
 // This version contains only the Game02 acceptance workflow mapping; never reuse its CI to close Game03-50.
 if(candidate?.game!==2)blocked.push('unsupported game closure workflow mapping');
 if(!validSha(candidate?.sourceSha))blocked.push('source SHA absent');
 if(!Array.isArray(runs))blocked.push('live GitHub evidence not supplied');
 if(candidate?.ruleOraclePassed!==true)blocked.push('independent rule oracle missing');
 if(candidate?.sameShaHtmlPublished!==true)blocked.push('HTML published source SHA unverified');
 // Independent read-only GitHub verification must supply BOTH blobs from preview and Pages.
 const artifact=candidate?.publishedArtifacts;
 if(!artifact||artifact.sourceSha!==candidate?.sourceSha||
    !validSha(artifact.previewBlobSha)||!validSha(artifact.pagesBlobSha)||
    artifact.previewBlobSha!==artifact.pagesBlobSha){
  blocked.push('matching preview and Pages artifact SHA evidence missing');
 }
 if(candidate?.postAcceptanceCodeAudit!==true)blocked.push('post-acceptance code audit incomplete');
 if(candidate?.mobileBidGeometryPassed!==true||candidate?.testedViewportCount!==13)blocked.push('13-viewport touch-bid geometry evidence missing');
 if(candidate?.ownerUxApproved!==true||typeof candidate?.ownerUxEvidence!=='string'||candidate.ownerUxEvidence.trim().length<8)blocked.push('owner UX acceptance not evidenced');
 let checks=null;
 if(validSha(candidate?.sourceSha)&&Array.isArray(runs)){
  checks=evaluateRuns(runs,workflowNames,candidate.sourceSha);
  if(!checks.accepted)blocked.push('required exact-SHA CI incomplete');
 }
 return {game:candidate?.game||null,offlineClosed:false,recordedEvidenceConsistent:blocked.length===0,ownerApprovalAuthenticated:false,blocked,workflowEvidence:checks?.evidence||[],productionAccepted:false,notice:'All checks are consistency only; actual owner approval and closure come solely from the independently verified owner register.'};
}
module.exports={assessOffline,workflowNames};
