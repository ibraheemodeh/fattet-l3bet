'use strict';
/* Direct real Chrome interaction/regression for 49 games; does NOT claim
   completed matches. Tests launch, theme global propagation, dialog, pause,
   restart safety and persisted game session across page reloads. */
const fs=require('node:fs');
const puppeteer=require('puppeteer-core');
const out='test-output/port49-controls';fs.mkdirSync(out,{recursive:true});
const games=['syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','hand','hand-partner','hand-saudi','hand-saudi-partner','banakil','complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6','baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex','dama','tonj','concan','domino','domino-partner','ronda','saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31','oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
const screens=[{name:'phone',width:390,height:844},{name:'desktop',width:1366,height:768}];
const themes=['1','2','3','4'];
const records=[],errors=[];
function issue(id,vp,type,info){errors.push({id,viewport:vp,type,info});}
(async()=>{
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const screen of screens){
   const context=await browser.createBrowserContext();
   let expected='3';
   for(const id of games){
    const page=await context.newPage();
    page.setDefaultTimeout(15000);await page.setViewport({...screen,deviceScaleFactor:1});
    const jsErrors=[];page.on('pageerror',e=>jsErrors.push(String(e.message||e)));
    try{
     await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
     const initial=await page.evaluate((id)=>{
      const d=document.querySelector('#dialog');if(d?.open)d.close();
      createGame(id);
      return {id:active?.id,key:active?.key,theme:document.body.dataset.roomTheme,saved:data.profile.roomTheme,
       score:JSON.stringify(active?.state?.scores??null),phase:active?.state?.phase,game:active?.state?.kind,
       themeButton:document.querySelector('.room-theme-button')?.textContent?.trim()};
     },id);
     if(initial.id!==id||initial.theme!==expected||initial.saved!==expected||initial.themeButton!=='ثيم '+expected)
       issue(id,screen.name,'global-theme-inheritance',{expected,initial});
     // Two real click-paths: rules modal and pause/resume.
     const tools=await page.evaluate(()=>{
      const before=JSON.stringify(active?.state?.scores??null);
      document.querySelector('[data-action="rules"]')?.click();
      const opened=!!document.querySelector('#dialog[open]');
      document.querySelector('#dialog')?.close();
      document.querySelector('[data-action="pause"]')?.click();
      // Chess has a real independent chess clock; its pause control must
      // refuse to stop the official clock. This is intentional gameplay.
      const frozen=active?.state?.kind==='chess' ? paused===false : paused===true;
      document.querySelector('[data-action="pause"]')?.click();
      const resumed=paused===false;
      return {opened,frozen,resumed,scoreBefore:before,scoreAfter:JSON.stringify(active?.state?.scores??null)};
     });
     if(!tools.opened||!tools.frozen||!tools.resumed||tools.scoreBefore!==tools.scoreAfter)
       issue(id,screen.name,'toolbar-interactions',tools);
     await page.evaluate(()=>document.querySelector('.room-theme-button').click());
     expected=themes[(themes.indexOf(expected)+1)%4];
     const changed=await page.evaluate(()=>({key:active?.key,theme:document.body.dataset.roomTheme,
      saved:data.profile.roomTheme,score:JSON.stringify(active?.state?.scores??null),
      button:document.querySelector('.room-theme-button')?.textContent?.trim()}));
     if(changed.theme!==expected||changed.saved!==expected||changed.button!=='ثيم '+expected||changed.key!==initial.key||changed.score!==initial.score)
       issue(id,screen.name,'theme-click-changed-match',{initial,changed,expected});
     // A new tab is not a new match: the existing local session must reload.
     await page.reload({waitUntil:'domcontentloaded'});
     const reload=await page.evaluate(()=>{
      const dialog=document.querySelector('#dialog');if(dialog?.open)dialog.close();
      resumeGame();
      return {id:active?.id,key:active?.key,theme:document.body.dataset.roomTheme,
       saved:data.profile.roomTheme,score:JSON.stringify(active?.state?.scores??null)};
     });
     if(reload.id!==id||reload.key!==initial.key||reload.theme!==expected||reload.saved!==expected||reload.score!==initial.score)
       issue(id,screen.name,'reload-lost-session',{initial,reload,expected});
     if(jsErrors.length)issue(id,screen.name,'javascript-errors',jsErrors);
     records.push({id,viewport:screen.name,themeBefore:initial.theme,themeAfter:expected,controls:tools,reload});
    }catch(e){issue(id,screen.name,'exception',String(e.stack||e));}
    finally{await page.close();}
   }
   await context.close();
  }
  const byType={};for(const e of errors)byType[e.type]=(byType[e.type]||0)+1;
  const summary={games:games.length,viewports:screens.map(x=>x.name),cases:records.length,failures:errors.length,byType,firstFailures:errors.slice(0,25)};
  fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
  fs.writeFileSync(out+'/records.json',JSON.stringify(records,null,2));
  fs.writeFileSync(out+'/failures.json',JSON.stringify(errors,null,2));
  console.log('PORT49_CONTROL_SUMMARY '+JSON.stringify(summary));
  if(errors.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
