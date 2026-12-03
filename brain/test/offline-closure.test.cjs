'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {assessOffline,workflowNames}=require('../core/offline-closure.cjs');
const sha='c2d2c98847a086490ef1f26117cb6886af8d6993';
const successRuns=workflowNames.map((name,id)=>({id:100+id,name,head_sha:sha,status:'completed',conclusion:'success'}));
const approved={game:2,sourceSha:sha,ruleOraclePassed:true,sameShaHtmlPublished:true,postAcceptanceCodeAudit:true,mobileBidGeometryPassed:true,testedViewportCount:13,ownerUxApproved:true,ownerUxEvidence:'Explicitly accepted by owner on recorded chat'};
test('all independent gates and owner approval are required for offline closure',()=>{
 const r=assessOffline(approved,successRuns);
 assert.equal(r.offlineClosed,true);
 assert.equal(r.productionAccepted,false);
 assert.deepEqual(r.blocked,[]);
});
test('Game02 remains unapproved even when all tests pass but owner has not accepted UX',()=>{
 const r=assessOffline({...approved,ownerUxApproved:false,ownerUxEvidence:''},successRuns);
 assert.equal(r.offlineClosed,false);
 assert.ok(r.blocked.some(x=>x.includes('owner UX')));
});
test('mixed-source and cancelled GitHub runs never satisfy same-SHA CI',()=>{
 const other=successRuns.map((r,i)=>i===1?{...r,head_sha:'f'.repeat(40)}:r);
 assert.equal(assessOffline(approved,other).offlineClosed,false);
 const cancelled=successRuns.map((r,i)=>i===2?{...r,conclusion:'cancelled'}:r);
 assert.equal(assessOffline(approved,cancelled).offlineClosed,false);
});
test('missing source publication and post-acceptance review block premature closure',()=>{
 assert.equal(assessOffline({...approved,sameShaHtmlPublished:false},successRuns).offlineClosed,false);
 assert.equal(assessOffline({...approved,postAcceptanceCodeAudit:false},successRuns).offlineClosed,false);
 assert.equal(assessOffline({...approved,ruleOraclePassed:false},successRuns).offlineClosed,false);
});
test('closure assessor rejects unsupported game ID and empty CI',()=>{
 assert.equal(assessOffline({...approved,game:0},successRuns).offlineClosed,false);
 assert.equal(assessOffline(approved,[]).offlineClosed,false);
 assert.equal(assessOffline(approved,null).offlineClosed,false);
});
test('Game02 workflow cannot authorize another game even with all success flags',()=>{
 const forged={...approved,game:3,ownerUxEvidence:'User accepted a different game'};
 const r=assessOffline(forged,successRuns);
 assert.equal(r.offlineClosed,false);
 assert.ok(r.blocked.includes('unsupported game closure workflow mapping'));
});
test('Game02 cannot close before 13 responsive touch-target checks are evidenced',()=>{
 assert.equal(assessOffline({...approved,mobileBidGeometryPassed:false},successRuns).offlineClosed,false);
 const fewer=assessOffline({...approved,testedViewportCount:12},successRuns);
 assert.equal(fewer.offlineClosed,false);
 assert.ok(fewer.blocked.includes('13-viewport touch-bid geometry evidence missing'));
});
