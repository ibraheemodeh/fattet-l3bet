#!/usr/bin/env node
'use strict';
const {loadPin}=require('../core/owner-reference-audit.cjs');
const {auditGameEvidence}=require('../core/game-evidence-audit.cjs');
const API='https://api.github.com/repos/ibraheemodeh/fattet-l3bet';
function urls(pin){
 const c=pin.expected.reviewCandidate;
 if(c?.branch!=='gh-pages'||c?.path!=='preview/owner-score-left-trick-right-20261209.html'||
  c?.metadataPath!=='preview/owner-score-left-trick-right-20261209.meta.json')
  throw Error('Rejected untrusted UAT source location');
 if(c.status!=='HISTORICAL_UAT_NOT_OWNER_APPROVED'||!/^[a-f0-9]{40}$/.test(c.blobSha)||!/^[a-f0-9]{40}$/.test(c.metadataBlobSha))
  throw Error('Untrusted historical UAT blob');
 return [API+'/git/blobs/'+c.blobSha,
  API+'/git/blobs/'+c.metadataBlobSha,
  API+'/actions/runs?head_sha='+c.sourceSha+'&per_page=100'];
}
async function run({fetchImpl=globalThis.fetch,token=process.env.GITHUB_TOKEN||''}={}){
 if(typeof fetchImpl!=='function'||typeof token!=='string')throw Error('Invalid GitHub read credentials');
 const pin=loadPin(),targets=urls(pin);
 const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
  'User-Agent':'brian-real-game-ci-evidence'};
 if(token)headers.Authorization='Bearer '+token;
 const results=[];
 for(const url of targets){
  const response=await fetchImpl(url,{method:'GET',headers});
  if(!response?.ok)throw Error('GitHub UAT source or CI evidence missing');
  results.push(await response.json());
 }
 const decoded=entry=>{
  if(entry?.encoding!=='base64'||typeof entry.content!=='string')
   throw Error('Missing GitHub UTF-8 UAT content');
  return Buffer.from(entry.content.replace(/\s/g,''),'base64').toString('utf8');
 };
 return auditGameEvidence({pin,previewHtml:decoded(results[0]),previewReportedSha:results[0].sha,
  metadataText:decoded(results[1]),metadataReportedSha:results[1].sha,
  workflowRuns:results[2]?.workflow_runs});
}
async function main(){
 const result=await run();
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 if(!result.ok)process.exitCode=1;
 return result;
}
if(require.main===module)main().catch(e=>{console.error('Brian evidence gate blocked: '+e.message);process.exitCode=1;});
module.exports={run,main,urls};
