#!/usr/bin/env node
'use strict';
// Check whether a FREE, user-hosted Ollama model is actually available.
// No paid API, secrets, model download, or remote URL can be specified.
const ENDPOINT='http://127.0.0.1:11434/api/tags';
async function inspect({fetchImpl=globalThis.fetch,timeoutMs=3000}={}){
 if(typeof fetchImpl!=='function')throw Error('fetch implementation required');
 if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>10000)throw Error('Invalid timeout');
 let response;
 try{
  response=await fetchImpl(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',
   signal:AbortSignal.timeout(timeoutMs),headers:{Accept:'application/json'}});
 }catch{
  return {status:'OFFLINE',modelConnected:false,paidApiCalls:0,
   recommendation:'Install Ollama locally and run a lightweight model; no billed API is enabled.'};
 }
 if(!response?.ok)return {status:'UNAVAILABLE',modelConnected:false,paidApiCalls:0};
 const raw=await response.text();
 if(Buffer.byteLength(raw,'utf8')>65536)throw Error('Local model list too large');
 let data;try{data=JSON.parse(raw)}catch{throw Error('Malformed local model list')}
 if(!Array.isArray(data?.models)||data.models.length>500)throw Error('Invalid local model registry');
 const models=data.models.map(m=>m?.name).filter(n=>typeof n==='string'&&/^[a-zA-Z0-9._:/-]{1,80}$/.test(n));
 return {status:models.length?'READY':'NO_MODELS',modelConnected:models.length>0,
  models,paidApiCalls:0,
  note:'Only availability on this computer was checked; no reasoning or model quality test was run.'};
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
