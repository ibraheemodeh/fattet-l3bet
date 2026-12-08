'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {loadIncidents,validateIncidents}=require('../core/incident-register.cjs');
const lessons=require('../memory/lessons.json');
const copy=x=>JSON.parse(JSON.stringify(x));
test('confirmed owner lock CI repair is learned only with pinned success evidence',()=>{
 const memory=loadIncidents(),gate=validateIncidents(memory,lessons);
 assert.equal(gate.ok,true);assert.equal(gate.openCount,2);
 assert.equal(memory.records[0].status,'VERIFIED_LESSON');
 assert.equal(memory.records[0].verifiedLessonId,'BL-021');
 assert.equal(memory.records[0].evidence.conclusion,'failure');
 assert.equal(memory.records[1].provenance,'OWNER_REPORT_PLUS_BASELINE_RECORDED');
});
test('never promote a reported incident to a verified lesson by merely editing status',()=>{
 const memory=copy(loadIncidents());
 memory.records[1].status='VERIFIED_LESSON';
 assert.equal(validateIncidents(memory,lessons).ok,false);
});
test('no fake fix SHA or CI link may be attached to an open incident',()=>{
 const memory=copy(loadIncidents());
 memory.records[1].verifiedFixCiRun='https://github.com/ibraheemodeh/fattet-l3bet/actions/runs/1';
 assert.equal(validateIncidents(memory,lessons).ok,false);
});
test('incident IDs cannot collide or lose critical provenance',()=>{
 const memory=copy(loadIncidents());
 memory.records[1].id=memory.records[0].id;
 assert.equal(validateIncidents(memory,lessons).ok,false);
 memory.records[1].id='INC-20261208-002';
 memory.records[0].evidence.failingSourceSha='bad';
 assert.equal(validateIncidents(memory,lessons).ok,false);
});
