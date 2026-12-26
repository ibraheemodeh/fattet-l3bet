'use strict';
// Deterministic retrieval across verified process lessons; NOT LLM training.
const {validSha}=require('../adapters/github-evidence.cjs');
const CI=/^https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/[1-9][0-9]*$/;
const STOP=new Set(['and','the','for','with','from','this','that','الى','على','في','من','عن','مع','الى','تم','او','ما','هل','كل','عند','بعد','قبل','بين','التي','الذي','كانت','يكون']);
function tokens(value){
 if(typeof value!=='string')return [];
 const clean=value.normalize('NFKC').toLowerCase()
  .replace(/[\u064b-\u065f\u0670\u0640]/g,'')
  .replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/([a-z])([0-9])/g,'$1 $2');
 return [...new Set((clean.match(/[a-z0-9\u0621-\u064a]+/g)||[])
  .filter(x=>x.length>1&&!STOP.has(x)))];
}
function verifyIndex(memory){
 if(!memory||memory.schemaVersion!==1||!Array.isArray(memory.lessons)||memory.lessons.length>1000)throw Error('Invalid recorded lessons memory');
 const ids=new Set();
 for(const l of memory.lessons){
  if(!l||typeof l!=='object'||!/^BL-\d{3}$/.test(l.id||'')||ids.has(l.id)||typeof l.signature!=='string'||!l.signature.trim()||
    !validSha(l.fixSha)||!validSha(l.verified?.sourceSha)||!CI.test(l.verified?.ciRun||'')||l.verified?.result!=='SUCCESS'||
    typeof l.reuseCheck!=='string'||!l.reuseCheck.trim()||typeof l.testPath!=='string')throw Error('Invalid recorded lesson evidence');
  ids.add(l.id);
 }
}
function searchLessons(memory,query,limit=5){
 verifyIndex(memory);
 if(typeof query!=='string'||query.length>500)throw Error('Invalid lesson query');
 if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('Invalid lesson search limit');
 const terms=tokens(query);
 if(!terms.length)return [];
 return memory.lessons.map(l=>{
  const segments=[
   [l.signature,5],[l.failure,4],[l.rootCause,4],[l.prevention,3],
   [l.reuseCheck,3],[l.stage,2],[l.testPath,1]
  ];
  let score=0;const matches=new Set();
  for(const [value,weight] of segments){
   const fieldTerms=new Set(tokens(value));
   for(const term of terms)if(fieldTerms.has(term)){
    score+=weight;matches.add(term);
   }
  }
  // Repeated terms across fields indicate a stronger association.
  return {lessonId:l.id,score,matchedTerms:[...matches].sort(),
   reuseCheck:l.reuseCheck,regressionTest:l.testPath,sourceSha:l.verified?.sourceSha||null,
   ciRun:l.verified?.ciRun||null};
 }).filter(r=>r.score>0)
  .sort((a,b)=>b.score-a.score||a.lessonId.localeCompare(b.lessonId))
  .slice(0,limit);
}
function adviceForTask(task,memory,limit=5){
 if(!task||typeof task!=='object'||!Array.isArray(task.lessonIds))
  throw Error('Invalid task for lesson lookup');
 verifyIndex(memory);
 const linked=new Set(task.lessonIds);
 const direct=memory.lessons.filter(l=>linked.has(l.id)).map(l=>({
  lessonId:l.id,reason:'explicit-task-link',reuseCheck:l.reuseCheck,
  regressionTest:l.testPath,ciRun:l.verified?.ciRun||null
 }));
 const search=searchLessons(memory,task.title,limit).filter(l=>!linked.has(l.lessonId))
  .map(l=>({...l,reason:'text-match-only-not-validated-relevance'}));
 return {taskId:task.id,direct,related:search.slice(0,limit),
  note:'Retrieval suggests checks; it cannot verify the fix or change model weights.'};
}
module.exports={tokens,searchLessons,adviceForTask};
