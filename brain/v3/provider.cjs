'use strict';
const {createLocalModel}=require('../adapters/ollama-local.cjs');
const {FIELDS}=require('../team/program-tree.cjs');
async function connect(model,fetchImpl=globalThis.fetch){
 if(model==='fixture')return {identity:'fixture',generate:async(prompt,role)=>({
  text:JSON.stringify({decision:'OK',summary:'Simulated handoff for '+role,note:'Simulation only',...(prompt.includes('Include "tree"')?{tree:Object.fromEntries(FIELDS.map(k=>[k,'Fixture only: '+k]))}:{}),...(role.startsWith('review:')?{reviewVersion:JSON.parse(prompt.split('\n').at(-1)).reviewVersion}:{})})})};
 const {localName,registry}=require('../adapters/local-registry.cjs');
 if(!localName(model))throw Error('Local model required');
 const digest=(await registry(fetchImpl)).get(model);
 if(!digest)throw Error('Choose an installed local model with exact tag');
 const client=createLocalModel({model,expectedDigest:digest,fetchImpl,maxPromptBytes:56000,numPredict:8192});
 return {identity:model+'@'+digest,generate:prompt=>client.generateDetailed(prompt)};
}
module.exports={connect};
