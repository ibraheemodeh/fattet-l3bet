'use strict';
const fs=require('node:fs'),path=require('node:path');
const {validateRun,assess,gitIndex}=require('./verify-run.cjs');
const {metrics}=require('./metrics.cjs');
const roles=require('./roles.json').roles;
const baseline='5f12b02bdbe201bc4830d4db95158debe91582f5';
const pilot='870151245685f62e7c6e9e9fb8f7cd090458ee2e';
function summary(id,readIndex=gitIndex){
 const [name,pin]=id==='pilot'?['2026-12-23-pilot',pilot]:['assessment-v2',baseline];
 const run=JSON.parse(fs.readFileSync(path.join(__dirname,'runs',name+'.json'),'utf8'));
 if(run.sourceSha!==pin||!validateRun(run,pin).ok)throw Error('Invalid archive');
 let index=null;
 if(id!=='pilot')try{index=readIndex(pin);}catch{/* shallow checkout */}
 const check=assess(run,pin,index);
 return {sourceSha:pin,configured:7,currentConfigured:roles.length+1,participants:run.reports.map(r=>r.role),
  reportedPeak:run.peakConcurrentSpecialists,reportedMetrics:run.telemetry?metrics(run.telemetry):null,
  historical:true,sourceFilesMatched:check.sourceFilesMatched,executionVerified:false,
  status:check.status,readOnly:true,ownerApproved:false};
}
module.exports={summary};
