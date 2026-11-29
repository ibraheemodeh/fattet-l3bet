#!/usr/bin/env node
'use strict';
/*
 * Machine-enforced 50-game final acceptance checker.
 *
 * Default: verifies the evidence registry is internally valid and cannot
 * accidentally claim offline acceptance without its offline gates.
 * --strict requires 50 game offline approvals. Hosted/public online is
 * tracked separately and DOES NOT block Games 05-50 from being audited.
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
 const unresolved=Array.isArray(row.knownRulesDiffs)?row.knownRulesDiffs:[];
 const missing=required===null?['RULE_SET_NOT_AUDITED',...unresolved]:[...required.filter(g=>!row.checks[g]),...unresolved];
 const earnedOffline=required!==null&&missing.length===0;
 if(row.checks.officialRulesSource)assert.ok(row.referenceUrl?.startsWith('https://blog.jawaker.com/'),row.id+' missing official source');
 assert.equal(typeof row.offlineAccepted,'boolean','missing offlineAccepted '+row.id);
 assert.equal(row.offlineAccepted,earnedOffline,
   'offline approval has missing checks '+row.id+' / '+missing.join(','));
 // Hosted online is a separate release gate, postponed until the 50 games
 // are finished; it must NEVER be treated as an offline prerequisite.
 const earnedOnline=gates.every(g=>row.checks[g]===true);
 assert.equal(row.fullAccepted,earnedOnline,
   'full online release claim has missing hosted/security checks '+row.id);
 if(row.fullAccepted)full++;
 if(row.offlineAccepted)offline++;else pending.push({id:row.id,missing:missing.length});
 if(row.status==='HARD_BLOCKED')blocked++;
 if(!row.referenceUrl)sourceMissing++;
 if(i<4){
   assert.ok(row.referenceUrl?.startsWith('https://blog.jawaker.com/'));
   assert.equal(row.status,'FINAL_ACCEPTED_OFFLINE_WEB');
   assert.equal(row.offlineAccepted,true,'Games 01-04 must pass local acceptance');
 }
 if(i===4){
   assert.equal(row.status,row.offlineAccepted?'FINAL_ACCEPTED_OFFLINE_WEB':'IN_PROGRESS_OFFLINE');
   assert.ok(ledger.games.slice(0,4).every(x=>x.offlineAccepted),
     'Game05 may only start after first four local approvals');
   assert.ok(row.referenceUrl?.startsWith('https://blog.jawaker.com/'));
 }
 if(i>=5){
   // The next game may be opened only after its immediate predecessor has
   // EARNED offline acceptance. Unlike the obsolete Game05 hard-stop, this
   // does not freeze all Games 06-50. It rejects skipping games and false PASS.
   if(row.requiredGates!==null){
     // Owner explicitly approved simultaneous work on Game07 Trix and
     // Game08 Hand. The pair may open once Game06 is accepted, but Game09
     // cannot open before BOTH 07 and 08 have completed offline acceptance.
     const prerequisites=i===7?[5]:i===8?[6,7]:[i-1];
     for(const previous of prerequisites)
       assert.equal(ledger.games[previous].offlineAccepted,true,
         'cannot audit Game '+(i+1)+' before acceptance of Game '+(previous+1));
     assert.ok(row.referenceUrl?.startsWith('https://blog.jawaker.com/'),
       'active game must have a published rules reference');
     assert.equal(row.status,row.offlineAccepted?
       'FINAL_ACCEPTED_OFFLINE_WEB':'IN_PROGRESS_OFFLINE');
   }else{
     assert.equal(row.offlineAccepted,false,'unaudited game accepted prematurely');
     assert.ok(gates.every(g=>row.checks[g]===false),'queued game falsely audited');
   }
 }

}
const firstFourReady=ledger.games.slice(0,4).every(x=>x.offlineAccepted);
assert.equal(firstFourReady,true,'first four offline acceptances must be complete');
console.log(JSON.stringify({
 total:ledger.games.length,officialSourceVerified:50-sourceMissing,
 offlineFinal:offline,hostedOnlineFull:full,blocked:blocked,
 notYetOfflineFinal:pending.length,firstFourOfflineFinal:firstFourReady,
 trackedGates:gates.length
},null,2));
console.log('PASS: offline acceptance registry is internally valid; Games 07/08 may run together; Game09 requires both PASS; no unjustified final approvals');
if(process.argv.includes('--strict')&&pending.length){
 console.error('OFFLINE_ACCEPTANCE_BLOCKED: '+pending.length+' games remain unapproved');
 for(const x of pending.slice(0,5))console.error(x.id+': '+x.missing+' acceptance gates missing');
 process.exitCode=1;
}
