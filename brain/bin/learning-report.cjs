#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {loadMemory}=require('../core/brain.cjs');
const {learningMetrics}=require('../core/learning-metrics.cjs');
const root=path.join(__dirname,'..','memory');
const read=x=>JSON.parse(fs.readFileSync(path.join(root,x),'utf8'));
function main(argv=process.argv.slice(2)){
 if(argv.length)throw Error('Usage: node brain/bin/learning-report.cjs');
 const report=learningMetrics({
  memory:loadMemory(),incidents:read('open-incidents.json'),
  board:read('task-board.json'),effort:read('work-allocation.json')
 });
 process.stdout.write(JSON.stringify(report,null,2)+'\n');
 return report;
}
if(require.main===module){
 try{main();}catch(e){console.error('Brain learning report blocked: '+e.message);process.exitCode=1;}
}
module.exports={main};
