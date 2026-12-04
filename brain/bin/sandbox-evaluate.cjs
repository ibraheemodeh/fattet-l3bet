#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {evaluate,selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
function main(argv=process.argv.slice(2),env=process.env){
 const shaArg=argv.indexOf('--source-sha');
 if(shaArg<0||!argv[shaArg+1])throw Error('Usage: sandbox-evaluate.cjs --source-sha SHA [--self-test | --candidate PATH]');
 const sha=argv[shaArg+1];
 const selfTest=argv.includes('--self-test');
 const fileArg=argv.indexOf('--candidate');
 if(selfTest===(fileArg>=0))throw Error('Choose exactly one of --self-test or --candidate PATH');
 const allowed=selfTest?3:4;
 if(argv.length!==allowed||!['--source-sha','--self-test','--candidate'].includes(argv[0])&&argv[0]!=='--source-sha')
  throw Error('Unsupported experiment options');
 let candidate;
 if(selfTest)candidate=selfTestCandidate(sha);
 else {
  if(!argv[fileArg+1])throw Error('Missing candidate JSON file');
  const candidatePath=path.resolve(argv[fileArg+1]);
  const info=fs.statSync(candidatePath);
  if(!info.isFile()||info.size>65536)throw Error('Candidate must be a JSON file of at most 64 KiB');
  candidate=JSON.parse(fs.readFileSync(candidatePath,'utf8'));
 }
 const report=evaluate({root:process.cwd(),candidate,sourceSha:sha});
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 if(report.status!=='PASS')process.exitCode=1;
 return report;
}
if(require.main===module){
 try{main();}catch(err){console.error('Experiment rejected: '+err.message);process.exitCode=1;}
}
module.exports={main};
