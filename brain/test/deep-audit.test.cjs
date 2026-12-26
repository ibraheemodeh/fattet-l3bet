'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {loadMemory,authorize,validateMemory}=require('../core/brain.cjs');
const {validateCandidate}=require('../core/experiment-gate.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const {verifyContainer}=require('../bin/sandbox-evaluate.cjs');
const {inspect}=require('../bin/free-ai-check.cjs');
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const {connect}=require('../v3/provider.cjs');
const {open,stats}=require('../v3/engine.cjs');
const {FIELDS}=require('../team/program-tree.cjs');
const {emptyHistory,assessHistory,evaluatePerformance,acquireDataLock,checkHistory}=require('../core/agent-history.cjs');
const SHA='a'.repeat(40),NEW='b'.repeat(40);
const entry=(name='test:1',digest='d'.repeat(64),extra={})=>({name,size:2000,digest,...extra});
const listing=models=>({ok:true,text:async()=>JSON.stringify({models})});
const answer=(model='test:1')=>({ok:true,text:async()=>JSON.stringify({model,done:true,response:'{}',prompt_eval_count:1,eval_count:1})});
test('a mutated memory policy cannot grant deploy or edit protected Brian code',()=>{
 const m=loadMemory();m.policy.allowedOperations.push('deploy');m.policy.blockedOperations=[];
 assert.equal(authorize(m,{kind:'deploy'}).allowed,false);
 assert.equal(validateMemory(m).ok,false);
 for(const p of ['brain/core/owner-gate.cjs','brain/memory/owner-reference-pin.json','brain/memory/policy.json','brain/memory/owner-directives.json','brain/memory/state.json']){
  assert.equal(authorize(loadMemory(),{kind:'edit-brain-memory',branch:'brain/independent-lab',path:p}).allowed,false);
 }
});
test('zero-hash lessons and drift in current owner reference cannot masquerade as verified memory',()=>{
 const m=loadMemory();m.lessons.lessons[0].fixSha='0'.repeat(40);assert.equal(validateMemory(m).ok,false);
 const n=loadMemory();n.state.currentOwnerApproval.sourceBlobSha='a'.repeat(40);assert.equal(validateMemory(n).ok,false);
});
test('new verification modules and unknown targets are denied by default',()=>{
 for(const p of ['brain/core/current-owner-lock.cjs','brain/bin/owner-github-reader.cjs','brain/core/owner-preflight.cjs','brain/adapters/local-registry.cjs','brain/core/some-future-control.cjs']){
  const c=selfTestCandidate(SHA);c.changes[0].path=p;
  assert.equal(validateCandidate(c,SHA).ok,false,p);
 }
});
test('only an actually constrained Docker candidate runner satisfies the CLI gate',()=>{
 const base={cwd:'/workspace',uid:65534,marker:true,mountinfo:'1 2 0:1 / / ro - overlay overlay ro\n2 1 0:1 / /workspace ro - ext4 /dev/a ro\n3 1 0:1 / /candidate.json ro - ext4 /dev/a ro',interfaces:{lo:[{internal:true}]}};
 assert.equal(verifyContainer(base),true);
 for(const change of [{uid:0},{marker:false},{cwd:'/tmp'},{interfaces:{eth0:[{internal:false}]}},{mountinfo:base.mountinfo.replace('/workspace ro','/workspace rw')},{mountinfo:base.mountinfo.replace('/candidate.json ro','/candidate.json rw')}]){
  assert.equal(verifyContainer({...base,...change}),false);
 }
});
test('cloud-only, spoofed no-digest and ambiguous duplicate tags do not report READY',async()=>{
 const models=[entry('test:cloud'),entry('remote:1','d'.repeat(64),{remote_host:'example.com'}),{name:'missing:1'},entry('duplicate:1'),entry('duplicate:1','e'.repeat(64),{remote_model:'remote'})];
 const result=await inspect({fetchImpl:async()=>listing(models)});
 assert.equal(result.modelConnected,false);assert.equal(result.status,'NO_MODELS');
});
test('legacy local adapter rejects cloud tag and refuses model replaced before request',async()=>{
 assert.throws(()=>createLocalModel({model:'test:cloud'}));
 let posted=0;
 const client=createLocalModel({model:'test:1',expectedDigest:'d'.repeat(64),fetchImpl:async url=>{
  if(url.endsWith('/tags'))return listing([entry('test:1','e'.repeat(64))]);
  posted++;return answer();
 }});
 await assert.rejects(client.generate('only local'),/digest changed/);assert.equal(posted,0);
});
test('model identity drift during generation is rejected instead of publishing mixed review',async()=>{
 let reads=0,posted=0;
 const client=createLocalModel({model:'test:1',fetchImpl:async url=>{
  if(url.endsWith('/tags'))return listing([entry('test:1',++reads===1?'d'.repeat(64):'e'.repeat(64))]);
  posted++;return answer();
 }});
 await assert.rejects(client.generate('only local'),/digest changed/);assert.equal(posted,1);
});
test('V3 requests large complete prompts with bounded explicit context, no silent truncation',async()=>{
 const prompt='ع'.repeat(15000);let sent;
 const provider=await connect('test:1',async(url,opts)=>{
  if(url.endsWith('/tags'))return listing([entry()]);
  sent=JSON.parse(opts.body);return answer();
 });
 await provider.generate(prompt);assert.equal(sent.prompt,prompt);
 assert.ok(sent.options.num_ctx>=Buffer.byteLength(prompt)+sent.options.num_predict);
 await assert.rejects(provider.generate('ع'.repeat(29000)),/prompt size/);
});
function dbSetup(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brian-audit-'));const db=open(dir);t.after(()=>{db.close();fs.rmSync(dir,{recursive:true,force:true});});return {db,dir};}
const tree=()=>Object.fromEntries(FIELDS.map(k=>[k,'Complete '+k]));
const reply=(p,r,summary=r,decision='OK')=>({text:JSON.stringify({decision,summary,note:'',...(p.includes('Include "tree"')?{tree:tree()}:{}),...(r.startsWith('review:')?{reviewVersion:JSON.parse(p.split('\n').at(-1)).reviewVersion}:{})})});
test('stale priority task cannot block current-source queue or be resumed',async t=>{
 const {db}=dbSetup(t);const old=db.enqueue({task:'old',source:SHA,model:'fixture',priority:0}),current=db.enqueue({task:'new',source:NEW,model:'fixture',priority:1});
 const j=await db.work({source:NEW,connect});assert.equal(j.id,current.id);assert.equal(j.status,'PROPOSAL');assert.equal(db.get(old.id).status,'STALE_SOURCE');
 await assert.rejects(db.work({id:old.id,source:NEW,connect}),/source|workflow/i);
});
test('specialist handoffs and long correction feedback retain the full original finding',async t=>{
 const {db}=dbSetup(t);db.enqueue({task:'fixture handoffs',source:SHA,model:'fixture'});
 const text='x'.repeat(700)+'IMPORTANT_TAIL',objection='o'.repeat(500)+'BLOCKER_TAIL';let corrected=false,sawFull=false;
 const j=await db.work({source:SHA,connect:async()=>({identity:'fixture',generate:async(p,r)=>{
  if(r==='architect'){assert.ok(p.includes('IMPORTANT_TAIL'));if(corrected){assert.ok(p.includes('BLOCKER_TAIL'));sawFull=true;}}
  if(r==='researcher')return reply(p,r,text);
  if(r==='review:qa'&&!corrected){corrected=true;return reply(p,r,objection,'BLOCK');}
  return reply(p,r);
 }})});
 assert.equal(sawFull,true);assert.equal(j.status,'PROPOSAL');assert.equal(j.round,1);
});
test('stale cached owner-ready display cannot survive changed output, even if stored status says proposal',async t=>{
 const {db}=dbSetup(t);db.enqueue({source:SHA,task:'test',model:'fixture'});
 const j=await db.work({source:SHA,connect});assert.equal(stats(j).reviewStatus,'FIXTURE_ONLY');
 j.outputs.brian.tree.completeModuleTree+=' corrupt';assert.equal(stats(j).reviewStatus,'NOT_READY');assert.equal(stats(j).reviewVersion,null);
});
test('fixture reviewable history is not evidence of local model readiness or duplicate work',()=>{
 const h=emptyHistory();h.records.push({runId:'run-'+'1'.repeat(36),jobId:'JOB-001',taskId:'BRIAN-008',sourceSha:SHA,status:'READY_FOR_OWNER_REVIEW',tests:20,modelMode:'fixture',reportFile:'run-'+'1'.repeat(36)+'.json',recordedAt:'2026-12-04T20:00:00Z'});
 assert.equal(assessHistory(h,'JOB-001',SHA,'local').allowed,true);assert.equal(assessHistory(h,'JOB-001',SHA,'fixture').allowed,false);
 assert.deepEqual(evaluatePerformance(h).byMode,{fixture:{runs:1,reviewable:1},local:{runs:0,reviewable:0}});
 h.records[0].tests=0;assert.equal(checkHistory(h).ok,false);
});
test('OS-released SQLite lock prevents concurrent work and releases after process exit',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brian-lock-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const release=acquireDataLock(dir,'worker');try{assert.throws(()=>acquireDataLock(dir,'worker'),/active/);}finally{release();}
 const child=require('node:child_process').spawnSync(process.execPath,['-e',"require('./brain/core/agent-history.cjs').acquireDataLock(process.argv[1],'worker');process.exit(23)",dir],{cwd:path.join(__dirname,'../..'),timeout:5000});assert.equal(child.status,23);
 acquireDataLock(dir,'worker')();
});
test('unavailable provider pauses with visible reason and does not block following queued task',async t=>{
 const {db}=dbSetup(t);const a=db.enqueue({source:SHA,task:'local unavailable',model:'local:1',priority:0});
 const b=db.enqueue({source:SHA,task:'fixture',model:'fixture',priority:1});
 const paused=await db.work({source:SHA,connect:async()=>{throw Error('offline');}});
 assert.equal(paused.id,a.id);assert.equal(paused.status,'PAUSED');assert.equal(stats(paused).blocker,'LOCAL_PROVIDER_UNAVAILABLE');
 const j=await db.work({source:SHA,connect});assert.equal(j.id,b.id);assert.equal(j.status,'PROPOSAL');
 assert.equal(stats(j,NEW).reviewStatus,'NOT_READY');assert.equal(stats(j,NEW).blocker,'SOURCE_OR_WORKFLOW_CHANGED');
});
test('Docker snapshot contains exact committed Brain bytes, not dirty files or unrelated checkout contents',t=>{
 if(['git','tar'].some(cmd=>require('node:child_process').spawnSync(cmd,['--version'],{stdio:'ignore'}).status!==0)){t.skip('Git/tar unavailable inside minimal disposable container');return;}
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'brian-snapshot-root-')),temp=fs.mkdtempSync(path.join(os.tmpdir(),'brian-snapshot-out-'));
 t.after(()=>{fs.rmSync(root,{recursive:true,force:true});fs.rmSync(temp,{recursive:true,force:true});});
 const {execFileSync}=require('node:child_process');
 const env={PATH:process.env.PATH,HOME:root};const git=(...args)=>execFileSync('git',args,{cwd:root,env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git('init','-q');git('config','user.email','fixture@example.invalid');git('config','user.name','fixture');
 fs.mkdirSync(path.join(root,'brain'));fs.writeFileSync(path.join(root,'brain','source.cjs'),'original exact bytes\n');fs.writeFileSync(path.join(root,'unrelated.txt'),'not mounted');
 git('add','.');git('commit','-qm','fixture');const sha=git('rev-parse','HEAD');fs.writeFileSync(path.join(root,'brain','source.cjs'),'uncommitted');
 fs.writeFileSync(path.join(root,'brain','untracked.txt'),'not mounted');
 const {snapshotBrain}=require('../adapters/docker-candidate.cjs');
 const dest=snapshotBrain(root,sha,temp,env);
 assert.equal(fs.readFileSync(path.join(dest,'brain','source.cjs'),'utf8'),'original exact bytes\n');
 assert.equal(fs.existsSync(path.join(dest,'brain','untracked.txt')),false);assert.equal(fs.existsSync(path.join(dest,'unrelated.txt')),false);
});
