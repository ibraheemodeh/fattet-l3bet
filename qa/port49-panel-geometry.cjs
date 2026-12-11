'use strict';
/* Browser geometry audit for all 49 non-Tarneeb games. Read-only DOM inspection.
   Intentionally separate from game engine/rules and final-owner approval. */
const fs=require('node:fs');
const puppeteer=require('puppeteer-core');
const out='test-output/layout49';
fs.mkdirSync(out,{recursive:true});
const games=['syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','hand','hand-partner','hand-saudi','hand-saudi-partner','banakil','complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6','baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex','dama','tonj','concan','domino','domino-partner','ronda','saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31','oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
const viewports=[{name:'mobile320',width:320,height:740},{name:'mobile390',width:390,height:844},{name:'tablet768',width:768,height:1024},{name:'desktop1366',width:1366,height:768}];
const results=[], failures=[], screenshots=[];
const simpleRect=(e)=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x,y:b.y,left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight};};
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const vp of viewports){
  const page=await browser.newPage();
  page.setDefaultTimeout(20000);
  await page.setViewport({...vp,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e.message||e)));
  await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
  for(const id of games){
   let result=null;
   try{
    result=await page.evaluate((id)=>{
     if(typeof createGame!=='function')throw Error('missing createGame');
     createGame(id);
     const area=document.querySelector('.play-surface');
     // Expanded games mount the panel directly inside play-surface; card
     // tables mount the accepted panel inside .table-area. Both are valid.
     const expanded=area?.classList.contains('owner-extra-scoreboard');
     const table=area?.querySelector('.table-area.mobile-premium-table');
     const panel=expanded
       ?area.querySelector(':scope > .approved-six-score-panel')
       :table?.querySelector(':scope > .approved-six-score-panel');
     const next=expanded ? panel?.nextElementSibling : table?.querySelector(':scope > .felt-table');
     const ring=document.querySelector('[data-turn-timer-seat]');
     const soloCountdown=document.querySelector('.owner-solo-turn-seconds');
     const clockExpected=approvedClockApplies(active?.state);
     const visible=e=>!!(e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility!=='hidden');
     const rect=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight};};
     return {id,kind:active?.state?.kind,engine:active?.id,theme:document.body.dataset.roomTheme,
      surface:rect(expanded?area:(table||area)),panel:rect(panel),board:rect(next),hasPanel:!!panel,layout:expanded?'expanded':'table',
      hasTrick:!!document.querySelector('[data-last-trick-panel]'),
      oldmaidCardCount:document.querySelectorAll('.hidden-hand>.card-back').length,
      viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,
      panelText:panel?.textContent?.trim().slice(0,95),errorCount:0,
      clockExpected,clockRendered:visible(ring)||visible(soloCountdown),
      clockRemainingMs:ring?Number(ring.dataset.turnTimerLeftMs):null,
      clockNodes:(ring?1:0)+(soloCountdown?1:0),
      scrollbarOnPanel:panel?panel.scrollHeight>panel.clientHeight+4:false};
    },id);
    const issues=[];
    if(!result.surface)issues.push('no-game-surface');
    if(!result.hasPanel)issues.push('missing-top-left-panel');
    if(result.panel&&result.board&&result.panel.bottom>result.board.top+3)issues.push('panel-overlaps-play-area');
    if(result.panel&&result.panel.left<result.surface.left-3)issues.push('panel-escapes-left');
    if(result.panel&&result.panel.right>result.surface.right+3)issues.push('panel-escapes-right');
    if(result.scrollbarOnPanel)issues.push('panel-content-clipped');
    if(result.clockExpected&&!result.clockRendered)issues.push('missing-visible-30s-clock');
    if(result.clockRemainingMs!==null&&(result.clockRemainingMs<0||result.clockRemainingMs>30000))issues.push('clock-out-of-range');
    if(result.documentWidth>vp.width+8)issues.push('document-horizontal-overflow');
    for(const issue of issues)failures.push({id,viewport:vp.name,issue,details:result});
    result.issues=issues;results.push({...result,viewportName:vp.name});
    if(issues.length&&screenshots.length<16){
     const pic=id+'-'+vp.name+'-layout.png';
     await page.screenshot({path:out+'/'+pic,animations:'disabled',fullPage:false});
     screenshots.push(pic);
    }
   }catch(e){failures.push({id,viewport:vp.name,issue:'exception',error:String(e.stack||e)});}
  }
  if(errors.length)failures.push({viewport:vp.name,issue:'javascript-errors',errors});
  await page.close();
 }
 const byIssue={};for(const f of failures)byIssue[f.issue]=(byIssue[f.issue]||0)+1;
 const summary={count:results.length,games:games.length,viewportCount:viewports.length,failures:failures.length,byIssue,screenshots};
 fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 fs.writeFileSync(out+'/geometry.json',JSON.stringify(results,null,2));
 fs.writeFileSync(out+'/failures.json',JSON.stringify(failures,null,2));
 console.log('LAYOUT49_GEOMETRY_SUMMARY '+JSON.stringify(summary));
 console.log('LAYOUT49_GEOMETRY_ISSUES '+JSON.stringify(failures.slice(0,24).map(x=>({id:x.id,viewport:x.viewport,issue:x.issue,panel:x.details?.panel,board:x.details?.board}))));
 if(process.env.STRICT_LAYOUT==='1'&&failures.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
