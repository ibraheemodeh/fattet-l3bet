'use strict';
// No-network disposable Docker evaluator for model-proposed code. The host creates
// only a temporary JSON input, never executes candidate JavaScript directly.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync,execFileSync}=require('node:child_process');
const {validateCandidate}=require('../core/experiment-gate.cjs');
function snapshotBrain(root,sourceSha,temp,env){
 // Mount only tracked Brain files from the exact Git SHA, never the whole live working
 // tree (which may contain credentials, dirty source, or unrelated personal files).
 const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{
  cwd:root,env,encoding:'utf8',timeout:20000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']
 });
 if(git('rev-parse','--verify',sourceSha+'^{commit}').trim()!==sourceSha)throw Error('Docker source SHA is not an exact commit');
 const rows=git('ls-tree','-r','-z',sourceSha,'--','brain/').split('\0').filter(Boolean);
 if(!rows.length||rows.some(row=>!/^100(?:644|755) blob [a-f0-9]{40}\tbrain\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+$/.test(row)))
  throw Error('Docker snapshot contains non-regular or unsafe tracked files');
 const dest=path.join(temp,'snapshot'),archive=path.join(temp,'brain.tar');
 fs.mkdirSync(dest,{mode:0o755});
 git('archive','--format=tar','--output='+archive,sourceSha,'brain');
 execFileSync('tar',['-xf',archive,'-C',dest],{env,timeout:20000,stdio:'ignore'});
 fs.rmSync(archive);
 return dest;
}
function evaluateInDocker({repoRoot,sourceSha,candidate,run=spawnSync,snapshot=snapshotBrain}={}){
 const gate=validateCandidate(candidate,sourceSha);
 if(!gate.ok)throw Error('Rejected candidate before Docker: '+gate.errors.join('; '));
 if(typeof repoRoot!=='string'||!fs.statSync(repoRoot).isDirectory())
  throw Error('Missing repository checkout');
 const root=fs.realpathSync(repoRoot);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'brian-docker-candidate-'));
 const env={PATH:process.env.PATH||'/usr/local/bin:/usr/bin:/bin'};
 if(process.env.SystemRoot)env.SystemRoot=process.env.SystemRoot;
 // Docker runs as uid 65534; allow it to traverse the temp directory, not modify input.
 fs.chmodSync(temp,0o755);
 try{
  const exactRoot=snapshot(root,sourceSha,temp,env);
  const candidateFile=path.join(temp,'candidate.json');
  fs.writeFileSync(candidateFile,JSON.stringify(candidate)+'\n',{flag:'wx',mode:0o644});
  const args=[
   'run','--rm','--network','none','--read-only',
   '--cpus','1','--memory','768m','--pids-limit','128',
   '--cap-drop','ALL','--security-opt','no-new-privileges',
   '--tmpfs','/tmp:rw,nosuid,nodev,noexec,size=256m,mode=1777',
   '--user','65534:65534',
   '--mount','type=bind,source='+exactRoot+',target=/workspace,readonly',
   '--mount','type=bind,source='+candidateFile+',target=/candidate.json,readonly',
   '--workdir','/workspace','node:22-bookworm-slim',
   'node','brain/bin/sandbox-evaluate.cjs','--source-sha',sourceSha,
   '--candidate','/candidate.json'
  ];
  // Only PATH (and Windows SystemRoot if needed by docker.exe) are forwarded.
  const result=run('docker',args,{cwd:root,env,encoding:'utf8',
   shell:false,timeout:240000,maxBuffer:256*1024});
  // Exit 1 means failed regression tests with a valid JSON report; keep it as BLOCKED.
  if(result?.error||result?.signal||![0,1].includes(result?.status))
   throw Error('Docker sandbox failed or timed out (no candidate approved)');
  let report;
  try{report=JSON.parse(result.stdout);}catch{throw Error('Docker sandbox returned invalid report JSON');}
  const paths=candidate.changes.map(x=>x.path);
  if(report?.schemaVersion!==1||report.mode!=='disposable-experiment-only'||
   report.sourceSha!==sourceSha||
   !['PASS','FAIL'].includes(report.status)||
   (result.status===0&&report.status!=='PASS')||
   (result.status===1&&report.status!=='FAIL')||
   !Number.isInteger(report.testedFiles)||report.testedFiles<1||
   report.sourceWorkspaceChanged!==false||report.codePushed!==false||report.prCreated!==false||
   JSON.stringify(report.changedPaths)!==JSON.stringify(paths))
    throw Error('Docker sandbox report failed integrity check');
  return Object.freeze({
   status:report.status,sourceSha,changedPaths:paths,testedFiles:report.testedFiles,
   environment:'docker-no-network-readonly',sourceWorkspaceChanged:false,
   codePushed:false,prCreated:false,ownerApproved:false
  });
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
module.exports={evaluateInDocker,snapshotBrain};
