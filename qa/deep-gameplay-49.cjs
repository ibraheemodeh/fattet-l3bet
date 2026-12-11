'use strict';
/*
 * Fattet L3bet Game02–50 deeper engine QA.
 * Real Chrome, no game code edits, no Page01 mutation, no production release.
 * Drives legal bot/engine transitions; validates invariants EVERY move, round
 * transitions, and save/restore. Puzzles get rule-specific smoke + conservation.
 * An incomplete simulation is never reported as a completed match.
 */
const puppeteer=require('puppeteer-core');
const fs=require('node:fs');
const out=process.env.DEEP_LABEL==='extended'?'test-output/deep49-extended':'test-output/deep49';
fs.mkdirSync(out,{recursive:true});
const games=['syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','hand','hand-partner','hand-saudi','hand-saudi-partner','banakil','complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6','baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex','dama','tonj','concan','domino','domino-partner','ronda','saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31','oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
const seeds=process.env.DEEP_SEEDS==='ONE'?[101]:[101,197,313];
const results=[],failures=[],notCompleted=[];
const limit=Number(process.env.DEEP_STEPS||200);
const roundLimit=Number(process.env.DEEP_ROUNDS||2);
const browserArgs=['--no-sandbox','--disable-dev-shm-usage'];
function recordFailure(game,seed,what,details){failures.push({game,seed,what,details});}
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:browserArgs});
 try{
 for(const game of games){
  for(const seed of seeds){
   const page=await browser.newPage();
   page.setDefaultTimeout(120000);
   const jsErrors=[];page.on('pageerror',e=>jsErrors.push(String(e.stack||e)));
   try{
    await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded',timeout:30000});
    const result=await page.evaluate(({game,seed,limit,roundLimit})=>{
      let x=seed>>>0;
      const rng=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
      const original=Math.random;Math.random=rng;
      const issues=[],traces=[],stepsByPhase={},cardChecks=[];
      const problems=(code,detail)=>{issues.push({code,detail});};
      let steps=0,rounds=0,terminal=false,gameKey=null,initial=null;
      const rare=new Set(['individual','trix','auction','baloot','penalties','domino','sevens','oldmaid','basra','ronda','oono','race']);
      const cardId=c=>c&&typeof c==='object'&&typeof c.id==='string'?c.id:null;
      const check=(s,step)=>{
       if(!s||typeof s!=='object'){problems('invalid-state',{step});return false;}
       if(typeof s.kind!=='string'||typeof s.phase!=='string')problems('invalid-kind-phase',{step,kind:s.kind,phase:s.phase});
       const playerCount=Array.isArray(s.hands)?s.hands.length:(Array.isArray(s.positions)?s.positions.length:(s.count||2));
       if(Number.isInteger(s.turn)&&s.turn<0)problems('negative-turn',{step,turn:s.turn});
       if(Number.isInteger(s.turn)&&s.turn>=Math.max(2,playerCount))problems('out-of-range-turn',{step,turn:s.turn,playerCount});
       if(s.scores!==undefined&&(!Array.isArray(s.scores)||s.scores.some(v=>typeof v!=='number'||!Number.isFinite(v))))problems('nonfinite-score',{step,scores:s.scores});
       if(Array.isArray(s.hands)){
        if(s.hands.some(h=>!Array.isArray(h)))problems('broken-hands',{step});
        const flat=s.hands.flat();
        if(flat.some(c=>!c||typeof c!=='object'))problems('malformed-piece',{step});
        if(rare.has(s.kind)){
         const ids=flat.map(cardId).filter(Boolean);
         // Some variants share printed rank/suit across multi-deck cards,
         // but single-deck trick games and UNO use unique physical IDs.
         if(['individual','trix','auction','baloot','penalties','sevens','oldmaid','basra','ronda','oono','domino'].includes(s.kind)&&new Set(ids).size!==ids.length){
          problems('duplicate-card-across-hands',{step,kind:s.kind,count:ids.length,unique:new Set(ids).size});
         }
        }
       }
       if(s.kind==='individual'&&Array.isArray(s.tricks)&&s.tricks.some(t=>!Number.isInteger(t)||t<0||t>13))problems('invalid-trick-counter',{step,tricks:s.tricks});
       if(s.kind==='backgammon'&&s.variant==='tawla31'&&typeof Backgammon.validSaved==='function'&&!Backgammon.validSaved(s))problems('tawla31-validSaved-rejected-live-game',{step,phase:s.phase,turn:s.turn});
       return issues.length===0;
      };
      try{
       createGame(game,{randomDealer:false});
       const s=active?.state;
       if(!s)throw Error('new session missing');
       gameKey=active.key;
       initial={kind:s.kind,variant:s.variant,phase:s.phase,turn:s.turn,handSizes:s.hands?.map(h=>h.length),score:s.scores?.slice()};
       const E=ENGINES[s.kind];
       if(s.kind!=='chess'&&!E)throw Error('No engine for '+s.kind);
       for(let n=0;n<limit;n++){
        steps=n;stepsByPhase[s.phase]=(stepsByPhase[s.phase]||0)+1;
        if(!check(s,n))break;
        if(s.phase==='over'){terminal=true;break;}
        if(s.phase==='roundEnd'){
         rounds++;
         if(rounds>=roundLimit||typeof E?.next!=='function')break;
         const prevRound=s.round;
         E.next(s,rng);
         if(s.phase==='roundEnd'&&s.round===prevRound){problems('round-stalled',{step:n});break;}
         continue;
        }
        const before=JSON.stringify(s);
        try{
         if(s.kind==='mines'){
          if(n===0){Mines.open(s,0);if(!s.cells[0].open||s.cells[0].mine)problems('mines-unsafe-first-open',{});}
          else if(n===1){const j=s.cells.findIndex(c=>!c.open&&!c.mine);if(j>=0){Mines.flag(s,j);Mines.flag(s,j);}}
          else {const j=s.cells.findIndex(c=>!c.mine&&!c.open);if(j>=0)Mines.open(s,j);}
         }else if(s.kind==='solitaire'){
          if(n%4===3&&s.undos.length)Solitaire.undo(s);
          else Solitaire.draw(s);
          if(n===10){
           const count=s.stock.length+s.waste.length+s.tableau.flat().length+s.foundations.flat().length;
           if(count!==52)problems('solitaire-card-conservation',{step:n,count});
          }
         }else if(s.kind==='spider'){
          if(n%5===4&&s.undos.length)Spider.undo(s);
          else if(s.stock.length>=10&&s.tableau.every(h=>h.length))Spider.draw(s);
          else {
           const moves=Spider.legal(s);
           if(moves.length){const move=moves[0];Spider.move(s,move.from,move.index,move.to);}
           else break;
          }
          const count=s.stock.length+s.tableau.flat().length+13*s.completed.length;
          if(count!==104)problems('spider-card-conservation',{step:n,count});
         }else if(s.kind==='chess'){
          const c=getChess();const choices=c.moves({verbose:true});
          if(!choices.length){terminal=true;break;}
          const choice=choices[Math.floor(rng()*choices.length)];
          c.move(choice);s.moves.push(choice.san);s.fen=c.fen();s.turn=s.turn===0?1:0;
          if(c.isGameOver()){s.phase='over';terminal=true;break;}
         }else if(typeof E?.bot==='function')E.bot(s,rng);
         else {problems('no-bot-or-adapter',{step:n,kind:s.kind,phase:s.phase});break;}
        }catch(e){problems('engine-exception',{step:n,phase:s.phase,turn:s.turn,error:String(e.stack||e).slice(0,1800)});break;}
        const after=JSON.stringify(s);
        if(after===before){
         // Some games have a legal wait or exhausted draw. A repeated no-op
         // in the same phase is a stall and needs separate owner review.
         traces.push({step:n,phase:s.phase,turn:s.turn,noChange:true});
         if(traces.slice(-3).length===3&&traces.slice(-3).every(t=>t.noChange)){problems('three-stalled-transitions',{step:n,kind:s.kind,phase:s.phase});break;}
        }else if(traces.length<6)traces.push({step:n,phase:s.phase,turn:s.turn});
        if(issues.length>0)break;
       }
       check(s,steps);
       // Persist a genuine progressed engine state; restore it without
       // resetting round, scores, or choice of shared theme.
       if(issues.length===0){
        save();
        const raw=JSON.parse(localStorage.getItem(KEY));
        const restored=restoreData(raw);
        if(restored.active?.id!==game||restored.active?.key!==gameKey)problems('restore-wrong-game',{id:restored.active?.id,key:restored.active?.key});
        const persisted=restored.active?.state;
        if(s.kind==='spider'&&persisted){
         // The quota guard may retain only a suffix of undo checkpoints.
         // Do NOT excuse any changes to the board, stock, moves or scores.
         const liveGame=JSON.stringify({...s,undos:[]});
         const savedGame=JSON.stringify({...persisted,undos:[]});
         if(liveGame!==savedGame)problems('spider-restore-lost-gameplay-state',{step:steps,phase:s.phase});
         const savedUndo=persisted.undos||[], liveUndo=s.undos||[];
         if(savedUndo.length>liveUndo.length||
             JSON.stringify(savedUndo)!==JSON.stringify(liveUndo.slice(-savedUndo.length)))
          problems('spider-restore-corrupt-undo-suffix',{step:steps,stored:savedUndo.length,live:liveUndo.length});
        }else if(JSON.stringify(persisted)!==JSON.stringify(s))
         problems('restore-lost-engine-state',{kind:s.kind,phase:s.phase});
        if(restored.profile.roomTheme!==data.profile.roomTheme)problems('restore-lost-global-theme',{theme:restored.profile.roomTheme});
       }
       if(s.phase==='over')terminal=true;
       if(s.kind==='mines'&&s.phase!=='over')problems('mines-not-completable',{step:steps,phase:s.phase});
       if(['solitaire','spider'].includes(s.kind)&&!issues.some(x=>x.code.includes('conservation'))){
         // These need human strategy to win; no automatic full-game success claimed.
       }
       if(s.kind==='backgammon'&&s.variant==='tawla31'&&!Backgammon.validSaved(s))problems('live-validSaved-final',{step:steps});
       return {game,seed,initial,final:{kind:s.kind,phase:s.phase,turn:s.turn,round:s.round,scores:s.scores,hands:s.hands?.map(h=>h.length)},terminal,rounds,steps,stepsByPhase,issues:issues.slice(0,8),traces:traces.slice(0,10),saved:true};
      }catch(e){problems('audit-exception',String(e.stack||e).slice(0,2500));return {game,seed,initial,final:null,terminal,rounds,steps,stepsByPhase,issues};}
      finally{Math.random=original;}
    },{game,seed,limit,roundLimit});
    results.push(result);
    for(const q of result.issues)recordFailure(game,seed,q.code,q.detail);
    if(!result.terminal)notCompleted.push({game,seed,phase:result.final?.phase,steps:result.steps,rounds:result.rounds});
    console.log('ENGINE49 '+game+' #'+seed+' '+JSON.stringify({kind:result.initial?.kind,phase:result.final?.phase,steps:result.steps,rounds:result.rounds,terminal:result.terminal,issues:result.issues.map(x=>x.code)}));
    if(jsErrors.length)recordFailure(game,seed,'javascript-pageerror',jsErrors.slice(0,3));
   }catch(e){recordFailure(game,seed,'browser-exception',String(e.stack||e));}
   finally{await page.close();}
  }
 }
 const types={};for(const f of failures)types[f.what]=(types[f.what]||0)+1;
 const byEngine={};for(const x of results){const k=x.initial?.kind||'unknown';(byEngine[k]??={attempts:0,terminal:0,rounds:0,issues:0}).attempts++;byEngine[k].terminal+=Number(x.terminal);byEngine[k].rounds+=x.rounds||0;byEngine[k].issues+=x.issues.length;}
 const summary={games:games.length,seeds,expectedCases:games.length*seeds.length,cases:results.length,limit,roundLimit,failures:failures.length,types,terminalSimulations:results.filter(x=>x.terminal).length,nonterminalSimulations:notCompleted.length,byEngine,firstFailures:failures.slice(0,32),firstIncomplete:notCompleted.slice(0,24)};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
 fs.writeFileSync(out+'/failures.json',JSON.stringify(failures,null,2));
 fs.writeFileSync(out+'/incomplete.json',JSON.stringify(notCompleted,null,2));
 console.log('DEEP49_SUMMARY '+JSON.stringify(summary));
 if(failures.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
