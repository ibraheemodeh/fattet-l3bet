'use strict';
// Read-only monitoring while process stays alive. Does not create background
// infrastructure or send push notifications; repeated runs need a live host.
const {auditGithub}=require('../adapters/github-live.cjs');
const {normalizeAudit}=require('./audit-snapshot.cjs');
function createMonitor({audit=auditGithub,intervalMs=3600000,token='',onUpdate=()=>{},clock=()=>new Date().toISOString(),timers={setInterval,clearInterval}}={}){
 if(!Number.isInteger(intervalMs)||intervalMs<900000||intervalMs>86400000)
  throw Error('Read-only polling interval must be 15 minutes to 24 hours');
 if(typeof audit!=='function'||typeof onUpdate!=='function'||typeof token!=='string')
  throw Error('Invalid read-only monitor setup');
 let timer=null,busy=false,sequence=0,generation=0;
 function notify(snapshot,scheduledGeneration){
  if(scheduledGeneration!==null&&scheduledGeneration!==generation)return;
  try{Promise.resolve(onUpdate(snapshot)).catch(()=>{});}catch{/* display errors cannot crash polling */}
 }
 async function check(scheduledGeneration=null){
  if(busy)return {status:'SKIPPED_BUSY'};
  busy=true;
  try{
   const r=normalizeAudit(await audit({token}));
   const snapshot={schemaVersion:1,status:r.accepted===true?'REQUIRED_CI_PASS':'REVIEW_REQUIRED',
    sequence:++sequence,checkedAt:clock(),readOnly:true,paidApiCalls:0,
    branches:r.branches.map(b=>({branch:b.branch,headSha:b.headSha,
     gates:b.evidence?.map(e=>({name:e.name,state:e.state}))||[]})),
    recommendations:r.recommendations||[],
    disclaimer:'Required CI gates are observations, not game approval or permission to merge.'};
   notify(snapshot,scheduledGeneration);return snapshot;
  }catch{
   const snapshot={schemaVersion:1,status:'MONITOR_ERROR',sequence:++sequence,
    checkedAt:clock(),readOnly:true,paidApiCalls:0,
    recommendations:[],disclaimer:'GitHub could not be verified; never assume success.'};
   notify(snapshot,scheduledGeneration);return snapshot;
  }finally{busy=false;}
 }
 function start(){
  if(timer!==null)throw Error('Monitor already started');
  const current=++generation;
  timer=timers.setInterval(()=>{if(current===generation)void check(current);},intervalMs);
  void check(current);
 }
 function stop(){if(timer!==null){timers.clearInterval(timer);timer=null;generation++;}}
 return Object.freeze({check,start,stop,isRunning:()=>timer!==null});
}
module.exports={createMonitor};
