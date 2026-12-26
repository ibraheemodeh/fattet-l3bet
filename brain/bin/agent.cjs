#!/usr/bin/env node
'use strict';
// Operational Brian agent, one review-only coding proposal at a time.
// Usage requires a clean Brain checkout, external data directory and locally installed Docker.
// --watch loops while host remains on. No paid AI, source edits, releases, PRs or pushes.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {runAgentOnce}=require('../core/agent-runner.cjs');
const {readHistory,saveOutcome,ensureDir,evaluatePerformance,acquireDataLock}=require('../core/agent-history.cjs');
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const {inspect}=require('./free-ai-check.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
const USAGE='Usage: node brain/bin/agent.cjs --mode fixture|local --data ABSOLUTE_EXTERNAL_DIRECTORY [--model OLLAMA_MODEL] [--task auto|JOB-001] [--watch]';
function parseArgs(args){
 if(!Array.isArray(args))throw Error(USAGE);
 const flags=new Set(['--mode','--data','--model','--task']);
 const parsed={},seen=new Set();
 for(let i=0;i<args.length;i++){
  const flag=args[i];
  if(flag==='--watch'){
   if(seen.has(flag))throw Error('Duplicate option');
   seen.add(flag);parsed.watch=true;continue;
  }
  if(!flags.has(flag)||seen.has(flag)||!args[i+1]||args[i+1].startsWith('--'))
   throw Error(USAGE);
  seen.add(flag);parsed[flag.slice(2)]=args[++i];
 }
 if(!['fixture','local'].includes(parsed.mode))throw Error('Only local or fixture modes are supported');
 if(!parsed.data||!path.isAbsolute(parsed.data))throw Error('An existing absolute external data directory is required');
 if(parsed.mode==='local'&&!parsed.model)throw Error('Explicit local Ollama model is required');
 if(parsed.mode==='fixture'&&parsed.model)throw Error('Fixture mode cannot request an AI model');
 if(parsed.task&&!/^(?:auto|JOB-\d{3})$/.test(parsed.task))throw Error('Only preconfigured Brain job IDs can be selected');
 return {mode:parsed.mode,model:parsed.model||null,task:parsed.task||'auto',
  data:parsed.data,watch:parsed.watch===true};
}
function git(root,...args){
 const env={PATH:process.env.PATH||'/usr/local/bin:/usr/bin:/bin'};
 if(process.env.SystemRoot)env.SystemRoot=process.env.SystemRoot;
 return execFileSync('git',['--no-replace-objects',...args],{cwd:root,env,encoding:'utf8',timeout:10000,
  maxBuffer:128000,stdio:['ignore','pipe','pipe']});
}
function checkoutSnapshot(root){
 const resolved=fs.realpathSync(root);
 if(fs.realpathSync(path.resolve(git(resolved,'rev-parse','--show-toplevel').trim()))!==resolved)
  throw Error('Agent must run from the intended checkout');
 if(git(resolved,'branch','--show-current').trim()!=='brain/independent-lab')
  throw Error('Agent refuses writes/operations outside brain/independent-lab');
 if(git(resolved,'status','--porcelain','--untracked-files=normal').trim())
  throw Error('Agent refuses dirty checkout; use clean committed source');
 const sha=git(resolved,'rev-parse','HEAD').trim();
 if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Invalid source SHA');
 return {root:resolved,sha,readSource:file=>{
  if(typeof file!=='string'||!/^brain\/(?:core|bin|adapters)\/[a-z0-9-]+\.cjs$/.test(file))
   throw Error('Target path not allowed');
  return git(resolved,'show',sha+':'+file);
 }};
}
function localMemory(){
 const base=path.join(__dirname,'..','memory');
 const file=n=>JSON.parse(fs.readFileSync(path.join(base,n),'utf8'));
 return {config:file('agent-jobs.json'),board:file('task-board.json'),lessons:file('lessons.json')};
}
async function runIteration(options,{
 snapshot=()=>checkoutSnapshot(path.resolve(__dirname,'../..')),
 memory=localMemory,historyLoader=readHistory,saver=saveOutcome,
 runner=runAgentOnce,localProbe=inspect,localProvider=createLocalModel
}={}){
 const source=snapshot();
 const root=ensureDir(options.data,source.root);
 const release=acquireDataLock(root,'worker');
 try{
 const history=historyLoader(options.data);
 const mem=memory();
 const provider=options.mode==='fixture'?Object.freeze({
  kind:'local-ollama',
  async generate(){return JSON.stringify(selfTestCandidate(source.sha));}
 }):localProvider({model:options.model});
 const result=await runner({...mem,history,sourceSha:source.sha,
  repoRoot:source.root,readSource:source.readSource,mode:options.mode,
  model:options.model,task:options.task,provider,probe:localProbe});
 if(result.status==='NO_ELIGIBLE_JOB'){
  return {...result,persisted:false,performance:evaluatePerformance(history)};
 }
 const saved=saver({dataDir:options.data,repoRoot:source.root,outcome:result});
 const updated=historyLoader(options.data);
 return {...result,persisted:true,reportPath:saved.reportPath,
  performance:evaluatePerformance(updated)};
 }finally{release();}
}
function main(args=process.argv.slice(2),dependencies={}){
 const options=parseArgs(args);
 let active=false;
 const execute=async()=>{
  if(active)return;
  active=true;
  try{
   const result=await runIteration(options,dependencies);
   process.stdout.write(JSON.stringify(result,null,2)+'\n');
   return result;
  }catch{
   // Secrets and model text must never be surfaced in logs by this boundary.
   process.stderr.write('Brian agent failed closed; inspect checkout, Docker and external data directory.\n');
   process.exitCode=1;
  }finally{active=false;}
 };
 if(options.watch){
  process.stdout.write('Brian agent is scheduled every hour while this terminal and machine remain running.\n');
  void execute();
  return setInterval(()=>{void execute();},60*60*1000);
 }
 return execute().then(result=>{
  if(result&&result.status.startsWith('BLOCKED'))process.exitCode=2;
  return result;
 });
}
if(require.main===module){
 try{const running=main();if(running?.catch)void running.catch(()=>{process.exitCode=1;});}
 catch{process.stderr.write('Brian agent rejected configuration: see command documentation.\n');process.exitCode=1;}
}
module.exports={parseArgs,checkoutSnapshot,localMemory,runIteration,main};
