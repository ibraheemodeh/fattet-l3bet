'use strict';
// Explicitly local, installed models only. No cloud tags, downloads or external URLs.
// The server must independently be configured with its cloud features disabled.
const {localName,registry,DIGEST}=require('./local-registry.cjs');
const ENDPOINT='http://127.0.0.1:11434/api/generate';
function createLocalModel({model,fetchImpl=globalThis.fetch,timeoutMs=90000,expectedDigest=null,
 maxPromptBytes=24000,numPredict=2048}={}){
 if(!localName(model))throw Error('Invalid local Ollama model name');
 if(typeof fetchImpl!=='function')throw Error('A fetch function is required');
 if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>120000)throw Error('Invalid Ollama timeout');
 if(expectedDigest!==null&&(!DIGEST.test(expectedDigest)||/^0{64}$/.test(expectedDigest)))throw Error('Invalid local model digest');
 if(!Number.isInteger(maxPromptBytes)||maxPromptBytes<100||maxPromptBytes>56000||
  !Number.isInteger(numPredict)||numPredict<256||numPredict>8192)throw Error('Invalid local context limits');
 let pinned=expectedDigest;
 async function verify(){
  const tags=await registry(fetchImpl);
  const digest=tags.get(model);
  if(!digest||(pinned!==null&&pinned!==digest))throw Error('Installed local model or digest changed');
  pinned=digest;
 }
 async function generateDetailed(prompt){
  if(typeof prompt!=='string'||Buffer.byteLength(prompt,'utf8')>maxPromptBytes||!prompt.trim())
   throw Error('Invalid Ollama prompt size; complete input required');
  // Request a context size sufficient for the complete bounded input (conservative UTF-8
  // byte budget plus output and template allowance). Hardware/model may still decline.
  const needed=Buffer.byteLength(prompt,'utf8')+numPredict+512;
  const numCtx=[4096,8192,16384,32768,65536].find(n=>n>=needed);
  if(!numCtx)throw Error('Complete prompt exceeds local context budget');
  await verify();
  const response=await fetchImpl(ENDPOINT,{
   method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
   body:JSON.stringify({model,prompt,format:'json',stream:false,
    options:{temperature:0.1,num_predict:numPredict,num_ctx:numCtx}}),
   redirect:'error',credentials:'omit',signal:AbortSignal.timeout(timeoutMs)
  });
  if(!response?.ok)throw Error('Ollama HTTP error: '+(response?.status||'unavailable'));
  const raw=await response.text();
  if(Buffer.byteLength(raw,'utf8')>128*1024)throw Error('Ollama response size exceeded');
  let data;try{data=JSON.parse(raw);}catch{throw Error('Invalid Ollama JSON response');}
  if(data?.done!==true||typeof data.response!=='string'||!data.response.trim()||
   data.model!==model||data.done_reason==='length'||data.remote_model||data.remote_host||data.remote||data.cloud)
   throw Error('Ollama response incomplete, nonlocal or invalid');
  if(Buffer.byteLength(data.response,'utf8')>65536)throw Error('Ollama generated response size exceeded');
  await verify();
  const count=[data.prompt_eval_count,data.eval_count];
  const tokens=count.every(n=>Number.isSafeInteger(n)&&n>=0)&&Number.isSafeInteger(count[0]+count[1])?count[0]+count[1]:null;
  return {text:data.response,tokens};
 }
 return Object.freeze({kind:'local-ollama',generateDetailed,async generate(prompt){return (await generateDetailed(prompt)).text;}});
}
module.exports={createLocalModel,ENDPOINT};
