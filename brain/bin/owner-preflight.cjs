#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {run:verifyOwner}=require('./owner-reference-audit.cjs');
const {buildPreflight}=require('../core/owner-preflight.cjs');
const DIR=path.join(__dirname,'..','memory');
function read(name){return JSON.parse(fs.readFileSync(path.join(DIR,name),'utf8'));}
async function main(argv=process.argv.slice(2),{verify=verifyOwner}={}){
 if(argv.length!==2||argv[0]!=='--game'||!/^(?:[1-9]|[1-4]\d|50)$/.test(argv[1]))
  throw Error('Usage: node brain/bin/owner-preflight.cjs --game 1..50');
 const ownerAudit=await verify();
 const result=buildPreflight({
  gameNumber:Number(argv[1]),ownerAudit,
  incidents:read('open-incidents.json'),
  lessons:read('lessons.json'),board:read('task-board.json')
 });
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 return result;
}
if(require.main===module)main().catch(e=>{
 console.error('Brian owner preflight blocked: '+e.message);process.exitCode=1;
});
module.exports={main};
