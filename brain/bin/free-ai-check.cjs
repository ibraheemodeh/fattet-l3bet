#!/usr/bin/env node
'use strict';
// Check whether a FREE, user-hosted Ollama model is actually available.
// No paid API, secrets, model download, or remote URL can be specified.
const {ENDPOINT,registry}=require('../adapters/local-registry.cjs');
async function inspect({fetchImpl=globalThis.fetch,timeoutMs=3000}={}){
 if(typeof fetchImpl!=='function')throw Error('fetch implementation required');
 if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>10000)throw Error('Invalid timeout');
 let models;
 try{models=[...(await registry(fetchImpl,timeoutMs)).keys()];}catch(e){
  if(e.code==='OFFLINE'||e.code==='UNAVAILABLE')return {status:e.code,modelConnected:false,paidApiCalls:0,
   recommendation:'Install a local model and keep Ollama cloud disabled.'};
  throw e;
 }
 return {status:models.length?'READY':'NO_MODELS',modelConnected:models.length>0,
  models,paidApiCalls:0,note:'Local registry/digest availability only; no reasoning or model quality test was run.'};
}
async function main(args=process.argv.slice(2)){
 if(args.length)throw Error('Usage: node brain/bin/free-ai-check.cjs');
 const report=await inspect();
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 if(!report.modelConnected)process.exitCode=2;
 return report;
}
if(require.main===module)main().catch(e=>{
 console.error('Brian free AI check failed: '+e.message);process.exitCode=1;
});
module.exports={inspect,main,ENDPOINT};
