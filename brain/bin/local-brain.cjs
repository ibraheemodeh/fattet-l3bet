#!/usr/bin/env node
'use strict';
// User-invoked local AI reasoning only: reads one approved Brian file, writes a
// candidate JSON outside the checkout, and never executes or pushes that patch.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const {generateLocalCandidate}=require('../core/local-brain.cjs');
const USAGE='Usage: node brain/bin/local-brain.cjs --model LOCAL_MODEL --issue "BUG DESCRIPTION" --target brain/adapters/file.cjs --out /absolute/path/candidate.json';
function parseArgs(args){
 if(!Array.isArray(args)||args.length!==8)throw Error(USAGE);
 const fields={},keys=new Set(['--model','--issue','--target','--out']);
 for(let i=0;i<args.length;i+=2){
  const key=args[i],value=args[i+1];
  if(!keys.has(key))throw Error('Unknown option: '+key+'; '+USAGE);
  if(fields[key]!==undefined)throw Error('Duplicate option: '+key);
  if(typeof value!=='string'||!value.trim()||value.startsWith('--'))
   throw Error('Missing argument: '+key);
  fields[key]=value;
 }
 if(Object.keys(fields).length!==4)throw Error('Missing required setting: '+USAGE);
 if(!path.isAbsolute(fields['--out']))throw Error('Output must be an absolute path outside the repository');
 return {model:fields['--model'],issue:fields['--issue'],
  target:fields['--target'],output:fields['--out']};
}
function gitValue(root,...args){
 return execFileSync('git',['--no-replace-objects',...args],{cwd:root,encoding:'utf8',timeout:5000,
  env:{PATH:process.env.PATH||'/usr/local/bin:/usr/bin:/bin'},stdio:['ignore','pipe','pipe']}).trim();
}
async function main(args=process.argv.slice(2)){
 const {model,issue,target,output}=parseArgs(args);
 const root=path.resolve(__dirname,'../..'),realRoot=fs.realpathSync(root);
 if(gitValue(root,'branch','--show-current')!=='brain/independent-lab')
  throw Error('Checkout must be on brain/independent-lab, never main or the games branch');
 if(gitValue(root,'status','--porcelain','--untracked-files=normal'))throw Error('Use a clean committed Brain checkout');
 const sha=gitValue(root,'rev-parse','HEAD');
 if(!/^[0-9a-f]{40}$/.test(sha))throw Error('Git checkout has an invalid HEAD SHA');
 if(typeof target!=='string'||!/^[a-z0-9/_-]+\.cjs$/.test(target))
  throw Error('Unsupported source file target');
 const full=path.join(realRoot,target);
 const file=fs.lstatSync(full);
 if(!file.isFile()||file.isSymbolicLink())throw Error('Target must be a regular source file');
 const actual=fs.realpathSync(full);
 if(!actual.startsWith(realRoot+path.sep))throw Error('Target escapes repository checkout');
 if(file.size>12000)throw Error('Source file exceeds local brain input limit');
 const outDir=fs.realpathSync(path.dirname(output));
 if(outDir===realRoot||outDir.startsWith(realRoot+path.sep))
  throw Error('Candidate output must be outside the Git repository');
 const provider=createLocalModel({model});
 const proposal=await generateLocalCandidate({
  sourceSha:sha,targetPath:target,sourceText:execFileSync('git',['--no-replace-objects','show',sha+':'+target],{cwd:root,encoding:'utf8',timeout:5000,env:{PATH:process.env.PATH||'/usr/local/bin:/usr/bin:/bin'},stdio:['ignore','pipe','pipe']}),issue,provider
 });
 fs.writeFileSync(output,JSON.stringify(proposal,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log(JSON.stringify({
  status:'PROPOSAL_ONLY',localModel:model,sourceSha:sha,output,
  changedPaths:proposal.changes.map(x=>x.path),
  tested:false,codePushed:false,prCreated:false,approvedForMerge:false
 },null,2));
 return proposal;
}
if(require.main===module)main().catch(e=>{
 console.error('Brian local model failed: '+e.message);
 process.exitCode=1;
});
module.exports={parseArgs,main};
