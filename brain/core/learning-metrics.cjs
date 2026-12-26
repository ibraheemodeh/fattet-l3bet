'use strict';
const {validateMemory}=require('./brain.cjs');
const {validateIncidents}=require('./incident-register.cjs');
const {validateBoard}=require('./task-board.cjs');
const {validAllocation,summary}=require('./work-allocation.cjs');
function learningMetrics({memory,incidents,board,effort}={}){
 const check=validateMemory(memory);
 if(!check.ok)throw Error('Invalid Brain memory: '+check.errors.join('; '));
 const incidentGate=validateIncidents(incidents,memory.lessons);
 if(!incidentGate.ok)throw Error('Invalid incident provenance: '+incidentGate.errors.join('; '));
 const boardGate=validateBoard(board,memory.lessons);
 if(!boardGate.ok)throw Error('Invalid board: '+boardGate.errors.join('; '));
 const effortGate=validAllocation(effort);
 if(!effortGate.ok)throw Error('Invalid effort ledger: '+effortGate.errors.join('; '));
 const verified=incidents.records.filter(x=>x.status==='VERIFIED_LESSON');
 const open=incidents.records.filter(x=>x.status!=='VERIFIED_LESSON');
 const linked=new Set(board.tasks.flatMap(x=>x.lessonIds));
 return {
  schemaVersion:1,asOf:memory.state.currentOwnerApproval?.asOf||null,
  nextOwnerPendingGame:memory.state.currentOwnerApproval?.nextPendingGame,
  recordedRegressionLessons:check.metrics.lessons,
  lessonEvidenceVerifiedLive:false,
  documentedIncidentResolutions:verified.length,
  unresolvedIncidents:open.length,
  unresolvedP0:open.filter(x=>x.severity==='P0').length,
  unresolvedP1:open.filter(x=>x.severity==='P1').length,
  lessonsLinkedIntoTaskPlanning:[...linked].filter(x=>memory.lessons.lessons.some(l=>l.id===x)).length,
  evidenceSource:'GitHub SHA and CI links recorded in checked-in lessons (no external CI recheck by this calculator)',
  modelWeightsRetrained:false,unattendedGithubWriterEnabled:false,
  localModelConnected:memory.state.runtime.localModelConnected,localModelStatusVerifiedLive:false,
  estimatedEffort:summary(effort),
  verdict:open.some(x=>x.severity==='P0')?'CRITICAL_ISSUES_UNRESOLVED':'REVIEW_REQUIRED',
  caution:'Verified process lessons improve checklists, not model weights; measured prevention needs future tests and real game releases.'
 };
}
module.exports={learningMetrics};
