'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {evaluateInDocker}=require('../adapters/docker-candidate.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const SHA='c'.repeat(40);
function fixture(run){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'brain-docker-test-'));
 try {return run(root);}
 finally {fs.rmSync(root,{recursive:true,force:true});}
}
test('Docker evaluates candidate without network, credentials, write access or a shell',()=>{
 fixture(root=>{
  const candidate=selfTestCandidate(SHA);
  let calls=0;
  const result=evaluateInDocker({repoRoot:root,sourceSha:SHA,candidate,snapshot:root=>root,
   run:(executable,args,opts)=>{
    calls++;
    assert.equal(executable,'docker');
    assert.equal(opts.shell,false);
    assert.equal(opts.env.GITHUB_TOKEN,undefined);
    assert.equal(opts.env.OLLAMA_HOST,undefined);
    assert.ok(args.includes('none'));
    assert.ok(args.includes('--read-only'));
    assert.ok(args.includes('--cap-drop'));
    assert.ok(args.includes('ALL'));
    assert.ok(args.includes('--pids-limit'));
    assert.ok(args.includes('65534:65534'));
    assert.ok(args.includes('no-new-privileges'));
    assert.ok(args.includes('node:22-bookworm-slim'));
    assert.ok(args.some(a=>a.includes('target=/workspace,readonly')));
    assert.ok(args.some(a=>a.includes('target=/candidate.json,readonly')));
    const file=args.find(a=>a.includes('target=/candidate.json,readonly'));
    const source=file.match(/source=([^,]+),target=/)[1];
    assert.deepEqual(JSON.parse(fs.readFileSync(source,'utf8')),candidate);
    assert.ok(args.includes('/candidate.json'));
    return {status:0,signal:null,stdout:JSON.stringify({
     schemaVersion:1,mode:'disposable-experiment-only',sourceSha:SHA,
     changedPaths:candidate.changes.map(c=>c.path),testedFiles:12,status:'PASS',
     sourceWorkspaceChanged:false,codePushed:false,prCreated:false
    }),stderr:''};
   }});
  assert.equal(calls,1);
  assert.equal(result.status,'PASS');
  assert.equal(result.testedFiles,12);
  assert.equal(result.ownerApproved,false);
  assert.equal(result.codePushed,false);
 });
});
test('exit failure, malformed output and fake PASS without tests fail closed',()=>{
 fixture(root=>{
  const candidate=selfTestCandidate(SHA);
  const good={schemaVersion:1,mode:'disposable-experiment-only',sourceSha:SHA,
   changedPaths:candidate.changes.map(c=>c.path),testedFiles:12,status:'PASS',
   sourceWorkspaceChanged:false,codePushed:false,prCreated:false};
  for(const mock of [
   {status:1,signal:null,stdout:'',stderr:'private'},
   {status:0,signal:null,stdout:'not-json'},
   {status:0,signal:null,stdout:JSON.stringify({...good,testedFiles:0})},
   {status:0,signal:null,stdout:JSON.stringify({...good,codePushed:true})},
   {status:0,signal:null,stdout:JSON.stringify({...good,sourceSha:'d'.repeat(40)})},
   {status:0,signal:null,stdout:JSON.stringify({...good,changedPaths:['brain/core/owner-gate.cjs']})}
  ]) assert.throws(()=>evaluateInDocker({repoRoot:root,sourceSha:SHA,candidate,snapshot:root=>root,
   run:()=>mock}),/Docker|sandbox|report/);
 });
});
test('rejects stale candidate SHA before invoking Docker',()=>{
 fixture(root=>{
  let executed=false;
  assert.throws(()=>evaluateInDocker({repoRoot:root,sourceSha:'d'.repeat(40),
   candidate:selfTestCandidate(SHA),run:()=>{executed=true;return null;}}),/candidate|SHA/i);
  assert.equal(executed,false);
 });
});

test('failed regressions return BLOCKED evidence instead of unparseable failure',()=>{
 fixture(root=>{
  const candidate=selfTestCandidate(SHA);
  const report=evaluateInDocker({repoRoot:root,sourceSha:SHA,candidate,snapshot:root=>root,
   run:()=>({status:1,signal:null,stdout:JSON.stringify({
    schemaVersion:1,mode:'disposable-experiment-only',sourceSha:SHA,
    changedPaths:candidate.changes.map(c=>c.path),testedFiles:12,status:'FAIL',
    sourceWorkspaceChanged:false,codePushed:false,prCreated:false
   }),stderr:'Regression failed'})});
  assert.equal(report.status,'FAIL');
  assert.equal(report.ownerApproved,false);
  assert.equal(report.codePushed,false);
 });
});
