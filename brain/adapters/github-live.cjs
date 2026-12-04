'use strict';
// Brian's GitHub scout: read-only snapshot, no shell, no push, no mutation and no LLM.
const {evaluateRuns}=require('./github-evidence.cjs');
const API_ORIGIN='https://api.github.com';
const REPOSITORY='ibraheemodeh/fattet-l3bet';
const SHA=/^[a-f0-9]{40}$/;
const WATCHED=Object.freeze([
 Object.freeze({branch:'brain/independent-lab',workflows:Object.freeze(['Brian Independent Core CI'])}),
 Object.freeze({branch:'feature/rules-audit-50-20261126',workflows:Object.freeze(['Game 02 - Jawaker Syrian 41 Offline Rules and Browsers'])})
]);
function endpoint(path){
 // Every API target is a constant, same-origin GitHub REST path; no caller-supplied URL.
 return API_ORIGIN+'/repos/'+REPOSITORY+'/'+path;
}
async function getJson(fetchImpl,url,token){
 const parsed=new URL(url);
 if(parsed.origin!==API_ORIGIN||!parsed.pathname.startsWith('/repos/'+REPOSITORY+'/'))
  throw Error('Rejected GitHub API target');
 const headers={'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'brian-readonly-scout'};
 if(token)headers.Authorization='Bearer '+token;
 const response=await fetchImpl(url,{method:'GET',headers});
 if(!response||!response.ok)throw Error('GitHub GET failed: '+(response?.status||'unknown'));
 const data=await response.json();
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Malformed GitHub JSON response');
 return data;
}
async function auditGithub({fetchImpl=globalThis.fetch,token=''}={}){
 if(typeof fetchImpl!=='function')throw Error('A fetch implementation is required');
 if(typeof token!=='string')throw Error('Token must be a string');
 const branches=[];
 const recommendations=[];
 for(const target of WATCHED){
  const branch=target.branch;
  const head=await getJson(fetchImpl,endpoint('branches/'+encodeURIComponent(branch)),token);
  const sha=head?.commit?.sha;
  if(head.name!==branch||!SHA.test(sha||''))throw Error('GitHub returned invalid branch HEAD for '+branch);
  const result=await getJson(fetchImpl,endpoint('actions/runs?branch='+encodeURIComponent(branch)+'&per_page=100'),token);
  if(!Array.isArray(result.workflow_runs))throw Error('GitHub workflow run list invalid for '+branch);
  const assessed=evaluateRuns(result.workflow_runs,target.workflows,sha);
  branches.push({
   branch,headSha:sha,accepted:assessed.accepted,evidence:assessed.evidence,
   notice:assessed.notice
  });
  for(const gate of assessed.evidence){
   if(gate.state!=='PASS'){
    const action=gate.state==='PENDING'?'Verify pending run on the exact HEAD SHA':
     gate.state==='MISSING'?'Trigger or locate a workflow on the exact HEAD SHA':
     'Inspect the latest failed/cancelled workflow before changing any source';
    recommendations.push({branch,headSha:sha,workflow:gate.name,state:gate.state,action});
   }
  }
 }
 return {
  schemaVersion:1,readOnly:true,repository:REPOSITORY,checkedAt:new Date().toISOString(),
  accepted:branches.every(item=>item.accepted),branches,recommendations,
  limitations:'CI results are observational evidence only. This scout neither modifies code nor approves a game, trains an AI model, runs continuously or performs releases.'
 };
}
module.exports={auditGithub,WATCHED,API_ORIGIN};
