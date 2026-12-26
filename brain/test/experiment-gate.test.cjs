'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validateCandidate,applyCandidate}=require('../core/experiment-gate.cjs');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const SHA='a'.repeat(40);
const base={schemaVersion:1,repository:'ibraheemodeh/fattet-l3bet',
 branch:'brain/independent-lab',baseSha:SHA,
 changes:[{path:'brain/adapters/github-evidence.cjs',before:"'use strict';",
 after:"'use strict';\n// validated experiment"}]};
const copy=o=>JSON.parse(JSON.stringify(o));
function withRoot(fn){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'brian-gate-test-'));
 try{
  fs.mkdirSync(path.join(root,'brain/adapters'),{recursive:true});
  fs.writeFileSync(path.join(root,'brain/adapters/github-evidence.cjs'),"'use strict';\nmodule.exports={};\n");
  return fn(root);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
test('accepts strictly scoped candidate pinned to exact source SHA',()=>{
 assert.deepEqual(validateCandidate(base,SHA).errors,[]);
 withRoot(root=>{
  const a=applyCandidate(base,root,SHA);
  assert.equal(a.changedPaths.length,1);
  assert.match(fs.readFileSync(path.join(root,'brain/adapters/github-evidence.cjs'),'utf8'),/validated experiment/);
 });
});
test('rejects wrong SHA, unapproved branches, test and policy changes',()=>{
 for(const c of [
  {...base,baseSha:'b'.repeat(40)},
  {...base,branch:'main'},
  {...base,changes:[{...base.changes[0],path:'brain/memory/policy.json'}]},
  {...base,changes:[{...base.changes[0],path:'.github/workflows/brain-independent-ci.yml'}]},
  {...base,changes:[{...base.changes[0],path:'brain/test/github-evidence.test.cjs'}]},
  {...base,changes:[{...base.changes[0],path:'brain/core/owner-gate.cjs'}]},
  {...base,changes:[{...base.changes[0],path:'brain/core/experiment-gate.cjs'}]},
  {...base,changes:[{...base.changes[0],path:'brain/adapters/../../README.md'}]},
  {...base,changes:[{...base.changes[0],path:'brain\\adapters\\github-evidence.cjs'}]},
  {...base,changes:[{...base.changes[0],after:base.changes[0].before}]},
  {...base,changes:[...base.changes,...base.changes]},
 ]){
  assert.equal(validateCandidate(c,SHA).ok,false,JSON.stringify(c).slice(0,120));
 }
});
test('does not write when before text changed or appears more than once',()=>{
 withRoot(root=>{
  assert.throws(()=>applyCandidate({...base,changes:[{...base.changes[0],before:'DOES_NOT_EXIST'}]},root,SHA),/expected exactly once/);
  const target=path.join(root,'brain/adapters/github-evidence.cjs');
  assert.equal(fs.readFileSync(target,'utf8'),"'use strict';\nmodule.exports={};\n");
  fs.writeFileSync(target,"'use strict';\n'use strict';\n");
  assert.throws(()=>applyCandidate(base,root,SHA),/expected exactly once/);
 });
});
test('refuses symlink targets (must not follow outside workspace)',()=>{
 withRoot(root=>{
  const target=path.join(root,'brain/adapters/github-evidence.cjs');
  const outside=path.join(os.tmpdir(),'brain-gate-outside-'+process.pid+'.cjs');
  fs.writeFileSync(outside,"'use strict';\n");
  try {
   fs.unlinkSync(target);
   fs.symlinkSync(outside,target);
   assert.throws(()=>applyCandidate(base,root,SHA),/symlink|regular file/);
   assert.equal(fs.readFileSync(outside,'utf8'),"'use strict';\n");
  }finally{fs.rmSync(outside,{force:true});}
 });
});
test('never partially applies a multi-file candidate',()=>{
 withRoot(root=>{
  const second='brain/adapters/another.cjs';
  fs.writeFileSync(path.join(root,second),"'use strict';\n");
  const bad={...base,changes:[
   base.changes[0],{path:second,before:'no such content',after:'replacement'}]};
  assert.throws(()=>applyCandidate(bad,root,SHA),/exactly one change|path not allowed/);
  assert.doesNotMatch(fs.readFileSync(path.join(root,base.changes[0].path),'utf8'),/validated experiment/);
 });
});

test('model gate modules cannot rewrite themselves',()=>{
 for(const path of ['brain/core/model-candidate.cjs','brain/core/repair-pipeline.cjs','brain/bin/repair-lab.cjs']){
  assert.equal(validateCandidate({...base,changes:[{...base.changes[0],path}]},SHA).ok,false,path);
 }
});

test('local AI cannot rewrite its own model adapter or execution controls',()=>{
 for(const path of ['brain/core/local-brain.cjs','brain/adapters/ollama-local.cjs','brain/bin/local-brain.cjs']){
  const candidate={...base,changes:[{...base.changes[0],path}]};
  assert.equal(validateCandidate(candidate,SHA).ok,false,'untrusted patch path should be rejected: '+path);
 }
});

test('owner review cycle may not rewrite enforcement files',()=>{
 for(const path of ['brain/core/decision-cycle.cjs','brain/adapters/docker-candidate.cjs','brain/bin/brain-cycle.cjs']){
  const candidate={...base,changes:[{...base.changes[0],path}]};
  assert.equal(validateCandidate(candidate,SHA).ok,false,path);
 }
});

test('untrusted repair proposals cannot modify priority planner or tasks CLI',()=>{
 for(const path of ['brain/core/task-board.cjs','brain/bin/tasks.cjs']){
  const candidate={...base,changes:[{...base.changes[0],path}]};
  assert.equal(validateCandidate(candidate,SHA).ok,false,path);
 }
});

test('untrusted experiments cannot modify monitoring and dashboard policy code',()=>{
 for(const path of [
  'brain/core/lesson-search.cjs','brain/core/quality-scorecard.cjs',
  'brain/core/overview.cjs','brain/bin/operations.cjs',
  'brain/bin/serve-dashboard.cjs','brain/bin/free-ai-check.cjs',
  'brain/core/monitor-loop.cjs','brain/bin/watch.cjs'
 ]){
  const candidate={...base,changes:[{...base.changes[0],path}]};
  assert.equal(validateCandidate(candidate,SHA).ok,false,path);
 }
});

test('untrusted model proposals cannot rewrite the live local dashboard API',()=>{
 const candidate={...base,changes:[{...base.changes[0],path:'brain/bin/dashboard-api.cjs'}]};
 assert.equal(validateCandidate(candidate,SHA).ok,false);
});

test('untrusted proposals may not modify the independent agent, its journal or its task authorization boundary',()=>{
 for(const path of ['brain/core/agent-queue.cjs','brain/core/agent-history.cjs',
  'brain/core/agent-runner.cjs','brain/bin/agent.cjs']){
  const candidate={...base,changes:[{...base.changes[0],path}]};
  assert.equal(validateCandidate(candidate,SHA).ok,false,path);
 }
});
