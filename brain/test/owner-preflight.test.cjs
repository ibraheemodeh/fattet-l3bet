'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {buildPreflight}=require('../core/owner-preflight.cjs');
const lessons=require('../memory/lessons.json'),incidents=require('../memory/open-incidents.json'),board=require('../memory/task-board.json');
const {main}=require('../bin/owner-preflight.cjs');
const owner={ok:true,revision:5,finalTarneebVerified:true,status:'VERIFIED_OWNER_REFERENCE',observedBlobSha:'a'.repeat(40),approvedGames:[1,2,3,4,5,6],nextGame:7};
test('Game07 remains owner-pending even when Brain and owner reference are valid',()=>{
 const report=buildPreflight({gameNumber:7,ownerAudit:owner,incidents,lessons,board});
 assert.equal(report.ownerApprovedOffline,false);
 assert.equal(report.awaitingOwnerApproval,true);
 assert.equal(report.automaticApproval,false);
 assert.equal(report.approvedForRelease,false);
 assert.equal(report.nextAwaitingOwner,7);
 assert.ok(report.regressionChecklist.some(x=>x.includes('Chromium')));
});
test('Owner-accepted game with uncovered P0 timer is not UAT ready',()=>{
 const report=buildPreflight({gameNumber:5,ownerAudit:owner,incidents,lessons,board});
 assert.equal(report.ownerApprovedOffline,true);
 assert.equal(report.suggestedGameWorkAllowed,false);
 assert.equal(report.readyForOwnerUat,false);
 assert.ok(report.unresolved.some(x=>x.priority==='P0'));
 assert.ok(report.regressionChecklist.some(x=>x.includes('30-second')));
});
test('stale owner snapshot and forged work records are rejected before planning',()=>{
 const args={gameNumber:7,ownerAudit:{...owner,ok:false},incidents,lessons,board};
 assert.throws(()=>buildPreflight(args),/Live owner source/);
 args.ownerAudit=owner;
 const broken=JSON.parse(JSON.stringify(incidents));
 broken.records[1].status='VERIFIED_LESSON';
 assert.throws(()=>buildPreflight({...args,incidents:broken}),/Invalid incident/);
});
test('preflight never broadens scope or accidentally approves games 8-50',()=>{
 const report=buildPreflight({gameNumber:8,ownerAudit:owner,incidents,lessons,board});
 assert.equal(report.suggestedGameWorkAllowed,false);
 assert.equal(report.ownerApprovedOffline,false);
 assert.equal(report.mergeAuthorized,false);
 assert.throws(()=>buildPreflight({gameNumber:51,ownerAudit:owner,incidents,lessons,board}),/Invalid game/);
});
test('CLI rejects unsafe arguments before calling remote GitHub',async()=>{
 await assert.rejects(main(['--game','0'],{verify:async()=>{throw Error('Should not fetch')}}),/Usage/);
});

test('preflight cannot use register-only evidence without final Tarneeb proof',()=>{
 assert.throws(()=>buildPreflight({gameNumber:7,ownerAudit:{...owner,finalTarneebVerified:false},incidents,lessons,board}),/Live owner source/);
});
