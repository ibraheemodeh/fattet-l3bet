'use strict';
// Parse a model's untrusted reply as a narrowly-scoped, SHA-pinned patch proposal.
// This parser is not a security sandbox: only evaluate proposals in the no-network job.
const {validateCandidate}=require('./experiment-gate.cjs');
const TOP_KEYS=new Set(['schemaVersion','repository','branch','baseSha','changes']);
const CHANGE_KEYS=new Set(['path','before','after']);
function decodeCandidate(raw,sourceSha){
 if(typeof raw!=='string'||Buffer.byteLength(raw,'utf8')>65536)
  throw Error('Model JSON size must be at most 65536 bytes');
 let candidate;
 try{candidate=JSON.parse(raw);}
 catch{throw Error('Expected plain JSON object from model');}
 if(!candidate||typeof candidate!=='object'||Array.isArray(candidate))
  throw Error('Model candidate must be a JSON object');
 for(const key of Object.keys(candidate)){
  if(!TOP_KEYS.has(key))throw Error('Model output unexpected key: '+key);
 }
 if(Array.isArray(candidate.changes)){
  for(const change of candidate.changes){
   if(change&&typeof change==='object'&&!Array.isArray(change)){
    for(const key of Object.keys(change)){
     if(!CHANGE_KEYS.has(key))throw Error('Model change unexpected key: '+key);
    }
    // Cheap defense-in-depth only: the Docker sandbox is the enforcement boundary.
    const after=change.after;
    if(typeof after==='string'&&/\b(?:eval|Function)\s*\(|(?:child_process|process\s*\.\s*env|execSync|spawnSync|import\s*\()/i.test(after))
     throw Error('Model output contains a dangerous code token');
   }
  }
 }
 const gate=validateCandidate(candidate,sourceSha);
 if(!gate.ok)throw Error('Model candidate invalid: '+gate.errors.join('; '));
 return candidate;
}
module.exports={decodeCandidate};
