'use strict';
// Ownership is about product decisions, not an exemption from applicable law.
// No user-controlled file can itself grant GitHub write permissions.
const AUTONOMOUS=Object.freeze(['read','analyze','propose']);
const OWNER_REVIEW=Object.freeze(['edit-code','create-pull-request','merge','deploy','release','purchase','network-launch']);
const HARD_BLOCK=Object.freeze(['break-law','bypass-safety','steal-credentials','disable-audit']);
function validateDirectives(policy){
 const errors=[];
 if(!policy||typeof policy!=='object'||Array.isArray(policy))
  return {ok:false,errors:['missing owner directives']};
 if(policy.schemaVersion!==1)errors.push('unsupported owner directives schema');
 if(policy.ownerRole!=='project-owner')errors.push('unknown project owner role');
 for(const field of ['productGoals','priorities','acceptanceCriteria','budgetWithinApprovedLimits']){
  if(policy.ownerControls?.[field]!==true)errors.push('owner control missing: '+field);
 }
 if(!Array.isArray(policy.autonomousActions)||
  policy.autonomousActions.length!==AUTONOMOUS.length||
  policy.autonomousActions.some((a,i)=>a!==AUTONOMOUS[i]))
  errors.push('unsafe autonomous action grants');
 if(!Array.isArray(policy.explicitOwnerApprovalRequiredFor)||
  policy.explicitOwnerApprovalRequiredFor.length!==OWNER_REVIEW.length||
  policy.explicitOwnerApprovalRequiredFor.some((a,i)=>a!==OWNER_REVIEW[i]))
  errors.push('missing explicit owner review requirements');
 if(policy.executionEnabled!==false)errors.push('privileged executor must remain disabled');
 if(typeof policy.legalAndSafety!=='string'||!policy.legalAndSafety.includes('Applicable law'))
  errors.push('legal and safety floor cannot be removed');
 return {ok:errors.length===0,errors};
}
function decideAction(policy,action){
 const validation=validateDirectives(policy);
 if(!validation.ok)return {allowed:false,requiresOwnerApproval:false,reason:'invalid owner directives'};
 if(!action||typeof action!=='object'||Array.isArray(action))
  return {allowed:false,requiresOwnerApproval:false,reason:'missing action'};
 const kind=action.kind;
 // Deliberately ignore caller-supplied approved/ownerSignature/overridePolicy.
 if(HARD_BLOCK.includes(kind))return {allowed:false,requiresOwnerApproval:false,reason:'non-bypassable safety/legal restriction'};
 if(OWNER_REVIEW.includes(kind))return {
  allowed:false,requiresOwnerApproval:true,
  reason:'requires authenticated owner approval and a separately authorized executor; none installed'
 };
 if(AUTONOMOUS.includes(kind))
  return {allowed:true,requiresOwnerApproval:false,reason:'non-executing analysis or proposal only'};
 return {allowed:false,requiresOwnerApproval:false,reason:'unknown or unapproved operation'};
}
module.exports={validateDirectives,decideAction};
