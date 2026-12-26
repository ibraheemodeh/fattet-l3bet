'use strict';
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const {FIELDS}=require('../team/program-tree.cjs');
async function connect(model,fetchImpl=globalThis.fetch){
 if(model==='fixture')return {identity:'fixture',generate:async(prompt,role)=>({
  text:JSON.stringify({decision:'OK',summary:'Simulated handoff for '+role,note:'Simulation only',...(prompt.includes('Include "tree"')?{tree:Object.fromEntries(FIELDS.map(k=>[k,'Fixture only: '+k]))}:{}),...(role.startsWith('review:')?{reviewVersion:JSON.parse(prompt.split('\n').at(-1)).reviewVersion}:{})})})};
 if(!/^[\w.:-]{1,75}$/.test(model)||/cloud/i.test(model))throw Error('Local model required');
 const response=await fetchImpl('http://127.0.0.1:11434/api/tags',
  {method:'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(4000)});
 if(!response.ok)throw Error('Local registry unavailable');
 const matching=(await response.json()).models.find(m=>m.name===model);
 if(!matching||matching.remote_model||matching.remote_host||!matching.size||!(/^[0-9a-f]{64}$/.test(matching.digest)))
  throw Error('Choose an installed local model with exact tag');
 return {identity:model+'@'+matching.digest,async generate(prompt){
  let tokens=null;
  const client=createLocalModel({model,fetchImpl:async(url,options)=>{
   const res=await fetchImpl(url,options);
   if(!res.ok)return res;
   const raw=await res.text();
   if(Buffer.byteLength(raw)>131072)throw Error('Response too large');
   const data=JSON.parse(raw);
   if(data.model!==model||data.done_reason==='length'||data.remote_host||data.remote_model)throw Error('Unexpected model response');
   if([data.prompt_eval_count,data.eval_count].every(n=>Number.isSafeInteger(n)&&n>=0))
    tokens=data.prompt_eval_count+data.eval_count;
   return {ok:true,text:async()=>raw};
  }});
  const text=await client.generate(prompt);return {text,tokens};
 }};
}
module.exports={connect};
