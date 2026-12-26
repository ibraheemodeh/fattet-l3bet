'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {auditGithub, WATCHED, API_ORIGIN}=require('../adapters/github-live.cjs');
const SHA1='1'.repeat(40), SHA2='2'.repeat(40), OLD='3'.repeat(40);
function fakeFetch({shaByBranch={},runsByBranch={},code=200}={}){
 const calls=[];
 const fetchImpl=async (url,opts={})=>{
  calls.push({url,opts});
  assert.equal(opts.method,'GET','scout must never write to GitHub');
  assert.equal(new URL(url).origin,API_ORIGIN);
  const u=new URL(url);
  if(code!==200)return {ok:false,status:code};
  let data;
  if(u.pathname.includes('/branches/')){
   const branch=decodeURIComponent(u.pathname.split('/branches/')[1]);
   data={name:branch,commit:{sha:shaByBranch[branch]}};
  }else if(u.pathname.endsWith('/actions/runs')){
   const name=u.searchParams.get('branch');
   const runs=runsByBranch[name]||[];data={workflow_runs:runs,total_count:runs.length};
   assert.equal(u.searchParams.get('head_sha'),shaByBranch[name]);
  }else throw Error('Unexpected URL: '+url);
  return {ok:true,status:200,json:async()=>data};
 };
 return {fetchImpl,calls};
}
function run(id,branch,sha,status='completed',conclusion='success'){
 const name=WATCHED.find(w=>w.branch===branch).workflows[0];
 return {id,run_attempt:1,name,head_branch:branch,event:'push',head_sha:sha,status,conclusion};
}
test('reads only two fixed branches with GET, exact pinned SHA and no writes',async()=>{
 const [a,b]=WATCHED;
 const mock=fakeFetch({
  shaByBranch:{[a.branch]:SHA1,[b.branch]:SHA2},
  runsByBranch:{[a.branch]:[run(50,a.branch,SHA1)],[b.branch]:[run(60,b.branch,SHA2)]}
 });
 const out=await auditGithub({fetchImpl:mock.fetchImpl,token:'secret-test-token'});
 assert.equal(out.readOnly,true);
 assert.equal(out.branches.length,2);
 assert.ok(out.branches.every(b=>b.accepted===true));
 assert.equal(mock.calls.length,6);
 assert.ok(mock.calls.every(c=>c.opts.headers.Authorization==='Bearer secret-test-token'));
 assert.equal(JSON.stringify(out).includes('secret-test-token'),false,'token must never enter the report');
});
test('previous success is never accepted for a newer branch HEAD',async()=>{
 const [a,b]=WATCHED;
 const mock=fakeFetch({
  shaByBranch:{[a.branch]:SHA1,[b.branch]:SHA2},
  runsByBranch:{[a.branch]:[run(90,a.branch,OLD)],[b.branch]:[run(40,b.branch,SHA2)]}
 });
 const out=await auditGithub({fetchImpl:mock.fetchImpl});
 assert.equal(out.branches[0].accepted,false);
 assert.equal(out.branches[0].evidence[0].state,'MISSING');
 assert.equal(out.branches[1].accepted,true);
 assert.ok(out.recommendations.some(x=>x.branch===a.branch));
});
test('a new pending or failed run blocks a green badge on exact SHA',async()=>{
 const [a,b]=WATCHED;
 const mock=fakeFetch({
  shaByBranch:{[a.branch]:SHA1,[b.branch]:SHA2},
  runsByBranch:{[a.branch]:[run(12,a.branch,SHA1),run(13,a.branch,SHA1,'in_progress',null)],
   [b.branch]:[run(13,b.branch,SHA2,'completed','failure')]}
 });
 const out=await auditGithub({fetchImpl:mock.fetchImpl});
 assert.equal(out.branches[0].evidence[0].state,'PENDING');
 assert.equal(out.branches[1].evidence[0].state,'FAILED');
 assert.equal(out.accepted,false);
});
test('fails closed on API failure without printing credentials',async()=>{
 const mock=fakeFetch({code:403});
 await assert.rejects(auditGithub({fetchImpl:mock.fetchImpl,token:'do-not-print'}),/GitHub GET failed: 403/);
});
test('rejects corrupt API responses instead of treating missing data as success',async()=>{
 const bad=async()=>({ok:true,status:200,json:async()=>({name:'x',commit:{sha:'bad'}})});
 await assert.rejects(auditGithub({fetchImpl:bad}),/invalid branch HEAD/);
});
