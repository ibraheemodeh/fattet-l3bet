'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {evaluateRuns,assessLearningCandidate,assessPublishedPreview}=require('../adapters/github-evidence.cjs');
const {auditGithub,WATCHED}=require('../adapters/github-live.cjs');
const {normalizeAudit}=require('../core/audit-snapshot.cjs');
const {createMonitor}=require('../core/monitor-loop.cjs');
const {validateBoard}=require('../core/task-board.cjs');
const {validateAttempts,scorecard}=require('../core/quality-scorecard.cjs');
const {validateIncidents,loadIncidents}=require('../core/incident-register.cjs');
const lessons=require('../memory/lessons.json');
const {searchLessons}=require('../core/lesson-search.cjs');
const {validAllocation,summary,readPolicy}=require('../core/work-allocation.cjs');
const {loadMemory,proposeLesson}=require('../core/brain.cjs');
const {candidatePacket}=require('../team/program-tree.cjs');
const {apiResponse}=require('../bin/dashboard-api.cjs');
const A='a'.repeat(40),B='b'.repeat(40),ZERO='0'.repeat(40),repo='ibraheemodeh/fattet-l3bet';
const run=(name='ci',id=1,sha=A,fields={})=>({name,id,head_sha:sha,status:'completed',conclusion:'success',...fields});
test('workflow metadata must contain a positive integer run ID and coherent lifecycle',()=>{
 for(const patch of [{id:null},{id:0},{id:'3'},{id:Number.MAX_SAFE_INTEGER+1},{run_attempt:0},{status:'completed',conclusion:null},{status:'queued',conclusion:'success'},{status:'weird'}]){
  const r=evaluateRuns([{...run(),...patch}],['ci'],A);
  assert.equal(r.accepted,false,JSON.stringify(patch));assert.equal(r.evidence[0].state,'INVALID');
 }
 assert.throws(()=>evaluateRuns([run('ci',1,ZERO)],['ci'],ZERO),/40-character/);
 assert.throws(()=>evaluateRuns([run()],['ci','ci'],A),/distinct/);
});
test('contradictory observations of the same run attempt block, newer pending supersedes success',()=>{
 const a=run();
 assert.equal(evaluateRuns([a,{...a,conclusion:'failure'}],['ci'],A).evidence[0].state,'INVALID');
 assert.equal(evaluateRuns([a,{...a,run_attempt:2,status:'queued',conclusion:null}],['ci'],A).evidence[0].state,'PENDING');
 assert.equal(evaluateRuns([a,{...a}],['ci'],A).accepted,true);
});
test('wrong branch with same SHA cannot prove a watched workflow',()=>{
 const r=evaluateRuns([run('ci',1,A,{head_branch:'main',event:'push'})],['ci'],A,{branch:'brain/independent-lab'});
 assert.equal(r.accepted,false);assert.equal(r.evidence[0].state,'MISSING');
});
test('learning must not credit unrelated fix SHA; publication marker is insufficient',()=>{
 assert.equal(assessLearningCandidate({fixSha:B,verified:{sourceSha:A}},A,[run()],['ci']).accepted,false);
 const name='Tested Rules-Audit Web Preview',runs=[run(name)];
 assert.equal(assessPublishedPreview(runs,A,'prefix publish(pages): tested web preview from '+A).markerMatches,false);
 assert.equal(assessPublishedPreview(runs,A,'publish(pages): tested web preview from '+A).markerMatches,true);
 assert.equal(assessPublishedPreview(runs,A,'publish(pages): tested web preview from '+A).published,false);
});
function snapshot(state='PASS'){
 return {repository:repo,readOnly:true,accepted:true,branches:WATCHED.map((w,i)=>({branch:w.branch,headSha:i?B:A,accepted:true,evidence:[{name:w.workflows[0],headSha:i?B:A,runId:i+1,state,conclusion:state==='PASS'?'success':state==='FAILED'?'failure':null}]}))};
}
test('empty, partial, duplicate and forged high-level green snapshots cannot pass',()=>{
 for(const change of [s=>s.branches=[],s=>s.branches.pop(),s=>s.branches[1]=s.branches[0],s=>s.branches[0].evidence[0].runId=null,s=>s.branches[0].headSha=ZERO]){
  const s=snapshot();change(s);assert.throws(()=>normalizeAudit(s));
 }
 const s=snapshot('FAILED');assert.equal(normalizeAudit(s).accepted,false);assert.equal(normalizeAudit(s).recommendations.length,2);
});
test('monitor refuses empty audit and isolates callback failures',async()=>{
 const empty=await createMonitor({audit:async()=>({repository:repo,readOnly:true,branches:[],accepted:true}),onUpdate:()=>{throw Error('callback failed')}}).check();
 assert.equal(empty.status,'MONITOR_ERROR');
 const good=await createMonitor({audit:async()=>snapshot(),onUpdate:async()=>{throw Error('async callback failure')}}).check();
 assert.equal(good.status,'REQUIRED_CI_PASS');
 await new Promise(r=>setImmediate(r));
});
test('stopping read-only monitoring invalidates late scheduled result',async()=>{
 let release,updates=0,cb;
 const pending=new Promise(r=>{release=r});
 const m=createMonitor({audit:()=>pending,onUpdate:()=>updates++,timers:{setInterval(fn){cb=fn;return 1;},clearInterval(){}}});
 m.start();m.stop();release(snapshot());
 await new Promise(r=>setImmediate(r));cb();assert.equal(updates,0);assert.equal(m.isRunning(),false);
});
function mockPages({changeHead=false,incomplete=false}={}){
 const calls=[],hits=new Map();
 const fetchImpl=async(url,opts)=>{
  calls.push({url,opts});assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');assert.ok(opts.signal);
  let data;const u=new URL(url);
  if(u.pathname.includes('/branches/')){
   const branch=decodeURIComponent(u.pathname.split('/branches/')[1]);const count=(hits.get(branch)||0)+1;hits.set(branch,count);
   data={name:branch,commit:{sha:changeHead&&count===2?B:A}};
  }else{
   const branch=u.searchParams.get('branch'),page=Number(u.searchParams.get('page'));assert.equal(u.searchParams.get('head_sha'),A);
   const name=WATCHED.find(x=>x.branch===branch).workflows[0];
   const rows=page===1?Array.from({length:100},(_,i)=>run('unrelated '+i,200+i,A,{head_branch:branch,event:'push'})):[run(name,100,A,{head_branch:branch,event:'push'})];
   data={total_count:101,workflow_runs:incomplete&&page===1?rows.slice(0,99):rows};
  }
  return {ok:true,json:async()=>data};
 };
 return {fetchImpl,calls};
}
test('scout paginates exact HEAD and rejects incomplete pages or a branch that moved',async()=>{
 const mock=mockPages();const r=await auditGithub({fetchImpl:mock.fetchImpl});assert.equal(r.accepted,true);assert.equal(mock.calls.length,8);
 await assert.rejects(auditGithub({fetchImpl:mockPages({changeHead:true}).fetchImpl}),/HEAD changed/);
 await assert.rejects(auditGithub({fetchImpl:mockPages({incomplete:true}).fetchImpl}),/Incomplete/);
});
const board=()=>({schemaVersion:1,repository:repo,branch:'brain/independent-lab',zeroPaidApiBudgetUsd:0,tasks:[{id:'BRIAN-001',area:'brain',title:'Recorded regression proof task',priority:'P1',status:'done',dependsOn:[],lessonIds:[],blocker:null,evidence:{sha:A,branch:'brain/independent-lab',ciRun:'https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/123',result:'SUCCESS'}}]});
test('zero SHA cannot complete a task; malformed lesson index does not crash validation',()=>{
 const b=board();b.tasks[0].evidence.sha=ZERO;assert.equal(validateBoard(b).ok,false);
 assert.equal(validateBoard(board(),{lessons:[null]}).ok,false);
});
const attempt=(id,ciRun,result='PASS',at='2026-12-04T09:00:00Z')=>({id,taskId:'BRIAN-008',branch:'brain/independent-lab',sourceSha:A,ciRun:'https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/'+ciRun,result,recordedAt:at,note:'Recorded isolated regression with matching test suite'});
test('same CI evidence cannot inflate metrics and latest is chronological rather than file order',()=>{
 const a=attempt('ATT-0001',1);assert.equal(validateAttempts({schemaVersion:1,attempts:[a,{...a,id:'ATT-0002'}]}).ok,false);
 const value={schemaVersion:1,attempts:[attempt('ATT-0002',2,'FAIL','2026-12-05T09:00:00Z'),a]};
 assert.equal(scorecard(value).byTask['BRIAN-008'].latestRecordedResult,'FAIL');
 assert.equal(validateAttempts({schemaVersion:1,attempts:[{...a,taskId:123}]}).ok,false);
});
test('incident proof rejects zero and same failure/fix evidence; malformed lesson collection fails closed',()=>{
 const a=loadIncidents();a.records[1].evidence.referenceBlobSha=ZERO;assert.equal(validateIncidents(a,lessons).ok,false);
 const b=loadIncidents(),r=b.records[0],l=structuredClone(lessons);
 r.repairedSourceSha=r.evidence.failingSourceSha;r.verifiedFixCiRun=r.evidence.runUrl;
 const linked=l.lessons.find(x=>x.id===r.verifiedLessonId);linked.verified.sourceSha=r.repairedSourceSha;linked.verified.ciRun=r.verifiedFixCiRun;
 assert.equal(validateIncidents(b,l).ok,false);
 assert.equal(validateIncidents(loadIncidents(),{lessons:{}}).ok,false);
});
test('effort ledger rejects astronomic numbers, impossible date and duplicate SHA on another branch',()=>{
 const create=()=>{const p=readPolicy();p.cycles=[{id:'cycle-0001',date:'2026-12-04',note:'A properly recorded test cycle',games:{units:19,proof:[{branch:'feature/rules-audit-50-20261126',sha:A,description:'Verified game effort estimate'}]},brain:{units:0,proof:[]}}];return p;};
 assert.equal(summary(create()).remainingBrainUnits,3);
 for(const mutate of [p=>p.cycles[0].games.units=1e300,p=>p.cycles[0].date='2026-02-30',p=>{p.cycles[0].brain={units:1,proof:[{branch:'brain/independent-lab',sha:A,description:'Same commit credited twice'}]};}]){
  const p=create();mutate(p);assert.equal(validAllocation(p).ok,false);
 }
});
test('malformed or unverified lesson index rejected and copied proof is proposal only',()=>{
 const l=structuredClone(lessons);l.lessons[0].verified.sourceSha=ZERO;assert.throws(()=>searchLessons(l,'test'),/lesson evidence/);
 const m=loadMemory(),newLesson={...m.lessons.lessons[0],id:'BL-999',signature:'new-unreviewed-candidate'};
 const p=proposeLesson(m,newLesson);assert.equal(p.recorded,false);assert.equal(p.externalEvidenceVerified,false);assert.equal(m.lessons.lessons.length,21);
});
test('final proposal includes prior correction objections and malformed role reports cannot be reviewed',()=>{
 const {stages,workflowVersion}=require('../team/roles.json');const {FIELDS}=require('../team/program-tree.cjs');const tree=Object.fromEntries(FIELDS.map(k=>[k,'full '+k]));
 const job={mode:'team',id:'fixture',source:A,task:'task',round:1,scope:'test',model:'fixture',identity:'fixture',workflowVersion,
  feedback:[['review:qa','Prior objection must be visible']],outputs:Object.fromEntries(stages.flat().map(r=>[r,{decision:'OK',summary:'summary '+r,...(['architect','brian'].includes(r)?{tree}:{})}]))};
 const x=candidatePacket(job);assert.deepEqual(x.content.correctionObjections,job.feedback);
 job.feedback[0][1]='changed';assert.notEqual(candidatePacket(job).version,x.version);
 job.outputs.researcher.summary=null;assert.equal(candidatePacket(job),null);
});
test('dashboard does not claim model ready from cloud tags or fabricated historical owner evidence',async()=>{
 async function result(url,services){
  let out;await apiResponse({url,method:'GET',headers:{host:'127.0.0.1:8765'}},{setHeader(){},writeHead(code){out={code};},end(x){out.body=JSON.parse(x);}},services);return out;
 }
 const model=await result('/api/model',{probe:async()=>({status:'READY',modelConnected:true,models:['model:cloud'],paidApiCalls:0})});assert.equal(model.code,503);
 const owner=await result('/api/owner-uat',{ownerGate:async()=>({ok:true,readOnly:true,revision:5,finalTarneebVerified:true}),gameGate:async()=>({ok:true,readOnly:true,historical:true,sourceSha:A,requiredRuns:[],requiredPassed:0,requiredTotal:0})});
 assert.equal(owner.body.ownerReferenceVerified,false);assert.equal(owner.body.status,'REVIEW_REQUIRED');
});
test('historical recheck binds every lesson once to its recorded source and exact named test',()=>{
 const report=require('../team/lesson-evidence-recheck-20261226.json');
 assert.equal(report.records.length,lessons.lessons.length);
 assert.equal(new Set(report.records.map(x=>x.lessonId)).size,21);
 for(const r of report.records){
  const l=lessons.lessons.find(x=>x.id===r.lessonId);
  assert.equal(r.sourceRunId,Number(l.verified.ciRun.split('/').at(-1)));
  assert.equal(r.fixSha,l.fixSha);assert.equal(r.testedSha,l.verified.sourceSha);assert.equal(r.testPath,l.testPath);
  assert.equal(r.ciConclusion,'success');assert.match(r.testedTestBlobSha,/^[a-f0-9]{40}$/);
 }
 assert.equal(report.records.filter(r=>r.localRegression).reduce((n,r)=>n+r.localRegression.passed,0),20);
});
test('malformed or null owner JSON never authenticates even if adversarial pin says matching bytes',()=>{
 const {loadPin,gitBlobSha,auditOwnerReference,validatePin}=require('../core/owner-reference-audit.cjs');
 for(const text of ['null','false','0','""','[]','{}']){
  const pin=loadPin();pin.sourceBlobSha=gitBlobSha(text);
  assert.equal(auditOwnerReference({pin,content:text,reportedSha:pin.sourceBlobSha}).ok,false,text);
 }
 for(const id of ['SH-06','SH-07','SH-10'])for(const v of [42,{},true,null,[]]){
  const pin=loadPin();pin.expected.ownerSharedDecisionTexts[id]=v;
  assert.notEqual(validatePin(pin).length,0);
 }
 const pin=loadPin();pin.sourceBlobSha=[pin.sourceBlobSha];assert.notEqual(validatePin(pin).length,0);
});
test('historical owner gates reject null documents and malformed shared lists without crashing',()=>{
 const {loadPin,gitBlobSha}=require('../core/owner-reference-audit.cjs');
 for(const n of [3,4]){
  const audit=require('../core/owner-revision'+n+'-gate.cjs')['auditRevision'+n];
  const pin=loadPin();const h=pin.expected['historicalRevision'+n];pin.expected.latestApprovalLock=h.lock;
  for(const value of [null,[],false,{sharedDecisions:{},games:{}},{sharedDecisions:[null],games:[null]}]){
   const doc=JSON.stringify(value);const lock=JSON.stringify(value);
   pin.sourceBlobSha=gitBlobSha(doc);pin.expected.latestApprovalLock.blobSha=gitBlobSha(lock);
   assert.equal(audit({pin,ownerText:doc,ownerReportedSha:pin.sourceBlobSha,lockText:lock,lockReportedSha:pin.expected.latestApprovalLock.blobSha}).ok,false);
  }
 }
});
test('JSON mutation matrix across six independent record validators never throws',()=>{
 const {validatePin,loadPin}=require('../core/owner-reference-audit.cjs');
 const {validateMemory}=require('../core/brain.cjs');
 const cases=[null,42,'x',[],{},{foo:[1]},true];
 const tasks=[['board',validateBoard,require('../memory/task-board.json')],['attempts',validateAttempts,{schemaVersion:1,attempts:[attempt('ATT-0001',123)]}],['incidents',x=>validateIncidents(x,lessons),loadIncidents()],['allocation',validAllocation,readPolicy()],['pin',validatePin,loadPin()],['memory',validateMemory,loadMemory()]];
 let trials=0;
 function visit(obj,p,paths,depth=0){if(depth>3||obj===null||typeof obj!=='object')return;for(const key of Object.keys(obj)){const q=[...p,key];paths.push(q);visit(obj[key],q,paths,depth+1);}}
 for(const [name,fn,base] of tasks){const paths=[];visit(base,[],paths);for(const parts of paths)for(const v of cases){
  const data=structuredClone(base);let parent=data;for(const k of parts.slice(0,-1))parent=parent[k];parent[parts.at(-1)]=v;
  assert.doesNotThrow(()=>fn(data),name+':'+parts.join('.'));trials++;
 }}
 assert.ok(trials>=5700);
});
