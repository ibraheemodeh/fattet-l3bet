'use strict';
// A narrowly-scoped textual change contract. It grants NO GitHub write permission.
// Apply only inside a disposable workspace, and never to a real checkout.
const fs=require('node:fs');
const path=require('node:path');
const SHA=/^[0-9a-f]{40}$/;
// The only separately configured experiment target. New code is denied by default.
const ALLOWED=new Set(['brain/adapters/github-evidence.cjs']);
function validateCandidate(candidate,sourceSha){
 const errors=[];
 if(!candidate||typeof candidate!=='object'||Array.isArray(candidate))
  return {ok:false,errors:['candidate must be an object']};
 if(Object.keys(candidate).sort().join(',')!=='baseSha,branch,changes,repository,schemaVersion')errors.push('unexpected candidate fields');
 if(candidate.schemaVersion!==1)errors.push('invalid candidate schema');
 if(candidate.repository!=='ibraheemodeh/fattet-l3bet')errors.push('wrong repository');
 if(candidate.branch!=='brain/independent-lab')errors.push('unapproved branch');
 if(!SHA.test(sourceSha||'')||/^0{40}$/.test(sourceSha)||candidate.baseSha!==sourceSha)
  errors.push('candidate not pinned to exact source SHA');
 if(!Array.isArray(candidate.changes)||candidate.changes.length===0||candidate.changes.length!==1){
  errors.push('expected exactly one change');
  return {ok:false,errors};
 }
 const seen=new Set();
 for(const c of candidate.changes){
  if(!c||typeof c!=='object'||Array.isArray(c)){errors.push('invalid change record');continue;}
  if(Object.keys(c).sort().join(',')!=='after,before,path')errors.push('unexpected change fields');
  if(typeof c.path!=='string'||!ALLOWED.has(c.path))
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
