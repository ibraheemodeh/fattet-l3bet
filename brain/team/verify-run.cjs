'use strict';
const fs = require('node:fs');
const roles = require('./roles.json');
const sha = /^[0-9a-f]{40}$/;
const text = v => typeof v === 'string' && v.trim().length > 0;
const flags = ['gameWrites', 'merge', 'deploy', 'release', 'purchase', 'scheduledExecution', 'autonomousCodeWrites', 'ownerApproved'];
const {metrics}=require('./metrics.cjs');
const exact=(o,keys)=>o && typeof o==='object' && !Array.isArray(o) &&
 Object.keys(o).length===keys.length && keys.every(k=>Object.hasOwn(o,k));
const restrictions=['githubWrites','prCreated','networkLaunch','externalAiExecution'];
const baseKeys=['schemaVersion','repository','branch','sourceSha','task','tasks','mode',
 'separatePaidApiCalls',...flags,'correctionRounds','reports','reconciliation','limitations',
 'unresolved','status','peakConcurrentSpecialists'];
const reportKeys=['role','sourceSha','finding','evidence','limitations','status'];
function validateRun(run,expectedSha) {
  const errors = [];
  const requireCondition = (ok, message) => { if (!ok) errors.push(message); };
  requireCondition(run && typeof run === 'object' && !Array.isArray(run), 'Expected an object');
  if (!run || typeof run !== 'object' || Array.isArray(run)) return {ok:false, errors};
  const v2=run.schemaVersion===2;
  requireCondition(exact(run,v2?[...baseKeys,...restrictions,'telemetry']:baseKeys),'Unexpected or missing report fields');
  if(v2){
    requireCondition(run.sourceSha===expectedSha && typeof expectedSha==='string','Independent source pin required');
    for(const flag of restrictions)requireCondition(run[flag]===false,'Prohibited action: '+flag);
    if(run.telemetry!==null){
      try{
        const m=metrics(run.telemetry);
        requireCondition(run.telemetry.every(t=>exact(t,['role','startMs','endMs','totalTokens'])&&run.reports.some(r=>r.role===t.role))
          && run.telemetry.length===run.reports.length && m.peak===run.peakConcurrentSpecialists,'Telemetry mismatch');
      }catch{errors.push('Invalid telemetry');}
    }
  }else requireCondition(run.sourceSha==='870151245685f62e7c6e9e9fb8f7cd090458ee2e','Legacy pilot pin mismatch');
  requireCondition((v2||run.schemaVersion === 1) && run.repository === 'ibraheemodeh/fattet-l3bet' && run.branch === 'brain/independent-lab', 'Invalid lab scope');
  requireCondition(typeof run.sourceSha === 'string' && sha.test(run.sourceSha) && !/^0{40}$/.test(run.sourceSha), 'Invalid pinned source SHA');
  requireCondition(text(run.task) && run.tasks === 1, 'Exactly one task required');
  requireCondition(run.mode === 'manual-hosted-session', 'Only manual hosted reports allowed');
  requireCondition(run.separatePaidApiCalls === 0, 'Separate paid API calls forbidden');
  for (const key of flags) requireCondition(run[key] === false, 'Prohibited or missing flag: '+key);
  requireCondition(Number.isInteger(run.correctionRounds) && run.correctionRounds >= 0 && run.correctionRounds <= roles.maxCorrectionRounds, 'Invalid correction rounds');
  requireCondition(Array.isArray(run.reports) && run.reports.length >= 2 && run.reports.length <= 6, 'Historical schema expects 2-6 specialist reports');
  requireCondition((v2 && run.telemetry===null && run.peakConcurrentSpecialists===null) || Number.isInteger(run.peakConcurrentSpecialists) && run.peakConcurrentSpecialists >= 1 && run.peakConcurrentSpecialists <= roles.maxConcurrentSpecialists && run.peakConcurrentSpecialists <= (Array.isArray(run.reports) ? run.reports.length : 0), 'Invalid concurrency claim');
  const known = new Set(roles.roles.filter(r=>r.id!=='researcher').map(r=>r.id)), seen = new Set();
  for (const r of Array.isArray(run.reports) ? run.reports : []) {
    if (!r || typeof r !== 'object') { errors.push('Invalid report'); continue; }
    requireCondition(exact(r,reportKeys),'Unknown specialist fields');
    requireCondition(known.has(r.role) && !seen.has(r.role), 'Unknown or duplicate role: '+r.role);
    seen.add(r.role);
    requireCondition(r.sourceSha === run.sourceSha, 'Specialist SHA mismatch: '+r.role);
    requireCondition(text(r.finding) && text(r.limitations) && Array.isArray(r.evidence) && r.evidence.length > 0 && r.evidence.every(e=>v2?
      exact(e,['path','blobSha']) && typeof e.path==='string' &&
      /^brain\/(?:[a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+$/.test(e.path) &&
      typeof e.blobSha==='string' && sha.test(e.blobSha) && !/^0{40}$/.test(e.blobSha):text(e)), 'Missing finding, evidence or limitations: '+r.role);
    requireCondition(['REVIEWED','BLOCKED'].includes(r.status), 'Invalid specialist status');
  }
  requireCondition(seen.has('qa') || seen.has('auditor'), 'Independent QA or Auditor required');
  requireCondition(text(run.reconciliation) && text(run.limitations), 'Missing reconciliation or limitations');
  requireCondition(Array.isArray(run.unresolved) && run.unresolved.every(text), 'Invalid unresolved items');
  requireCondition(['READY_FOR_OWNER_REVIEW','BLOCKED'].includes(run.status), 'Invalid result status');
  if (run.status === 'READY_FOR_OWNER_REVIEW') {
    requireCondition(Array.isArray(run.unresolved) && run.unresolved.length === 0, 'Unresolved items prevent readiness');
    requireCondition(Array.isArray(run.reports) && run.reports.every(r=>r?.status === 'REVIEWED'), 'Blocked specialist prevents readiness');
  }
  return {ok:errors.length===0,errors};
}
// The index comes from a separate Git checkout, never from report fields.
function assess(run,expectedSha,index){
 const check=validateRun(run,expectedSha);
 const result={...check,status:'BLOCKED',sourceFilesMatched:false,executionVerified:false,ownerApproved:false};
 if(!check.ok)return result;
 if(run.schemaVersion===1)return {...result,status:'HISTORICAL_ONLY'};
 if(!(index instanceof Map)||!run.reports.every(r=>r.evidence.every(e=>index.get(e.path)===e.blobSha)))
   return {...result,errors:['Missing or mismatched Git evidence']};
 return {...result,sourceFilesMatched:true,status:run.status==='BLOCKED'?'BLOCKED':'SOURCE_MATCH_ONLY'};
}
function gitIndex(expectedSha){
 if(typeof expectedSha!=='string'||!sha.test(expectedSha))throw Error('Expected full SHA');
 const data=require('node:child_process').execFileSync('git',['--no-replace-objects','ls-tree','-r','-z',expectedSha,'--','brain/'],
  {cwd:require('node:path').resolve(__dirname,'../..'),encoding:'utf8',timeout:5000,stdio:['ignore','pipe','ignore']});
 const index=new Map();
 for(const line of data.split('\0')){
  const m=/^100(?:644|755) blob ([0-9a-f]{40})\t(.+)$/.exec(line);
  if(m)index.set(m[2],m[1]);
 }
 return index;
}
if(require.main===module){
 try{
  const [file,pin]=process.argv.slice(2);
  const run=JSON.parse(fs.readFileSync(file,'utf8'));
  const result=assess(run,pin,run.schemaVersion===2?gitIndex(pin):null);
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.status==='BLOCKED'?1:0;
 }catch{console.error('Cannot verify report. Check input, trusted SHA and local Git history.');process.exitCode=1;}
}
module.exports={validateRun,assess,gitIndex};
