'use strict';
/* Brian v0.1: deterministic local decision core. No AI/network executor. */
const fs=require('node:fs');
const path=require('node:path');
const MEMORY_PATH=path.join(__dirname,'..','memory');
const SHA=/^[0-9a-f]{40}$/;
const RUN=/^https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/\d+$/;
const ALLOWED=Object.freeze(['read','plan','verify','edit-brain-memory']);
const BLOCKED=Object.freeze(['merge','deploy','edit-game','run-network','purchase','alter-owner-approval','push-other-branch']);
const MEMORY_FILES=new Set(['brain/memory/lessons.json','brain/memory/open-incidents.json','brain/memory/attempts.json','brain/memory/work-allocation.json']);
const exactArray=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const {loadPin}=require('./owner-reference-audit.cjs');
const severityOrder=['P0','P1','P2','P3'];

function loadMemory(folder=MEMORY_PATH){
 const read=file=>JSON.parse(fs.readFileSync(path.join(folder,file),'utf8'));
 return {state:read('state.json'),policy:read('policy.json'),lessons:read('lessons.json'),manifest:read('migration-manifest.json')};
}

function validateMemory(m){
 const errors=[];
 const add=(condition,message)=>{if(!condition)errors.push(message);};
 add(!!m&&typeof m==='object','memory must be an object');
 if(!m||typeof m!=='object')return {ok:false,errors};
 const {state,policy,lessons,manifest}=m;
 add(state?.schemaVersion===1,'invalid state schema');
 add(state?.brainBranch==='brain/independent-lab','unexpected brain branch');
 add(state?.gameDevelopmentBranch==='feature/rules-audit-50-20261126','unexpected games branch');
 add(SHA.test(state?.sourceSnapshotSha||''),'unverifiable source snapshot');
 add(Number.isInteger(state?.lastOfflineClosedGame)&&state?.nextOfflineGame===state.lastOfflineClosedGame+1,'game sequence invalid');
 add(state?.ownerApprovals?.mergeToMain===false,'main merge permission must remain false');
 add(state?.ownerApprovals?.networkLaunch===false,'network launch permission must remain false');
 add(state?.runtime?.llmWorkerInstalled===false,'AI executor cannot be silently claimed installed');
 add(state?.runtime?.githubWriteExecutorInstalled===false,'GitHub writer cannot be silently claimed installed');
 add(policy?.schemaVersion===1,'invalid policy schema');
 add(policy?.writeBranch===state?.brainBranch,'write branch differs from isolated brain branch');
 add(Array.isArray(policy?.allowedWritePrefixes)&&policy.allowedWritePrefixes.length===1&&policy.allowedWritePrefixes[0]==='brain/memory/','unsafe permitted writes');
 add(exactArray(policy?.allowedOperations,ALLOWED),'unsafe allowed operations');
 add(exactArray(policy?.blockedOperations,BLOCKED),'unsafe blocked operations');
 add(policy?.requireTestEvidenceForLesson===true,'lesson evidence gate cannot be disabled');
 add(state?.ownerApprovals?.paidServices===false,'paid services must remain disabled');
 add(state?.runtime?.alwaysOnServerInstalled===false,'unverified always-on worker');
 const ownerPin=loadPin();
 add(state?.currentOwnerApproval?.sourceBlobSha===ownerPin.sourceBlobSha&&
  state?.currentOwnerApproval?.finalTarneebBlobSha===ownerPin.expected.finalTarneeb.blobSha&&
  exactArray(state?.currentOwnerApproval?.approvedOfflineGames,ownerPin.expected.approvedOfflineGames)&&
  state?.currentOwnerApproval?.networkApproved===0&&state?.currentOwnerApproval?.nextPendingGame===ownerPin.expected.nextUnapprovedGame,
  'current owner memory differs from reviewed source pin');

 add(policy?.allowExternalAiExecution===false,'unapproved external AI execution');
 add(manifest?.sourceSnapshotSha===state?.sourceSnapshotSha,'manifest/source mismatch');
 add(manifest?.migratedGameSource===false,'game source migration is not approved');
 add(lessons?.schemaVersion===1,'invalid lessons schema');
 add(Array.isArray(lessons?.lessons)&&lessons.lessons.length>0,'learning memory empty');
 add(lessons?.nextGame===state?.nextOfflineGame,'learning next game disagrees with state');
 const ids=new Set(), signatures=new Set();
 for(const l of (Array.isArray(lessons?.lessons)?lessons.lessons:[])){
  if(!l||typeof l!=='object'||Array.isArray(l)){errors.push('lesson must be an object');continue;}
  add(/^BL-\d{3}$/.test(l.id||''),'invalid lesson ID');
  add(!ids.has(l.id),'duplicate lesson ID '+l.id);ids.add(l.id);
  add(typeof l.signature==='string'&&!signatures.has(l.signature),'duplicate/missing signature '+l.signature);signatures.add(l.signature);
  add(severityOrder.includes(l.severity),'invalid lesson severity '+l.id);
  add(typeof l.rootCause==='string'&&l.rootCause.length>=16,'unexplained root cause '+l.id);
  add(typeof l.prevention==='string'&&l.prevention.length>=16,'missing prevention '+l.id);
  add(typeof l.reuseCheck==='string'&&l.reuseCheck.length>=16,'missing reuse question '+l.id);
  add(/^test\/[A-Za-z0-9_-]+\.test\.cjs$/.test(l.testPath||''),'invalid regression test '+l.id);
  add(SHA.test(l.fixSha||'')&&!/^0{40}$/.test(l.fixSha),'missing fix source '+l.id);
  add(SHA.test(l.verified?.sourceSha||'')&&!/^0{40}$/.test(l.verified?.sourceSha)&&RUN.test(l.verified?.ciRun||'')&&l.verified?.result==='SUCCESS','missing pinned CI evidence '+l.id);
 }
 return {ok:errors.length===0,errors,metrics:{lessons:ids.size,coveredErrorKinds:signatures.size,nextGame:state?.nextOfflineGame}};
}

