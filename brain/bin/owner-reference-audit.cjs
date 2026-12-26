#!/usr/bin/env node
'use strict';
// Read-only live audit of the owner-controlled reference. No automated approvals.
const {loadPin,validatePin,auditOwnerReference}=require('../core/owner-reference-audit.cjs');
const URL='https://api.github.com/repos/ibraheemodeh/fattet-l3bet/contents/docs/OWNER_APPROVAL_50_GAMES.json?ref=owner%2Fapproved-game-reference-20261208';
async function run({fetchImpl=globalThis.fetch,token=process.env.GITHUB_TOKEN||''}={}){
 const pin=loadPin(),errors=validatePin(pin);
 if(errors.length)throw Error('Invalid pin: '+errors.join('; '));
 const {reader}=require('./owner-github-reader.cjs');
 const {auditCurrentOwnerLock}=require('../core/current-owner-lock.cjs');
 const read=reader(fetchImpl,token,'brian-owner-reference-audit');
 const source=await read.file(pin.sourceBranch,pin.sourcePath);
 const result=auditOwnerReference({pin,content:source.text,reportedSha:source.sha});
 if(!result.ok)return result;
 const x=pin.expected,f=x.finalTarneeb;
 const lock=await read.file(x.latestApprovalLock.branch,x.latestApprovalLock.path,x.latestApprovalLock.blobSha);
 const finalDocument=await read.file(f.document.branch,f.document.path,f.document.blobSha);
 const artifacts=[];
 for(const t of f.artifacts)artifacts.push(await read.file(t.branch,t.path,f.blobSha));
 const current=auditCurrentOwnerLock({pin,ownerText:source.text,lock,finalDocument,artifacts});
 if(!current.ok)return {...result,...current,status:'REVIEW_REQUIRED',approvedGames:[],nextGame:null,networkApproved:null};
 return {...result,...current};
}
async function main(argv=process.argv.slice(2)){
 if(argv.length>1||(argv.length===1&&argv[0]!=='--pin-only'))
  throw Error('Usage: node brain/bin/owner-reference-audit.cjs [--pin-only]');
 if(argv.includes('--pin-only')){
  const pin=loadPin(),errors=validatePin(pin);
  const report={status:errors.length?'REVIEW_REQUIRED':'PIN_VALID_SOURCE_NOT_CHECKED',
   errors,sourceBlobSha:pin.sourceBlobSha,readOnly:true,
   note:'Use without --pin-only to validate against live GitHub source.'};
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if(errors.length)process.exitCode=1;
  return report;
 }
 const report=await run();
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 if(!report.ok)process.exitCode=1;
 return report;
}
if(require.main===module)main().catch(e=>{console.error('Brian owner source audit blocked: '+e.message);process.exitCode=1;});
module.exports={run,main,URL};
