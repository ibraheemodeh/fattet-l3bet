'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {tokens,searchLessons,adviceForTask}=require('../core/lesson-search.cjs');
const memory=require('../memory/lessons.json');
const board=require('../memory/task-board.json');
test('Arabic diacritics and spelling normalization are deterministic',()=>{
 assert.deepEqual(tokens('أَخْطاء التّوزيع و المعلومات'),tokens('اخطاء التوزيع و المعلومات'));
});
test('real prior lessons are retrieved by textual evidence, not fabricated',()=>{
 const list=searchLessons(memory,'GitHub CI الاختبارات',5);
 assert.ok(list.length>0);
 assert.ok(list.every(x=>/^BL-\d{3}$/.test(x.lessonId)&&x.score>0&&x.ciRun?.includes('/actions/runs/')));
 assert.deepEqual(list,searchLessons(memory,'GitHub CI الاختبارات',5));
});
test('explicit task links are distinct from heuristic recommendations',()=>{
 const task=board.tasks.find(t=>t.id==='GAME-002');
 const a=adviceForTask(task,memory);
 assert.deepEqual(a.direct.map(x=>x.lessonId),['BL-021','BL-007','BL-006']);
 assert.ok(a.related.every(x=>x.reason==='text-match-only-not-validated-relevance'));
 assert.ok(a.related.every(x=>!task.lessonIds.includes(x.lessonId)));
});
test('unsearchable queries return nothing and bad limits reject',()=>{
 assert.deepEqual(searchLessons(memory,'',3),[]);
 assert.throws(()=>searchLessons(memory,'test',0),/limit/);
 assert.throws(()=>searchLessons({schemaVersion:2,lessons:[]},'test'),/Invalid/);
});
