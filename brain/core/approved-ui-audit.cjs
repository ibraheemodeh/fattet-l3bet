'use strict';
// Static immutable-source audit: cannot prove timers or cross-browser behavior.
const {gitBlobSha}=require('./owner-reference-audit.cjs');
const SHA=/^[a-f0-9]{40}$/;
function inspectApprovedUi({html,reportedSha,pin}={}){
 const errors=[];
 if(typeof html!=='string'||html.length<1000)errors.push('Missing HTML source');
 if(!SHA.test(reportedSha||'')||reportedSha!==pin?.expected?.approvedWebBaselineBlobSha||
  pin?.expected?.approvedWebBaselineBranch!=='gh-pages'||
  pin?.expected?.approvedWebBaselinePath!=='index.html')
  errors.push('Owner-approved UI source changed or pin invalid');
 if(!errors.length&&gitBlobSha(html)!==reportedSha)errors.push('Git blob integrity check failed');
 const features={
  fourKingdomResults:Boolean(html?.includes('data-trix-kingdom-results')&&html.includes('kingdom-results-cards-2x2')),
  lastTrick:Boolean(html?.includes('data-last-trick-panel')&&html.includes('last-trick-cards')),
  thirtySecondClock:Boolean(html?.includes('APPROVED_TURN_MS=30000')&&html.includes('function approvedClockRemaining')),
  activeSeatClock:Boolean(html?.includes('data-turn-timer-seat')&&html.includes('data-turn-seconds-seat')),
  tarneebEngine:Boolean(html?.includes('TarneebScoring')&&html.includes('SOURCE src/engines/tarneeb.js'))
 };
 if(!features.fourKingdomResults||!features.lastTrick||!features.thirtySecondClock||!features.activeSeatClock||!features.tarneebEngine)
  errors.push('One or more approved UI features missing from static source');
 return {
  status:errors.length?'BLOCKED_UI_BASELINE':'PINNED_FINAL_SOURCE_STATIC_ONLY',
  ok:errors.length===0,errors,sourceBlobSha:reportedSha||null,
  features,allSixTimerProven:false,browserBehaviorProven:false,
  note:'Static markers in the frozen December 11 Tarneeb bundle; runtime timer behavior for all games remains unproven. This is not a UI acceptance test.',
  readOnly:true
 };
}
module.exports={inspectApprovedUi};
