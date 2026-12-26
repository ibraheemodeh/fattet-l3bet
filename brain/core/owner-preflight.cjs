'use strict';
// Read-only game preflight from the exact owner Git source + verified Brian lessons.
// Produces a review checklist; never changes approval, code, git or model weights.
const {validateIncidents}=require('./incident-register.cjs');
const {validateBoard,rankTasks}=require('./task-board.cjs');
const {adviceForTask}=require('./lesson-search.cjs');
function buildPreflight({gameNumber,ownerAudit,incidents,lessons,board}={}){
 if(!Number.isInteger(gameNumber)||gameNumber<1||gameNumber>50)throw Error('Invalid game number (1..50)');
 if(!ownerAudit?.ok||ownerAudit?.status!=='VERIFIED_OWNER_REFERENCE'||
  ownerAudit.finalTarneebVerified!==true||ownerAudit.revision!==5||!Array.isArray(ownerAudit.approvedGames))throw Error('Live owner source audit required before preflight');
 const register=validateIncidents(incidents,lessons);
 if(!register.ok)throw Error('Invalid incident evidence: '+register.errors.join('; '));
 const boardGate=validateBoard(board,lessons);
 if(!boardGate.ok)throw Error('Invalid task board: '+boardGate.errors.join('; '));
 const approved=ownerAudit.approvedGames.includes(gameNumber);
 const next=ownerAudit.nextGame;
 const concerns=incidents.records.filter(x=>x.status!=='VERIFIED_LESSON'&&(
  x.scope==='owner-reference'||x.scope==='gh-pages-approved-six-games-ui'&&gameNumber<=6||
  x.scope==='game05-ui-and-shared-approved-elements'&&(gameNumber===5||gameNumber===7)
 )).map(x=>({id:x.id,priority:x.severity,signature:x.signature,status:x.status,
  requiredAction:x.prevention,hasVerifiedFix:false}));
 const relevant=board.tasks.filter(t=>t.area==='games'&&
  (gameNumber===7?/Game07|games 01-06|games 01–06|30-second/i.test(t.title):
   gameNumber<=6?/01-06|30-second|themes|game0[1-6]/i.test(t.title):
   new RegExp('Game0?'+gameNumber+'\\b','i').test(t.title)));
 const actions=relevant.map(t=>({
  taskId:t.id,title:t.title,priority:t.priority,status:t.status,
  verifiedLessons:adviceForTask(t,lessons,3).direct.map(l=>({lessonId:l.lessonId,
   regressionTest:l.regressionTest,reuseCheck:l.reuseCheck}))
 }));
 const checks=[
  'Verify the owner-controlled reference blob SHA, latest decision and append-only approval lock CI',
  'Compare the approved source UI with the exact changed source before/after; no full-file rollback',
  'Run actual Chromium browsers at 320, 390, 768 and 1440 widths on both themes',
  'Check legal turn transitions and preservation of game and score state after save/resume',
  'Use passing CI and browser evidence on the same full SHA; screenshots alone are insufficient'
 ];
 checks.push('Demonstrate 30-second countdown for game '+gameNumber+' with phase-specific legal timeouts or truthful solo timeout; preserve pause/resume and original game clocks');
 checks.push('Preserve Trix-style dark-green/gold score appearance with genuine values; 2x2 kingdoms only when real, genuine last-trick cards RIGHT only for trick-based games');
 return {
  schemaVersion:1,gameNumber,approvalScope:'WEB_OFFLINE_WITH_BOTS_ONLY',
  ownerApprovedOffline:approved,awaitingOwnerApproval:!approved,
  nextAwaitingOwner:next,sourceVerified:true,ownerSourceSha:ownerAudit.observedBlobSha,
  unresolved:concerns,relatedTasks:actions,regressionChecklist:checks,
  suggestedGameWorkAllowed:!approved&&gameNumber===next,
  approvedForRelease:false,automaticApproval:false,mergeAuthorized:false,
  readyForOwnerUat:concerns.every(c=>c.priority!=='P0'),
  warnings:[
   'This is a verified reference preflight, not a live UI or browser test',
   'Unverified related incidents must not be converted to successful lessons',
   'A CI pass is not owner acceptance and never authorizes a release',
   'The local model is not training itself and code writes are not enabled'
  ]
 };
}
module.exports={buildPreflight};
