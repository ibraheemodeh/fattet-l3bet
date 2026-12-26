'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validateRun,assess}=require('../team/verify-run.cjs');
const {metrics}=require('../team/metrics.cjs');
const {apiResponse}=require('../bin/dashboard-api.cjs');
const sample=require('../team/runs/assessment-v2.json');
const pin='5f12b02bdbe201bc4830d4db95158debe91582f5';
const fixture=()=>structuredClone(sample);
const index=new Map(sample.reports.map(r=>[r.evidence[0].path,r.evidence[0].blobSha]));
test('source match cannot clear owner blocker',()=>{
 const a=assess(sample,pin,index);
 assert.equal(a.sourceFilesMatched,true);assert.equal(a.executionVerified,false);assert.equal(a.status,'BLOCKED');
});
test('matching invented parent and specialist pins rejected',()=>{
 const r=fixture();r.sourceSha='f'.repeat(40);r.reports.forEach(s=>s.sourceSha=r.sourceSha);
 assert.equal(validateRun(r,pin).ok,false);assert.equal(validateRun(sample).ok,false);
});
test('unknown fields and undeclared identities rejected',()=>{
 for(const key of ['taskItems','unsafeExtra','approved']){
  const r=fixture();r[key]=true;assert.equal(validateRun(r,pin).ok,false);
 }
 const r=fixture();r.reports.forEach(s=>s.agentId='same');assert.equal(validateRun(r,pin).ok,false);
});
test('explicit denials required',()=>{
 for(const key of ['githubWrites','prCreated','networkLaunch','externalAiExecution']){
  const r=fixture();r[key]=true;assert.equal(validateRun(r,pin).ok,false);
  delete r[key];assert.equal(validateRun(r,pin).ok,false);
 }
});
test('missing index and altered blob cannot be matched',()=>{
 const r=fixture();assert.equal(assess(r,pin).sourceFilesMatched,false);
 r.reports[0].evidence[0].blobSha='f'.repeat(40);
 assert.equal(assess(r,pin,index).sourceFilesMatched,false);
});
test('reject invalid evidence',()=>{
 for(const e of ['invented proof',null,{path:'brain/../file.js',blobSha:pin}]){
  const r=fixture();r.reports[0].evidence=[e];assert.equal(validateRun(r,pin).ok,false);
 }
});
const row=(role,startMs,endMs,totalTokens=null)=>({role,startMs,endMs,totalTokens});
test('adjacent intervals do not double-count peak',()=>{
 const m=metrics([row('designer',0,12,10),row('developer',2,10,5),row('qa',10,20,4)]);
 assert.deepEqual([m.peak,m.elapsedMs,m.workerMs,m.totalTokens],[2,20,30,19]);
});
test('absent usage stays unknown, invalid intervals fail',()=>{
 assert.equal(metrics([row('qa',0,1)]).totalTokens,null);
 assert.throws(()=>metrics([row('qa',1,1)]));assert.throws(()=>metrics([row('qa',1,2),row('qa',2,3)]));
});
test('telemetry must match all roles and reported peak',()=>{
 const r=fixture();r.telemetry=r.reports.map((s,i)=>row(s.role,i,i+1));
 assert.equal(validateRun(r,pin).ok,false);r.peakConcurrentSpecialists=1;assert.equal(validateRun(r,pin).ok,true);
 r.telemetry.pop();assert.equal(validateRun(r,pin).ok,false);
});
test('GET-only local archive separates configured from reported roles',async()=>{
 for(const [method,host,code] of [['POST','localhost:8765',405],['GET','wrong',403],['GET','localhost:8765',200]]){
  let body;await apiResponse({method,headers:{host},url:'/api/team'},{setHeader(){},writeHead(c){assert.equal(c,code)},end(s){body=JSON.parse(s)}});
  if(code===200){assert.equal(body.pilot.configured,7);assert.equal(body.pilot.currentConfigured,8);assert.equal(body.pilot.participants.length,3);
   assert.equal(body.assessment.participants.length,6);assert.equal(body.assessment.reportedPeak,null);
   assert.equal(body.assessment.status,'BLOCKED');}
 }
});
test('dashboard switches between archives without inventing live metrics',async()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../dashboard/index.html'),'utf8');
 const {summary}=require('../team/summary.cjs');
 const data={pilot:summary('pilot'),assessment:summary('assessment')};
 const elements={};
 const node=(tag,text)=>({textContent:text,style:{},children:[],append(...items){this.children.push(...items)},
  replaceChildren(...items){this.children=items},setAttribute(){},addEventListener(_,fn){this.click=fn}});
 const q=k=>elements[k]??=node('div','');
 const code=html.slice(html.indexOf('const roleNames='),html.indexOf("void showTeam('assessment')"));
 require('node:vm').runInNewContext(code,{node,q,fetchJson:async()=>data});
 for(const [id,n] of [['pilot',3],['assessment',6]]){
  await q('#'+id).click();
  const [headline,list,,notice]=q('#team-details').children;
  assert.ok(headline.textContent.includes(n+' تقارير'));
  assert.equal(list.children.filter(e=>e.textContent.includes('ورد تقرير')).length,n);
  if(n===6){assert.match(headline.textContent,/غير معروفة/);assert.match(notice.textContent,/توقف الفحص/);}
 }
});
