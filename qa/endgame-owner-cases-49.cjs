'use strict';
/* Independent model-only near-win scenario tests and owner-approved 400
 * tie outcomes. Near-win fixtures are constructed to exercise TERMINAL
 * RULE TRANSITIONS; they are NOT artificially presented as full-game wins.
 */
const puppeteer=require('puppeteer-core'),fs=require('node:fs');
const dir='test-output/endgame-edge49';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage();
 await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
 const data=await page.evaluate(()=>{
  const cases=[],bad=[];
  function check(name,ok,details={}){const result={name,ok:!!ok,details};cases.push(result);if(!ok)bad.push(result);}
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const baseScores=[42,42,10,10]; // both 400 teams qualify, equal total 52:52
  const sample=(scores=baseScores,n=3)=>({variant:'400',scores,history:Array.from({length:n},(_,i)=>({round:i+1}))});
  // Validate user-approved tie-break: draw only after exactly two extra scored rounds.
  const start=sample(); const t0=Individual.decideWinner(start);
  check('400 equal qualifying teams initiate tie-break',t0.tiePending===true&&!t0.end&&t0.draw===false,t0);
  const a={...start,tieBreakAfter:3,history:sample(baseScores,4).history};
  const t1=Individual.decideWinner(a);
  check('400 tie after first extra scored round requires second',t1.tiePending===true&&!t1.end&&!t1.draw,t1);
  const b={...a,history:sample(baseScores,5).history};
  const t2=Individual.decideWinner(b);
  check('400 tie after second extra scored round is confirmed draw',t2.end&&t2.draw&&same(t2.winners,[0,1,2,3]),t2);
  const decided={...a,scores:[43,42,10,10]};
  const t3=Individual.decideWinner(decided);
  check('400 advantage in first extra hand ends immediately for team0',t3.end&&!t3.draw&&same(t3.winners,[0,2]),t3);
  const t4=Individual.decideWinner({...a,scores:[42,43,10,10]});
  check('400 team1 can win first extra hand',t4.end&&!t4.draw&&same(t4.winners,[1,3]),t4);
  const solo=Individual.decideWinner(sample([41,0,0,0]));
  check('400 one player reaches 41 without positive partner does not trigger win',!solo.end&&solo.qualifying.length===0,solo);
  const single=Individual.decideWinner(sample([41,0,1,0]));
  check('400 qualifies once partner also scores positive',single.end&&same(single.winners,[0,2]),single);
  const pointsStart=Individual.create({variant:'400'});
  pointsStart.bids=[5,7,9,10];pointsStart.scores=[0,0,0,0];
  const pts=pointsStart.bids.map((n,p)=>Individual.points(pointsStart,p));
  check('400 low-score bid weights are 10 14 27 40',same(pts,[10,14,27,40]),{actual:pts});
  pointsStart.scores[0]=30;check('400 bid5 value is 5 once current score >=30',Individual.points(pointsStart,0)===5,{actual:Individual.points(pointsStart,0)});
  // Syrian is NOT 400 tiebreak. No accidental 400 status crossover.
  const sy=Individual.decideWinner({variant:'syrian',scores:[41,0,1,0],history:[]});
  check('Syrian41 never enters 400 extra-round tiebreak',sy.end&&sy.draw===false&&same(sy.winners,[0,2])&&!sy.tiePending,sy);
  // Controlled near-win 52-card Klondike fixture using ALL original unique cards.
  createGame('solitaire');
  const sol=active.state;
  const pool=[...sol.stock,...sol.tableau.flat()];
  const origUnique=new Set(pool.map(c=>c.id));
  const physicalSol=pool.length===52&&origUnique.size===52;
  const found=[];
  for(let i=0;i<4;i++){
   const suit=Cards.suits[i];const own=pool.filter(c=>c.s===suit);
   const foundation=own.filter(c=>c.r!==13).sort((a,b)=>(a.r===14?1:a.r)-(b.r===14?1:b.r)).map(c=>({...c,up:true}));
   sol.foundations[i]=foundation;found.push(own.find(c=>c.r===13));
  }
  sol.stock=[];sol.waste=[];sol.tableau=Array.from({length:7},(_,i)=>i<4?[{...found[i],up:true}]:[]);
  const beforeSol=[...sol.stock,...sol.waste,...sol.tableau.flat(),...sol.foundations.flat()];
  check('Solitaire near-win fixture preserves all 52 physical unique cards',physicalSol&&beforeSol.length===52&&new Set(beforeSol.map(c=>c.id)).size===52);
  for(let i=0;i<4;i++){
   const src={type:'tableau',index:i},dest={type:'foundation',index:i};
   check('Solitaire legal 13th foundation completion '+(i+1),Solitaire.canMove(sol,src,dest));
   Solitaire.move(sol,src,dest);
   if(i<3)check('Solitaire does not win before all foundations complete '+(i+1),sol.phase==='play');
  }
  check('Solitaire final legal card auto-wins with correct winner',sol.phase==='over'&&same(sol.winners,[0])&&sol.foundations.every(f=>f.length===13),
   {phase:sol.phase,winners:sol.winners,foundationSizes:sol.foundations.map(f=>f.length)});
  save();
  const restoredSol=restoreData(JSON.parse(localStorage.getItem(KEY)));
  check('Solitaire terminal state survives local storage and restore',restoredSol.active?.id==='solitaire'&&same(restoredSol.active?.state,sol));
  // Controlled near-win Spider fixture: all 104 original physical cards,
  // eight ordered exposed K...A groups and no stock.
  createGame('spider');
  const sp=active.state,all=[...sp.stock,...sp.tableau.flat()];
  const uniq=new Set(all.map(c=>c.id));
  const groups=Array.from({length:8},(_,set)=>all.filter(c=>c.id.startsWith('sp-'+set+'-'))
   .sort((a,b)=>(b.r===14?1:b.r)-(a.r===14?1:a.r)).map(c=>({...c,up:true})));
  const fixtureValid=all.length===104&&uniq.size===104&&groups.every(g=>g.length===13);
  sp.stock=[];sp.tableau=[...groups,[],[]];sp.completed=[];
  check('Spider near-win fixture preserves 104 original physical cards',fixtureValid&&sp.tableau.flat().length===104);
  check('Spider recognizes all eight legal K...A sequences',groups.every(g=>Spider.movable(g,0)));
  Spider.finish(sp);
  check('Spider eight completed sequences cause real win',sp.phase==='over'&&same(sp.winners,[0])&&sp.completed.length===8&&sp.completed.every(g=>g.length===13),{
   phase:sp.phase,winners:sp.winners,groups:sp.completed.length,tableau:sp.tableau.map(g=>g.length)
  });
  save();
  const storedSp=restoreData(JSON.parse(localStorage.getItem(KEY)));
  check('Spider terminal state survives save and restore unchanged',storedSp.active?.id==='spider'&&same(storedSp.active?.state,sp));
  // Reverting to ordinary play should not inherit stale stored Spider cap.
  createGame('solitaire'); const newGame=active.state;
  check('Fresh solo session after Spider win is unaffected',newGame.phase==='play'&&newGame.stock.length>0&&newGame.foundations.every(f=>f.length===0));
  return {cases,failed:bad.length,failures:bad,completed:cases.length};
 });
 fs.writeFileSync(dir+'/results.json',JSON.stringify(data,null,2));
 console.log('EDGE_ENDGAME_49_SUMMARY '+JSON.stringify({cases:data.completed,failed:data.failed,failures:data.failures,results:data.cases}));
 if(data.failed)process.exitCode=1;
 await page.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
