#!/usr/bin/env node
'use strict';
const {loadPin}=require('../core/owner-reference-audit.cjs');
const {inspectApprovedUi}=require('../core/approved-ui-audit.cjs');
const URL='https://api.github.com/repos/ibraheemodeh/fattet-l3bet/contents/index.html?ref=gh-pages';
async function run({fetchImpl=globalThis.fetch,token=process.env.GITHUB_TOKEN||''}={}){
 const {reader}=require('./owner-github-reader.cjs');
 const pin=loadPin();
 const read=reader(fetchImpl,token,'brian-ui-baseline-audit');
 const f=await read.file('gh-pages','index.html');
 return inspectApprovedUi({html:f.text,reportedSha:f.sha,pin});
}
async function main(){
 const result=await run();
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
 if(!result.ok)process.exitCode=1;
 return result;
}
if(require.main===module)main().catch(e=>{
 console.error('Approved UI source audit blocked: '+e.message);process.exitCode=1;
});
module.exports={run,main,URL};
