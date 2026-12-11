'use strict';
/* 30-second clock across EVERY Game02–50, even after switching a globally
 * shared theme. Advances Date.now based turn anchor, never waits 30s nor
 * changes approved Game01.
 */
const fs=require('node:fs'),puppeteer=require('puppeteer-core');
const out='test-output/clock-theme49';fs.mkdirSync(out,{recursive:true});
const games=['syrian','400','trix-complex','trix-complex-partner','trix-partner','trix','hand','hand-partner','hand-saudi','hand-saudi-partner','banakil','complex-cc','cc-partner','kasra','kasra-partner','kout4','kout6','baloot','leekha','bent','basra','egyptian','estimation','jackaroo','jackaroo-complex','dama','tonj','concan','domino','domino-partner','ronda','saudi-deal','monopo-deal','oono','chess','ludo','bank','mahbooseh','tawla31','oldmaid','shesh','sevens','batak','tito','solitaire','oono-plus','spider','snakes','mines'];
(async()=>{
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
try{
const page=await browser.newPage();await page.goto('http://127.0.0.1:8765/preview/49-games-four-themes-theme3-main-20261210.html',{waitUntil:'domcontentloaded'});
const result=await page.evaluate((ids)=>{
 const cases=[],failures=[];
 for(const id of ids){
  const record={id};
  try{
   createGame(id,{randomDealer:false});
   const s=active.state,t=active.turnClock;
   record.kind=s.kind;record.phase=s.phase;
   record.applies=approvedClockApplies(s);
   record.duration=t?.durationMs??null;
   record.initial=approvedClockRemaining();
   record.themeBefore=data.profile.roomTheme;
   record.clockRendered=!!document.querySelector('[data-turn-seconds-seat]');
   if(!record.applies||!t||t.durationMs!==30000||record.initial<27500||record.initial>30000)
    throw Error('not initial 30 seconds');
   if(!record.clockRendered)throw Error('no visible clock label');
   if(!Number.isFinite(t.startedAt))throw Error('clock did not start');
   // Advance the legal current turn by 11 actual-equivalent seconds.
   t.startedAt-=11000;
   render();
   record.after11=approvedClockRemaining();
   if(record.after11<15500||record.after11>20000)throw Error('countdown reset/stuck before theme');
   const key=active.key,scoreBefore=JSON.stringify(s.scores??null);
   document.querySelector('[data-action="room-themes"]')?.click();
   record.themeAfter=data.profile.roomTheme;record.afterTheme=approvedClockRemaining();
   if(record.themeAfter===record.themeBefore||document.body.dataset.roomTheme!==record.themeAfter)
    throw Error('theme not changed globally');
   if(active?.key!==key||JSON.stringify(s.scores??null)!==scoreBefore)
    throw Error('theme click changed match/score');
   if(Math.abs(record.afterTheme-record.after11)>1250)
    throw Error('theme click reset countdown');
   save();
   const raw=JSON.parse(localStorage.getItem(KEY));
   const restored=restoreData(raw);
   if(restored.profile.roomTheme!==record.themeAfter||restored.active?.id!==id||
      restored.active?.key!==key||!Number.isFinite(restored.active?.turnClock?.startedAt))
    throw Error('theme/match/clock not persisted together');
   record.passed=true;
  }catch(e){record.passed=false;record.error=String(e.stack||e).slice(0,900);failures.push(record);}
  cases.push(record);
 }
 return {total:ids.length,passed:cases.filter(x=>x.passed).length,failed:failures.length,firstFailures:failures.slice(0,15),cases};
},games);
fs.writeFileSync(out+'/report.json',JSON.stringify(result,null,2));
console.log('CLOCK_THEME49_SUMMARY '+JSON.stringify({...result,cases:undefined}));
if(result.failed)process.exitCode=1;
await page.close();
}finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
