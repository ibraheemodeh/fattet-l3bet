#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const {auditGithub}=require('../adapters/github-live.cjs');
function markdown(report){
 const lines=['## Brian read-only GitHub scout','',
  'Checked: '+report.checkedAt,'',
  '| Branch | HEAD | Required gate | State |','| --- | --- | --- | --- |'];
 for(const b of report.branches){
  for(const e of b.evidence)lines.push('| '+b.branch+' | '+b.headSha.slice(0,12)+' | '+e.name+' | '+e.state+' |');
 }
 lines.push('','**Result:** '+(report.accepted?'Required CI gates passed':'At least one required CI gate is not proven')+'',
  '','This report does not approve a game or make any code changes.','');
 return lines.join('\n');
}
async function main(args=process.argv.slice(2),env=process.env){
 if(args.some(a=>a!=='--strict'))throw Error('Usage: node brain/bin/scout.cjs [--strict]');
 const report=await auditGithub({token:env.GITHUB_TOKEN||''});
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 if(env.GITHUB_STEP_SUMMARY)fs.appendFileSync(env.GITHUB_STEP_SUMMARY,markdown(report));
 if(args.includes('--strict')&&!report.accepted)process.exitCode=2;
 return report;
}
if(require.main===module)main().catch(err=>{
 // Never print credentials or raw HTTP responses.
 console.error('Brian scout failed: '+err.message);
 process.exitCode=1;
});
module.exports={main,markdown};
