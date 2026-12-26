'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {loadMemory}=require('../core/brain.cjs');
const {learningMetrics}=require('../core/learning-metrics.cjs');
const incidents=require('../memory/open-incidents.json');
const board=require('../memory/task-board.json');
const effort=require('../memory/work-allocation.json');
const copy=x=>JSON.parse(JSON.stringify(x));
function args(){return {memory:loadMemory(),incidents,board,effort};}
test('learning outcome is traceable and never claims model retraining',()=>{
 const r=learningMetrics(args());
 assert.ok(r.recordedRegressionLessons>=21);
 assert.equal(r.documentedIncidentResolutions,1);
 assert.equal(r.unresolvedIncidents,2);
 assert.equal(r.unresolvedP0,1);
 assert.equal(r.modelWeightsRetrained,false);
 assert.equal(r.unattendedGithubWriterEnabled,false);
 assert.equal(r.estimatedEffort.actualBrainPercent,null);
 assert.equal(r.nextOwnerPendingGame,7);
});
test('tampered lessons and forged incident closure invalidate report',()=>{
 const source=args();source.memory.lessons.lessons[0].verified.result='FAILURE';
 assert.throws(()=>learningMetrics(source),/Invalid Brain memory/);
 const altered=args();altered.incidents=copy(incidents);
 altered.incidents.records[2].status='VERIFIED_LESSON';
 assert.throws(()=>learningMetrics(altered),/Invalid incident provenance/);
});
