'use strict';
// Brian v1: one explicitly configured Brain job, selected only when dependencies are done.
// Never treat editable configuration as authorization to write or approve a game.
const {validateBoard}=require('./task-board.cjs');
const {validateCandidate}=require('./experiment-gate.cjs');
const SHA='a'.repeat(40);
const KEYS=['schemaVersion','repository','branch','paidApiBudgetUsd','maxJobsPerInvocation','autoMerge','allowGameWrites','jobs'];
const JOB_KEYS=['id','taskId','targetPath','issue','enabled'];
const EXACT_REPO='ibraheemodeh/fattet-l3bet',EXACT_BRANCH='brain/independent-lab';
function validateJobs(config,board,lessons){
 const errors=[];
 if(!config||typeof config!=='object'||Array.isArray(config))
  return {ok:false,errors:['Invalid jobs configuration']};
 if(Object.keys(config).some(k=>!KEYS.includes(k))||Object.keys(config).length!==KEYS.length)
  errors.push('Unexpected jobs configuration fields');
 for(const [key,value] of [
  ['schemaVersion',1],['repository',EXACT_REPO],['branch',EXACT_BRANCH],
  ['paidApiBudgetUsd',0],['maxJobsPerInvocation',1],['autoMerge',false],
  ['allowGameWrites',false]
 ])if(config[key]!==value)errors.push('Invalid or unsafe '+key);
 const gate=validateBoard(board,lessons);
 if(!gate.ok)errors.push('Invalid task board: '+gate.errors.join('; '));
 if(!Array.isArray(config.jobs)||config.jobs.length<1||config.jobs.length>30)
  return {ok:false,errors:errors.concat('Expected 1..30 jobs')};
 const seenIds=new Set(),seenTasks=new Set();
 for(const job of config.jobs){
  if(!job||typeof job!=='object'||Array.isArray(job)){
   errors.push('Invalid job');continue;
  }
  if(Object.keys(job).some(k=>!JOB_KEYS.includes(k))||Object.keys(job).length!==JOB_KEYS.length)
   errors.push('Unexpected job fields');
  if(typeof job.id!=='string'||!/^JOB-\d{3}$/.test(job.id)||seenIds.has(job.id))
   errors.push('Invalid or duplicate job ID');
  seenIds.add(job.id);
  if(typeof job.taskId!=='string'||!/^BRIAN-\d{3}$/.test(job.taskId)||seenTasks.has(job.taskId))
   errors.push('Invalid or duplicate Brain job target');
  seenTasks.add(job.taskId);
  if(typeof job.enabled!=='boolean')errors.push('Invalid enabled state');
  if(typeof job.issue!=='string'||job.issue.length<24||job.issue.length>1500||
   /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(job.issue))errors.push('Unsafe job issue');
  if(!board.tasks.some(t=>t.id===job.taskId&&t.area==='brain'))
   errors.push('Target task must belong to Brain');
  const candidate={schemaVersion:1,repository:EXACT_REPO,branch:EXACT_BRANCH,
   baseSha:SHA,changes:[{path:job.targetPath,before:'sample_old',after:'sample_new'}]};
  if(!validateCandidate(candidate,SHA).ok)errors.push('Unsafe or forbidden job target');
 }
 return {ok:errors.length===0,errors};
}
function readyJobs({config,board,lessons,completedSourceShas=[]}){
 const checked=validateJobs(config,board,lessons);
 if(!checked.ok)throw Error('Invalid autonomous job queue: '+checked.errors.join('; '));
 if(!Array.isArray(completedSourceShas)||completedSourceShas.some(x=>typeof x!=='string'||!/^[a-f0-9]{40}$/.test(x)))
  throw Error('Invalid completion history');
 const byId=new Map(board.tasks.map(t=>[t.id,t]));
 return config.jobs.filter(j=>{
  const task=byId.get(j.taskId);
  return j.enabled&&task.status!=='blocked'&&task.status!=='done'&&
   task.dependsOn.every(id=>byId.get(id)?.status==='done');
 }).sort((a,b)=>{
  const p=['P0','P1','P2','P3'];
  const aa=p.indexOf(byId.get(a.taskId).priority),bb=p.indexOf(byId.get(b.taskId).priority);
  return aa-bb||a.id.localeCompare(b.id);
 });
}
module.exports={validateJobs,readyJobs};