function nextGamePlan(m){
 const v=validateMemory(m);
 if(!v.ok)throw Error('Invalid Brian memory: '+v.errors.join('; '));
 const checklist=m.lessons.lessons.slice().sort((a,b)=>severityOrder.indexOf(a.severity)-severityOrder.indexOf(b.severity)||a.id.localeCompare(b.id)).map(l=>({lesson:l.id,priority:l.severity,stage:l.stage,question:l.reuseCheck,regressionTest:l.testPath}));
 return {game:m.state.nextOfflineGame,scope:'offline-web-only',phase:'rules-and-engine-audit',readFromBranch:m.state.gameDevelopmentBranch,writeToBranch:m.state.brainBranch,checklist,notice:'No GitHub writes or code changes will run from this CLI. The next game requires separate real coding and CI.'};
}

function authorize(m,action){
 const v=validateMemory(m);
 if(!v.ok)return {allowed:false,reason:'memory integrity gate failed'};
 if(!action||typeof action!=='object')return {allowed:false,reason:'missing action'};
 const kind=action.kind;
 if(BLOCKED.includes(kind))return {allowed:false,reason:'operation explicitly blocked by policy'};
 if(!ALLOWED.includes(kind))return {allowed:false,reason:'operation requires explicit approval or an installed executor'};
 if(kind==='edit-brain-memory'){
  const target=action.branch;
  const filename=action.path;
  if(target!==m.policy.writeBranch)return {allowed:false,reason:'protected branch'};
  if(!MEMORY_FILES.has(filename))return {allowed:false,reason:'write target is not a reviewed memory record'};
 }
 return {allowed:true,reason:'permitted in isolated Brain scope only'};
}

function proposeLesson(m,newLesson){
 const v=validateMemory(m);
 if(!v.ok)throw Error('Invalid existing memory');
 const copy=JSON.parse(JSON.stringify(m));
 copy.lessons.lessons.push(newLesson);
 const result=validateMemory(copy);
 if(!result.ok)throw Error('Rejected malformed lesson proposal: '+result.errors.join('; '));
 return {status:'REVIEW_REQUIRED',lesson:JSON.parse(JSON.stringify(newLesson)),recorded:false,
  ownerApproved:false,externalEvidenceVerified:false,historyChanged:false,
  notice:'Recorded fields and CI-shaped URLs are not proof. Verify exact CI, failure before fix and source change independently before any reviewed memory update.'};
}
function appendVerifiedLesson(){
 throw Error('Rejected unverified lesson append: use proposeLesson; only independently reviewed evidence may update the authoritative memory.');
}

module.exports={loadMemory,validateMemory,nextGamePlan,authorize,appendVerifiedLesson,proposeLesson};
