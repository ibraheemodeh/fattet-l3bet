'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createMonitor}=require('../core/monitor-loop.cjs');
const {WATCHED}=require('../core/audit-snapshot.cjs');
const fixed='2026-12-04T09:00:00.000Z';
test('one-shot monitoring differentiates missing CI from owner acceptance',async()=>{
 const updates=[];
 const m=createMonitor({intervalMs:3600000,clock:()=>fixed,onUpdate:x=>updates.push(x),
  audit:async()=>({repository:'ibraheemodeh/fattet-l3bet',readOnly:true,accepted:false,
   branches:WATCHED.map((w,i)=>({branch:w.branch,headSha:'a'.repeat(40),evidence:[{name:w.workflows[0],state:'FAILED',headSha:'a'.repeat(40),runId:i+1,conclusion:'failure'}]})),
   recommendations:[{state:'FAILED',action:'Review failure'}]})});
 const r=await m.check();
 assert.equal(r.status,'REVIEW_REQUIRED');assert.equal(r.paidApiCalls,0);
 assert.equal(r.branches[0].gates[0].state,'FAILED');
 assert.equal(updates.length,1);
});
test('monitor errors fail closed without printing exception messages or credentials',async()=>{
 const r=await createMonitor({audit:async()=>{throw Error('SECRET=never-log-this')},intervalMs:3600000}).check();
 assert.equal(r.status,'MONITOR_ERROR');
 assert.doesNotMatch(JSON.stringify(r),/SECRET|never-log/);
});
test('monitor starts once, schedules read-only checks and stops',async()=>{
 let cb,checks=0,cleared=0,events=0;
 const m=createMonitor({intervalMs:3600000,
  timers:{setInterval(fn,ms){cb=fn;assert.equal(ms,3600000);return 1;},clearInterval(id){assert.equal(id,1);cleared++;}},
  audit:async()=>{checks++;return {repository:'ibraheemodeh/fattet-l3bet',readOnly:true,accepted:true,branches:WATCHED.map((w,i)=>({branch:w.branch,headSha:'a'.repeat(40),evidence:[{name:w.workflows[0],state:'PASS',headSha:'a'.repeat(40),runId:i+1,conclusion:'success'}]})),recommendations:[]}},
  onUpdate:()=>{events++;}});
 m.start();assert.equal(m.isRunning(),true);
 assert.throws(()=>m.start(),/already started/);
 await m.check();assert.ok(checks>=1);
 cb();m.stop();assert.equal(m.isRunning(),false);assert.equal(cleared,1);
});
test('rejects expensive polling frequency and malformed read-only dependencies',()=>{
 assert.throws(()=>createMonitor({intervalMs:1000}),/interval/);
 assert.throws(()=>createMonitor({audit:123}),/Invalid/);
});
