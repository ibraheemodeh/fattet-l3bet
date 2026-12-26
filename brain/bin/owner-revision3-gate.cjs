#!/usr/bin/env node
'use strict';
const {loadPin,validatePin}=require('../core/owner-reference-audit.cjs');
const {auditRevision3}=require('../core/owner-revision3-gate.cjs');
const ROOT='https://api.github.com/repos/ibraheemodeh/fattet-l3bet/contents/';
const REF='?ref=owner%2Fapproved-game-reference-20261208';
const historic=loadPin().expected.historicalRevision3;
const URLS=[ROOT.replace('contents/','git/blobs/')+historic.sourceBlobSha,ROOT+'docs/approval-locks/0003.json'+REF];
async function run({fetchImpl=globalThis.fetch,token=process.env.GITHUB_TOKEN||''}={}){
 if(validatePin(loadPin()).length)throw Error('Invalid historical reference pin');
 if(typeof fetchImpl!=='function'||typeof token!=='string')throw Error('Invalid source reader');
 const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
  'User-Agent':'brian-owner-revision-gate'};
 if(token)headers.Authorization='Bearer '+token;
 const result=[];
 for(const url of URLS){
  const res=await fetchImpl(url,{method:'GET',headers});
  if(!res?.ok)throw Error('Owner revision3 source fetch failed closed');
  const j=await res.json();
  if(j.encoding!=='base64'||typeof j.content!=='string')throw Error('Missing GitHub source data');
  result.push({sha:j.sha,text:Buffer.from(j.content.replace(/\s/g,''),'base64').toString('utf8')});
 }
 const pin=loadPin();
 pin.sourceBlobSha=historic.sourceBlobSha;
 pin.expected.latestApprovalLock=historic.lock;
 pin.expected.ownerSharedDecisionTexts=historic.ownerSharedDecisionTexts;
 return {...auditRevision3({pin,ownerText:result[0].text,ownerReportedSha:result[0].sha,
  lockText:result[1].text,lockReportedSha:result[1].sha}),historical:true};
}
async function main(){const r=await run();process.stdout.write(JSON.stringify(r,null,2)+'\n');
 if(!r.ok)process.exitCode=1;return r;}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={run,main,URLS};
