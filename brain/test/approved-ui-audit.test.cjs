'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {gitBlobSha,loadPin}=require('../core/owner-reference-audit.cjs');
const {inspectApprovedUi}=require('../core/approved-ui-audit.cjs');
const {run,URL}=require('../bin/approved-ui-audit.cjs');
const sample='x'.repeat(1050)+
 '<aside data-trix-kingdom-results class="kingdom-results-cards-2x2"></aside>'+
 '<aside data-last-trick-panel class="last-trick-cards"></aside>'+
 '<span data-game05-turn-ring></span>GAME05_TURN_MS=20000'+
 'function game05ClockFor(s){} function game05RemainingMs(s){}'+
 "function game05TimedPhase(s){return s.kind==='trix'&&s.variant==='trix-complex-partner'}";
function fixture(){const pin=JSON.parse(JSON.stringify(loadPin()));pin.expected.approvedWebBaselineBlobSha=gitBlobSha(sample);return pin;}
test('signed static UI reference is observable without claiming browser acceptance',()=>{
 const p=fixture(),r=inspectApprovedUi({html:sample,reportedSha:p.expected.approvedWebBaselineBlobSha,pin:p});
 assert.equal(r.ok,true);assert.equal(r.features.game05TurnRing,true);
 assert.equal(r.features.fourKingdomResults,true);
 assert.equal(r.features.game05OnlyStaticFilter,true);
 assert.equal(r.browserBehaviorProven,false);
 assert.equal(r.allSixTimerProven,false);
});
test('unapproved changes to the pinned UI source fail closed',()=>{
 const pin=fixture(),old=pin.expected.approvedWebBaselineBlobSha;
 assert.equal(inspectApprovedUi({html:sample+' ',reportedSha:old,pin}).ok,false);
 assert.equal(inspectApprovedUi({html:sample,reportedSha:'f'.repeat(40),pin}).ok,false);
});
test('previous-trick and timer features cannot be silently removed',()=>{
 const broken=sample.replace('data-last-trick-panel','missing-feature');
 const p=fixture();p.expected.approvedWebBaselineBlobSha=gitBlobSha(broken);
 const r=inspectApprovedUi({html:broken,reportedSha:p.expected.approvedWebBaselineBlobSha,pin:p});
 assert.equal(r.ok,false);assert.ok(r.errors.some(x=>x.includes('features')));
});
test('live reader uses only exact allowlisted read-only GitHub GET',async()=>{
 const html=sample,p=fixture(),sha=p.expected.approvedWebBaselineBlobSha;
 let request;
 const result=await run({fetchImpl:async(url,options)=>{
 request={url,options};return {ok:true,json:async()=>({content:Buffer.from(html).toString('base64'),encoding:'base64',sha})};
 }});
 assert.equal(result.ok,false,'fixture must not match the real checked-in owner pin');
 assert.equal(request.url,URL);
 assert.equal(request.options.method,'GET');
});
