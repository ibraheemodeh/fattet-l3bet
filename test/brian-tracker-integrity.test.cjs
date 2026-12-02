'use strict';
/* Brian project control-plane integrity: tracker drift must fail CI loudly. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const catalog=require('../src/catalog.js');
const register=read('docs/jawaker-50-acceptance-machine-register.json');
const games=read('docs/BRIAN_50_GAMES_TRACKER.json');
const tasks=read('docs/BRIAN_33_TASKS_TRACKER.json');
const state=read('docs/BRIAN_CURRENT_STATE.json');
const statusMap={DONE_LOCAL:'مكتمل محلياً',PARTIAL:'جزئي',NOT_DONE:'غير مكتمل',DEFERRED:'مؤجل'};
test('Brian: exactly 50 games in catalog, machine register, and tracker with stable IDs',()=>{
 assert.equal(catalog.length,50);
 assert.equal(register.games.length,50);
 assert.equal(games.games.length,50);
 assert.equal(new Set(games.games.map(g=>g.id)).size,50);
 for(let i=0;i<50;i++){
  const c=catalog[i],r=register.games[i],g=games.games[i];
  assert.equal(g.number,i+1);
  assert.equal(g.id,c.id);assert.equal(g.name,c.name);assert.equal(g.engine,c.engine);
  assert.equal(g.id,r.id);assert.equal(g.offlineAccepted,r.offlineAccepted);
  assert.equal(g.fullAccepted,r.fullAccepted);
  assert.equal(g.historicalAcceptance.commitSha,r.acceptanceSourceSha||null);
  assert.equal(g.jawakerReferenceUrl,r.referenceUrl);
  assert.match(g.jawakerReferenceUrl,/^https:\/\/blog\.jawaker\.com\//);
 }
});
test('Brian: status flags and aggregates cannot falsely claim full completion',()=>{
 const sums={games:50,offlineAccepted:games.games.filter(x=>x.offlineAccepted).length,
  fullAccepted:games.games.filter(x=>x.fullAccepted).length,
  humanUXSignoff:games.games.filter(x=>x.humanUXSignoff).length};
 assert.deepEqual(games.counts,sums);
 assert.deepEqual(state.summary.games,sums);
 assert.deepEqual(games.fullAcceptanceRequires,register.finalAcceptanceRequires);
 for(const g of games.games)if(g.fullAccepted){
  assert.equal(g.humanUXSignoff,true,'cannot fully accept unapproved UX '+g.id);
 }
});
test('Brian: 33 task rows and tracker status agree, including deferred work',()=>{
 assert.equal(tasks.tasks.length,33);
 const lines=fs.readFileSync(path.join(root,'docs/33_TASK_EXECUTION_BOARD_20261201.md'),'utf8')
  .split('\n').filter(s=>/^\|\s*\d+\s*\|/.test(s));
 assert.equal(lines.length,33);
 const sums={total:33,DONE_LOCAL:0,PARTIAL:0,NOT_DONE:0,DEFERRED:0};
 for(let i=0;i<33;i++){
  const t=tasks.tasks[i];
  const parts=lines[i].split('|').slice(1,-1).map(s=>s.trim());
  assert.equal(t.number,i+1);assert.equal(Number(parts[0]),i+1);
  assert.equal(t.name,parts[1]);
  assert.ok(Object.hasOwn(statusMap,t.status),'unknown task status '+t.status);
  assert.ok(parts[2].includes(statusMap[t.status]),'task state drift '+t.number);
  assert.ok(t.exitCriteria.length>14);
  sums[t.status]++;
 }
 assert.deepEqual(tasks.counts,sums);
 assert.deepEqual(state.summary.taskCounts,sums);
});
test('Brian: plan and handoff files referenced by state all exist',()=>{
 for(const p of [state.plan,state.handoff,state.decisions,state.gamesTracker,state.tasksTracker])
  assert.ok(fs.existsSync(path.join(root,p)),'missing linked file: '+p);
 assert.equal(state.branch,'feature/rules-audit-50-20261126');
 assert.equal(state.repo,'ibraheemodeh/fattet-l3bet');
 assert.equal(state.summary.mainMerged,false,'main merge requires explicit approval');
 assert.equal(state.summary.prDraft,true);
 assert.equal(state.summary.fullProjectComplete,false);
 assert.ok(state.nextAction.description.length>20);
});

test('Brian: flowchart source must match live 33 tasks and 50 games trackers',()=>{
 const {makeFlowchart}=require('../scripts/brian-flowchart.cjs');
 const actual=fs.readFileSync(path.join(root,'docs/BRIAN_FLOWCHART.md'),'utf8');
 const expected=makeFlowchart(state,tasks,games);
 assert.equal(actual,expected.markdown,'Run: node scripts/brian-flowchart.cjs --write');
 assert.equal(expected.taskCount,33);assert.equal(expected.gameCount,50);
 assert.deepEqual(expected.taskColors,{green:tasks.counts.DONE_LOCAL,red:tasks.counts.PARTIAL,white:tasks.counts.NOT_DONE+tasks.counts.DEFERRED});
 assert.match(actual,/```mermaid\nflowchart TD/);
});

test('Brian: flowchart displays unique task nodes and verified per-task colors',()=>{
 const chart=fs.readFileSync(path.join(root,'docs/BRIAN_FLOWCHART.md'),'utf8');
 const matches=[...chart.matchAll(/^  T(\d{2})\["/gm)];
 const ids=matches.map(m=>Number(m[1]));
 assert.equal(matches.length,33,'diagram must render exactly 33 tasks');
 assert.deepEqual(ids.sort((a,b)=>a-b),tasks.tasks.map(t=>t.number),
  'diagram omitted or duplicated one or more tasks');
 const colors={DONE_LOCAL:'green',PARTIAL:'red',NOT_DONE:'white',DEFERRED:'white'};
 for(const t of tasks.tasks){
  const id='T'+String(t.number).padStart(2,'0');
  assert.match(chart,new RegExp('^  class '+id+' '+colors[t.status]+'$', 'm'),
   'incorrect diagram color on task '+t.number);
 }
 assert.match(chart,/^  class M1,p68,p9,p10,p11,END white$/m,
  'unfinished web gate and project END cannot appear as completed');
 assert.match(chart,/^  class FINAL,p12,p3,p4,p5 red$/m);
 assert.match(chart,/^  class START,OFFLINE green$/m,
  'only verified start and scoped offline games can be green');
});
