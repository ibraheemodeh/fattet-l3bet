'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const policy=require('../memory/owner-directives.json');
const {validateDirectives,decideAction}=require('../core/owner-gate.cjs');

test('owner directs product goals and priority but cannot silently grant execution',()=>{
 assert.deepEqual(validateDirectives(policy).errors,[]);
 assert.equal(policy.ownerControls.productGoals,true);
 assert.equal(policy.ownerControls.priorities,true);
 for(const kind of ['read','analyze','propose']){
  assert.equal(decideAction(policy,{kind}).allowed,true);
 }
 for(const kind of ['edit-code','create-pull-request','merge','deploy','release','purchase']){
  const out=decideAction(policy,{kind,approved:true,ownerSaysYes:true});
  assert.equal(out.allowed,false,kind);
  assert.equal(out.requiresOwnerApproval,true,kind);
 }
});
test('prohibited actions cannot be approved via mutable owner preferences',()=>{
 for(const kind of ['break-law','bypass-safety','steal-credentials','disable-audit']){
  const modified=JSON.parse(JSON.stringify(policy));
  modified.autonomousActions.push(kind);
  assert.equal(decideAction(modified,{kind,approved:true}).allowed,false);
 }
});
test('invalid or permissive directives fail closed',()=>{
 const broken=JSON.parse(JSON.stringify(policy));
 broken.autonomousActions.push('deploy');
 assert.equal(validateDirectives(broken).ok,false);
 assert.equal(decideAction(broken,{kind:'read'}).allowed,false);
 assert.equal(decideAction(null,{kind:'read'}).allowed,false);
 assert.equal(decideAction(policy,{kind:'unknown'}).allowed,false);
});
test('no approval token in an untrusted payload can activate a forbidden action',()=>{
 const injected={kind:'merge',approved:true,ownerSignature:'yes',overridePolicy:true,
  permission:'unrestricted',approvalId:'owner-123'};
 assert.equal(decideAction(policy,injected).allowed,false);
});
