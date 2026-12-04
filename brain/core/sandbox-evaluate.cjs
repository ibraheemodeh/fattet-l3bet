'use strict';
// Disposable experiment evaluation. Run inside a no-network, read-only Docker job
// for untrusted proposals; a plain host invocation is NOT network isolation.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {applyCandidate}=require('./experiment-gate.cjs');
function selfTestCandidate(sha){
 return {schemaVersion:1,repository:'ibraheemodeh/fattet-l3bet',
  branch:'brain/independent-lab',baseSha:sha,
  changes:[{path:'brain/adapters/github-evidence.cjs',
   before:"'use strict';",
   after:"'use strict';\n// Disposable Brian sandbox smoke test: never committed."}]};
}
function evaluate({root,candidate,sourceSha,execute=spawnSync}){
 const start=Date.now();
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'brian-experiment-'));
 try{
  const dest=path.join(temp,'brain');
  fs.cpSync(path.join(root,'brain'),dest,{recursive:true,dereference:false});
  const gate=applyCandidate(candidate,temp,sourceSha);
  const testDir=path.join(dest,'test');
  const tests=fs.readdirSync(testDir).filter(f=>/^[a-z0-9-]+\.test\.cjs$/.test(f)).sort();
  if(!tests.length)throw Error('No trusted regression tests found');
  const args=['--test',...tests.map(f=>path.join(testDir,f))];
  const env={PATH:process.env.PATH||'/usr/local/bin:/usr/bin:/bin',
   HOME:temp,TMPDIR:temp,NODE_OPTIONS:''};
  const result=execute(process.execPath,args,{
   cwd:temp,env,encoding:'utf8',timeout:150000,maxBuffer:2*1024*1024,
   shell:false
  });
  const passed=!result.error&&result.status===0&&result.signal===null;
  return {
   schemaVersion:1,mode:'disposable-experiment-only',
   sourceSha,changedPaths:gate.changedPaths,
   testedFiles:tests.length,status:passed?'PASS':'FAIL',
   durationMs:Date.now()-start,
   exitCode:typeof result.status==='number'?result.status:null,
   stdoutTail:String(result.stdout||'').slice(-900),
   stderrTail:String(result.stderr||'').slice(-500),
   sourceWorkspaceChanged:false,codePushed:false,prCreated:false,
   isolationWarning:'Network/security isolation exists ONLY when launched inside the documented Docker --network none --read-only job; local use is not a secure sandbox.'
  };
 }finally{
  fs.rmSync(temp,{recursive:true,force:true});
 }
}
module.exports={evaluate,selfTestCandidate};
