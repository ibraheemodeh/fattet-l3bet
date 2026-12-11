'use strict';
/* Are the three unresolved team-score games truly stuck, or did a 25-round
 * bound stop normal play? Run legal engine decisions across 150 rounds,
 * without mutating game rules or marking incomplete games as passed.
 */
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const out='test-output/long-team-games';fs.mkdirSync(out,{recursive:true});
(async()=>{
const games=['syrian','400','kout6'],seeds=[101,197,313],records=[],failures=[];
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const game of games)for(const seed of seeds){
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
  try{
   const res=await page.evaluate(({game,seed})=>{
    let x=seed>>>0;const rng=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
    const old=Math.random;Math.random=rng;
    const trace=[],errors=[];let rounds=0,steps=0,stalled=0;
    try{
     createGame(game,{randomDealer:false});
     const s=active.state,E=ENGINES[s.kind];
     while(s.phase!=='over'&&steps<13000&&rounds<150){
      const original=JSON.stringify(s);
      try{
       if(s.phase==='roundEnd'){
        rounds++;
        const totals=Array.isArray(s.scores)?[...s.scores]:[];
        trace.push({round:s.round,scores:totals,delta:s.history?.at(-1)?.delta??null});
        if(rounds===150)break;
        E.next(s,rng);
       }else E.bot(s,rng);
      }catch(e){errors.push({step:steps,phase:s.phase,reason:String(e.stack||e).slice(0,800)});break;}
      steps++;
      if(JSON.stringify(s)===original){stalled++;if(stalled>=3){errors.push({step:steps,phase:s.phase,reason:'three consecutive no-op transitions'});break;}}
      else stalled=0;
      if(Array.isArray(s.scores)&&s.scores.some(v=>!Number.isFinite(v))){errors.push({step:steps,reason:'nonfinite score'});break;}
     }
     const terminal=s.phase==='over';
     return {game,seed,terminal,rounds,steps,phase:s.phase,kind:s.kind,variant:s.variant,
      scores:s.scores,scoreHigh:s.scores?Math.max(...s.scores):null,historyLength:s.history?.length,
      winners:s.winners??null,draw:s.draw===true,
      firstRounds:trace.slice(0,6),lastRounds:trace.slice(-12),
      errors};
    }catch(e){return {game,seed,terminal:false,rounds,steps,errors:[{reason:String(e.stack||e).slice(0,1300)}]};}
    finally{Math.random=old;}
   },{game,seed});
   records.push(res);
   if(res.errors.length)failures.push(res);
   console.log('LONG_TEAM_GAME '+JSON.stringify(res));
  }catch(e){failures.push({game,seed,error:String(e.stack||e)});}
  finally{await page.close();}
 }
 const summary={games,seeds,cases:records.length,ended:records.filter(x=>x.terminal).length,
  notEnded:records.filter(x=>!x.terminal).map(x=>({game:x.game,seed:x.seed,rounds:x.rounds,steps:x.steps,scoreHigh:x.scoreHigh})),
  failures:failures.length,all:records.map(x=>({game:x.game,seed:x.seed,terminal:x.terminal,rounds:x.rounds,scoreHigh:x.scoreHigh,scores:x.scores}))};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 fs.writeFileSync(out+'/results.json',JSON.stringify(records,null,2));
 console.log('LONG_TEAM_SUMMARY '+JSON.stringify(summary));
 if(failures.length)process.exitCode=1;
}finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
