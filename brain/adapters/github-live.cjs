'use strict';
// Brian's GitHub scout: read-only snapshot, no shell, no push, no mutation and no LLM.
const {evaluateRuns,validSha}=require('./github-evidence.cjs');
const {normalizeAudit,WATCHED,REPOSITORY}=require('../core/audit-snapshot.cjs');
const API_ORIGIN='https://api.github.com';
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
 const response=await fetchImpl(url,{method:'GET',headers,redirect:'error',credentials:'omit',signal:AbortSignal.timeout(15000)});
 if(!response||!response.ok)throw Error('GitHub GET failed: '+(response?.status||'unknown'));
 const data=await response.json();
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Malformed GitHub JSON response');
 return data;
}
async function auditGithub({fetchImpl=globalThis.fetch,token=''}={}){
 if(typeof fetchImpl!=='function')throw Error('A fetch implementation is required');
 if(typeof token!=='string')throw Error('Token must be a string');
 const branches=[];
 for(const target of WATCHED){
  const branch=target.branch,branchUrl=endpoint('branches/'+encodeURIComponent(branch));
  const head=await getJson(fetchImpl,branchUrl,token),sha=head?.commit?.sha;
  if(head.name!==branch||!validSha(sha))throw Error('GitHub returned invalid branch HEAD for '+branch);
  const runs=[];let total=null,page=1;
  do{
   const url=endpoint('actions/runs?branch='+encodeURIComponent(branch)+'&head_sha='+sha+'&per_page=100&page='+page);
   const result=await getJson(fetchImpl,url,token);
   if(!Array.isArray(result.workflow_runs)||result.workflow_runs.length>100||
    !Number.isSafeInteger(result.total_count)||result.total_count<0||result.total_count>1000||
    (total!==null&&total!==result.total_count))throw Error('GitHub workflow run list invalid or changed for '+branch);
   total=result.total_count;runs.push(...result.workflow_runs);
   if(runs.length<Math.min(page*100,total))throw Error('Incomplete GitHub workflow page');
   page++;
  }while(runs.length<total&&page<=10);
  if(runs.length!==total)throw Error('Incomplete GitHub workflow evidence');
  const current=await getJson(fetchImpl,branchUrl,token);
  if(current.name!==branch||current.commit?.sha!==sha)throw Error('GitHub branch HEAD changed during audit');
  const assessed=evaluateRuns(runs,target.workflows,sha,{branch});
  branches.push({branch,headSha:sha,evidence:assessed.evidence});
 }
 const checked=normalizeAudit({repository:REPOSITORY,readOnly:true,branches});
 return {schemaVersion:1,readOnly:true,repository:REPOSITORY,checkedAt:new Date().toISOString(),...checked,
  limitations:'CI results are observational evidence only. No code, game approval, model training, continuous operation or release.'};
}
module.exports={auditGithub,WATCHED,API_ORIGIN};
