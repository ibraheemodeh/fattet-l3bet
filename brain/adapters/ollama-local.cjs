'use strict';
// Explicitly local, user-hosted Ollama model adapter. This file does not install
// a model, grant runtime permissions, contact external APIs, or write GitHub.
const ENDPOINT='http://127.0.0.1:11434/api/generate';
const MODEL=/^[A-Za-z0-9][A-Za-z0-9_.:\/-]{0,79}$/;
function createLocalModel({model,fetchImpl=globalThis.fetch,timeoutMs=90000}={}){
 if(typeof model!=='string'||!MODEL.test(model)||model.includes('..')||model.includes('//'))
  throw Error('Invalid local Ollama model name');
 if(typeof fetchImpl!=='function')throw Error('A fetch function is required');
 if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>120000)
  throw Error('Invalid Ollama timeout');
 return Object.freeze({
  kind:'local-ollama',
  async generate(prompt){
   if(typeof prompt!=='string'||Buffer.byteLength(prompt,'utf8')>24000||!prompt.trim())
    throw Error('Invalid Ollama prompt size');
   const response=await fetchImpl(ENDPOINT,{
    method:'POST',
    headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({model,prompt,format:'json',stream:false,options:{temperature:0.1,num_predict:2048}}),
    redirect:'error',credentials:'omit',signal:AbortSignal.timeout(timeoutMs)
   });
   if(!response||!response.ok)throw Error('Ollama HTTP error: '+(response?.status||'unavailable'));
   const raw=await response.text();
   if(Buffer.byteLength(raw,'utf8')>128*1024)throw Error('Ollama response size exceeded');
   let data;
   try{data=JSON.parse(raw);}catch{throw Error('Invalid Ollama JSON response');}
   if(data?.done!==true||typeof data.response!=='string'||!data.response.trim())
    throw Error('Ollama response incomplete or invalid');
   if(Buffer.byteLength(data.response,'utf8')>65536)throw Error('Ollama generated response size exceeded');
   return data.response;
  }
 });
}
module.exports={createLocalModel,ENDPOINT};
