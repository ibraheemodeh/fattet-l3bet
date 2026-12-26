'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {gitBlobSha,loadPin}=require('../core/owner-reference-audit.cjs');
const {auditGameEvidence,REQUIRED_WORKFLOWS}=require('../core/game-evidence-audit.cjs');
const {urls}=require('../bin/game-evidence-audit.cjs');
const clone=o=>JSON.parse(JSON.stringify(o));
function fixture(){
 const pin=clone(loadPin());
 const html='x'.repeat(1200)+'APPROVED_TURN_MS=30000'+
  'APPROVED_SIX_CLOCK_IDS=new Set(Catalog.map'+
  'function approvedClockRemaining(){} data-turn-timer-seat data-turn-seconds-seat '+
  'data-approved-six-scoreboard data-last-trick-panel data-last-trick-card '+
  'data-kingdom-number function lastTrickPlaceholder(s) OWNER REVISION 4 '+
  '.has-approved-score>.last-trick-panel{right:clamp(10px,2.4vw,28px)!important;left:auto!important;}';
 const c=pin.expected.reviewCandidate,cSha=gitBlobSha(html);
 c.status='UAT_NOT_OWNER_APPROVED';
 c.blobSha=cSha;c.sha256=createHash('sha256').update(Buffer.from(html)).digest('hex');
 const meta=JSON.stringify({sourceSha:c.sourceSha,sha256:c.sha256});
 c.metadataBlobSha=gitBlobSha(meta);
 const runs=REQUIRED_WORKFLOWS.map((name,i)=>({name,id:100+i,run_number:100+i,
  head_sha:c.sourceSha,status:'completed',event:'push',conclusion:'success'}));
 return {pin,previewHtml:html,previewReportedSha:cSha,metadataText:meta,
  metadataReportedSha:c.metadataBlobSha,workflowRuns:runs};
}
test('real source-pinned browser CI evidence can pass without granting Game07 or release approval',()=>{
 const r=auditGameEvidence(fixture());
 assert.equal(r.ok,true);assert.equal(r.requiredPassed,REQUIRED_WORKFLOWS.length);
 assert.equal(r.releaseApproved,false);assert.equal(r.game07OwnerApproved,false);
});
test('30 seconds and right genuine trick cannot regress to 20s or left side',()=>{
 for(const [from,to] of [['APPROVED_TURN_MS=30000','APPROVED_TURN_MS=20000'],
  ['.has-approved-score>.last-trick-panel{right:clamp(10px,2.4vw,28px)!important;left:auto!important;}','.has-approved-score>.last-trick-panel{left:clamp(10px,2.4vw,28px)!important;right:auto!important;}']]){
  const f=fixture();f.previewHtml=f.previewHtml.replace(from,to);
  const c=f.pin.expected.reviewCandidate;
  f.previewReportedSha=gitBlobSha(f.previewHtml);c.blobSha=f.previewReportedSha;
  c.sha256=createHash('sha256').update(Buffer.from(f.previewHtml)).digest('hex');
  f.metadataText=JSON.stringify({sourceSha:c.sourceSha,sha256:c.sha256});
  f.metadataReportedSha=gitBlobSha(f.metadataText);c.metadataBlobSha=f.metadataReportedSha;
  assert.equal(auditGameEvidence(f).ok,false);
 }
});
test('missing required run, failed run and wrong SHA each block evidence',()=>{
 for(const mutation of [
  f=>f.workflowRuns.pop(),
  f=>f.workflowRuns[0].conclusion='failure',
  f=>f.workflowRuns[0].head_sha='a'.repeat(40),
  f=>f.workflowRuns[0].status='queued'
 ]){
  const f=fixture();mutation(f);
  assert.equal(auditGameEvidence(f).ok,false);
 }
});
test('GitHub browser workflows triggered by pull_request pass only at exact pinned head SHA',()=>{
 const f=fixture();
 f.workflowRuns.forEach(x=>{x.event='pull_request';});
 assert.equal(auditGameEvidence(f).ok,true);
 f.workflowRuns[0].head_sha='f'.repeat(40);
 assert.equal(auditGameEvidence(f).ok,false);
});
test('desktop failure is disclosed, not hidden by green browser evidence',()=>{
 const f=fixture();
 f.workflowRuns.push({name:'Test and build desktop',id:900,run_number:2,status:'completed',
  event:'push',head_sha:f.pin.expected.reviewCandidate.sourceSha,conclusion:'failure'});
 const r=auditGameEvidence(f);
 assert.equal(r.ok,true);assert.equal(r.desktopReleaseBlocked,true);
 assert.equal(r.otherFailedRuns.length,1);assert.equal(r.releaseApproved,false);
});
test('modified owner review files and unrelated URLs are refused',()=>{
 const f=fixture();f.metadataText+='tamper';
 assert.equal(auditGameEvidence(f).ok,false);
 const u=urls(loadPin());assert.equal(u.length,3);
 assert.ok(u.every(x=>x.startsWith('https://api.github.com/repos/ibraheemodeh/fattet-l3bet/')));
});
test('historical evidence cannot hide a newer pending rerun behind an older pass',()=>{
 const f=fixture();
 f.workflowRuns.push({...f.workflowRuns[0],run_attempt:2,status:'in_progress',conclusion:null});
 const r=auditGameEvidence(f);assert.equal(r.ok,false);assert.equal(r.requiredRuns[0].status,'PENDING');
});
