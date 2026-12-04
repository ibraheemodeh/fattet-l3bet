'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {evaluate,selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const SHA='d'.repeat(40);
function fixture(fn){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'brian-eval-fixture-'));
 try{
  fs.mkdirSync(path.join(root,'brain/adapters'),{recursive:true});
  fs.mkdirSync(path.join(root,'brain/test'),{recursive:true});
  fs.writeFileSync(path.join(root,'brain/adapters/github-evidence.cjs'),"'use strict';\nmodule.exports={};\n");
  fs.writeFileSync(path.join(root,'brain/test/demo.test.cjs'),"'use strict';\n");
  return fn(root);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
test('evaluates patch in a temporary copy without modifying the real checkout',()=>{
 fixture(root=>{
  let temporaryPath;
  const result=evaluate({root,sourceSha:SHA,candidate:selfTestCandidate(SHA),
   execute:(node,args,opts)=>{
    assert.equal(opts.shell,false);
    assert.equal(opts.env.GITHUB_TOKEN,undefined);
    assert.equal(opts.env.NODE_OPTIONS,'');
    temporaryPath=opts.cwd;
    assert.notEqual(temporaryPath,root);
    assert.match(fs.readFileSync(path.join(temporaryPath,'brain/adapters/github-evidence.cjs'),'utf8'),/sandbox smoke test/);
    assert.doesNotMatch(fs.readFileSync(path.join(root,'brain/adapters/github-evidence.cjs'),'utf8'),/sandbox smoke test/);
    assert.equal(args[0],'--test');
    assert.equal(args.length,2);
    return {status:0,signal:null,stdout:'pass 1',stderr:''};
   }
  });
  assert.equal(result.status,'PASS');
  assert.equal(result.sourceWorkspaceChanged,false);
  assert.equal(result.codePushed,false);
  assert.equal(result.prCreated,false);
  assert.equal(fs.existsSync(temporaryPath),false,'temp workspace must be removed');
 });
});
test('reports failing regressions without writing changes to source',()=>{
 fixture(root=>{
  const result=evaluate({root,sourceSha:SHA,candidate:selfTestCandidate(SHA),
   execute:()=>({status:1,signal:null,stdout:'not ok 1',stderr:''})});
  assert.equal(result.status,'FAIL');
  assert.doesNotMatch(fs.readFileSync(path.join(root,'brain/adapters/github-evidence.cjs'),'utf8'),/sandbox smoke test/);
 });
});
test('rejects mismatched SHA before running candidate tests',()=>{
 fixture(root=>{
  let executed=false;
  assert.throws(()=>evaluate({root,sourceSha:'e'.repeat(40),candidate:selfTestCandidate(SHA),
   execute:()=>{executed=true;return {status:0,signal:null};}}),/source SHA/);
  assert.equal(executed,false);
 });
});
