'use strict';
const {validateBoard,summarizeBoard,rankTasks}=require('./task-board.cjs');
const {adviceForTask}=require('./lesson-search.cjs');
const {scorecard}=require('./quality-scorecard.cjs');
function buildOverview({board,lessons,attempts}){
 const checked=validateBoard(board,lessons);
 if(!checked.ok)throw Error('Invalid task board: '+checked.errors.join('; '));
 const games=rankTasks(board,lessons,'games'),brain=rankTasks(board,lessons,'brain');
 const quality=scorecard(attempts);
 const next=[...games.slice(0,2),...brain.slice(0,1)].map(t=>({
  ...t,priorLessons:adviceForTask(board.tasks.find(item=>item.id===t.id),lessons,3)
 }));
 return {schemaVersion:1,mode:'offline-owner-review',
  summary:summarizeBoard(board),
  nextActions:next,
  blocked:board.tasks.filter(t=>t.status==='blocked').map(t=>({id:t.id,reason:t.blocker})),
  quality,
  modelConnected:false,paidCallsMade:0,githubWrites:false,
  warnings:[
   'Recorded task statuses are not live GitHub states.',
   'Related lesson search is deterministic; it is not a language model.',
   'All source changes and game acceptance require separate evidence and owner review.'
  ]};
}
module.exports={buildOverview};
