'use strict';
// Brian v0.8: evidence-aware task planning, no network, GitHub writer or AI costs.
// A proposal changes only an in-memory copy: it never updates a repository file.
const ID=/^(?:GAME|BRIAN)-\d{3}$/;
const {validSha}=require('../adapters/github-evidence.cjs');
const RUN=/^https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/[1-9]\d*$/;
const FIELDS=['id','area','title','priority','status','dependsOn','lessonIds','blocker','evidence'];
const ROOT_FIELDS=['schemaVersion','repository','branch','zeroPaidApiBudgetUsd','tasks'];
const PRIORITIES=['P0','P1','P2','P3'];
const STATUSES=['todo','in_progress','blocked','done'];
const BRANCHES={games:'feature/rules-audit-50-20261126',brain:'brain/independent-lab'};
const hasKeys=(obj,keys)=>Object.keys(obj).every(key=>keys.includes(key));
const properText=(value,min,max)=>typeof value==='string'&&value.trim()===value&&value.length>=min&&value.length<=max&&!/[\x00-\x1f\x7f]/.test(value);
function validEvidence(e,area){
 return !!e&&typeof e==='object'&&!Array.isArray(e)&&
  hasKeys(e,['sha','branch','ciRun','result'])&&
  Object.keys(e).length===4&&validSha(e.sha)&&e.branch===BRANCHES[area]&&
  RUN.test(e.ciRun||'')&&e.result==='SUCCESS';
}
function validateBoard(board,lessons){
 const errors=[];
 const add=(ok,why)=>{if(!ok)errors.push(why);};
 if(!board||typeof board!=='object'||Array.isArray(board))
  return {ok:false,errors:['board must be an object']};
 add(hasKeys(board,ROOT_FIELDS),'unexpected board field');
 add(board.schemaVersion===1,'unsupported schema');
 add(board.repository==='ibraheemodeh/fattet-l3bet','unexpected repository');
 add(board.branch==='brain/independent-lab','task board must live on isolated Brain branch');
 add(board.zeroPaidApiBudgetUsd===0,'paid AI budget must remain exactly zero');
 if(!Array.isArray(board.tasks)||board.tasks.length===0||board.tasks.length>100)
  return {ok:false,errors:errors.concat('tasks must contain 1..100 items')};
 const items=lessons?.lessons;
 if(lessons!==undefined&&(!Array.isArray(items)||items.some(l=>!l||typeof l!=='object'||!/^BL-\d{3}$/.test(l.id||''))))errors.push('Invalid lesson index');
 const lessonSet=new Set(Array.isArray(items)?items.filter(x=>x&&typeof x==='object').map(x=>x.id):[]);
 const ids=new Set(),validTasks=[];
 for(const task of board.tasks){
  if(!task||typeof task!=='object'||Array.isArray(task)){
   errors.push('task must be an object');continue;
  }
  add(hasKeys(task,FIELDS),'unexpected task field: '+String(task.id));
  add(typeof task.id==='string'&&ID.test(task.id),'invalid task ID');
  add(!ids.has(task.id),'duplicate task ID: '+String(task.id));ids.add(task.id);
  add(task.area==='games'||task.area==='brain','invalid task area: '+String(task.id));
  add((task.area==='games'&&String(task.id).startsWith('GAME-'))||
   (task.area==='brain'&&String(task.id).startsWith('BRIAN-')),'task ID/area mismatch');
  add(properText(task.title,12,140),'invalid task title: '+String(task.id));
  add(PRIORITIES.includes(task.priority),'invalid priority: '+String(task.id));
  add(STATUSES.includes(task.status),'invalid task status: '+String(task.id));
  if(!Array.isArray(task.dependsOn)||task.dependsOn.length>20)
   errors.push('invalid dependencies: '+String(task.id));
  else{
   add(new Set(task.dependsOn).size===task.dependsOn.length,'duplicate dependencies: '+String(task.id));
   for(const d of task.dependsOn)add(typeof d==='string'&&ID.test(d)&&d!==task.id,'invalid dependency: '+String(task.id));
  }
  if(!Array.isArray(task.lessonIds)||task.lessonIds.length>20)
   errors.push('invalid lesson IDs: '+String(task.id));
  else{
   add(new Set(task.lessonIds).size===task.lessonIds.length,'duplicate lessons: '+String(task.id));
   for(const id of task.lessonIds)add(/^BL-\d{3}$/.test(id||'')&&
    (lessons===undefined||lessonSet.has(id)),'unknown lesson: '+String(id));
  }
  if(task.status==='blocked')add(properText(task.blocker,12,300),'blocked task missing reason: '+String(task.id));
  else add(task.blocker===null,'unexpected blocker: '+String(task.id));
  if(task.status==='done'){
   add(task.area==='brain','game closure requires authenticated owner acceptance; board is not authorization');
   add(validEvidence(task.evidence,task.area),'done task missing source-pinned CI evidence');
  }else add(task.evidence===null,'unverified task cannot carry completion evidence');
  validTasks.push(task);
 }
 const known=new Set(validTasks.map(x=>x.id));
 for(const t of validTasks){
  for(const d of (Array.isArray(t.dependsOn)?t.dependsOn:[]))
   add(known.has(d),'unknown dependency '+d+' on '+String(t.id));
 }
 const index=new Map(validTasks.map(x=>[x.id,x]));
 const visited=new Set(),active=new Set();
 function visit(id){
  if(active.has(id)){errors.push('dependency cycle at '+id);return;}
  if(visited.has(id))return;
  active.add(id);
  const t=index.get(id);
  if(t&&Array.isArray(t.dependsOn))
   for(const dep of t.dependsOn)if(index.has(dep))visit(dep);
  active.delete(id);visited.add(id);
 }
 for(const id of index.keys())visit(id);
 for(const t of validTasks)if(t.status==='done'&&Array.isArray(t.dependsOn))
  for(const dep of t.dependsOn)
   add(index.get(dep)?.status==='done','completed task depends on unfinished task: '+t.id);
 return {ok:errors.length===0,errors};
}
function ensure(board,lessons){
 const check=validateBoard(board,lessons);
 if(!check.ok)throw Error('Invalid task board: '+check.errors.join('; '));
}
function summarizeBoard(board){
 ensure(board);
 const result={schemaVersion:1,total:board.tasks.length,todo:0,inProgress:0,blocked:0,done:0,
  zeroPaidApiBudgetUsd:board.zeroPaidApiBudgetUsd,byArea:{games:0,brain:0},
  warning:'Statuses are recorded task states, not live GitHub verification or owner approval.'};
 for(const t of board.tasks){
  const key={todo:'todo',in_progress:'inProgress',blocked:'blocked',done:'done'}[t.status];
  result[key]++;result.byArea[t.area]++;
 }
 return result;
}
function rankTasks(board,lessons,area){
 ensure(board,lessons);
 if(area!==undefined&&!['games','brain'].includes(area))throw Error('Invalid task area');
 const byId=new Map(board.tasks.map(t=>[t.id,t]));
 const byLesson=new Map((lessons?.lessons||[]).map(l=>[l.id,l]));
 return board.tasks.filter(t=>(!area||t.area===area)&&
  (t.status==='todo'||t.status==='in_progress')&&
  t.dependsOn.every(id=>byId.get(id)?.status==='done'))
  .sort((a,b)=>PRIORITIES.indexOf(a.priority)-PRIORITIES.indexOf(b.priority)||
   (a.status==='in_progress'?-1:0)-(b.status==='in_progress'?-1:0)||a.id.localeCompare(b.id))
  .map(t=>({
   id:t.id,area:t.area,priority:t.priority,status:t.status,title:t.title,
   dependsOn:t.dependsOn.slice(),
   qualityChecks:t.lessonIds.map(id=>{
    const lesson=byLesson.get(id);
    return {lessonId:id,question:lesson?.reuseCheck||'Requires verified lesson data',
     regressionTest:lesson?.testPath||null};
   })
  }));
}
function proposeTransition(board,id,to,{reason,evidence,lessons}={}){
 const check=validateBoard(board,lessons);
 if(!check.ok)return {ok:false,reason:'invalid board: '+check.errors.join('; ')};
 const task=board.tasks.find(t=>t.id===id);
 if(!task)return {ok:false,reason:'unknown task ID'};
 if(!STATUSES.includes(to)||task.status===to)
  return {ok:false,reason:'invalid or redundant transition'};
 // Owner acceptance is a separate authenticated decision, never a task-board flag.
 if(to==='done'&&task.area==='games')
  return {ok:false,reason:'Game closure requires authenticated owner acceptance outside editable board evidence'};
 const allowed={
  todo:['in_progress','blocked'],
  in_progress:['todo','blocked','done'],
  blocked:['todo','in_progress'],
  done:[]
 };
 if(!allowed[task.status].includes(to))
  return {ok:false,reason:'transition not permitted'};
 if((to==='in_progress'||to==='done')&&task.dependsOn.some(dep=>
  board.tasks.find(t=>t.id===dep)?.status!=='done'))
  return {ok:false,reason:'unfinished dependencies'};
 const clone=JSON.parse(JSON.stringify(board));
 const next=clone.tasks.find(t=>t.id===id);
 next.status=to;
 next.blocker=to==='blocked'?reason:null;
 next.evidence=to==='done'?evidence:null;
 const validity=validateBoard(clone,lessons);
 if(!validity.ok)return {ok:false,reason:validity.errors.join('; ')};
 return {ok:true,proposalOnly:true,requiresOwnerReview:true,
  evidenceExternallyVerified:false,task:next,
  note:'No source files or GitHub statuses changed. A recorded CI URL is not automatically verified.'};
}
module.exports={validateBoard,summarizeBoard,rankTasks,proposeTransition};
