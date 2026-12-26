#!/usr/bin/env node
'use strict';
// Deliberately invoked by the owner. Never runs untrusted generated code on host.
// On a clean Brain checkout: model proposes -> Docker tests -> report outside repo.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const {runDecisionCycle}=require('../core/decision-cycle.cjs');
const USAGE='Usage: brain-cycle.cjs --mode fixture|local --issue "BUG" --target brain/adapters/github-evidence.cjs --out ABSOLUTE_JSON_PATH [--model LOCAL_OLLAMA_MODEL]';
const FIXTURE_TARGET='brain/adapters/github-evidence.cjs';
function parseArgs(args){
 if(!Array.isArray(args)||args.length%2!==0||args.length<8||args.length>10)
  throw Error(USAGE);
 const options={},keys=new Set(['--mode','--issue','--target','--out','--model']);
 for(let i=0;i<args.length;i+=2){
  const key=args[i],value=args[i+1];
  if(!keys.has(key))throw Error('Unknown option: '+key);
  if(options[key]!==undefined)throw Error('Duplicate option: '+key);
  if(typeof value!=='string'||!value.trim()||value.startsWith('--'))
   throw Error('Missing option value: '+key);
  options[key]=value;
 }
 for(const key of ['--mode','--issue','--target','--out'])
  if(!options[key])throw Error('Missing required option '+key+'; '+USAGE);
 const mode=options['--mode'],model=options['--model']||null;
 if(!['local','fixture'].includes(mode))throw Error('Invalid model mode');
 if(mode==='local'&&!model)throw Error('Local model name required');
 if(mode==='fixture'&&(model!==null||options['--target']!==FIXTURE_TARGET))
  throw Error('Fixture mode only supports the fixed test-only target and no model');
 if(!path.isAbsolute(options['--out']))throw Error('Absolute report destination is required');
 return {mode,issue:options['--issue'],target:options['--target'],
  model,out:options['--out']};
}
function git(root,...args){
 const env={PATH:process.env.PATH||'/usr/local/bin:/usr/bin:/bin'};
 if(process.env.SystemRoot)env.SystemRoot=process.env.SystemRoot;
 return execFileSync('git',['--no-replace-objects',...args],{cwd:root,env,encoding:'utf8',
  timeout:8000,maxBuffer:100000,stdio:['ignore','pipe','pipe']});
}
async function main(args=process.argv.slice(2)){
 const options=parseArgs(args);
 const root=fs.realpathSync(path.resolve(__dirname,'../..'));
 if(path.resolve(git(root,'rev-parse','--show-toplevel').trim())!==root)
  throw Error('Brain checkout root is not the expected repository root');
 if(git(root,'branch','--show-current').trim()!=='brain/independent-lab')
  throw Error('Only brain/independent-lab may be reviewed');
 if(git(root,'status','--porcelain','--untracked-files=normal'))
  throw Error('Working tree must be clean; commit or remove local edits before testing');
 const sha=git(root,'rev-parse','HEAD').trim();
 if(!/^[0-9a-f]{40}$/.test(sha))throw Error('No valid HEAD SHA');
 if(typeof options.target!=='string'||
  !/^brain\/(?:adapters|core|bin)\/[a-z0-9-]+\.cjs$/.test(options.target))
  throw Error('Target is outside the Brain source directory');
 const sourceText=git(root,'show',sha+':'+options.target);
 if(sourceText.length<10||sourceText.length>12000)
  throw Error('Expected a small readable source file');
 const realOutDir=fs.realpathSync(path.dirname(options.out));
 if(realOutDir===root||realOutDir.startsWith(root+path.sep))
  throw Error('Report destination must be outside the repository');
 if(fs.existsSync(options.out))throw Error('Report destination exists; refusing overwrite');
 const provider=options.mode==='fixture'?Object.freeze({
  kind:'local-ollama',
  async generate(){return JSON.stringify(selfTestCandidate(sha));}
 }):createLocalModel({model:options.model});
 const report=await runDecisionCycle({sourceSha:sha,targetPath:options.target,
  sourceText,issue:options.issue,provider,modelMode:options.mode,repoRoot:root});
 fs.writeFileSync(options.out,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 if(report.testStatus!=='PASS')process.exitCode=1;
 return report;
}
if(require.main===module)main().catch(e=>{
 console.error('Brian review cycle rejected: '+e.message);
 process.exitCode=1;
});
module.exports={parseArgs,main};
