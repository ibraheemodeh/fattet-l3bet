#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {evaluate,selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
function verifyContainer({cwd=process.cwd(),uid=process.getuid?.(),mountinfo=null,interfaces=os.networkInterfaces(),marker=fs.existsSync('/.dockerenv')}={}){
 let text=mountinfo;
 if(text===null)try{text=fs.readFileSync('/proc/self/mountinfo','utf8');}catch{text='';}
 const readonly=where=>String(text).split('\n').some(line=>{
  const fields=line.split(' ');return fields[4]===where&&fields[5]?.split(',').includes('ro');
 });
 const loopback=Object.values(interfaces).flat().filter(Boolean).every(x=>x.internal===true);
 return marker===true&&cwd==='/workspace'&&uid===65534&&readonly('/')&&readonly('/workspace')&&readonly('/candidate.json')&&loopback;
}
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
  if(!verifyContainer())throw Error('Untrusted candidate requires the read-only no-network Docker runner');
  if(!argv[fileArg+1])throw Error('Missing candidate JSON file');
  const candidatePath=path.resolve(argv[fileArg+1]);
  if(candidatePath!=='/candidate.json')throw Error('Only mounted read-only candidate input is permitted');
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
module.exports={main,verifyContainer};
