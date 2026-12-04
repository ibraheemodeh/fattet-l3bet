#!/usr/bin/env node
'use strict';
// Simulated model -> schema check -> Docker-isolated sandbox, no network or API key.
const {runFixture}=require('../core/repair-pipeline.cjs');
const {selfTestCandidate}=require('../core/sandbox-evaluate.cjs');
async function main(args=process.argv.slice(2)){
 if(args.length!==3||args[0]!=='--source-sha'||args[2]!=='--fixture')
  throw Error('Usage: node brain/bin/repair-lab.cjs --source-sha FULL_SHA --fixture');
 const sourceSha=args[1];
 const provider={kind:'fixture',async generate(prompt){
  if(prompt.baseSha!==sourceSha)throw Error('Fixture source mismatch');
  return JSON.stringify(selfTestCandidate(sourceSha));
 }};
 const result=await runFixture({root:process.cwd(),sourceSha,provider});
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 if(result.result!=='PASS')process.exitCode=1;
 return result;
}
if(require.main===module)main().catch(err=>{
 console.error('Mock model experiment failed: '+err.message);
 process.exitCode=1;
});
module.exports={main};
