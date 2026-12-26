'use strict';
// Brian effort allocation. No timers, model-weight training, network access, or hidden work.
const fs=require('node:fs'),path=require('node:path');
const FILE=path.join(__dirname,'..','memory','work-allocation.json');
const SHA=/^[a-f0-9]{40}$/;
const BRANCHES={games:'feature/rules-audit-50-20261126',brain:'brain/independent-lab'};
function readPolicy(file=FILE){return JSON.parse(fs.readFileSync(file,'utf8'));}
function validAllocation(p){
 const errors=[];const fail=(test,msg)=>{if(!test)errors.push(msg);};
 fail(p?.schemaVersion===1,'unknown allocation schema');
 fail(p?.allocation?.gamesPercent===90&&p?.allocation?.brainPercent===10,'work share must remain 90/10');
 fail(p?.allocation?.windowUnits===10,'rolling budget must use 10 units');
 fail(Array.isArray(p?.cycles)&&p.cycles.length<=1000,'cycles must be a bounded array');
 const ids=new Set(),proofs=new Set();
 for(const c of (Array.isArray(p?.cycles)?p.cycles:[])){
  if(!c||typeof c!=='object'||Array.isArray(c)){errors.push('cycle must be an object');continue;}
  fail(typeof c.id==='string'&&/^cycle-[0-9]{4,}$/.test(c.id),'cycle id invalid');
  fail(!ids.has(c.id),'duplicate cycle');
  ids.add(c.id);
  fail(typeof c.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(c.date)&&Number.isFinite(Date.parse(c.date))&&new Date(c.date).toISOString().slice(0,10)===c.date,'cycle date invalid');
  fail(typeof c.note==='string'&&c.note.trim().length>=12,'cycle note missing');
  for(const k of ['games','brain']){
   const e=c[k];
   fail(Number.isSafeInteger(e?.units)&&e.units>=0&&e.units<=1000,'invalid '+k+' effort units');
   fail(Array.isArray(e?.proof)&&e.proof.length<=1000&& (e.units===0?e.proof.length===0:e.proof.length>0),'missing or contradictory '+k+' evidence');
   for(const item of (Array.isArray(e?.proof)?e.proof:[])){
    fail(item?.branch===BRANCHES[k],k+' proof wrong branch');
    fail(SHA.test(item?.sha||'')&&!/^0{40}$/.test(item.sha),k+' proof SHA invalid');
    fail(typeof item?.description==='string'&&item.description.trim().length>=12,k+' proof description missing');
    if(SHA.test(item?.sha||'')){
     const evidenceKey=item.sha;
     fail(!proofs.has(evidenceKey),'duplicate work evidence');
     proofs.add(evidenceKey);
    }
   }
  }
 }
 return {ok:errors.length===0,errors};
}
function summary(p){
 const v=validAllocation(p);
 if(!v.ok)throw Error('Invalid effort ledger: '+v.errors.join('; '));
 const gamesUnits=p.cycles.reduce((sum,c)=>sum+c.games.units,0);
 const brainUnits=p.cycles.reduce((sum,c)=>sum+c.brain.units,0);
 const totalUnits=gamesUnits+brainUnits;
 const plannedBrainUnits=gamesUnits/9;
 // Exact 10% in a ten-unit window; don't fake precision for partial windows.
 const remainingBrainUnits=Math.max(0,Math.ceil(plannedBrainUnits-brainUnits-1e-9));
 // If Brian effort exceeds 10%, estimate the additional game effort required to restore 9:1.
 const remainingGamesUnits=Math.max(0,9*brainUnits-gamesUnits);
 return {gamesUnits,brainUnits,totalUnits,actualBrainPercent:totalUnits?Math.round(brainUnits*10000/totalUnits)/100:null,targetBrainPercent:10,remainingBrainUnits,remainingGamesUnits,measurement:'self-reported estimated effort; not telemetry',metTarget:totalUnits>0&&brainUnits*10===totalUnits};
}
function suggestedBudget(totalUnits=10){
 if(!Number.isInteger(totalUnits)||totalUnits<1||totalUnits>1000)throw Error('totalUnits must be an integer 1..1000');
 return {totalUnits,gamesEquivalent:totalUnits*0.9,brainEquivalent:totalUnits*0.1,note:'Work shares are targets across repeated cycles; fractional units roll forward.'};
}
function addCycle(p,c){
 const copy=JSON.parse(JSON.stringify(p));
 copy.cycles.push(c);
 const v=validAllocation(copy);
 if(!v.ok)throw Error('Rejected cycle: '+v.errors.join('; '));
 return copy;
}
module.exports={readPolicy,validAllocation,summary,suggestedBudget,addCycle};
