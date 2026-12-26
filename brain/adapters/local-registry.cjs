'use strict';
// Loopback is not proof that inference is local: Ollama also exposes cloud tags.
const ENDPOINT='http://127.0.0.1:11434/api/tags';
const NAME=/^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,79}$/;
const DIGEST=/^[a-f0-9]{64}$/;
function localName(name){
 return typeof name==='string'&&NAME.test(name)&&!name.includes('..')&&!name.includes('//')&&!/cloud|ollama\.com/i.test(name);
}
function localModels(data){
 if(!Array.isArray(data?.models)||data.models.length>500)throw Error('Invalid local model registry');
 const found=new Map(),duplicates=new Set(),seen=new Set();
 for(const m of data.models){
  if(typeof m?.name==='string'){if(seen.has(m.name))duplicates.add(m.name);seen.add(m.name);}
  if(!localName(m?.name)||m.remote_model||m.remote_host||m.remote||m.cloud||
   !Number.isSafeInteger(m.size)||m.size<=0||!DIGEST.test(m.digest||'')||/^0{64}$/.test(m.digest))continue;
  found.set(m.name,m.digest);
 }
 for(const name of duplicates)found.delete(name);
 return found;
}
async function registry(fetchImpl=globalThis.fetch,timeoutMs=4000){
 let response;
 try{response=await fetchImpl(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',
  signal:AbortSignal.timeout(timeoutMs),headers:{Accept:'application/json'}});}
 catch{const e=Error('Local registry unavailable');e.code='OFFLINE';throw e;}
 if(!response?.ok){const e=Error('Local registry HTTP error');e.code='UNAVAILABLE';throw e;}
 const raw=await response.text();
 if(Buffer.byteLength(raw)>65536)throw Error('Local model list too large');
 let data;try{data=JSON.parse(raw);}catch{throw Error('Malformed local model list');}
 return localModels(data);
}
module.exports={ENDPOINT,localName,localModels,registry,DIGEST};
