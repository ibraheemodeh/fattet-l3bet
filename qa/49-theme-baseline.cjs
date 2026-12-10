'use strict';
const puppeteer=require('puppeteer-core');
const fs=require('node:fs');
const path=require('node:path');
const output='test-output/theme49-baseline';
fs.mkdirSync(output,{recursive:true});
const catalog=require('../src/catalog.js');
const games=catalog.filter((g)=>g.index>=2);
const representative=new Set(['syrian','trix-complex','hand','kout6','baloot','domino','jackaroo','chess','mahbooseh','oono','solitaire','mines']);
const sizes=[{name:'mobile320',width:320,height:740},{name:'mobile390',width:390,height:844},{name:'tablet768',width:768,height:1024},{name:'desktop1366',width:1366,height:768}];
const themePreviewCss="\n/* PREVIEW ONLY — injected into ephemeral Chrome test page.\n * NOT an application stylesheet; no game files are modified.\n * Color values use the visual language of locked Tarneeb, with each engine's\n * game-meaningful colors (chess squares, Uno suits, dice/tiles) left alone.\n */\nbody[data-port-theme]{--room-ink:#fff5dd;--room-accent:#d5b773;--room-border:#9d815a;--room-felt:#15533b;--room-felt2:#082e27;--room-outline:#c7cbd0;--room-shell:#102b26;}\nbody[data-port-theme=\"1\"]{--room-felt:#176144;--room-felt2:#08392b;--room-border:#a6bdc0;--room-outline:#b6c5cb;--room-shell:#123f32;--room-accent:#e1d7b8;}\nbody[data-port-theme=\"2\"]{--room-felt:#69243d;--room-felt2:#270d22;--room-border:#d7ae65;--room-outline:#ecc27b;--room-shell:#4e1730;--room-accent:#f4cf8e;}\nbody[data-port-theme=\"3\"]{--room-felt:#255e3e;--room-felt2:#0e3d2b;--room-border:#a97748;--room-outline:#d1a678;--room-shell:#674327;--room-accent:#e8c698;}\nbody[data-port-theme=\"4\"]{--room-felt:#254c72;--room-felt2:#10273d;--room-border:#a97748;--room-outline:#d1a678;--room-shell:#674327;--room-accent:#d6b98b;}\nbody[data-port-theme] .play-surface{background:linear-gradient(145deg,var(--room-shell),var(--room-felt2))!important;border:2px solid var(--room-border)!important;box-shadow:0 6px 24px #0003!important}\nbody[data-port-theme] .game-toolbar{background:var(--room-shell)!important;border:1px solid var(--room-border)!important;color:var(--room-ink)!important}\nbody[data-port-theme] .game-toolbar .round-label,body[data-port-theme] .game-toolbar .scoreboard,body[data-port-theme] .game-toolbar small{color:var(--room-accent)!important}\nbody[data-port-theme] .game-toolbar button:not(.playing-card){border-color:var(--room-border)!important}\nbody[data-port-theme] :is(.felt-table,.more-felt,.domino-table,.basra-floor){background:radial-gradient(ellipse at 50% 34%,var(--room-felt),var(--room-felt2))!important;border:7px solid var(--room-outline)!important;box-shadow:inset 0 0 0 3px var(--room-border),inset 0 0 50px #0005,0 7px 20px #0005!important;}\nbody[data-port-theme] .felt-table .player{background:var(--room-shell)!important;color:var(--room-ink)!important;border-color:var(--room-outline)!important}\nbody[data-port-theme] :is(.seat-chip,.score-team,.phase-banner,.expanded-game>.seat-row,.chess-info,.chess-players,.game-mode){border-color:var(--room-border)!important;}\nbody[data-port-theme] .expanded-game{background:linear-gradient(160deg,var(--room-felt),var(--room-felt2))!important;border:3px solid var(--room-outline)!important;color:var(--room-ink)!important}\nbody[data-port-theme] .expanded-game :is(.phase-banner,.seat-row,.seat-chip){background:var(--room-shell)!important;color:var(--room-ink)!important}\nbody[data-port-theme] :is(.domino-table,.dama-board,.bg-board,.race-board,.ludo-board,.chess-layout,.solitaire-board,.snakes-board,.mines-board,.mine-board,.oono-board){outline:3px solid var(--room-outline)!important;outline-offset:3px;box-shadow:0 3px 18px #0005!important}\nbody[data-port-theme] :is(.game-footnote,.result-card,.result-view){border-color:var(--room-border)!important}\nbody[data-port-theme=\"3\"] .play-surface,body[data-port-theme=\"4\"] .play-surface{background:repeating-linear-gradient(90deg,#26130917 0 4px,transparent 4px 17px),linear-gradient(130deg,#9d673a,#5a341d 52%,#7c4a27)!important}\nbody[data-port-theme=\"3\"] .game-toolbar,body[data-port-theme=\"4\"] .game-toolbar{background:linear-gradient(170deg,#6d452b,#291c17)!important}\n";
const report={screenshotMethod:'viewport-only (RTL-safe)',type:'read-only-preview',timestamp:new Date().toISOString(),source:'main',notTarneebChanges:true,gameCount:games.length,themeCount:4,rows:[],samples:[],errors:[]};
function fileName(x){return x.replace(/[^a-z0-9_.-]/gi,'-');}
(async()=>{
if(games.length!==49)throw Error('Expected exactly Game02..Game50; catalog changed');
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
try {
for(const game of games){
for(const size of sizes){
const page=await browser.newPage();
page.setDefaultTimeout(15000);
await page.setViewport({...size,deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(String(e.message||e)));
await page.evaluateOnNewDocument(()=>{try{localStorage.clear();}catch(e){}});
try{
await page.goto('http://127.0.0.1:8765/dist/Fattet-L3bet.html',{waitUntil:'domcontentloaded',timeout:45000});
await page.waitForSelector('[data-page="library"]',{timeout:15000});
await page.evaluate((id)=>{
  const l=document.querySelector('[data-page="library"]');
  if(!l)throw Error('Missing library navigation');
  l.click();
  const launch=document.querySelector('[data-launch="'+id+'"]');
  if(!launch)throw Error('Missing game launch '+id);
  launch.click();
},game.id);
await page.waitForSelector('.play-surface',{timeout:16000});
if(['mines','oldmaid'].includes(game.id)&&['mobile320','mobile390'].includes(size.name)){
 await page.screenshot({path:path.join(output,'BASELINE-'+game.id+'-'+size.name+'.png'),fullPage:true,animations:'disabled'});
}
await page.addStyleTag({content:themePreviewCss});
for(const theme of ['1','2','3','4']){
await page.evaluate(t=>document.body.dataset.portTheme=t,theme);
const row=await page.evaluate(({id,index,kind,theme,size})=>{
 const table=document.querySelector('.play-surface');
 const app=document.querySelector('#app');
 const visible=!!table&&table.getBoundingClientRect().height>0;
 const geom=table?table.getBoundingClientRect():null;
 const room=document.querySelector('.felt-table,.more-felt,.expanded-game,.chess-layout,.domino-table,.bg-board');
 const rect=geom?{left:Math.round(geom.left),right:Math.round(geom.right),width:Math.round(geom.width)}:null;
 return {id,index,kind,theme,viewport:size.name,rendered:visible,screenWidth:innerWidth,
  documentWidth:document.documentElement.scrollWidth,
  horizontalOverflow:document.documentElement.scrollWidth>innerWidth+8,
  gameAreaWidth:geom?Math.round(geom.width):null,
  gameAreaHeight:geom?Math.round(geom.height):null,
  gameAreaLeft:rect?.left??null,gameAreaRight:rect?.right??null,
  gamePanelClipped:!!rect&&(rect.left < -3 || rect.right > innerWidth+3),
  previewBg:getComputedStyle(table).backgroundImage||getComputedStyle(table).backgroundColor,
  roomBg:room?getComputedStyle(room).backgroundImage:null,
  hasScoreboard:!!document.querySelector('.scoreboard'),
  hasPlaySurface:!!document.querySelector('.play-surface'),
  hasDialogOpen:!!document.querySelector('dialog[open]'),
  interactiveTargets:document.querySelectorAll('button:not(:disabled)').length,
  gameDisplayState:document.querySelector('.game-toolbar')?.textContent?.slice(0,100)||'',
  errorText:document.querySelector('.empty-state')?.innerText?.slice(0,160)||null};
},{id:game.id,index:game.index,kind:game.engine,theme,size});
row.jsErrors=[...errors];
report.rows.push(row);
if(size.name==='mobile390'||(representative.has(game.id)&&size.name==='desktop1366')){
const name=fileName(String(game.index).padStart(2,'0')+'-'+game.id+'-'+size.name+'-theme'+theme+'.png');
/* Chromium fullPage screenshots of RTL documents can crop/shift content
 * despite valid bounding rectangles. Capture the actual viewport instead.
 */
await page.screenshot({path:path.join(output,name),fullPage:false,animations:'disabled'});
report.samples.push(name);
}
}
}catch(e){
report.errors.push({id:game.id,viewport:size.name,error:String(e.message||e),pageErrors:errors});
const name='ERROR-'+fileName(game.id+'-'+size.name)+'.png';
try{await page.screenshot({path:path.join(output,name),fullPage:true})}catch(err){}
}finally{await page.close()}
}
console.log('AUDIT PROGRESS '+game.index+'/50 '+game.id);
}
fs.writeFileSync(path.join(output,'49-game-four-theme-review.json'),JSON.stringify(report,null,2));
const failed=report.rows.filter(r=>!r.rendered||r.jsErrors.length||r.horizontalOverflow||r.gamePanelClipped||r.interactiveTargets===0);
const brief={games:games.length,viewportCases:games.length*sizes.length,themes:4,checked:report.rows.length,errors:report.errors.length,flagged:failed.length,samples:report.samples.length,flags:failed.slice(0,40).map(r=>({id:r.id,viewport:r.viewport,theme:r.theme,overflow:r.horizontalOverflow,clipped:r.gamePanelClipped,left:r.gameAreaLeft,right:r.gameAreaRight,errors:r.jsErrors}))};
fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(brief,null,2));
console.log('AUDIT REPORT '+JSON.stringify(brief));
}finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
