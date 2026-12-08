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
  game05TurnRing:Boolean(html?.includes('data-game05-turn-ring')&&html.includes('GAME05_TURN_MS=20000')),
  game05DeadlineBased:Boolean(html?.includes('function game05ClockFor')&&html.includes('function game05RemainingMs')),
  game05OnlyStaticFilter:Boolean(/function\s+game05TimedPhase\(s\)\s*\{[\s\S]{0,130}s\.variant==='trix-complex-partner'/.test(html))
 };
 if(!features.fourKingdomResults||!features.lastTrick||!features.game05TurnRing||!features.game05DeadlineBased)
  errors.push('One or more approved UI features missing from static source');
 return {
  status:errors.length?'BLOCKED_UI_BASELINE':'PINNED_SOURCE_WITH_UNVERIFIED_TIMER_GAP',
  ok:errors.length===0,errors,sourceBlobSha:reportedSha||null,
  features,allSixTimerProven:false,browserBehaviorProven:false,
  note:'Code contains a Game05-specific timer variant filter. Runtime tests for games 01-06 are mandatory before closure; this is not a UI acceptance test.',
  readOnly:true
 };
}
module.exports={inspectApprovedUi};
