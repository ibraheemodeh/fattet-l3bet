'use strict';
/**
 * Deterministic survey of original Spider deals with a face-up-only QA policy.
 * NOT an official Jawaker solvability rate or bot strength guarantee.
 */
const {trace}=require('./game48_spider_visible_replay.cjs');
function audit(count=256){
 if(!Number.isInteger(count)||count<1||count>1024)throw Error('Count must be 1..1024');
 const foundationHistogram=Array(9).fill(0),winningSeeds=[];
 let playedActions=0,totalMoves=0,totalStockDeals=0,checkedPublicDecisions=0;
 for(let seed=1;seed<=count;seed++){
  const r=trace(seed),originals=r.initial.split('|');
  if(originals.length!==104||new Set(originals).size!==104||r.unique!==104)throw Error('Card conservation, seed '+seed);
  if(r.actions.length!==r.moves+r.draws||r.draws>5||r.checked<r.actions.length||r.checked>r.actions.length+1)throw Error('Action/visibility accounting, seed '+seed);
  if(!Number.isInteger(r.completed)||r.completed<0||r.completed>8||r.remaining<0||r.remaining>600)throw Error('Foundation/timer bounds, seed '+seed);
  if(r.completed===8){
   if(r.phase!=='over'||r.winners.length!==1||r.winners[0]!==0||r.stock!==0)throw Error('Completed foundations without win, seed '+seed);
   winningSeeds.push({seed,moves:r.moves,stockDeals:r.draws,remainingSeconds:r.remaining});
  }else if(r.winners.includes(0))throw Error('False positive winner, seed '+seed);
  foundationHistogram[r.completed]++;
  playedActions+=r.actions.length;totalMoves+=r.moves;totalStockDeals+=r.draws;checkedPublicDecisions+=r.checked;
 }
 return {game:48,mode:'one-suit-10-minute-local-visible-only-policy',
  policy:'scripts/qa/game48_spider_visible_replay.cjs',sample:{seedStart:1,seedEnd:count,seedCount:count},
  wins:winningSeeds.length,observedWinFraction:winningSeeds.length/count,winningSeeds,
  foundationHistogram,playedActions,totalMoves,totalStockDeals,checkedPublicDecisions,
  interpretation:'Deterministic QA policy on consecutive PRNG seeds; NOT deal solvability rate, representative win probability, official Jawaker scoring or bot quality'};
}
if(require.main===module){
 const count=Number(process.argv[2]||256),result=audit(count);
 const json=JSON.stringify({...result,sourceSha:process.env.GITHUB_SHA||'UNPINNED_LOCAL'},null,2)+'\n';
 if(process.argv[3]){
  const fs=require('node:fs'),path=require('node:path'),target=process.argv[3];
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,json);
 }
 process.stdout.write(json);
}else module.exports={audit};
