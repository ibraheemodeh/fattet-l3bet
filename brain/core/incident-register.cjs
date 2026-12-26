'use strict';
// Separation is essential: an incident is NOT a verified, reusable lesson.
const fs=require('node:fs'),path=require('node:path');
const {validSha}=require('../adapters/github-evidence.cjs');
const CI=/^https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/\d+$/;
function loadIncidents(){
 return JSON.parse(fs.readFileSync(path.join(__dirname,'..','memory','open-incidents.json'),'utf8'));
}
function validateIncidents(register,lessonMemory){
 const errors=[],ids=new Set(),signatures=new Set();
 if(register?.schemaVersion!==1||register.repository!=='ibraheemodeh/fattet-l3bet'||
  !Array.isArray(register.records))return {ok:false,errors:['Invalid incident register'],openCount:0};
 for(const item of register.records){
  if(!item||typeof item!=='object'||Array.isArray(item)){errors.push('Invalid incident');continue;}
  if(!/^INC-\d{8}-\d{3}$/.test(item.id||'')||ids.has(item.id))errors.push('Invalid or duplicate incident ID');
  ids.add(item.id);
  if(!['P0','P1','P2','P3'].includes(item.severity)||typeof item.signature!=='string'||!item.signature.trim()||signatures.has(item.signature))
   errors.push('Invalid incident classification');
  signatures.add(item.signature);
  for(const key of ['observation','suspectedRootCause','prevention','forbiddenShortcut']){
   if(typeof item[key]!=='string'||item[key].length<24)errors.push('Incident missing '+key+': '+item.id);
  }
  if(item.provenance==='CONFIRMED_GITHUB_ACTIONS_FAILURE'){
   if(!validSha(item.evidence?.failingSourceSha)||
    !CI.test(item.evidence?.runUrl||'')||item.evidence?.conclusion!=='failure')
    errors.push('Confirmed CI evidence invalid: '+item.id);
  }else if(item.provenance==='OWNER_REPORT_PLUS_BASELINE_RECORDED'){
   if(!validSha(item.evidence?.referenceBlobSha))
    errors.push('Owner report baseline missing: '+item.id);
  }else errors.push('Unknown incident provenance: '+item.id);
  if(item.status==='VERIFIED_LESSON'){
   const lesson=Array.isArray(lessonMemory?.lessons)?lessonMemory.lessons.find(l=>l?.id===item.verifiedLessonId):null;
   if(!validSha(item.repairedSourceSha)||
    !CI.test(item.verifiedFixCiRun||'')||!lesson||
    lesson.verified?.sourceSha!==item.repairedSourceSha||
    lesson.verified?.ciRun!==item.verifiedFixCiRun||
    lesson.verified?.result!=='SUCCESS'||(item.provenance==='CONFIRMED_GITHUB_ACTIONS_FAILURE'&&
    (item.repairedSourceSha===item.evidence?.failingSourceSha||item.verifiedFixCiRun===item.evidence?.runUrl)))
    errors.push('Unverified resolution promoted to lesson: '+item.id);
  }else if(['OPEN_FIX_NOT_VERIFIED','OWNER_REPORTED_REGRESSION_UNVERIFIED_FIX'].includes(item.status)){
   if(item.repairedSourceSha!==null||item.verifiedFixCiRun!==null||item.verifiedLessonId!==null)
    errors.push('Open incident falsifies fix evidence: '+item.id);
  }else errors.push('Unknown incident status: '+item.id);
 }
 return {ok:errors.length===0,errors,openCount:register.records.filter(x=>x&&x.status!=='VERIFIED_LESSON').length};
}
module.exports={loadIncidents,validateIncidents};
