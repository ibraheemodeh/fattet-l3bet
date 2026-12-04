'use strict';
// Read-only monitoring while process stays alive. Does not create background
// infrastructure or send push notifications; repeated runs need a live host.
const {auditGithub}=require('../adapters/github-live.cjs');
function createMonitor({audit=auditGithub,intervalMs=3600000,token='',onUpdate=()=>{},clock=()=>new Date().toISOString(),timers={setInterval,clearInterval}}={}){
 if(!Number.isInteger(intervalMs)||intervalMs<900000||intervalMs>86400000)
  throw Error('Read-only polling interval must be 15 minutes to 24 hours');
 if(typeof audit!=='function'||typeof onUpdate!=='function'||typeof token!=='string')
  throw Error('Invalid read-only monitor setup');
 let timer=null,busy=false,sequence=0;
 async function check(){
  if(busy)return {status:'SKIPPED_BUSY'};
  busy=true;
  try{
   const r=await audit({token});
   if(r?.repository!=='ibraheemodeh/fattet-l3bet'||r?.readOnly!==true||
    !Array.isArray(r.branches))throw Error('Invalid audit evidence');
   const snapshot={schemaVersion:1,status:r.accepted===true?'REQUIRED_CI_PASS':'REVIEW_REQUIRED',
    sequence:++sequence,checkedAt:clock(),readOnly:true,paidApiCalls:0,
    branches:r.branches.map(b=>({branch:b.branch,headSha:b.headSha,
     gates:b.evidence?.map(e=>({name:e.name,state:e.state}))||[]})),
    recommendations:r.recommendations||[],
    disclaimer:'Required CI gates are observations, not game approval or permission to merge.'};
   onUpdate(snapshot);return snapshot;
  }catch{
   const snapshot={schemaVersion:1,status:'MONITOR_ERROR',sequence:++sequence,
    checkedAt:clock(),readOnly:true,paidApiCalls:0,
    recommendations:[],disclaimer:'GitHub could not be verified; never assume success.'};
   onUpdate(snapshot);return snapshot;
  }finally{busy=false;}
 }
 function start(){
  if(timer!==null)throw Error('Monitor already started');
  timer=timers.setInterval(()=>{void check();},intervalMs);
  void check();
 }
 function stop(){if(timer!==null){timers.clearInterval(timer);timer=null;}}
 return Object.freeze({check,start,stop,isRunning:()=>timer!==null});
}
module.exports={createMonitor};
