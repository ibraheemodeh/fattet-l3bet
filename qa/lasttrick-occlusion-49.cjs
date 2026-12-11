'use strict';
/* Audit after a genuine completed trick (not placeholder opening screen).
   Verify top-left scores and top-right last-trick never cover each other or
   a player's visible name/hand on 320/390/768/1366. Do not mutate UI source. */
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const out='test-output/lasttrick49';fs.mkdirSync(out,{recursive:true});
const games=['syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','hand','hand-partner','hand-saudi','hand-saudi-partner','banakil','complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6','baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex','dama','tonj','concan','domino','domino-partner','ronda','saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31','oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
const widths=[320,390,768,1366];
const results=[],failures=[],screenshots=[];
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const width of widths){
   const page=await browser.newPage();await page.setViewport({width,height:width===320?740:width===390?844:width===768?1024:768});
   page.setDefaultTimeout(30000);
   const pageErrors=[];page.on('pageerror',e=>pageErrors.push(String(e.message||e)));
   await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
   for(const game of games){
    let result;
    try{
     result=await page.evaluate((id)=>{
      createGame(id,{randomDealer:false});
      const s=active.state,E=ENGINES[s.kind];let transitions=0,stalled=0;
      while(!lastTrickPanel(s)&&s.phase!=='over'&&transitions<160&&typeof E?.bot==='function'){
       const old=JSON.stringify(s);
       if(s.phase==='roundEnd'&&typeof E.next==='function')E.next(s);
       else E.bot(s);
       transitions++;
       if(JSON.stringify(s)===old){stalled++;if(stalled>=3)break;}else stalled=0;
      }
      render();
      const score=document.querySelector('.play-surface .approved-six-score-panel');
      const last=document.querySelector('.play-surface [data-last-trick-panel]');
      const panelRect=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x,y:b.y,left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height};};
      const overlap=(a,b)=>a&&b?Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)):0;
      const scoreRect=panelRect(score),lastRect=panelRect(last);
      const names=[...document.querySelectorAll('.player-details, .seat-chip>b, .last-trick-panel + .seat-row b')].map((e,i)=>({i,rect:panelRect(e),text:e.textContent?.trim().slice(0,35)}));
      const trueNames=names.filter(x=>x.rect&&x.rect.width>0&&x.rect.height>0);
      const scoreNameOverlaps=trueNames.filter(x=>overlap(scoreRect,x.rect)>70).map(x=>({name:x.text,area:Math.round(overlap(scoreRect,x.rect))}));
      const lastNameOverlaps=trueNames.filter(x=>overlap(lastRect,x.rect)>70).map(x=>({name:x.text,area:Math.round(overlap(lastRect,x.rect))}));
      return {id,kind:s.kind,phase:s.phase,transitions,hasCompletedTrick:!!s.lastTrick?.length,
       score:scoreRect,last:lastRect,overlapPanels:Math.round(overlap(scoreRect,lastRect)),
       scoreNameOverlaps,lastNameOverlaps,
       docWidth:document.documentElement.scrollWidth,viewport:innerWidth};
     },game);
     const issues=[];
     if(result.last){
      if(result.overlapPanels>80)issues.push('score-overlaps-last-trick');
      if(result.lastNameOverlaps.length)issues.push('last-trick-overlaps-name');
      if(result.scoreNameOverlaps.length)issues.push('score-overlaps-name');
      if(result.last.right>width+8||result.last.left<0)issues.push('last-trick-offscreen');
     }
     if(result.hasCompletedTrick&&['individual','trix','auction','baloot','penalties'].includes(result.kind)&&!result.last)
      issues.push('trick-not-displayed');
     results.push({...result,issues,width});
     for(const issue of issues)failures.push({id:game,width,issue,detail:result});
     if(issues.length&&screenshots.length<16){
      const path=out+'/'+game+'-'+width+'-collision.png';
      await page.screenshot({path,animations:'disabled',fullPage:false});screenshots.push(path);
     }
    }catch(e){failures.push({id:game,width,issue:'exception',detail:String(e.stack||e)});}
   }
   if(pageErrors.length)failures.push({width,issue:'javascript-errors',detail:pageErrors});
   await page.close();
  }
  const byIssue={};for(const f of failures)byIssue[f.issue]=(byIssue[f.issue]||0)+1;
  const casesWithLast=results.filter(x=>x.last).length;
  const summary={games:games.length,widths,checks:results.length,casesWithLast,failures:failures.length,byIssue,screenshots};
  fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
  fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2));
  fs.writeFileSync(out+'/failures.json',JSON.stringify(failures,null,2));
  console.log('LASTTRICK49_SUMMARY '+JSON.stringify(summary));
  console.log('LASTTRICK49_EXAMPLES '+JSON.stringify(failures.slice(0,30).map(f=>({id:f.id,width:f.width,issue:f.issue,score:f.detail?.score,last:f.detail?.last,intersect:f.detail?.overlapPanels}))));
  if(process.env.STRICT_TRICK==='1'&&failures.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
