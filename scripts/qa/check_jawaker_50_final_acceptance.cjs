#!/usr/bin/env node
'use strict';
/*
 * Machine-enforced 50-game final acceptance checker.
 *
 * Default: verifies the evidence registry is internally valid and cannot
 * accidentally claim a final approval without all ten gates.
 * --strict: returns nonzero until EVERY listed game has ten evidence gates.
 *
 * This is an acceptance PROOF CHECK, not a simulation of missing gameplay.
 */
const assert=require('node:assert/strict');
const ledger=require('../../docs/jawaker-50-acceptance-machine-register.json');
const catalog=require('../../src/catalog.js');
assert.equal(ledger.schemaVersion,1);
assert.equal(ledger.games.length,50);
assert.equal(catalog.length,50);
assert.equal(ledger.finalAcceptanceRequires.length,10);
const gates=ledger.finalAcceptanceRequires;
const seen=new Set();
let full=0,offline=0,blocked=0,sourceMissing=0;
const pending=[];
for(let i=0;i<50;i++){
 const row=ledger.games[i],game=catalog[i];
 assert.equal(row.number,i+1);
 assert.equal(row.id,game.id);
 assert.equal(row.name,game.name);
 assert.ok(!seen.has(row.id),'duplicate game ID '+row.id);
 seen.add(row.id);
 assert.ok(row.checks&&typeof row.checks==='object');
 assert.equal(typeof row.fullAccepted,'boolean');
 for(const gate of gates)
   assert.equal(typeof row.checks[gate],'boolean',
     'missing evidence flag '+row.id+' / '+gate);
 const required=row.requiredGates;
 if(required!==null){
   assert.ok(Array.isArray(required)&&required.length>0);
   assert.ok(required.every(g=>gates.includes(g)),row.id+' unknown gate');
 }
 const missing=required===null?['RULE_SET_NOT_AUDITED']:required.filter(g=>!row.checks[g]);
 assert.equal(row.fullAccepted,required!==null&&missing.length===0,
   'game '+row.id+' claims acceptance with missing evidence: '+missing.join(','));
 if(row.fullAccepted)full++;else pending.push({id:row.id,missing:missing.length});
 if(row.status.startsWith('OFFLINE_FINAL'))offline++;
 if(row.status==='HARD_BLOCKED')blocked++;
 if(!row.referenceUrl)sourceMissing++;
 if(i<4){
   assert.ok(row.referenceUrl?.startsWith('https://blog.jawaker.com/'));
   assert.equal(row.checks.secureHostedHttpsPublic,false,
    'public HTTPS deployment has not been evidenced');
 }
 if(i>=4&&!ledger.games.slice(0,4).every(x=>x.fullAccepted)){
   if(i===4)assert.equal(row.status,'HARD_BLOCKED');
   assert.equal(row.requiredGates,null,'locked game must not be pre-audited');
   assert.equal(row.fullAccepted,false,'blocked game accepted prematurely');
   assert.ok(gates.every(g=>row.checks[g]===false),'games 05-50 are not audited');
 }
}
const firstFourReady=ledger.games.slice(0,4).every(x=>x.fullAccepted);
if(!firstFourReady)assert.equal(ledger.games[4].status,'HARD_BLOCKED');
console.log(JSON.stringify({
 total:ledger.games.length,officialSourceVerified:50-sourceMissing,
 offlineFinal:offline,fullAccepted:full,blockedGame05:blocked,
 notYetFull:pending.length,firstFourFull:firstFourReady,
 mandatoryGates:gates.length
},null,2));
console.log('PASS: machine acceptance registry is internally valid; no unsupported final approvals');
if(process.argv.includes('--strict')&&pending.length){
 console.error('FINAL_ACCEPTANCE_BLOCKED: '+pending.length+' games remain unapproved');
 for(const x of pending.slice(0,5))console.error(x.id+': '+x.missing+' acceptance gates missing');
 process.exitCode=1;
}
