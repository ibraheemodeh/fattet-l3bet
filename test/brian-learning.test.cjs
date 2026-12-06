'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {validate,report}=require('../scripts/brian-learning.cjs');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/BRIAN_LEARNING_LEDGER.json'),'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
test('Brian lessons link verified causes and existing regression tests',()=>{
 const result=validate(data);
 assert.equal(result.ok,true,result.errors.join(' / '));
 assert.ok(result.metrics.lessons>=8);
 assert.equal(result.metrics.lessons,result.metrics.tests);
});
test('Brian learning rejects duplicate error signatures',()=>{
 const altered=clone(data);altered.lessons[1].signature=altered.lessons[0].signature;
 assert.equal(validate(altered).ok,false);
});
test('Brian learning rejects fake CI evidence and missing regression tests',()=>{
 const fake=clone(data);fake.lessons[0].verified.ciRun='not-a-run';
 assert.equal(validate(fake).ok,false);
 const missing=clone(data);missing.lessons[0].testPath='test/missing-fixture.test.cjs';
 assert.equal(validate(missing).ok,false);
});
test('Brian next-game safeguards and generated report are synchronized',()=>{
 const actual=fs.readFileSync(path.join(__dirname,'../docs/BRIAN_LEARNING_REPORT.md'),'utf8');
 assert.equal(actual,report(data));
 assert.match(actual,/اللعبة 02/);
 assert.match(actual,/ليس تدريبًا جديدًا/);
});
