#!/usr/bin/env node
'use strict';
// Read-only live audit of the owner-controlled reference. No automated approvals.
const {loadPin,validatePin,auditOwnerReference}=require('../core/owner-reference-audit.cjs');
const URL='https://api.github.com/repos/ibraheemodeh/fattet-l3bet/contents/docs/OWNER_APPROVAL_50_GAMES.json?ref=owner%2Fapproved-game-reference-20261208';
async function run({fetchImpl=globalThis.fetch,token=process.env.GITHUB_TOKEN||''}={}){
 const pin=loadPin(),errors=validatePin(pin);
 if(errors.length)throw Error('Invalid pin: '+errors.join('; '));
 if(typeof fetchImpl!=='function'||typeof token!=='string')throw Error('Invalid read-only fetch configuration');
 const headers={Accept:'application/vnd.github+json',
  'X-GitHub-Api-Version':'2022-11-28','User-Agent':'brian-owner-reference-audit'};
 if(token)headers.Authorization='Bearer '+token;
 const response=await fetchImpl(URL,{method:'GET',headers});
 if(!response?.ok)throw Error('Owner source not accessible; stop and review');
 const source=await response.json();
 if(source?.encoding!=='base64'||typeof source.content!=='string')
  throw Error('Missing GitHub owner reference content');
 const content=Buffer.from(source.content.replace(/\s/g,''),'base64').toString('utf8');
 return auditOwnerReference({pin,content,reportedSha:source.sha});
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
