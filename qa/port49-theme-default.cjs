'use strict';
const fs=require('node:fs');
const path=require('node:path');
const puppeteer=require('puppeteer-core');
const output='test-output/port49';
fs.mkdirSync(output,{recursive:true});
const games=[
'syrian','400','trix-complex','trix-complex-partner','trix-partner','trix',
'hand','hand-partner','hand-saudi','hand-saudi-partner','banakil',
'complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6',
'baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex',
'dama','tonj','concan','domino','domino-partner','ronda',
'saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31',
'oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
const viewports=[
 {name:'mobile320',width:320,height:740},
 {name:'mobile390',width:390,height:844},
 {name:'tablet768',width:768,height:1024},
 {name:'desktop1366',width:1366,height:768}
];
const paletteColors={1:'#24684d',2:'#80354d',3:'#14744f',4:'#0e66a8'};
const representative=new Set(['syrian','400','trix-complex','hand','kout6','baloot','domino','jackaroo','chess','mahbooseh','oono','solitaire','oldmaid','mines']);
const report={gameCount:games.length,viewports,results:[],failures:[],screenshots:[],tarneebProtected:null};
function fail(message,extra={}){report.failures.push({message,...extra});}
function safeName(id){return id.replace(/[^a-z0-9_-]/gi,'-')}
async function state(page){return page.evaluate(()=>{
 const g=active?.id,s=active?.state;return {id:g,key:active?.key,
  theme:document.body.dataset.roomTheme,themeButton:document.querySelector('.room-theme-button')?.textContent?.trim(),
  savedTheme:data.profile.roomTheme,
  legacyGameTheme:g?data.profile.roomThemes?.[g]||null:null,
  cssPortColor:getComputedStyle(document.body).getPropertyValue('--port-felt').trim(),
  screenshotWidth:document.documentElement.scrollWidth,screenWidth:innerWidth,
  phase:s?.phase,hasPlaySurface:!!document.querySelector('.play-surface'),
  hasScoreboard:!!document.querySelector('.scoreboard'),
  scores:JSON.stringify(s?.scores||null),
  gameArea:document.querySelector('.play-surface')?.getBoundingClientRect().toJSON()||null};
});}
(async()=>{
 if(games.length!==49||new Set(games).size!==49)throw Error('49 unique required games');
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [gameIndex,id] of games.entries()){
   for(const vp of viewports){
    const page=await browser.newPage();
    page.setDefaultTimeout(12000);
    await page.setViewport({...vp,deviceScaleFactor:1});
    const pageErrors=[];
    page.on('pageerror',e=>pageErrors.push(String(e.message||e)));
    await page.evaluateOnNewDocument(()=>{
      try{
       // A registered new-document hook runs again on reload: clear only once.
       // Otherwise the persistence test itself destroys the saved match.
       if(!sessionStorage.getItem('__port49_qa_initialized')){
        localStorage.clear();
        sessionStorage.setItem('__port49_qa_initialized','yes');
       }
      }catch{}
    });
    try{
     await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded',timeout:45000});
     await page.waitForSelector('[data-page="library"]');
     await page.evaluate(id=>{document.querySelector('[data-page="library"]').click();const e=document.querySelector('[data-launch="'+id+'"]');if(!e)throw Error('Game launcher missing '+id);e.click();},id);
     await page.waitForSelector('.room-theme-button');
     const initial=await state(page);
     if(initial.id!==id||initial.theme!=='3'||initial.themeButton!=='ثيم 3')
       fail('Theme3 initial default or launch mismatch',{id,vp:vp.name,initial});
     if(initial.cssPortColor!==paletteColors[3])
       fail('Theme3 visual token missing',{id,vp:vp.name,found:initial.cssPortColor});
     if(!initial.hasPlaySurface||!initial.hasScoreboard)
       fail('Game UI element missing',{id,vp:vp.name,initial});
     if(id==='oldmaid'&&vp.width<=390&&initial.screenshotWidth>vp.width+8)
       fail('Old Maid narrow viewport horizontally overflows',{id,vp:vp.name,scrollWidth:initial.screenshotWidth,screen:vp.width});
     const initialScores=initial.scores;
     const sequence=['4','1','2','3'];
     for(const t of sequence){
      await page.evaluate(()=>{
        const button=document.querySelector('.room-theme-button');
        if(!button)throw Error('Missing active theme control');
        button.click();
        if(document.querySelector('#dialog[open]'))throw Error('Theme switch unexpectedly opened a modal');
      });
      const m=await state(page);
      const expected=paletteColors[Number(t)];
      if(m.theme!==t||m.savedTheme!==t||m.legacyGameTheme!==null||m.themeButton!=='ثيم '+t||m.cssPortColor!==expected||m.id!==id||m.key!==initial.key)
       fail('Theme selector must be global, visually apply and preserve round',{id,vp:vp.name,theme:t,found:m,expected});
      if(m.scores!==initialScores)
       fail('Theme change unexpectedly altered scores',{id,vp:vp.name,theme:t,initialScores,after:m.scores});
      report.results.push({id,viewport:vp.name,theme:t,computed:m.cssPortColor,docWidth:m.screenshotWidth,screenWidth:vp.width,phase:m.phase,errors:[...pageErrors]});
      if(vp.name==='mobile390'&&(t==='3'||representative.has(id))||(vp.name==='desktop1366'&&representative.has(id))){
       const filename=String(gameIndex+2).padStart(2,'0')+'-'+safeName(id)+'-'+vp.name+'-theme'+t+'.png';
       await page.evaluate(()=>{const toast=document.getElementById('toast');if(toast)toast.style.visibility='hidden';});
       await page.screenshot({path:path.join(output,filename),fullPage:false,animations:'disabled'});
       await page.evaluate(()=>{const toast=document.getElementById('toast');if(toast)toast.style.visibility='';});
       report.screenshots.push(filename);
      }
     }
     if(pageErrors.length)fail('JavaScript errors during theme switching',{id,vp:vp.name,errors:pageErrors});
     // One game sample: verify persisted selection and resume across refresh.
     if(vp.name==='mobile390'&&id==='syrian'){
      await page.reload({waitUntil:'domcontentloaded'});
      await page.evaluate(()=>{
        const resume=document.querySelector('[data-action="resume"]');
        if(resume)resume.click();
        else if(active?.id)resumeGame();
      });
      await page.waitForSelector('.room-theme-button');
      const restored=await state(page);
      if(restored.id!==id||restored.theme!=='3'||restored.key!==initial.key)
       fail('Save/resume loses global theme/game state',{restored,initial});
      await page.evaluate(()=>{
       openWebPage('settings');
       const form=document.querySelector('#settings-form');
       if(!form)throw Error('Missing settings form');
       form.requestSubmit();
       openWebPage('game');
      });
      const afterSettings=await state(page);
      if(afterSettings.id!==id||afterSettings.theme!=='3'||afterSettings.savedTheme!=='3'||afterSettings.key!==initial.key)
       fail('Saving profile settings erased global theme or game state',{afterSettings,initial});
     }
    }catch(e){fail('Exception',{id,vp:vp.name,error:String(e.stack||e)});try{await page.screenshot({path:path.join(output,'FAIL-'+safeName(id)+'-'+vp.name+'.png'),fullPage:false})}catch{}}
    finally{await page.close();}
   }
   console.log('GAME QA '+String(gameIndex+2).padStart(2,'0')+'/50 '+id);
  }
  // All 50 games must share one persisted preference. Keep the approved
  // standalone Tarneeb snapshot and engine files unedited; only the preview
  // shell's choice is global. Check transitions across unrelated engines.
  const p=await browser.newPage();
  await p.setViewport({width:390,height:844,deviceScaleFactor:1});
  await p.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{localStorage.clear();data=defaultData();active=null;createGame('syrian');});
  await p.waitForSelector('.room-theme-button');
  const first=await state(p);
  if(first.theme!=='3'||first.savedTheme!=='3')fail('Global default Theme3 missing',{first});
  await p.evaluate(()=>document.querySelector('.room-theme-button').click());
  const changed=await state(p);
  if(changed.theme!=='4'||changed.savedTheme!=='4'||changed.id!=='syrian'||changed.key!==first.key||changed.scores!==first.scores)
    fail('Global theme change altered round/score or failed to save',{first,changed});
  for(const nextGame of ['trix-complex','chess','tarneeb','oono','mines']){
   await p.evaluate(id=>createGame(id,id==='tarneeb'?{target:41,randomDealer:false}:{}),nextGame);
   await p.waitForSelector('.room-theme-button');
   const current=await state(p);
   if(current.id!==nextGame||current.theme!=='4'||current.savedTheme!=='4'||current.themeButton!=='ثيم 4')
     fail('Switching between games lost global Theme4',{nextGame,current});
   if(nextGame==='tarneeb')report.tarneebProtected=current;
  }
  await p.evaluate(()=>createGame('tarneeb',{target:41,randomDealer:false}));
  const tarneebBefore=await state(p);
  await p.evaluate(()=>document.querySelector('.room-theme-button').click()); // 4 => 1
  const tarneebAfter=await state(p);
  if(tarneebAfter.theme!=='1'||tarneebAfter.savedTheme!=='1'||tarneebAfter.key!==tarneebBefore.key||tarneebAfter.scores!==tarneebBefore.scores)
   fail('Changing theme from Game01 preview failed or touched match data',{tarneebBefore,tarneebAfter});
  await p.evaluate(()=>createGame('syrian'));
  const syrianAgain=await state(p);
  if(syrianAgain.theme!=='1'||syrianAgain.savedTheme!=='1')fail('Theme selected in Game01 not shared with Game02',{syrianAgain});
  await p.reload({waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{resumeGame()});
  await p.waitForSelector('.room-theme-button');
  const afterReload=await state(p);
  if(afterReload.theme!=='1'||afterReload.savedTheme!=='1'||afterReload.id!=='syrian')
    fail('Global selected theme not persistent across refresh',{afterReload});
  await p.evaluate(()=>{
    openWebPage('settings');
    const themeSelect=document.querySelector('#settings-form select[name="roomTheme"]');
    if(!themeSelect)throw Error('Missing global theme setting');
    themeSelect.value='2';
    document.querySelector('#settings-form').requestSubmit();
    createGame('trix-complex');
  });
  const afterSettings=await state(p);
  if(afterSettings.theme!=='2'||afterSettings.savedTheme!=='2'||afterSettings.id!=='trix-complex')
    fail('Settings theme is not global for subsequent games',{afterSettings});
  await p.close();
  fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(report,null,2));
  const summary={games:games.length,cases:report.results.length,viewports:viewports.length,screenshots:report.screenshots.length,
   failures:report.failures.length,firstFailures:report.failures.slice(0,30),tarneeb:report.tarneebProtected?.theme||null};
  fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(summary,null,2));
  console.log('THEME50_GLOBAL_QA_SUMMARY '+JSON.stringify(summary));
  if(report.failures.length)process.exitCode=1;
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
