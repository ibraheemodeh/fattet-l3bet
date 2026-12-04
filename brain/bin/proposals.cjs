#!/usr/bin/env node
'use strict';
// Live proposal-only run: reads GitHub, prints recommendations, never writes source.
const fs=require('node:fs');
const path=require('node:path');
const {auditGithub}=require('../adapters/github-live.cjs');
const {planFromAudit}=require('../core/proposal-engine.cjs');
function loadPolicy(){
 return JSON.parse(fs.readFileSync(path.join(__dirname,'../memory/owner-directives.json'),'utf8'));
}
async function main(args=process.argv.slice(2),options={}){
 if(args.length)throw Error('Usage: node brain/bin/proposals.cjs');
 const audit=await (options.auditGithub||auditGithub)({token:options.token===undefined?(process.env.GITHUB_TOKEN||''):options.token});
 const plan=planFromAudit(audit,options.policy||loadPolicy());
 process.stdout.write(JSON.stringify(plan,null,2)+'\n');
 if(process.env.GITHUB_STEP_SUMMARY){
  const lines=['','### Brian proposal-only review','',
    'Status: '+plan.status+' — '+plan.proposals.length+' pending proposal(s).',''];
  for(const p of plan.proposals)
   lines.push('- '+p.priority+' '+p.branch+' @ '+p.sourceSha.slice(0,12)+': '+p.evidenceState+' — '+p.instruction);
  lines.push('','No code writes, pull requests, releases, approvals or merges were performed.','');
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n'));
 }
 return plan;
}
if(require.main===module)main().catch(err=>{
 console.error('Brian proposal run failed: '+err.message);
 process.exitCode=1;
});
module.exports={main,loadPolicy};
