import { Chess } from './vendor/chess.mjs';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C=globalThis.Cards, ENGINES={tarneeb:Tarneeb,trix:Trix,domino:Domino,sevens:Sevens,oldmaid:Oldmaid,mines:Mines,snakes:Snakes,solitaire:Solitaire,individual:Individual,basra:Basra,spider:Spider,penalties:Penalties,auction:Auction,baloot:Baloot,rummy:Rummy,concan:Concan,oono:Oono,tonj:Tonj,deal:PropertyDeal,dama:Dama,backgammon:Backgammon,race:Race,ronda:Ronda};
const KEY='fattet-l3bet-v1', defaultData=()=>({version:1,profile:{name:'إبراهيم',speed:850,sound:true,theme:'emerald',roomTheme:'1',cardStyle:'clean',largeCards:false,handOrder:'suit'},records:[],favorites:[],active:null});
let data=defaultData(),storageOK=true;
function restoreData(raw){
 if(raw?.version!==1||typeof raw!=='object'||Array.isArray(raw))throw Error('ملف النسخة الاحتياطية غير متوافق');
 const fallback=defaultData(),p={...fallback.profile,...(raw.profile&&typeof raw.profile==='object'&&!Array.isArray(raw.profile)?raw.profile:{})};
 p.name=typeof p.name==='string'&&p.name.trim()?p.name.trim().slice(0,24):fallback.profile.name;
 p.speed=[350,850,1400].includes(Number(p.speed))?Number(p.speed):850;
 p.theme=['emerald','midnight','royal'].includes(p.theme)?p.theme:'emerald';
 p.roomTheme=['1','2','3','4'].includes(p.roomTheme)?p.roomTheme:'1';
 p.cardStyle='clean'; // Migrate stored/backed-up obsolete card designs to the approved single design.
 p.handOrder=['suit','rank'].includes(p.handOrder)?p.handOrder:'suit';
 p.sound=typeof p.sound==='boolean'?p.sound:true;
 p.largeCards=typeof p.largeCards==='boolean'?p.largeCards:false;
 const clean={...fallback,...raw,profile:p,
  records:(Array.isArray(raw.records)?raw.records:[]).filter(r=>r&&typeof r==='object'&&!Array.isArray(r)&&typeof r.id==='string'),
  favorites:(Array.isArray(raw.favorites)?raw.favorites:[]).filter(id=>typeof id==='string'&&Catalog.some(g=>g.id===id)).slice(0,50)
 };
 // Restore a *genuine* legacy 400 session scored before the owner approved
 // the higher-team-total tiebreak. Revalidate the entire repaired history
 // instead of trusting this narrow compatibility marker.
 const old=clean.active?.id==='400'?clean.active.state:null;
 if(old?.variant==='400'&&old.phase==='over'&&old.draw===true&&
    Array.isArray(old.winners)&&old.winners.join(',')==='0,1,2,3'&&
    Array.isArray(old.scores)&&old.scores.length===4&&old.scores.every(Number.isSafeInteger)&&
    // A corrupted old save can carry a tieBreakAfter marker with null/missing
    // history. decideWinner reads history.length; never let that exception
    // abort the entire profile/records restore before validSaved can discard it.
    Array.isArray(old.history)){
  const decision=Individual.decideWinner(old);
  const reopened400=decision.tiePending||
   (!!old.tieBreakAfter&&old.history.length===old.tieBreakAfter+1&&decision.pendingOwnerRuling===true);
  if((decision.qualifying.length===2||old.tieBreakAfter&&reopened400)&&(reopened400||!decision.draw)){
   const repaired=reopened400
     ? {...old,phase:'roundEnd',tieBreakAfter:old.tieBreakAfter||old.history.length}
     : {...old,draw:false,winners:decision.winners};
   if(reopened400){delete repaired.draw;delete repaired.winners;}
   if(Individual.validSaved(repaired)){
    clean.active={...clean.active,state:repaired,...(reopened400?{recorded:false}:{})};
    // Legacy 400 draws were stored without a provisional flag. If a saved
    // final draw re-opens for the owner-approved extra scored hand, remove its
    // stale terminal record so the match is not counted twice. If the new
    // scoring rule instead establishes a winner, repair that old record too.
    const sameLegacyMatch=record=>record.id==='400'&&record.key===clean.active.key;
    clean.records=reopened400
      ?clean.records.filter(record=>!sameLegacyMatch(record))
      :clean.records.map(record=>{
        if(!sameLegacyMatch(record))return record;
        const {provisional,rulingStatus,...rest}=record;
        return {...rest,draw:false,won:decision.winners.includes(0)};
       });
   }
  }
 }
 // Older versions marked this exact state as provisional; the owner has now
 // approved it as a confirmed draw. Only migrate a record tied to a fully
 // validated saved match. Do not rewrite orphaned or forged legacy records.
 if(old?.variant==='400'&&old.phase==='over'&&old.draw===true&&
    Array.isArray(old.history)&&Number.isSafeInteger(old.tieBreakAfter)&&
    old.history.length===old.tieBreakAfter+2&&Individual.validSaved(old)&&
    Individual.decideWinner(old).draw===true){
  const key=clean.active.key;
  clean.records=clean.records.map(record=>{
   if(record.id!=='400'||record.key!==key||record.provisional!==true)return record;
   const {provisional,rulingStatus,...rest}=record;
   return {...rest,draw:true,won:false};
  });
 }
 // An imported or locally stored session can be corrupted or edited.
 // Do not let invalid Tarneeb, Syrian 41, 400 or Tawla31 rounds crash the bot/render loop on resume.
 // Preserve settings, favorites and match records when discarding only
 // the damaged active session. Other games retain their existing policy.
 if(clean.active&&(
    !Catalog.some(g=>g.id===clean.active.id&&g.engine===clean.active.state?.kind&&typeof clean.active.state.phase==='string')||
    (clean.active.id==='tarneeb'&&!Tarneeb.validSaved(clean.active.state))||
    (['syrian','400'].includes(clean.active.id)&&(clean.active.state.variant!==clean.active.id||!Individual.validSaved(clean.active.state)))||
    (clean.active.id==='tawla31'&&!Backgammon.validSaved(clean.active.state))
 ))clean.active=null;
 return clean;
}
try{const raw=localStorage.getItem(KEY);if(raw!==null){const parsed=JSON.parse(raw);if(parsed?.version===1&&typeof parsed==='object'&&!Array.isArray(parsed))data=restoreData(parsed);}}catch{storageOK=false;}
let pendingBackup=null;
async function readBackup(file){
 try{
  if(!file||file.size>5*1024*1024)throw Error('حجم الملف يتجاوز 5 ميجابايت');
  const raw=JSON.parse(await file.text());
  pendingBackup=restoreData(raw);
  dialog('استعادة نسخة احتياطية؟','<p>ستستبدل النسخة المختارة إعداداتك وسجل النتائج والمباراة الحالية على هذا الجهاز. إذا أردت الاحتفاظ بالنسخة الحالية، نزّلها أولًا.</p><div class="dialog-actions"><button class="primary" data-action="backup-confirm-import">تأكيد الاستعادة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');
 }catch(e){pendingBackup=null;toast('تعذرت قراءة النسخة الاحتياطية: '+(e.message||'ملف غير صالح'));}
}
function exportBackup(){
 const json=JSON.stringify({...data,active});
 const objectUrl=URL.createObjectURL(new Blob([json],{type:'application/json;charset=utf-8'}));
 try{
  const a=document.createElement('a');
  a.href=objectUrl;
  a.download='Fattet-L3bet-backup-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.appendChild(a);
  a.click();a.remove();
 }finally{setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);}
}
const webPages=[
 ['home','الرئيسية','⌂'],
 ['library','الألعاب','▦'],
 ['records','إحصائياتي','◷'],
 ['settings','الإعدادات','⚙'],
 ['roadmap','الخريطة','◇']
];
const gameCategories=[
 ['ورق','ألعاب الورق','♠'],
 ['طاولة','ألعاب الطاولة','▦'],
 ['فردي','ألعاب فردية','◈']
];
const displayNumber=new Intl.NumberFormat('ar-JO-u-nu-arab');
function pageFromHash(){
 const id=globalThis.location?.hash.slice(1);
 return id==='game'?(data.active?'game':'home'):webPages.some(([name])=>name===id)?id:'home';
}
let page=pageFromHash(),filter='ready',query='',recordFilter='all',active=data.active,selection=null,hint=null,timer=null,turnTimer=null,turnTicker=null,turnVisualFrame=null,chess=null,flagMode=false,paused=false;
function stopTurnVisualFrame(){
 if(turnVisualFrame!==null){globalThis.cancelAnimationFrame?.(turnVisualFrame);turnVisualFrame=null;}
}
function openWebPage(id,{updateHistory=true}={}){
 page=id;
 if(id==='game')paused=false;
 selection=null;
 const location=globalThis.location;
 if(updateHistory&&['http:','https:'].includes(location?.protocol)&&location.hash!==`#${id}`){
  globalThis.history.pushState(null,'',`#${id}`);
 }
 render();
 $('#main-content')?.focus?.({preventScroll:true});
 globalThis.scrollTo?.(0,0);
}
function resumeGame(){paused=false;openWebPage('game');}
globalThis.addEventListener?.('hashchange',()=>{
 const current=pageFromHash();
 if(page!==current)openWebPage(current,{updateHistory:false});
});
function save(){try{data.active=active;localStorage.setItem(KEY,JSON.stringify(data));storageOK=true;}catch{storageOK=false;}}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
function sound(){if(!data.profile.sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;sound.ctx??=new AC();const o=sound.ctx.createOscillator(),g=sound.ctx.createGain();o.type='sine';o.frequency.setValueAtTime(500,sound.ctx.currentTime);g.gain.setValueAtTime(.025,sound.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,sound.ctx.currentTime+.07);o.connect(g);g.connect(sound.ctx.destination);o.start();o.stop(sound.ctx.currentTime+.075);}catch{}}
function dialog(title,body){
 clearTimeout(timer);clearTimeout(turnTimer);clearTimeout(turnTicker);stopTurnVisualFrame();syncApprovedTurnClock(true);
 const d=$('#dialog');
 d.setAttribute?.('aria-labelledby','dialog-title');
 d.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-button" data-action="close-dialog" aria-label="إغلاق">×</button></div><div class="dialog-content">${body}</div>`;
 if(!d.open)d.showModal();
}
$('#dialog').addEventListener('close',()=>{if(page==='game'&&approvedClockApplies())render();else schedule();});
function game(){return Catalog.find(g=>g.id===active?.id);}
function name(p){return p===0?data.profile.name:['','عمر','ليان','سامي','نور','زيد'][p]||'الكمبيوتر';}
function heading(){
 return {home:'أهلًا، '+data.profile.name,library:'مكتبة الألعاب',records:'سجلّ النتائج',settings:'الإعدادات',roadmap:'خريطة الألعاب'}[page]||game()?.name||'فتّة لعبت';
}
function shell(content){
 const initials=esc(data.profile.name.slice(0,1));
 $('#app').innerHTML=`
  <aside class="sidebar app-sidebar">
   <a class="brand" href="#home" data-page="home" aria-label="فتّة لعبت، الرئيسية"><span class="brand-mark" aria-hidden="true">♠</span><div>فتّة لعبت<small>FATTET L3BET</small></div></a>
   <nav aria-label="التنقّل الرئيسي">${webPages.map(([id,label,icon])=>`
    <button type="button" class="nav-item ${page===id?'active':''}" data-page="${id}" aria-label="${label}" ${page===id?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${icon}</span><span class="nav-label">${label}</span></button>`).join('')}
   </nav>
   <div class="sidebar-profile"><span class="avatar small" aria-hidden="true">${initials}</span><div><b>${esc(data.profile.name)}</b><small>ملفك المحلي</small></div></div>
  </aside>
  <main id="main-content" class="app-main" tabindex="-1">
   <header class="topbar"><h1>${esc(heading())}</h1>
    <div class="top-actions"><span class="offline-pill"><i aria-hidden="true"></i> لعب محلي</span><button class="icon-button site-help" type="button" data-action="help" aria-label="المساعدة">?</button></div>
   </header>
   ${!storageOK?'<div class="storage-warning">تعذر حفظ النتائج على هذا الجهاز. اللعب متاح، لكن تقدمك قد لا يبقى بعد الإغلاق.</div>':''}
   ${content}
   <footer class="app-footer"><span>فتّة لعبت</span><span>${storageOK?'البيانات محفوظة على جهازك':'الحفظ غير متاح'}</span></footer>
  </main>`;
 const body=document.body.dataset;
 body.theme=data.profile.theme;
 body.roomTheme=data.profile.roomTheme||'1';
 body.cardStyle='clean';
 body.largeCards=data.profile.largeCards?'yes':'no';
 body.page=page;
 body.activeGame=page==='game'&&active?active.id:'';
}
function art(g,large=false){return `<div class="game-art hue-${g.index%6} ${large?'large-art':''}"><div class="art-orbit"></div>${g.category==='ورق'||['solitaire'].includes(g.engine)?`<span class="art-card behind">♦</span><span class="art-card front">${esc(g.symbol)}<small>${esc(g.symbol)}</small></span>`:g.engine==='chess'?'<span class="chess-art">♞</span>':g.engine==='domino'?'<span class="domino-art">⚄<hr>⚂</span>':`<span class="board-art">${esc(g.symbol)}</span>`}<span class="art-category">${esc(g.category)}</span></div>`;}
function gameCard(g,inLibrary=false){
 const action=g.engine?'العب':'تفاصيل';
 const arrow='<span class="card-play" aria-hidden="true">←</span>';
 return `<button class="game-card ${g.status==='planned'?'planned':''}" data-launch="${g.id}" aria-label="${action} ${esc(g.name)}">${art(g)}<div class="game-card-body"><div class="card-title"><h3>${esc(g.name)}</h3>${inLibrary?'':arrow}</div><p>${esc(g.subtitle)}</p>${inLibrary?`<span class="library-play-label" aria-hidden="true">${action} ${arrow}</span>`:''}</div></button>`;
}
function resumeLink(){
 return active&&active.state.phase!=='over'?`<button type="button" class="library-resume" data-action="resume"><span aria-hidden="true">↶</span><strong>كمّل ${esc(game()?.name)}</strong><span class="library-resume-action">استئناف</span></button>`:'';
}
function home(){
 const featured=['tarneeb','trix','hand','baloot','jackaroo','ludo','chess','oono'];
 return `
  <section class="home-feature" aria-labelledby="home-feature-title">
   <div class="home-feature-copy">
    <h2 id="home-feature-title">المجلس جاهز.<br>اختار لعبتك.</h2>
    <p>${displayNumber.format(Catalog.length)} لعبة ورق وطاولة وألعاب فردية تلعبها على جهازك.</p>
    <div class="home-actions"><button class="primary home-main-action" type="button" data-page="library">تصفّح الألعاب <span aria-hidden="true">←</span></button><button class="home-secondary-action" type="button" data-launch="tarneeb">العب طرنيب</button></div>
   </div>
  </section>
  ${resumeLink()}
  <section class="home-catalog-section" aria-labelledby="home-category-title">
   <h2 id="home-category-title">تصفّح حسب النوع</h2>
   <div class="home-category-grid">${gameCategories.map(([value,title,icon])=>`<button type="button" data-category="${value}"><span class="home-category-icon" aria-hidden="true">${icon}</span><span><b>${title}</b><small>${displayNumber.format(Catalog.filter(g=>g.category===value).length)} لعبة</small></span><i aria-hidden="true">←</i></button>`).join('')}</div>
  </section>
  <section class="home-catalog-section" aria-labelledby="home-games-title">
   <div class="library-results-head"><h2 id="home-games-title">ألعاب مختارة</h2><button class="text-button" data-page="library">كل الألعاب <span aria-hidden="true">←</span></button></div>
   <div class="game-grid library-grid">${featured.map(id=>gameCard(Catalog.find(g=>g.id===id),true)).join('')}</div>
  </section>`;
}
const libraryFilters=[
 ['all','الكل','كل الألعاب'],
 ['favorites','المفضّلة','الألعاب المفضّلة'],
 ...gameCategories.map(([id,label])=>[id,id,label])
];
const libraryAliases={
 '400':'طرنيب 400',
 'trix-complex':'تركس كومبلكس',
 'trix-complex-partner':'تركس كومبلكس شراكة',
 basra:'باصرة الباصرة',
 estimation:'استميشن',
 dama:'الدامة',
 tonj:'طنج',
 ronda:'روندا',
 oono:'uno',
 'oono-plus':'uno plus',
 spider:'سبايدر سوليتير',
 snakes:'سلم وحية',
 mines:'كانسة الألغام'
};
function searchText(value){
 return value.toLowerCase().normalize('NFKD')
  .replace(/[\p{M}ـ]/gu,'')
  .replace(/ٱ/g,'ا').replace(/ى/g,'ي')
  .replace(/[٠-٩]/g,digit=>digit.charCodeAt(0)-0x660)
  .replace(/[۰-۹]/g,digit=>digit.charCodeAt(0)-0x6f0)
  .replace(/\+/g,' plus ')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
const libraryIndex=new Map(Catalog.map(g=>[g.id,searchText(`${g.name} ${g.id} ${libraryAliases[g.id]||''}`)]));
function inLibraryFilter(g,choice){
 if(choice==='all')return true;
 if(choice==='ready')return Boolean(g.engine);
 if(choice==='favorites')return data.favorites.includes(g.id);
 return g.category===choice;
}
function libraryResults(){
 const term=searchText(query);
 const words=term?term.split(' '):[];
 return Catalog.filter(g=>inLibraryFilter(g,filter)&&words.every(word=>libraryIndex.get(g.id).includes(word)));
}
function libraryCards(games){
 if(!games.length){
  const noFavorites=filter==='favorites'&&!data.favorites.length;
  return `<div class="library-empty"><h3>${noFavorites?'المفضّلة فاضية':'ما لقينا لعبة مطابقة'}</h3><p>${noFavorites?'اضغط النجمة على أي لعبة لتحفظها هون.':'جرّب اسمًا ثانيًا أو ارجع لكل الألعاب.'}</p><button type="button" data-action="library-reset">عرض كل الألعاب</button></div>`;
 }
 return `<div class="game-grid library-grid">${games.map(g=>{
  const favorite=data.favorites.includes(g.id);
  const action=favorite?'إزالة من المفضلة':'إضافة إلى المفضلة';
  return `<div class="library-game-item">${gameCard(g,true)}<button type="button" class="favorite-toggle ${favorite?'is-favorite':''}" data-favorite="${g.id}" aria-label="${action}: ${esc(g.name)}" aria-pressed="${favorite}" title="${action}">${favorite?'★':'☆'}</button></div>`;
 }).join('')}</div>`;
}
function updateLibraryResults(){
 const games=libraryResults();
 $('#library-count').textContent=`${displayNumber.format(games.length)} لعبة`;
 $('#library-results').innerHTML=libraryCards(games);
 $('#library-clear').hidden=!query;
}
function library(){
 const games=libraryResults();
 const category=filter==='ready'?'all':filter;
 const heading=libraryFilters.find(([id])=>id===category)?.[2]||'كل الألعاب';
 return `
  <section class="library-intro" aria-labelledby="library-intro-title">
   <div class="library-intro-copy">
    <h2 id="library-intro-title">شو بدك تلعب؟</h2>
    <div class="library-search" role="search">
     <label for="search" class="library-search-icon" aria-label="البحث عن لعبة"><span aria-hidden="true">⌕</span></label>
     <input id="search" type="search" placeholder="ابحث عن لعبة، مثل ٤٠٠" aria-label="البحث عن لعبة" enterkeyhint="search" autocomplete="off" value="${esc(query)}">
     <button type="button" id="library-clear" data-action="library-clear" aria-label="مسح البحث" ${query?'':'hidden'}>×</button>
    </div>
   </div>
  </section>
  ${resumeLink()}
  <div class="library-filters" role="group" aria-label="تصنيف الألعاب">
   ${libraryFilters.map(([id,label])=>`<button type="button" data-filter="${id}" aria-pressed="${category===id}">${id==='favorites'?'<span aria-hidden="true">★</span> ':''}${label}<span class="library-filter-count">${displayNumber.format(Catalog.filter(g=>inLibraryFilter(g,id)).length)}</span></button>`).join('')}
  </div>
  <section class="library-results" aria-labelledby="library-heading">
   <div class="library-results-head"><h2 id="library-heading">${heading}</h2><span id="library-count" role="status">${displayNumber.format(games.length)} لعبة</span></div>
   <div id="library-results">${libraryCards(games)}</div>
  </section>`;
}
const recordLabels={win:'فوز',loss:'خسارة',draw:'تعادل',pending:'حسم قيد التحقق'};
// Preserve compatibility for any future explicit pending-owner result, but a confirmed
// 400 tie after TWO extra scored hands is an ordinary, approved final draw.
function provisional400(s){return s?.kind==='individual'&&Individual.decideWinner(s).pendingOwnerRuling===true;}
const recordDate=new Intl.DateTimeFormat('ar-JO',{dateStyle:'medium',timeStyle:'short'});
// Pending Game03 owner rulings must not inflate confirmed draws, wins or losses.
function recordOutcome(record){return record.provisional?'pending':record.draw?'draw':record.won?'win':'loss';}
function recordRow(record){
 const g=Catalog.find(item=>item.id===record.id);
 const outcome=recordOutcome(record);
 const date=new Date(['string','number'].includes(typeof record.at)?record.at:NaN);
 const summary=['string','number'].includes(typeof record.summary)?String(record.summary):'';
 const dateLabel=Number.isNaN(date.getTime())?'التاريخ غير متاح':`<time datetime="${date.toISOString()}">${recordDate.format(date)}</time>`;
 return `<li class="record">
  <span class="record-symbol" aria-hidden="true">${esc(g?.symbol||'♠')}</span>
  <div class="record-info"><h3>${esc(g?.name||'لعبة سابقة')}</h3><p>${dateLabel}</p></div>
  <span class="result ${outcome}${record.provisional?' provisional':''}" ${record.provisional?'title="حكم 400 عند تأهل الفريقين غير موثق في جواكر"':''}>${record.provisional?'حسم قيد التحقق':recordLabels[outcome]}</span>
  ${summary?`<bdi class="record-score">${esc(summary)}</bdi>`:''}
 </li>`;
}
function records(){
 const totals={all:data.records.length,win:0,loss:0,draw:0,pending:0};
 for(const record of data.records)totals[recordOutcome(record)]++;
 const entries=[...data.records].reverse().filter(r=>recordFilter==='all'||recordOutcome(r)===recordFilter);
 return `
  <dl class="record-summary" aria-label="ملخّص النتائج">
   ${Object.entries({all:'المباريات',win:'الانتصارات',loss:'الخسائر',draw:'التعادلات',pending:'قيد التحقق'}).map(([id,title])=>`<div data-record-summary="${id}"><dt>${title}</dt><dd>${displayNumber.format(totals[id])}</dd></div>`).join('')}
  </dl>
  ${data.records.some(r=>r.provisional)?'<p class="game400-pending-record-note">توجد نتائج 400 قديمة معلّقة تحتاج سجل مباراة مكتملًا للتحقق؛ النتائج الجديدة بعد الفتّتين تُحتسب تعادلًا معتمدًا.</p>':''}
  <section class="record-history" aria-labelledby="record-history-title">
   <div class="library-results-head"><h2 id="record-history-title">سجل المباريات</h2><span class="muted" role="status">${displayNumber.format(entries.length)} مباراة</span></div>
   ${data.records.length?`<div class="library-filters record-filters" role="group" aria-label="تصفية النتائج">${Object.entries({all:'الكل',...recordLabels}).map(([id,label])=>`<button type="button" data-record-filter="${id}" aria-pressed="${recordFilter===id}">${label}</button>`).join('')}</div>`:''}
   ${entries.length?`<ul class="records-list">${entries.map(recordRow).join('')}</ul>`:`<div class="library-empty record-empty"><h3>${data.records.length?'ما في نتائج بهذا التصنيف':'سجلّك جاهز لأول نتيجة'}</h3><p>${data.records.length?'اختار تصنيفًا ثانيًا لعرض باقي المباريات.':'كمّل مباراة حتى تنحفظ نتيجتها هون.'}</p>${data.records.length?'':'<button type="button" data-page="library">اختار لعبة</button>'}</div>`}
  </section>`;
}
function settingSelect(key,label,options){
 return `<label>${label}<select name="${key}">${options.map(([value,text])=>`<option value="${value}" ${String(data.profile[key])===value?'selected':''}>${text}</option>`).join('')}</select></label>`;
}
function settings(){
 return `<div class="settings-layout">
  <form id="settings-form" class="settings-form">
   <fieldset class="settings-group">
    <legend>ملفّك واللعب</legend>
    <div class="settings-fields">
     <label>اسمك على الطاولة<input name="name" maxlength="24" required value="${esc(data.profile.name)}"></label>
     ${settingSelect('speed','سرعة لعب الكمبيوتر',[['1400','على مهلك'],['850','عادية'],['350','سريعة']])}
    </div>
    <label class="checkbox"><input type="checkbox" name="sound" ${data.profile.sound?'checked':''}> صوت حركة خفيف</label>
   </fieldset>
   <fieldset class="settings-group">
    <legend>الواجهة والطاولة</legend>
    <div class="settings-fields">
     ${settingSelect('theme','لون الواجهة العام',[['emerald','أخضر المجلس'],['midnight','أزرق الليل'],['royal','أسود ملكي']])}
     ${settingSelect('roomTheme','ثيم الطاولة',[['1','كلاسيكي بإطار حديدي'],['2','مطوّر بإطار ذهبي'],['3','طاولة خشبية بلباد أخضر'],['4','طاولة خشبية بلباد أزرق']])}
     
     ${settingSelect('handOrder','ترتيب أوراق اليد',[['suit','حسب النوع'],['rank','حسب الرتبة']])}
    </div>
    <label class="checkbox"><input type="checkbox" name="largeCards" ${data.profile.largeCards?'checked':''}> تكبير أوراق اليد</label>
   </fieldset>
   <div class="settings-save"><button class="primary" type="submit">احفظ التغييرات</button></div>
  </form>
  <section class="backup-panel" aria-labelledby="backup-title">
   <h2 id="backup-title">النسخ الاحتياطية</h2>
   <p>احتفظ بالمباراة الجارية وسجلّك وإعداداتك في ملف تستعيده دون حساب أو إنترنت.</p>
   <button class="ghost" type="button" data-action="backup-export">تنزيل نسخة احتياطية</button>
   <label>استعادة نسخة من ملف JSON<input id="backup-input" type="file" accept=".json,application/json"></label>
   <small>تُستبدل البيانات على هذا الجهاز بعد تأكيد الاستعادة.</small>
  </section>
 </div>`;
}
function roomThemePicker(){
 const current=['1','2','3','4'].includes(data.profile.roomTheme)?data.profile.roomTheme:'1';
 return `<div class="room-theme-options" role="group" aria-label="اختر ثيم الطاولة">
  ${[['1','ثيم 1','الكلاسيكي · طاولة خضراء وإطار حديدي'],['2','ثيم 2','المطوّر · زخارف ذهبية وطاولة عنابية على الجوال'],['3','ثيم 3','أخضر خشبي · لباد أخضر وورق أزرق بدون خلفية'],['4','ثيم 4','أزرق خشبي · لباد أزرق وإطار خشبي ولمسات ذهبية']].map(([id,label,description])=>`<button class="room-theme-option ${id===current?'is-selected':''}" data-room-theme="${id}" aria-pressed="${id===current}" aria-label="${label}: ${description}"><span class="room-theme-swatch room-theme-swatch-${id}" aria-hidden="true"></span><span><strong>${label}</strong><small>${description}</small></span><span class="room-theme-check" aria-hidden="true">${id===current?'✓':''}</span></button>`).join('')}
 </div><p class="muted">تبديل الثيم يغيّر شكل الطاولة فقط، ولا يغيّر توزيع اللاعبين أو أوراقك أو النقاط.</p>`;
}
function roadmap(){
 const ready=Catalog.filter(g=>g.engine).length;
 return `
  <section class="roadmap-overview" aria-labelledby="roadmap-overview-title">
   <div><h2 id="roadmap-overview-title">اللعب المحلي</h2><p>يمكن فتح الألعاب وتجربتها محليًا. وجود محرك تشغيل لا يعني اعتماد قواعد اللعبة أو اكتمال مطابقتها مع جواكر.</p></div>
   <div class="roadmap-progress"><strong>${displayNumber.format(ready)} من ${displayNumber.format(Catalog.length)} لعبة قابلة للتجربة</strong><progress aria-label="الألعاب المتاحة" value="${ready}" max="${Catalog.length}"></progress></div>
  </section>
  <div class="roadmap-categories">
   ${gameCategories.map(([id,title,icon])=>{
    const games=Catalog.filter(g=>g.category===id);
    return `<section class="roadmap-group" aria-label="${title}">
     <div class="library-results-head"><h2><span aria-hidden="true">${icon}</span> ${title}</h2><span class="muted">${displayNumber.format(games.length)} لعبة</span></div>
     <ul class="roadmap-games">${games.map(g=>`<li><b>${esc(g.name)}</b><span class="${g.engine?'available':'coming'}">${g.engine?'قابلة للتجربة':'مخطّط لها'}</span><button type="button" data-launch="${g.id}" aria-label="${g.engine?'العب':'تفاصيل'} ${esc(g.name)}">${g.engine?'العب':'التفاصيل'} <span aria-hidden="true">←</span></button></li>`).join('')}</ul>
    </section>`;
   }).join('')}
  </div>`;
}
function start(id){const g=Catalog.find(g=>g.id===id);if(!g)return;if(!g.engine){dialog(g.name,`<p>${esc(g.rules)}</p><p class="muted">رقم ${g.index} من ٥٠ في خطة المشروع.</p><button class="primary" data-action="close-dialog">تمام</button>`);return;}if(active&&active.state.phase!=='over'&&active.id===id){resumeGame();return;}if(active&&active.state.phase!=='over'){dialog('تبدأ طاولة جديدة؟',`<p>عندك مباراة ${esc(game().name)} محفوظة. بدء مباراة أخرى يستبدل حفظها.</p><div class="dialog-actions"><button class="primary" data-new-game="${id}">ابدأ الجديدة</button><button class="ghost" data-action="resume">كمّل المحفوظة</button></div>`);return;}createGame(id);}
function createGame(id,options={}){const g=Catalog.find(g=>g.id===id);if(!g?.engine)return;clearTimeout(timer);clearTimeout(turnTimer);clearTimeout(turnTicker);stopTurnVisualFrame();let state;if(g.engine==='chess'){chess=new Chess();state={kind:'chess',phase:'play',turn:0,moves:[],fen:chess.fen(),clock:{remaining:[600000,600000],lastAt:Date.now()},drawOffers:[0,0]};}else if(id==='mines'&&options.variant==='jawaker-duel-local')state=MinesDuel.create();else if(id==='solitaire'&&options.variant==='jawaker-duel-local')state=SolitaireRace.create();else state=ENGINES[g.engine].create({variant:id==='solitaire'?(options.variant==='jawaker-timed-practice'?'jawaker-timed-practice':'solitaire'):id==='spider'?(options.variant==='jawaker-timed-practice'?'jawaker-timed-practice':'spider'):id==='mines'?(options.variant==='jawaker-timed-practice'?'jawaker-timed-practice':options.variant==='jawaker-competitive'?'jawaker-competitive':'classic'):id==='snakes'?(options.variant==='jawaker-practice'?'jawaker-practice':'classic'):id,complex:id.includes('complex'),partner:id==='concan'?options.partner===true:id.includes('partner'),...(id==='concan'?{openingThreshold:options.openingThreshold??51,players:options.players??4}:{}),...(['hand','hand-saudi','banakil'].includes(id)?{players:options.players??4}:{}),...(['oono','oono-plus'].includes(id)?{players:[2,3,4].includes(options.players)?options.players:4}:{}),...(id==='batak'?{roundLimit:[1,3,5,10].includes(options.roundLimit)?options.roundLimit:5}:{}),...(id==='snakes'?{players:[2,4].includes(options.players)?options.players:4,randomStarter:options.variant==='jawaker-practice'&&options.randomStarter!==false}:{}),...(id==='ludo'?{quick:options.quick===true,players:[2,3,4].includes(options.players)?options.players:4}:{}),...(id==='tarneeb'?{target:[31,41,61].includes(options.target)?options.target:31,randomDealer:options.randomDealer!==false}:id==='egyptian'?{target:[31,41].includes(options.target)?options.target:31,randomDealer:options.randomDealer!==false}:['syrian','400'].includes(id)?{randomDealer:options.randomDealer!==false}:{})});active={id,key:Date.now()+'-'+Math.random().toString(36).slice(2),state,recorded:false};selection=null;hint=null;flagMode=false;paused=false;$('#dialog').close();save();openWebPage('game');}
function getChess(){chess=new Chess();for(const move of active.state.moves||[])chess.move(move);return chess;}
function chessClockTick(s){if(s.kind!=='chess'||s.phase!=='play')return false;const now=Date.now();s.clock??={remaining:[600000,600000],lastAt:now};const elapsed=Math.max(0,now-(s.clock.lastAt??now));s.clock.remaining[s.turn]=Math.max(0,s.clock.remaining[s.turn]-elapsed);s.clock.lastAt=now;if(s.clock.remaining[s.turn]>0)return false;const winner=1-s.turn,c=new Chess(s.fen);const pieces=c.board().flat().filter(x=>x&&x.color===(winner===0?'w':'b')&&x.type!=='k');const unable=pieces.length===0||(pieces.length===1&&['b','n'].includes(pieces[0].type))||(pieces.length===2&&pieces.every(x=>x.type==='n'));s.phase='over';s.draw=unable;s.winners=unable?[]:[winner];s.timeoutLoser=s.turn;return true;}
function chessClockText(milliseconds){const n=Math.max(0,Math.floor(milliseconds/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function chessOfferDraw(s){if(s.kind!=='chess'||s.phase!=='play'||s.turn!==0)throw Error('طلب التعادل متاح في دورك فقط');if(chessClockTick(s))return;s.drawOffers??=[0,0];if(s.drawOffers[0]>=3)throw Error('وصلت للحد الأقصى: ثلاثة طلبات تعادل');s.drawOffers[0]++;const c=getChess();const value={p:1,n:3,b:3,r:5,q:9,k:0};const worth=color=>c.board().flat().filter(x=>x?.color===color).reduce((n,x)=>n+value[x.type],0);const black=worth('b'),white=worth('w');const accepted=black<=white-5&&black+white<=16;if(accepted){s.phase='over';s.draw=true;s.winners=[];s.agreedDraw=true;}else s.lastRejectedDrawOffer=s.drawOffers[0];return s;}
function chessResign(s){if(s.kind!=='chess'||s.phase!=='play')throw Error('لا يمكن الاستسلام بعد نهاية الشطرنج');if(chessClockTick(s))return;s.phase='over';s.draw=false;s.winners=[1];s.resignedBy=0;return s;}
function after(){hint=null;selection=null;sound();if(active.state.phase==='over'&&!active.recorded){let s=active.state,w=s.winners||[];data.records.push({id:active.id,key:active.key,at:new Date().toISOString(),won:!s.draw&&w.includes(0)&&w.length!==(s.kind==='rummy'?s.hands.length:4),draw:!!s.draw||w.length===(s.kind==='rummy'?s.hands.length:4),...(provisional400(s)?{provisional:true,rulingStatus:'OWNER_RULING_PENDING'}:{}),summary:s.scores?s.scores.join(' / '):''});active.recorded=true;}save();render();}
function dispatch(fn){try{fn();if(active)active.turnClockStep=(active.turnClockStep||0)+1;after();}catch(e){toast(e.message||'تعذر تنفيذ الحركة');}}

/* Owner approval 2026-12-08 revision 2: 30 s on every game.
   A real multiplayer seat retains its ring. Chess and single-player puzzles
   show an unobtrusive header countdown; no engine score/rule changes. */
const APPROVED_TURN_MS=30000;
const APPROVED_SIX_CLOCK_IDS=new Set(Catalog.map(g=>g.id));
function approvedClockApplies(s=active?.state){
 if(!s||!APPROVED_SIX_CLOCK_IDS.has(active?.id)||['over','roundEnd','collect'].includes(s.phase))return false;
 if(s.kind==='tarneeb')return ['bid','trump','play'].includes(s.phase);
 if(s.kind==='individual')return ['bid','play'].includes(s.phase)&&s.variant===active.id;
 if(s.kind==='trix')return ['contract','double','trump','play','sequence'].includes(s.phase)&&s.variant===active.id;
 if(['chess','solitaire','spider','mines','basra','snakes'].includes(s.kind))return s.phase==='play';
 return Number.isInteger(s.turn)&&typeof ENGINES[s.kind]?.bot==='function';
}
function approvedClockSignature(s){
 return [active?.key,active?.turnClockStep||0,s.kind,s.variant,s.kingdom,s.round,s.phase,s.turn,s.contract,
  s.taken,s.trick?.length,s.finished?.length,s.doubledTurns,
  s.remaining?.length,s.hands?.map(h=>h.length).join(','),
  s.bids?.join(','),s.auction?.length].join('|');
}
function syncApprovedTurnClock(freeze=false){
 if(!approvedClockApplies())return;
 if(freeze){
  // A native pagehide/visibilitychange must NEVER undo a newer saved game
  // written to localStorage by another app session or valid restore fixture.
  // This check is especially important after sharing the clock with all 50
  // engines: legacy games used to have no pagehide clock writer at all.
  try{
   const saved=JSON.parse(localStorage.getItem(KEY)||'null');
   if(saved?.active?.key===active?.key&&
      JSON.stringify(saved.active.state)!==JSON.stringify(active.state))return;
  }catch{}
 }
 const sig=approvedClockSignature(active.state);
 if(!active.turnClock||active.turnClock.signature!==sig||active.turnClock.durationMs!==APPROVED_TURN_MS){
  active.turnClock={signature:sig,remainingMs:APPROVED_TURN_MS,durationMs:APPROVED_TURN_MS,startedAt:null};
  save();
 }
 const t=active.turnClock;
 if(freeze){
  if(Number.isFinite(t.startedAt)){
   t.remainingMs=Math.max(0,t.remainingMs-Math.max(0,Date.now()-t.startedAt));
   t.startedAt=null;
   save();
  }
 }else if(!Number.isFinite(t.startedAt)){
  // Runtime start does not itself rewrite the persisted save.
  // Pagehide/pause store the exact remaining time instead.
  t.startedAt=Date.now();
 }
}
function approvedClockRemaining(){
 const t=active?.turnClock;
 return t?Math.max(0,t.remainingMs-
  (Number.isFinite(t.startedAt)?Math.max(0,Date.now()-t.startedAt):0)):APPROVED_TURN_MS;
}
function approvedTurnRing(s,p){
 if(!approvedClockApplies(s)||s.turn!==p)return '';
 const left=approvedClockRemaining(),seconds=Math.ceil(left/1000),offset=100-100*left/APPROVED_TURN_MS;
 return '<svg class="approved-turn-ring" viewBox="0 0 100 40" preserveAspectRatio="none" role="timer" aria-label="الوقت المتبقي للدور: '+
  seconds+' ثانية" data-turn-timer-seat="'+p+'" data-turn-timer-left-ms="'+Math.ceil(left)+'">'+
  '<rect class="approved-turn-track" x="2" y="2" width="96" height="36" rx="18" pathLength="100"></rect>'+
  '<rect class="approved-turn-arc" x="2" y="2" width="96" height="36" rx="18" pathLength="100" style="stroke-dashoffset:'+
  offset.toFixed(3)+'"></rect></svg>'+
  '<span class="approved-turn-seconds" data-turn-seconds-seat="'+p+'" aria-hidden="true">'+seconds+'</span>';
}
function scheduleApprovedClockLabel(s,signature){
 if(!approvedClockApplies(s)||!active?.turnClock||active.turnClock.signature!==signature)return;
 // Only Date.now() and APPROVED_TURN_MS determine elapsed time for ALL games.
 // requestAnimationFrame updates visible DOM without changing game-rule timers.
 // Test/older environments retain the previous interval semantics.
 const hasFrame=typeof globalThis.requestAnimationFrame==='function';
 const tick=()=>{
  if(page!=='game'||paused||$('#dialog').open||document.hidden||active?.state!==s||
     !approvedClockApplies(s)||active?.turnClock?.signature!==signature)return;
  const left=approvedClockRemaining(),seconds=Math.ceil(left/1000);
  const seat=Number.isInteger(s.turn)?s.turn:0;
  const label=document.querySelector('[data-turn-seconds-seat="'+seat+'"]');
  const ring=document.querySelector('[data-turn-timer-seat="'+seat+'"]');
  if(label&&label.textContent!==String(seconds))label.textContent=String(seconds);
  if(ring){
   ring.setAttribute('aria-label','الوقت المتبقي للدور: '+seconds+' ثانية');
   ring.setAttribute('data-turn-timer-left-ms',String(Math.ceil(left)));
   const arc=ring.querySelector('.approved-turn-arc');
   if(arc)arc.style.strokeDashoffset=Math.min(100,Math.max(0,100*(1-left/APPROVED_TURN_MS))).toFixed(3);
  }
  if(left>0){
   if(hasFrame)turnVisualFrame=globalThis.requestAnimationFrame(tick);
   else turnTicker=setTimeout(tick,s.kind==='tarneeb'?50:1000);
  }
 };
 if(hasFrame||s.kind==='tarneeb')tick();
 else turnTicker=setTimeout(tick,1000);
}
function schedule(){
 clearTimeout(timer);clearTimeout(turnTimer);clearTimeout(turnTicker);stopTurnVisualFrame();
 if(!active)return;
 const s=active.state;
 if(page!=='game'||paused||$('#dialog').open||document.hidden){syncApprovedTurnClock(true);return;}
 if(s.phase==='roundEnd'&&s.kind==='trix'&&['trix-complex','trix-complex-partner','trix-partner'].includes(active.id)){
  timer=setTimeout(()=>{if(active?.state===s&&s.phase==='roundEnd')dispatch(()=>Trix.next(s));},1800);return;
 }
 if(['over','roundEnd'].includes(s.phase))return;
 if(approvedClockApplies(s)){
  syncApprovedTurnClock();
  const signature=active.turnClock.signature,gameKey=active.key;
  const remaining=approvedClockRemaining();
  if(!active.turnClock.expired)turnTimer=setTimeout(()=>{
   if(active?.state!==s||active?.key!==gameKey||active?.turnClock?.signature!==signature||
      page!=='game'||paused||$('#dialog').open||document.hidden||!approvedClockApplies(s))return;
   if(approvedClockRemaining()<=0){
    if(s.kind==='chess'&&s.turn===0){
     dispatch(()=>{getChess();const move=chess.moves({verbose:true})[0];if(move){chess.move(move);chessFinish();}});
    }else if(typeof ENGINES[s.kind]?.bot==='function'){
     dispatch(()=>ENGINES[s.kind].bot(s));
    }else{
     // Solo puzzles have no other seat: never invent a skipped move.
     active.turnClock.remainingMs=0;active.turnClock.startedAt=null;active.turnClock.expired=true;save();render();
    }
   }else render();
  },Math.max(1,Math.ceil(remaining)));
  // Timed solo/duel engines already repaint every 1s. Do not insert a
  // second one-second timer ahead of their native timeout or change
  // which callback an existing game/test receives first.
  const nativeOneSecondTick=(s.kind==='mines'&&['jawaker-duel-local','jawaker-timed-practice'].includes(s.variant))||
   (s.kind==='solitaire'&&['jawaker-timed-practice','jawaker-duel-local'].includes(s.variant))||
   (s.kind==='spider'&&s.variant==='jawaker-timed-practice')||s.kind==='chess'&&s.turn===0;
  if(remaining>0&&(!nativeOneSecondTick||typeof globalThis.requestAnimationFrame==='function'))scheduleApprovedClockLabel(s,signature);
 }if(s.kind==='spider'&&s.variant==='jawaker-timed-practice'){timer=setTimeout(()=>{Spider.tick(s);if(s.phase==='over'&&!active.recorded)after();else{save();render();}},1000);return;}if(s.kind==='solitaire'&&s.variant==='jawaker-duel-local'){timer=setTimeout(()=>{SolitaireRace.tick(s);if(s.phase==='play')SolitaireRace.bot(s);if(s.phase==='over'&&!active.recorded)after();else{save();render();}},1000);return;}if(s.kind==='solitaire'&&s.variant==='jawaker-timed-practice'){timer=setTimeout(()=>{Solitaire.tick(s);if(s.phase==='over'&&!active.recorded)after();else{save();render();}},1000);return;}if(s.kind==='mines'&&s.variant==='jawaker-duel-local'){timer=setTimeout(()=>{MinesDuel.tick(s);if(s.phase==='play')MinesDuel.bot(s);if(s.phase==='over'&&!active.recorded)after();else{save();render();}},1000);return;}if(s.kind==='mines'&&s.variant==='jawaker-timed-practice'){timer=setTimeout(()=>{Mines.tick(s);if(s.phase==='over'&&!active.recorded)after();else{save();render();}},1000);return;}if(s.phase==='collect'){timer=setTimeout(()=>dispatch(()=>ENGINES[s.kind].collect(s)),Math.max(1000,data.profile.speed));return;}if(s.kind==='chess'){if(chessClockTick(s)){after();return;}if(s.turn===1){timer=setTimeout(()=>dispatch(chessBot),data.profile.speed);return;}timer=setTimeout(()=>{if(chessClockTick(s))after();else{save();render();}},1000);return;}if(s.turn!==0&&ENGINES[s.kind]?.bot){timer=setTimeout(()=>dispatch(()=>ENGINES[s.kind].bot(s)),data.profile.speed);}}
function penaltyTeamScores(s){
 return [0,1].map((team)=>`<div class="score-team penalty-team"><small>${team===0?'فريقك':'الخصم'}</small><b>${s.scores[team]+s.scores[team+2]}</b><div class="individual-scores">${[team,team+2].map(p=>`<span>${esc(name(p))} <b>${s.scores[p]}</b></span>`).join('')}</div></div>`).join('');
}
function scores(s){if(s.kind==='penalties'&&s.partner)return penaltyTeamScores(s);if(s.kind==='rummy'&&s.partner&&s.scores.length===4)return `<div class="score-team"><small>أنت وليان</small><b>${s.scores[0]+s.scores[2]}</b></div><span class="score-divider">:</span><div class="score-team"><small>عمر وسامي</small><b>${s.scores[1]+s.scores[3]}</b></div>`;if(s.kind==='oldmaid'&&s.scores)return `<div class="individual-scores">${s.scores.map((v,p)=>`<span>${esc(name(p))}<b>${v}</b></span>`).join('')}</div>`;if(MoreViews.supported.includes(s.kind)&&s.scores)return `<div class="individual-scores">${s.scores.map((n,p)=>`<span>${s.partner&&s.scores.length===2?(p===0?'فريقك':'الفريق الآخر'):esc(name(p))}<b>${n}</b></span>`).join('')}</div>`;if(s.kind==='individual'&&s.variant==='400')return `<div class="game400-team-totals" role="group" aria-label="مجموع نقاط الفريقين">${[0,1].map(team=>`<div class="game400-team-score" data-400-team="${team}" aria-label="${team===0?'فريقك':'الفريق الآخر'}، المجموع ${s.scores[team]+s.scores[team+2]} نقطة"><small>${team===0?'فريقك':'الفريق الآخر'}</small><strong dir="ltr" data-400-team-total="${team}">${s.scores[team]+s.scores[team+2]}</strong><div class="game400-team-members">${[team,team+2].map(p=>`<span>${esc(name(p))}<b dir="ltr" data-400-player-score="${p}">${s.scores[p]}</b></span>`).join('')}</div></div>`).join('')}</div>`;if(s.kind==='individual')return `<div class="individual-scores">${s.scores.map((v,p)=>`<span>${esc(name(p))}${p===2?' · شريكك':''}<b>${v}</b>${s.variant==='syrian'?`<small>طلب ${s.bids[p]??'—'} · أخذ ${s.tricks[p]}</small>`:''}</span>`).join('')}</div>`;if(s.kind==='basra')return `<div class="individual-scores">${s.scores.map((v,p)=>`<span>${esc(name(p))}<b>${v}</b><small>${s.captured[p].length} ورقة · ${s.basras[p]} باصرة</small></span>`).join('')}</div>`;if(s.kind==='mines'&&s.variant==='jawaker-duel-local')return `<div class="individual-scores"><span>أنت<b>${esc(s.scores[0])}</b></span><span>الكمبيوتر<b>${esc(s.scores[1])}</b></span></div>`;if(s.kind==='mines'&&(s.variant==='jawaker-competitive'||s.variant==='jawaker-timed-practice'))return `<div class="score-team"><small>نقاطك${s.phase==='over'&&s.variant==='jawaker-timed-practice'?' النهائية':''}</small><b>${s.phase==='over'&&s.variant==='jawaker-timed-practice'?s.totalScore:s.score}</b></div>`;if(s.kind==='solitaire'&&s.variant==='jawaker-duel-local')return `<div class="individual-scores"><span>أنت<b>${s.scores[0]}</b></span><span>الكمبيوتر<b>${s.scores[1]}</b></span></div>`;if(s.kind==='spider')return `<span class="game-mode">${s.completed.length} / 8 سلاسل · ${s.moves} حركة</span>`;if(s.kind==='tarneeb'||s.kind==='domino'||(s.kind==='sevens'&&s.scores))return `<div class="score-team"><small>فريقك${s.kind==='domino'&&!s.partner?' — أنت':''}</small><b>${s.scores[0]}</b></div><span class="score-divider">:</span><div class="score-team"><small>الخصم</small><b>${s.scores[1]}</b></div>`;if(s.kind==='trix')return s.partner?`<div class="score-team"><small>أنت وليان</small><b>${s.scores[0]+s.scores[2]}</b></div><span class="score-divider">:</span><div class="score-team"><small>عمر وسامي</small><b>${s.scores[1]+s.scores[3]}</b></div>`:`<div class="individual-scores">${s.scores.map((v,p)=>`<span>${esc(name(p))}<b>${v}</b></span>`).join('')}</div>`;return `<span class="game-mode">${s.kind==='chess'?'أنت بالأبيض':s.kind==='solitaire'?s.moves+' حركة':s.kind==='mines'?(s.bombs+' ألغام'):'ضد الكمبيوتر'}</span>`;}
function syrianTrickBadge(s,p){if(s.kind!=='individual'||s.variant!=='syrian')return '';const bid=s.bids?.[p]??null,taken=s.tricks?.[p]??0,met=bid!==null&&taken>=bid;return `<output class="syrian-trick-badge ${met?'is-met':'is-pending'}" data-syrian-tricks="${p}" data-seat-counter="${p}" data-met="${met}" aria-label="${esc(name(p))}: الأكلات ${taken}، الطلب ${bid===null?'لم يحدد بعد':bid}"><small>أكلات / طلب</small><strong dir="ltr">${taken} / ${bid===null?'—':bid}</strong></output>`;}
function seatCounter(p,label,value,met=false,extra=null){
 const detail=extra?`<span class="seat-counter-extra" ${extra.label==='أكلات'?`data-trix-tricks="${p}"`:''} aria-label="${esc(extra.label)} ${esc(extra.value)}">${esc(extra.label)} <b dir="ltr">${esc(extra.value)}</b></span>`:'';
 return `<output class="table-progress player-counter" data-seat-counter="${p}" data-met="${met}" aria-label="${esc(name(p))}: ${esc(label)} ${esc(value)}${extra?'، '+esc(extra.label)+' '+esc(extra.value):''}${met?'، تحقق الطلب':''}"><small>${esc(label)}</small><strong dir="ltr">${esc(value)}</strong>${detail}</output>`;
}
function playerCounter(s,p){
 if(s.kind==='tarneeb'){
  const teamTaken=s.tricks[p%2];
  const own=Array.isArray(s.personalTricks)?s.personalTricks[p]:null;
  const isBidder=s.bidder===p;
  if(!isBidder)return seatCounter(p,own===null?'أكلات الفريق':'أكلاتي',own===null?teamTaken:own);
  const bid=s.bid;
  const value=own===null?`${teamTaken} / ${bid}`:`${own} · ${teamTaken} / ${bid}`;
  return seatCounter(p,own===null?'أكلات الفريق / الطلب':'أكلاتي • فريق/طلب',value,bid!==null&&teamTaken>=bid);
 }
 if(s.kind==='individual'){
  const bid=s.bids[p],taken=s.tricks[p];
  return seatCounter(p,'أكلات / طلب',`${taken} / ${bid??'—'}`,bid!==null&&taken>=bid);
 }
 if(s.kind==='trix'){
   // Preserve the signed round score as the primary counter. A separate small
   // line reports completed tricks, never confusing negative points with tricks.
   const extra=s.contract==='sequence'?{label:'أوراق',value:s.hands[p].length}:Array.isArray(s.personalTricks)?{label:'أكلات',value:s.personalTricks[p]}:null;
   return seatCounter(p,'نقاط الجولة',s.delta[p],false,extra);
  }
 if(s.hands?.[p])return seatCounter(p,s.kind==='domino'?'أحجار':'أوراق',s.hands[p].length);
 return '';
}
/* Accepted for every multiplayer card game:
 * Only remaining public QUANTITIES and decorative anonymous backs are shown.
 * Never reveal card IDs, ranks, suits or sealed double declarations.
 * Tonj uses stocks as each player's retained hand/reserve.
 */
function publicHand(s,p){
 if(Array.isArray(s.hands?.[p]))return s.hands[p];
 if(s.kind==='tonj'&&Array.isArray(s.stocks?.[p]))return s.stocks[p];
 return null;
}
function cardBackFan(s,p){
 const hand=publicHand(s,p);
 if(!hand||p===0)return '';
 const count=hand.length;
 const painted=Math.min(18,count);
 const backs=Array.from({length:painted},(_,i)=>
  '<span class="card-back-mini" aria-hidden="true" style="--mini-card-order:'+i+'"></span>').join('');
 return '<div class="card-back-fan" data-card-back-seat="'+p+'" data-card-back-count="'+count+
   '" data-card-back-rendered="'+painted+'" aria-hidden="true">'+backs+'</div>';
}
/* Original function name retained for all saved Game04 DOM assertions. */
function trixSeatHandBadge(s,p){
 const hand=publicHand(s,p);
 if(!hand)return '';
 const remaining=hand.length;
 const trix=s.kind==='trix'&&s.variant==='trix-complex';
 return '<output class="trix-seat-hand-count card-seat-hand-count" data-card-hand-count-seat="'+p+
   '" data-card-hand-count="'+remaining+'" '+
   (trix?'data-trix-hand-count-seat="'+p+'" data-trix-hand-count="'+remaining+'" ':'')+
   'aria-label="'+esc(name(p))+': '+remaining+' ورقة متبقية">'+remaining+' <span>ورقة</span></output>';
}
function player(s,p){
 const syrian=s.kind==='individual'&&s.variant==='syrian';
 const counter=syrian?'':playerCounter(s,p);
 const seatInfo=`<span>${p===0?'أنت':'كمبيوتر'}${s.hands?' · '+s.hands[p]?.length+' ورقة':''}</span>`;
 // Doubled cards belong beside the *declaring player's seat*, never in the
 // human player's shared area. Keep the existing score chip detached.
 const playerDoubles=trixSeatDoubles(s,p);
 const handBadge=trixSeatHandBadge(s,p);
 const doubleTurn=s.kind==='trix'&&s.phase==='double'?
  (s.turn===p?'يدبّل الآن':((p-s.king+4)%4)<(s.doubledTurns||0)?'أنهى دوره':'بانتظار دوره'):'';
 const doubleTurnChip=doubleTurn?
  '<span class="trix-double-turn-chip card-double-turn-chip '+(s.turn===p?'trix-double-active card-double-active':'')+'" data-trix-double-turn-seat="'+p+'">'+doubleTurn+'</span>':'';
 const ring=approvedTurnRing(s,p);
 // Only the successful Tarneeb bidder displays the chosen trump suit at their seat.
 // The badge is not shown during bidding or when the suit has not yet been chosen.
 // In Syrian 41 the trump is revealed by the deal, not bid for or chosen by a bidder.
 // Display its suit at the dealer seat; do not change game rules.
 const bidderTrump=s.kind==='tarneeb'&&s.bidder===p&&C.suits.includes(s.trump)?
  '<span class="tarneeb-bidder-trump" data-tarneeb-bidder-trump="'+p+'" aria-label="طرنيب '+esc(C.suitName[s.trump])+'">'+C.symbol[s.trump]+'</span>':'';
 const syrianTrump=syrian&&s.dealer===p&&C.suits.includes(s.trump)?
  '<span class="syrian-dealer-trump" data-syrian-dealer-trump="'+p+'" aria-label="طرنيب '+esc(C.suitName[s.trump])+'">'+C.symbol[s.trump]+'</span>':'';
 const seat=`<div class="player player-${p} ${s.turn===p&&!['over','roundEnd'].includes(s.phase)?'current':''}"><span class="avatar">${esc(name(p).slice(0,1))}</span><div class="player-details"><b${ring?' class="approved-timed-name"':''}>${esc(name(p))}${bidderTrump}${p===2&&(s.partner||s.kind==='tarneeb')?'<small> شريكك</small>':''}${ring}</b>${syrianTrump}${seatInfo}</div>${handBadge}${doubleTurnChip}${counter}${playerDoubles}${s.kind==='tarneeb'&&p>0?mobileOpponentFans(s,p):''}${s.turn===p?'<i class="turn-dot"></i>':''}</div>`;
 return syrian?`<div class="syrian-seat syrian-seat-${p}">${seat}${syrianTrickBadge(s,p)}</div>`:seat;
}
// Only publicly revealed doubling can glow. Pending closed declarations must
// never leak into card markup, attributes, tooltips or accessibility labels.
function trixIsPublicDouble(s,c){
 return s?.kind==='trix'&&!(s.closedDoubling&&s.phase==='double')&&Object.hasOwn(s.doubles||{},c.id);
}

/* Owner-approved 2026 deck: one clean, original game-card layout for ALL
 * cards (2–10, J, Q, K, A and jokers). No court portraits or alternate skins.
 * Visual reference: owner-approved Jawaker-like corner index + central suit.
 * Game rules, card attributes, and private Trix double state are untouched. */
function card(c,opts={}){
 const red=c.s==='H'||c.s==='D'||c.s==='R';
 const doubled=opts.doubled===true;
 const label=C.label(c)+' '+C.suitName[c.s]+(doubled?'، ورقة مدبّلة':opts.doubleEligible?(opts.selected?'، اخترتها للتدبيل':'، قابلة للتدبيل'):'');
 const symbol=C.symbol[c.s];
 return '<button class="playing-card clean-deck-card '+(red?'red ':'')+
  (opts.selected?'picked ':'')+(opts.hint?'hinted ':'')+
  (opts.dim?'dim ':'')+(opts.doubleEligible?'trix-double-eligible card-double-eligible ':'')+(doubled?'trix-card-doubled card-doubled':'')+
  '" '+(opts.disabled?'disabled ':'')+(opts.attr||'')+
  ' aria-label="'+label+'" title="'+label+'" style="'+(opts.style||'')+'">'+
  '<span class="card-corner">'+C.label(c)+'<i>'+symbol+'</i></span>'+
  '<b class="clean-card-center" aria-hidden="true">'+symbol+'</b>'+
  (doubled?'<span class="trix-double-mark" aria-hidden="true">×٢</span>':'')+
  (opts.doubleEligible&&opts.selected?'<span class="trix-double-pick-mark" aria-hidden="true">×٢</span>':'')+
  '</button>';
}

function tableHandAttrs(label='أوراقك، اسحب أفقيًا لاستعراض جميع الأوراق'){
 return `data-table-hand tabindex="0" role="region" aria-label="${esc(label)}"`;
}
function viewCards(cards,s){const order=data.profile.handOrder==='rank'?'rank':'suit';const trixSequence=s?.kind==='trix'&&s.phase==='sequence';return [...cards].sort((a,b)=>order==='rank'?b.r-a.r||C.suits.indexOf(a.s)-C.suits.indexOf(b.s):C.suits.indexOf(a.s)-C.suits.indexOf(b.s)||(trixSequence?a.r-b.r:b.r-a.r));}
function hand(s){
 const E=ENGINES[s.kind],legal=E?.legal?.(s,0)||[],legalSet=new Set(legal);
 const h=viewCards(s.hands?.[0]||[],s);
 const doubling=s.kind==='trix'&&s.phase==='double'&&s.turn===0;
 const eligibleDoubles=new Set(doubling?Trix.eligible(s,0).map(c=>c.id):[]);
 const chosenDoubles=selection?.trixDoubleIds||[];
 const seq=s.kind==='trix'&&s.phase==='sequence';
 const suitSorted=data.profile.handOrder!=='rank';
 const playable=seq&&s.turn===0?legal.length:0;
 const message=doubling?'':seq?(s.turn===0?(playable?'الورق المضيء فقط قابل للتركيب ('+playable+')':'لا توجد ورقة قانونية — اختر باس'):'بانتظار دورك، الأوراق غير المتاحة معتمة'):
   s.turn===0&&['play','sequence'].includes(s.phase)?'اضغط ورقة مضيئة لتلعبها':'الأوراق محفوظة لك';
 const cards=h.map((c,i)=>{
  const canPlay=legalSet.has(c.id);
  const doubled=trixIsPublicDouble(s,c);
  const firstSuit=seq&&suitSorted&&(i===0||h[i-1].s!==c.s);
  const attr='data-card="'+c.id+'"'+
   (doubled?' data-trix-doubled-hand="'+c.id+'"':'')+
   (doubling&&eligibleDoubles.has(c.id)?' data-trix-double-card="'+c.id+'" aria-pressed="'+chosenDoubles.includes(c.id)+'"':'')+
   (seq&&s.turn===0&&canPlay?' data-trix-seq-playable="'+c.id+'"':'')+
   (firstSuit?' data-trix-suit-start="'+c.s+'"':'');
  return card(c,{disabled:s.turn!==0||(doubling?!eligibleDoubles.has(c.id):!canPlay),
    dim:doubling?!eligibleDoubles.has(c.id):['play','sequence'].includes(s.phase)&&!canPlay,
    selected:doubling&&chosenDoubles.includes(c.id),doubleEligible:doubling&&eligibleDoubles.has(c.id),
    hint:hint===c.id,doubled,attr,
    style:'--angle:'+(doubling||doubled?0:(i-(h.length-1)/2)*1.4)+'deg;--lift:'+Math.abs(i-(h.length-1)/2)*2+'px;z-index:'+(i+1)});
 }).join('');
 return '<div class="hand-label"><span>أوراقك <b>'+h.length+'</b></span>'+
  (message?'<span>'+message+'</span>':'')+
  '<button class="hand-sort" data-action="sort-hand" aria-label="ترتيب الأوراق" title="تغيير ترتيب أوراقك">⇅ '+
  (data.profile.handOrder==='rank'?'حسب الرقم':'حسب النوع')+'</button></div>'+
  '<div class="hand'+(seq?' trix-sequence-hand':'')+(doubling?' trix-doubling-hand':'')+'" '+(doubling?'data-trix-doubling-hand ':'')+tableHandAttrs(doubling?'أوراقك أثناء التدبيل':undefined)+'>'+cards+'</div>';
}

function trickCenter(s){let out=`<div class="table-watermark">♠<span>فتة لعبت</span></div>`;if(s.kind==='individual'&&s.phase==='bid'){out=`<div class="center-panel"><span class="eyebrow">طلبات فردية · الطرنيب ${C.symbol[s.trump]}</span><h2>${s.turn===0?'كم لمة بتقدر تجيب لحالك؟':esc(name(s.turn))+' يختار طلبه'}</h2><p>الحد الأدنى لمجموع الطلبات ${Individual.minTotal(s)}${s.variant==='syrian'?' · الورقة المكشوفة '+C.label(s.revealed)+' '+C.symbol[s.revealed.s]:''}</p>${s.redeals?`<small>أعيد التوزيع ${s.redeals} مرة لأن الطلبات قليلة</small>`:''}${s.turn===0?`<div class="bid-options">${Array.from({length:14-Individual.minBid(s,0)},(_,i)=>i+Individual.minBid(s,0)).map(n=>`<button data-individual-bid="${n}">${n}</button>`).join('')}</div>`:''}</div>`;}else if(s.phase==='bid'){out=`<div class="center-panel"><span class="eyebrow">المزايدة</span><h2>${s.bidder===null?'مين بيفتح الطلب؟':esc(name(s.bidder))+' طلب '+s.bid+' لمات'}</h2>${s.kind==='tarneeb'?'':`<p>${s.turn===0?'اختر عدد اللمات مباشرة من ٧ إلى ١٣، و١٣ كبّوت':'بانتظار '+esc(name(s.turn))}</p>`}${s.auction?.length?`<div class="tarneeb-auction-log" role="log" aria-label="سجل المزايدة">${s.auction.map(x=>`<span>${esc(name(x.p))}: ${x.bid===null?'باس':'طلب '+x.bid}</span>`).join('')}</div>`:''}${s.turn===0?`<div class="bid-options tarneeb-bid-options">${Array.from({length:7},(_,i)=>i+7).map(n=>`<button data-bid="${n}" aria-label="طلب ${n} لمات${n===13?'، كبّوت':''}" title="${n===13?'كبّوت — ':''}طلب ${n} لمات" ${n<=s.bid?'disabled':''}><strong>${n}</strong><small>${n===13?'كبّوت':'لمّات'}</small></button>`).join('')}</div><button class="ghost light" data-action="bid-pass">باس</button>`:''}</div>`;}else if(s.phase==='trump'){out=`<div class="center-panel"><h2>${s.turn===0?'اختار الطرنيب':esc(name(s.turn))+' يختار الطرنيب'}</h2>${s.turn===0?`<div class="suit-options">${C.suits.map(su=>`<button data-trump="${su}" class="${['H','D'].includes(su)?'red':''}">${C.symbol[su]}<small>${C.suitName[su]}</small></button>`).join('')}</div>`:''}</div>`;}else if(s.phase==='contract'){out=`<div class="center-panel"><span class="eyebrow">المملكة ${s.kingdom} من ٤</span><h2>${s.turn===0?'شو طلبتك؟':esc(name(s.turn))+' يختار الطلبة'}</h2>${s.turn===0?`<div class="contract-options">${s.remaining.map(c=>`<button class="ghost light" data-contract="${c}">${Trix.labels[c]}</button>`).join('')}</div>`:''}</div>`;}else if(s.phase==='double'){
 const myTurn=s.turn===0;
 const selected=(selection?.trixDoubleIds||[]).filter(id=>myTurn&&Trix.eligible(s,0).some(c=>c.id===id));
 const step=Math.min(4,(s.doubledTurns||0)+1);
 out=`<div class="center-panel trix-double-panel" data-trix-double-stage="true" role="group" aria-label="مرحلة التدبيل">
  <span class="eyebrow">التدبيل · اللاعب ${step} من ٤</span>
  <h2>${myTurn?'دورك':esc(name(s.turn))}</h2>
  ${myTurn?`<strong class="trix-double-selection-count" data-trix-double-selected-count="${selected.length}" aria-live="polite">اخترت ${selected.length} ورقة</strong><button class="primary trix-double-confirm" data-action="double">${selected.length?'تأكيد تدبيل '+selected.length+' ورقة':'كمّل بدون تدبيل'}</button>` :''}
 </div>`;}else if(s.phase==='sequence'){out=s.kind==='trix'?trixSequenceBoard(s):sequenceBoard(s);}else if(s.trick?.length){out=`<div class="trick-cards">${s.trick.map(x=>`<div class="trick-pos trick-${x.p}">${card(x.card,{disabled:true,doubled:trixIsPublicDouble(s,x.card),attr:trixIsPublicDouble(s,x.card)?'data-trix-doubled-played="'+x.card.id+'"':''})}<span>${esc(name(x.p))}</span></div>`).join('')}</div>`;}return out;}
/* Jawaker-compatible Trix pile presentation, *separate* from Sevens.
 * J opens a suit, Q/K/A grow above it and 10..2 grow below it. This is
 * display-only, generated solely from the public s.board bounds; no card
 * from an opponent's hidden hand is ever exposed.
 */
/* Physical-feel, low-cost Trix card cascades.
 * J anchors each suit; ranks grow above toward A and below toward 2.
 * Draw only public played bounds and immediately available slots.
 * Identical readable corner/large-center symbol language to owner-approved
 * clean playing cards; no image assets and no hidden-hand data read.
 */
/* GAME04 plain real-table layout.
 * No instructional headings, status labels, blank placeholders, J markers or
 * plus signs are drawn over the felt. Only public played cards are rendered,
 * as four flat overlapping paper stacks. Unstarted suits stay empty.
 * The engine owns legality; a held playable J is a mandatory move.
 */
function trixSequenceBoard(s){
 const order=[14,13,12,11,10,9,8,7,6,5,4,3,2];
 let total=0;
 const lanes=C.suits.map((suit,suitIndex)=>{
  const bounds=s.board?.[suit]||null;
  const playedCount=bounds?bounds.hi-bounds.lo+1:0;
  total+=playedCount;
  const label=C.suitName[suit];
  const red=suit==='H'||suit==='D';
  const cards=order.map((rank,slot)=>{
   if(!bounds||rank<bounds.lo||rank>bounds.hi)return '';
   const display=C.label({r:rank});
   const shift=((rank*7+suitIndex*3)%7-3)*0.6;
   const tilt=((rank*5+suitIndex*3)%9-4)*0.2;
   return '<span class="trix-seq-card is-played'+
      (rank===11?' is-anchor':'')+(red?' red':'')+'" '+
      'data-trix-seq-card="'+suit+rank+'" data-trix-seq-rank="'+rank+'" '+
      'data-trix-seq-state="played" '+
      'style="--trix-seq-slot:'+slot+';--trix-seq-shift:'+shift+
      'px;--trix-seq-tilt:'+tilt+'deg" role="listitem" aria-label="'+display+' '+label+' على الطاولة">'+
      '<span class="trix-seq-card-index"><strong>'+display+'</strong>'+
      '<i aria-hidden="true">'+C.symbol[suit]+'</i></span>'+
      '<b class="trix-seq-card-face" aria-hidden="true">'+C.symbol[suit]+'</b>'+
      '<span class="trix-seq-corner-rear" aria-hidden="true">'+display+
      '<i>'+C.symbol[suit]+'</i></span></span>';
  }).join('');
  return '<div class="trix-seq-lane'+(red?' is-red':'')+
    '" data-trix-seq-suit="'+suit+'" role="group" aria-label="'+label+'، '+playedCount+' ورقة على الطاولة">'+
    '<div class="trix-seq-stack" role="list" aria-label="سلسلة '+label+'">'+cards+'</div></div>';
 }).join('');
 return '<div class="trix-sequence-board" role="region" aria-label="ترتيب أوراق تركس على الطاولة" data-trix-seq-total="'+total+'">'+
  '<div class="trix-seq-lanes" dir="ltr">'+lanes+'</div></div>';
}

function sequenceBoard(s){return `<div class="sequence-board">${C.suits.map(su=>{const b=s.board[su];return `<div class="sequence-row"><span class="${su==='H'||su==='D'?'red':''}">${C.symbol[su]}</span><div>${Array.from({length:s.kind==='sevens'&&s.scores?8:13},(_,i)=>i+(s.kind==='sevens'&&s.scores?7:2)).map(r=>`<i class="sequence-cell ${b&&r>=b.lo&&r<=b.hi?'filled':''} ${['H','D'].includes(su)?'red':''}">${b&&r>=b.lo&&r<=b.hi?C.label({r}):'·'}</i>`).join('')}</div></div>`;}).join('')}</div>`;}
function phaseMessage(s){if(paused)return 'المباراة متوقفة مؤقتًا';if(s.kind==='sevens'&&s.lastAnnouncement?.announced&&s.phase==='play')return esc(name(s.lastAnnouncement.player))+' أعلن: باقي ورقة';if(s.kind==='trix'&&s.phase==='double')return s.turn===0?'دورك في التدبيل':esc(name(s.turn))+' يدبّل';if(s.phase==='collect')return esc(name(s.turn))+' أخذ اللمة';if(s.phase==='over')return 'انتهت المباراة';if(s.phase==='roundEnd')return 'انتهت الجولة';return s.turn===0?'دورك، خذ راحتك':esc(name(s.turn))+' يفكّر…';}
function trixSeatDoubles(s,p){
  if(s.kind!=='trix'||(s.closedDoubling&&s.phase==='double'))return '';
  // "doubles" is the publicly revealed card-id -> declaring player mapping.
  // Do not read pendingDoubles here: those choices stay hidden until reveal.
  const own=Object.entries(s.doubles||{}).filter(([id,owner])=>
    owner===p&&/^([SHDC])(1[0-4]|[2-9])$/.test(id));
  if(!own.length)return '';
  return `<div class="trix-seat-doubles" data-trix-doubles-seat="${p}" role="group" aria-label="${esc(name(p))}: الأوراق التي دبّلها">
    ${own.map(([id])=>{
      const [,suit,rank]=/^([SHDC])(1[0-4]|[2-9])$/.exec(id);
      return card({r:Number(rank),s:suit},{disabled:true,doubled:true,
        attr:'data-doubled-card="'+id+'" data-double-owner="'+p+'"'});
    }).join('')}</div>`;
}
function tarneebRoundHud(s){return globalThis.TarneebHud.render(s,C,esc);}
function syrian41RoundHud(s){return globalThis.Syrian41Hud.render(s,C,esc);}
// Decorative opponents' card backs reflect only the actual remaining hand count.
// No opponents' cards are exposed and the ornaments are non-interactive.
function mobileOpponentFans(s,onlySeat=null){
 if(!Array.isArray(s.hands)||s.hands.length!==4)return '';
 return [2,3,1].filter(p=>onlySeat===null||p===onlySeat).map(p=>{
  const count=Math.min(13,s.hands[p]?.length??0);
  const cards=Array.from({length:count},(_,i)=>{
   const offset=i-(count-1)/2;
   return '<span class="mobile-fan-card" style="--fan-left:'+(offset*12)+'px;--fan-top:'+(offset*8)+'px;--fan-angle:'+(offset*4.5)+'deg;--fan-side-angle:'+(offset*1.7)+'deg"><i>✦</i></span>';
  }).join('');
  return '<div class="mobile-opponent-fan mobile-opponent-fan--'+p+'" data-fan-seat="'+p+'" data-fan-count="'+(s.hands[p]?.length??0)+'" aria-hidden="true">'+cards+'</div>';
 }).join('');
}
/* Compact, public-only last completed trick.
 * Reuses the original clean card renderer; never reads opponent hands or
 * an unfinished trick, and never invents a winning seat from current turn.
 */
function lastTrickPanel(s){
 const cards=s?.lastTrick;
 const count=s?.hands?.length||4;
 if(!Array.isArray(cards)||cards.length<4||cards.length>6||
  !cards.every(x=>Number.isInteger(x?.p)&&x.p>=0&&x.p<count&&
   x.card&&typeof x.card.id==='string'&&
   /^(?:[SHDC](?:[2-9]|1[0-4])|J[RB])$/.test(x.card.id)))return '';
 const winner=Number.isInteger(s.lastTrickWinner)&&s.lastTrickWinner>=0&&s.lastTrickWinner<count?
  '<span class="last-trick-winner">أخذها '+esc(name(s.lastTrickWinner))+'</span>':'';
 const displayed=cards.map(x=>{
  const doubled=(s.kind==='trix'&&trixIsPublicDouble(s,x.card))||
   (s.kind==='penalties'&&s.variant==='bent'&&Object.hasOwn(s.doubles||{},x.card.id));
  return '<div class="last-trick-play last-trick-seat-'+x.p+(s.lastTrickWinner===x.p?' last-trick-winning-seat':'')+'" data-last-trick-seat="'+x.p+'">'+
   card(x.card,{disabled:true,doubled,
    attr:'data-last-trick-card="'+x.card.id+'" data-last-trick-player="'+x.p+'"'})+
   '<small>'+esc(name(x.p))+'</small></div>';
 }).join('');
 return '<aside class="last-trick-panel" data-last-trick-panel role="group" aria-label="أوراق آخر لمة">'+
  '<div class="last-trick-title"><strong>آخر لمّة</strong>'+winner+'</div>'+
  '<div class="last-trick-cards last-trick-layout-'+cards.length+'" data-last-trick-layout="'+cards.length+'">'+displayed+'</div></aside>';
}


/* Owner approval revision 2: reuse the unchanged Trix Complex results style
 * for all games, keeping their own true points, teams and kingdom logic. */
const APPROVED_SIX_IDS=new Set(['tarneeb','syrian','400','trix-complex','trix-complex-partner','trix-partner']);
function trixKingdomResults(s){
 if(s?.kind!=='trix'||!Number.isInteger(s.kingdom)||s.kingdom<1||s.kingdom>4)return '';
 const contracts=s.variant?.startsWith('kasra')?['complex','tarneeb','lasttwo','sequence']:
  ['complex-cc','cc-partner'].includes(s.variant)?['complex']:
  s.complex?['complex','sequence']:['king','queens','diamonds','tricks','sequence'];
 const history=Array.isArray(s.history)?s.history:[];
 const fmt=n=>(n>0?'+':'')+n;
 const badges={complex:['♛','كمبلكس'],sequence:['J↗A','تركس'],king:['♥','شيخ الكبة'],queens:['Q','بنات'],diamonds:['♦','ديناري'],tricks:['♣','لطوش'],tarneeb:['♠','طرنيب'],lasttwo:['Ⅱ','آخر لمتين']};
 const cards=Array.from({length:4},(_,i)=>{
  const number=i+1,owner=((s.king+number-s.kingdom)%4+4)%4;
  const current=number===s.kingdom;
  const completed=history.slice(i*contracts.length,(i+1)*contracts.length);
  const markers=contracts.map(contract=>{
   const rec=completed.find(item=>item.contract===contract);
   const done=Array.isArray(rec?.delta)&&rec.delta.length===4;
   const playing=current&&s.contract===contract&&!done;
   const status=done?'done':playing?'active':'pending';
   const [symbol,label]=badges[contract]||['◆',Trix.labels[contract]||contract];
   return '<span class="kingdom-contract-mark '+status+'" data-kingdom-contract="'+contract+
    '" data-contract-status="'+status+'" title="'+esc(label)+'" aria-label="'+esc(label)+(done?' مكتملة':playing?' جارية':' لم تلعب')+'">'+
    '<b class="kingdom-mark-icon">'+esc(symbol)+'</b>'+
    '<span class="kingdom-mark-status" aria-hidden="true">'+(done?'✓':playing?'●':'○')+'</span></span>';
  }).join('');
  const points=completed.reduce((acc,item)=>{
   if(Array.isArray(item.delta)&&item.delta.length===4)for(let p=0;p<4;p++)acc[p]+=item.delta[p];
   return acc;
  },[0,0,0,0]);
  const total=s.partner?points[0]+points[2]:points[0];
  return '<li class="kingdom-result-row kingdom-mini-card '+(current?'is-current':'')+
   '" data-kingdom-number="'+number+'" data-kingdom-owner="'+owner+'" data-kingdom-rounds="'+completed.length+'">'+
   '<div class="kingdom-mini-title"><span class="kingdom-mini-owner" title="'+esc(name(owner))+'">م'+number+' '+esc(name(owner))+'</span></div>'+
   '<output class="kingdom-round-score" dir="ltr" title="مجموع هذه المملكة"><b class="kingdom-mini-total '+(total<0?'negative':total>0?'positive':'neutral')+'">'+fmt(total)+'</b></output>'+
   '<div class="kingdom-contract-marks" role="group" aria-label="حالة طلبات المملكة">'+markers+'</div></li>';
 }).join('');
 return '<aside class="approved-six-score-panel kingdom-results-panel kingdom-results-cards-2x2" data-approved-six-scoreboard data-trix-kingdom-results data-kingdom-contracts="'+contracts.length+
  '" data-score-style="cards-2x2" role="group" aria-label="نتائج الممالك الأربع أعلى يسار الطاولة">'+
  '<ol class="kingdom-result-list kingdom-card-grid">'+cards+'</ol></aside>';
}
function approvedSixScorePanel(s){
 if(!APPROVED_SIX_CLOCK_IDS.has(active?.id))return '';
 if(s.kind==='trix')return trixKingdomResults(s);
 return '<aside class="approved-six-score-panel approved-standard-scores owner-score-style" role="group" data-score-style="cards-2x2" data-approved-six-scoreboard aria-label="جدول النتائج">'+
  '<strong class="approved-score-heading">جدول النتائج</strong>'+
  (s.kind==='tarneeb'?'<div class="scoreboard-values tarneeb-versus-scores" role="group" aria-label="نقاط نحن وهم"><div class="score-team" data-tarneeb-team-score="0"><small>نحن</small><b dir="ltr">'+s.scores[0]+'</b></div><div class="score-team" data-tarneeb-team-score="1"><small>هم</small><b dir="ltr">'+s.scores[1]+'</b></div></div>':'<div class="scoreboard-values">'+scores(s)+'</div>')+
  (s.kind==='tarneeb'?'<div class="tarneeb-score-live" role="status" aria-label="الأكلات الحالية"><span>أكلات فريقك <b data-tarneeb-score-tricks="0">'+s.tricks[0]+'</b></span><span>أكلات الخصم <b data-tarneeb-score-tricks="1">'+s.tricks[1]+'</b></span></div>':'')+'</aside>';
}

function tableCards(s){const last=lastTrickPanel(s),score=approvedSixScorePanel(s);const placeholder=(s.kind==='trix'||s.kind==='tarneeb'||(s.kind==='individual'&&s.variant==='syrian'))&&!last?'<aside class="trix-empty-last-trick" role="note" aria-label="لم تكتمل آخر لمة بعد"><strong>آخر لمّة</strong><span class="tarneeb-last-trick-pending">—</span></aside>':'';return `<div class="table-area mobile-premium-table${last?' has-last-trick':''}${score?' has-approved-score':''}">${score}${placeholder}${s.kind==='tarneeb'?tarneebRoundHud(s):''}${last}<div class="felt-table ${s.kind==='trix'&&s.phase==='sequence'?'wide-center':''}">${s.kind==='tarneeb'?'':mobileOpponentFans(s)}${[0,1,2,3].map(p=>player(s,p)).join('')}<div class="table-center">${s.kind==='sevens'?(s.phase==='auction'?sevensAuction(s):sequenceBoard(s)):s.kind==='oldmaid'?oldCenter(s):trickCenter(s)}</div><div class="table-status" role="status">${phaseMessage(s)}</div></div></div>${s.kind==='oldmaid'?`<div class="hand-label">أوراقك · اختر الأزواج ثم أكد أو مرر</div><div class="hand" ${tableHandAttrs()}>${s.hands[0].map(c=>card(c,{disabled:s.turn!==0||!['old-initial','old-discard'].includes(s.phase),hint:selection?.old?.includes(c.id),attr:`data-old-card="${c.id}"`})).join('')}</div>`:hand(s)}${s.kind==='sevens'&&s.scores&&s.phase==='play'&&s.turn===0&&s.hands[0].length===2?`<button class="primary pass-button" data-action="sevens-announce" ${s.pendingAnnouncement===0?'disabled':''}>${s.pendingAnnouncement===0?'تم الإعلان':'أعلن: باقي ورقة'}</button>`:''}${['sequence','play'].includes(s.phase)&&s.turn===0&&['sevens','trix'].includes(s.kind)&&ENGINES[s.kind].legal(s,0).length===0&&(!s.trick?.length||s.phase==='sequence')?'<button class="primary pass-button" data-action="pass">باس — ما عندي ورقة متاحة</button>':''}`;}
function sevensAuction(s){return `<div class="center-panel"><h2>${s.turn===0?'المزايدة':esc(name(s.turn))+' يختار'}</h2><p>${s.multiplier===2?'الفريق الآخر طلب دبل':'هل تريد مضاعفة الجولة؟'}</p>${s.turn===0?`<div class="bid-options"><button data-sevens-bid="pass">بس</button><button data-sevens-bid="${s.multiplier===1?'double':'triple'}">${s.multiplier===1?'دبل':'ثري'}</button></div>`:''}</div>`;}
function oldCenter(s){if(['old-initial','old-discard'].includes(s.phase))return `<div class="center-panel"><h2>${s.turn===0?'اختار الأزواج':esc(name(s.turn))+' يراجع أوراقه'}</h2><p>يمكنك رمي الأزواج المتشابهة أو تمرير الدور.</p>${s.turn===0?'<div class="bid-options"><button data-action="old-discard">ارمِ المختار</button><button data-action="old-skip">تمرير</button></div>':''}</div>`;return `<div class="center-panel"><h2>${s.turn===0?'اسحب من اللاعب السابق: '+esc(name(s.source)):esc(name(s.turn))+' يسحب من اللاعب السابق'}</h2><p>الموزّع: ${esc(name(s.dealer))} · بداية الجولة: ${esc(name(s.startTurn))} · الأزواج المطروحة: ${(s.discard?.length||0)/2} · اللي يبقى معه شيخ الكبة يخسر الجولة</p><div class="hidden-hand">${s.hands[s.source??1].map((_,i)=>`<button class="card-back" data-old-draw="${i}" ${s.turn!==0?'disabled':''} aria-label="اسحب الورقة ${i+1}">♠</button>`).join('')}</div></div>`;}
const pip=n=>['○','⚀','⚁','⚂','⚃','⚄','⚅'][n];
function tile(t,attr='',disabled=false){return `<button class="domino-tile" ${attr} ${disabled?'disabled':''} aria-label="${t.a} و ${t.b}"><span>${pip(t.a)}</span><i></i><span>${pip(t.b)}</span></button>`;}
function dominoView(s){let legal=Domino.legal(s,0),ids=legal.map(x=>x.id);return `<div class="table-area"><div class="felt-table domino-table">${Array.from({length:s.count},(_,p)=>player(s,p)).join('')}<div class="domino-chain">${s.chain.length?s.chain.map(t=>tile(t,'',true)).join(''):'<div class="table-watermark">⚄<span>أول حجر، أول تحدّي</span></div>'}</div><div class="table-status">${phaseMessage(s)}${s.stock.length?' · المخزن: '+s.stock.length:''}</div></div></div><div class="hand-label"><span>أحجارك</span><span>اضغط الحجر المضيء، ثم اختار الطرف إن لزم</span></div><div class="domino-hand" ${tableHandAttrs('أحجارك، اسحب أفقيًا لاستعراض جميع الأحجار')}>${s.hands[0].map(t=>tile(t,`data-tile="${t.id}"`,!ids.includes(t.id))).join('')}</div>${s.turn===0&&!legal.length&&s.phase==='play'?`<button class="primary pass-button" data-action="domino-draw">${s.stock.length?'اسحب حجرًا':'مرّر الدور'}</button>`:''}`;}
function chessView(s){let c=getChess(),moves=selection?c.moves({square:selection,verbose:true}):[],piece={wk:'♔',wq:'♕',wr:'♖',wb:'♗',wn:'♘',wp:'♙',bk:'♚',bq:'♛',br:'♜',bb:'♝',bn:'♞',bp:'♟'};return `<div class="chess-layout"><div class="chess-board" dir="ltr">${c.board().flatMap((row,y)=>row.map((p,x)=>{const square='abcdefgh'[x]+(8-y);return `<button class="square ${(x+y)%2?'dark':'light'} ${selection===square?'selected-square':''} ${moves.some(m=>m.to===square)?'legal-square':''}" data-square="${square}" aria-label="${square} ${p?p.color+' '+p.type:''}">${p?`<span class="piece-${p.color}">${piece[p.color+p.type]}</span>`:''}${x===0?`<small class="rank-label">${8-y}</small>`:''}${y===7?`<small class="file-label">${'abcdefgh'[x]}</small>`:''}</button>`;})).join('')}</div><aside class="chess-info"><span class="eyebrow">جلسة شطرنج</span><h2>${s.phase==='over'?(s.draw?'تعادل':s.winners?.includes(0)?'فاز الأبيض':'فاز الأسود'):c.isCheck()?(s.turn===0?'كش! احمِ ملكك':'كش على ملك الأسود'):s.turn===0?'دور الأبيض':'الأسود يفكّر…'}</h2><p>اضغط القطعة لتظهر الحركات القانونية.</p><div class="chess-players"><span>♔ ${esc(data.profile.name)}</span><span>♚ الكمبيوتر</span></div><div class="chess-clocks" role="timer" aria-label="وقت الشطرنج المتبقي"><span class="${s.turn===0&&s.phase==='play'?'active-clock':''}" aria-label="الوقت المتبقي للأبيض">♔ ${chessClockText(s.clock?.remaining?.[0]??600000)}</span><span class="${s.turn===1&&s.phase==='play'?'active-clock':''}" aria-label="الوقت المتبقي للأسود">♚ ${chessClockText(s.clock?.remaining?.[1]??600000)}</span></div><h3>آخر الحركات</h3><div class="move-list" dir="ltr">${c.history().slice(-16).map((m,i)=>`<span>${Math.floor((c.history().length-Math.min(16,c.history().length)+i)/2)+1}. ${m}</span>`).join('')||'—'}</div>${s.phase==='play'&&s.turn===0?`<div class="chess-actions"><button class="ghost" data-action="chess-offer-draw" ${(s.drawOffers?.[0]??0)>=3?'disabled':''}>عرض تعادل (${s.drawOffers?.[0]??0}/3)</button><button class="ghost" data-action="chess-resign">استسلام</button></div>`:''}</aside></div>`;}
function chessFinish(){const s=active.state;if(chessClockTick(s)){chess.undo();s.fen=chess.fen();s.moves=chess.history();return;}s.fen=chess.fen();s.turn=chess.turn()==='w'?0:1;s.moves=chess.history();if(chess.isGameOver()){s.phase='over';s.draw=!chess.isCheckmate();s.winners=chess.isCheckmate()?[s.turn===0?1:0]:[];}}
function chessBot(){getChess();const values={p:100,n:320,b:330,r:500,q:900,k:0};function evaluate(){if(chess.isCheckmate())return chess.turn()==='b'?-1e6:1e6;if(chess.isDraw())return 0;let v=0;chess.board().forEach((row,y)=>row.forEach((p,x)=>{if(p)v+=(p.color==='b'?1:-1)*(values[p.type]+(p.type==='k'?0:7-Math.abs(x-3.5)-Math.abs(y-3.5))*3);}));return v;}let best=-Infinity,bestMove=null;for(const m of chess.moves()){chess.move(m);let worst=Infinity;const replies=chess.moves();if(!replies.length)worst=evaluate();else for(const reply of replies){chess.move(reply);worst=Math.min(worst,evaluate());chess.undo();if(worst<best)break;}chess.undo();if(worst>best){best=worst;bestMove=m;}}if(bestMove)chess.move(bestMove);chessFinish();}
function mineCellAccessibleLabel(c,i,ended){return 'مربع '+(i+1)+(c.flag?'، عليه علم':c.open?(c.mine?'، لغم مكشوف':'، مفتوح، الألغام المجاورة '+c.n):c.mine&&ended?'، لغم ظاهر بعد انتهاء المباراة':'، مغلق');}
function minesDuelView(s){
 const h=s.boards[0],b=s.boards[1],cells=h.cells;
 const own=h.done?h.totalScore:h.score,rival=b.done?b.totalScore:b.score;
 return `<div class='puzzle-wrap'><div class='puzzle-heading'><div><h2>⚔ كاسحة الألغام · منافسة محلية تجريبية</h2>
 <p>شبكتان متطابقتان ٢٥×١٠ · ٤٠ لغمًا · بداية مكشوفة متماثلة</p>
 <p class='mine-practice-stats'>أنت: ❤️ ${h.lives} · ⭐ ${own} · ${h.opened} مربعًا | الكمبيوتر: ❤️ ${b.lives} · ⭐ ${rival} · ${b.opened} مربعًا</p>
 <p class='mine-time-status'><span class='mine-timer' role='timer'>⏱ ${String(Math.floor(s.timeRemaining/60)).padStart(2,'0')}:${String(s.timeRemaining%60).padStart(2,'0')}</span> ${s.phase==='over'?(s.draw?'تعادل':s.winners.includes(0)?'فزت بالنقاط':'الكمبيوتر فاز بالنقاط'):h.done?'انتهيت؛ نتيجتك محفوظة والكمبيوتر يكمل':b.done?'الكمبيوتر أنهى لعبه؛ أكمل لتحقيق نتيجة أعلى':'نفس مواقع الألغام، كشف مستقل لكل لاعب'}</p>
 <p class='mine-practice-note'>تجربة محلية ضد بوت بسيط، وليست لعبًا شبكيًا أو مطابقة كاملة لجواكر. موقع البداية واستراتيجية البوت محليان.</p>
 </div><div class='mine-actions'><button class='ghost' data-action='mines-duel-exit'>↶ تدريب فردي</button><button class='ghost ${flagMode?'flag-active':''}' data-action='flag-mode'>⚑ ${flagMode?'وضع الأعلام':'وضع الكشف'}</button></div></div>
 <div class='mine-grid mine-grid-practice' dir='ltr'>${cells.map((c,i)=>`<button class='mine-cell ${c.open?'opened':''} ${c.mine&&s.phase==='over'?'exploded':''}' data-mine='${i}'${c.open&&!c.mine?` data-n='${c.n}'`:''} aria-label='${mineCellAccessibleLabel(c,i,s.phase==='over')}' ${s.phase==='over'||h.done?'disabled':''}>${c.flag?'⚑':c.open?c.mine?'✹':c.n||'':c.mine&&s.phase==='over'?'✹':''}</button>`).join('')}</div>
 <p class='puzzle-tip'>زر يمين لوضع علم، أو اضغط مرتين على رقم مفتوح لكشف الجيران. نهاية المباراة عند انتهاء الوقت أو حسم النتيجة.</p></div>`;
}
function minesView(s){if(s.variant==='jawaker-duel-local')return minesDuelView(s);const timed=s.variant==='jawaker-timed-practice',practice=s.variant==='jawaker-competitive'||timed;return `<div class="puzzle-wrap"><div class="puzzle-heading"><div><h2>${practice?'كاسحة الألغام · تدريب قواعد جواكر':'خطوة محسوبة، مربع آمن'}</h2><p>${s.cells.filter(c=>c.flag).length} أعلام / ${s.bombs} ألغام · أول فتحة آمنة</p>${practice?`<p class="mine-practice-stats">❤️ ${s.lives} أرواح · ⭐ ${s.score} نقطة · ${s.opened} مربعات آمنة</p>${timed?`<p class="mine-time-status"><span class="mine-timer" role="timer" aria-label="الوقت المتبقي">⏱ ${String(Math.floor(s.timeRemaining/60)).padStart(2,'0')}:${String(s.timeRemaining%60).padStart(2,'0')}</span> ${s.phase==='over'?`<strong>النتيجة: ${s.totalScore} نقطة (وقت +${s.timeBonus})</strong>`:'المتبقي عند إنهاء التدريب يضاف كنقاط'}</p>`:''}<p class="mine-practice-note">تدريب فردي محلي؛ لا توجد شبكة مشتركة أو خصم مباشر حتى الآن.</p>`:''}</div><div class="mine-actions"><button class="ghost" data-action="mines-mode">${practice?'↶ النسخة الكلاسيكية':'⚒ جرّب شبكة جواكر (تدريب)'}</button>${practice?`<button class="ghost" data-action="mines-timed">${timed?'إلغاء توقيت التدريب':'⏱ تدريب ٥ دقائق'}</button>`:''}${timed&&s.phase==='play'?'<button class="ghost" data-action="mines-finish">إنهاء التدريب</button>':''}<button class="ghost" data-action="mines-duel">⚔ منافسة لاعبين محلية</button><button class="ghost ${flagMode?'flag-active':''}" data-action="flag-mode">⚑ ${flagMode?'وضع الأعلام':'وضع الكشف'}</button></div></div><div class="mine-grid ${practice?'mine-grid-practice':''}" dir="ltr">${s.cells.map((c,i)=>`<button class="mine-cell ${c.open?'opened':''} ${c.mine&&s.phase==='over'?'exploded':''}" data-mine="${i}"${c.open&&!c.mine?` data-n="${c.n}"`:''} aria-label="${mineCellAccessibleLabel(c,i,s.phase==='over')}" ${s.phase==='over'?'disabled':''}>${c.flag?'⚑':c.open?c.mine?'✹':c.n||'':c.mine&&s.phase==='over'?'✹':''}</button>`).join('')}</div><p class="puzzle-tip">زر الفأرة الأيمن لوضع علم، أو استخدم زر «وضع الأعلام». اضغط مرتين على مربع رقمي مفتوح لكشف جيرانه إذا كان عدد الأعلام مطابقًا للرقم.</p></div>`;}
function snakeView(s){let nums=[];for(let y=9;y>=0;y--){let row=Array.from({length:10},(_,x)=>y*10+x+1);if(y%2)row.reverse();nums.push(...row);}const last=s.moves.at(-1),practice=s.variant==='jawaker-practice',power=practice?s.held?.[0]:null;
const status=last?.obstacle?({thorn:'شوك: تراجع خطوة',trap:'فخ: تراجع خمس خطوات تدريبية',push:'دافع: تقدّم خطوة'}[last.obstacle]||'عقبة'):last?.card?'حصل على بطاقة '+(Snakes.powerNames[last.card]||last.card):'';
return `<div class="snakes-layout"><div class="snakes-board" dir="ltr">${nums.map(n=>`<div class="snake-cell ${Snakes.jumps[n]>n?'ladder':Snakes.jumps[n]<n?'snake':''} ${practice&&s.obstacles[n]?'snake-obstacle':''} ${practice&&s.powerSpots[n]?'snake-power-square':''}"><b>${n}</b>${Snakes.jumps[n]?`<small>${Snakes.jumps[n]>n?'↗':'↘'} ${Snakes.jumps[n]}</small>`:''}${practice&&s.obstacles[n]?`<small>${{thorn:'🌵',trap:'🕳',push:'⏩'}[s.obstacles[n]]}</small>`:''}${practice&&s.powerSpots[n]?'<small>✦</small>':''}<span class="pawns">${s.positions.map((pos,p)=>pos===n?`<i class="pawn pawn-${p}">${p+1}</i>`:'').join('')}</span></div>`).join('')}</div><div class="snake-info"><span class="eyebrow">${practice?'تدريب محلي مستوحى من جواكر':'أول واحد يوصل'}</span><h2>الطريق للـ ١٠٠</h2><button class="ghost" data-action="snakes-mode">${practice?'↶ العودة للكلاسيكي':'✨ جرّب بطاقات وعقبات جواكر'}</button>${practice?`<button class="ghost" data-action="snakes-players">عدد اللاعبين: ${s.positions.length} · غيّر</button>`:''}${practice?`<button class="ghost" data-action="snakes-start-draw">🎲 إعادة قرعة البداية</button>${s.startDiceRounds?.length?`<p class="snake-start-order">قرعة البداية: ${s.startDiceRounds[0].map(x=>esc(name(x.p))+' '+x.dice).join(' · ')} · يبدأ ${esc(name(s.startingPlayer))}${s.localTieFallback?' · فصل تعادل محلي':''}</p>`:''}<p class="snake-practice-disclaimer">أماكن العقبات والبطاقات تجريبية وليست خريطة جواكر الرسمية. اللعب محلي ضد الكمبيوتر.</p><div class="snake-card-picker"><strong>بطاقتك: ${power?Snakes.powerNames[power]:'لا توجد'}</strong>${power&&s.turn===0&&!s.usedPower?(power==='advance'?[1,2,3].map(n=>`<button data-snake-power="${power}" data-snake-steps="${n}">تقدم ${n}</button>`).join(''):`<button data-snake-power="${power}">تفعيل ${Snakes.powerNames[power]}</button>`):''}</div>`:''}<div class="dice-face">${s.dice?pip(s.dice):'⚄'}</div><button class="primary" data-action="roll" ${s.turn!==0||s.phase!=='play'?'disabled':''}>ارمِ النرد</button><p>${phaseMessage(s)}</p>${s.positions.map((n,p)=>`<div class="position-line"><i class="pawn pawn-${p}">${p+1}</i>${esc(name(p))}<b>${n}</b></div>`).join('')}<p class="muted">${last?esc(name(last.p))+' رمى '+last.n+' ووصل إلى '+last.to:'الأخضر سلم، والأحمر حيّة. الوجهة مكتوبة على المربع.'}</p>${status?`<p class="snake-event" role="status">${esc(status)}</p>`:''}</div></div>`;}
function solitaireRaceView(s){
 const h=s.boards[0],b=s.boards[1],time=String(Math.floor(s.timeRemaining/60)).padStart(2,'0')+':'+String(s.timeRemaining%60).padStart(2,'0');
 const board=h.done?'<p class="sol-race-done">سلّمت نتيجتك. الكمبيوتر يكمل حتى انتهاء الوقت أو تسليم نتيجته.</p>':solitaireView(h.board).replace('<button class="ghost" data-action="sol-mode">⏱ جرّب تحدي 4 دقائق</button>','').replace('<button class="ghost" data-action="sol-race-start">⚔ منافسة محلية ضد الكمبيوتر</button>','');
 return `<div class="sol-race-header"><h2>⚔ سوليتير — منافسة محلية تجريبية</h2><span class="sol-timer" role="timer" aria-label="الوقت المتبقي">⏱ ${time}</span><div class="individual-scores"><span>أنت<b>${s.scores[0]} نقطة</b> · ${SolitaireRace.foundationCount(h.board)}/52 أساس</span><span>الكمبيوتر<b>${s.scores[1]} نقطة</b> · ${SolitaireRace.foundationCount(b.board)}/52 أساس</span></div><p class="sol-mode-note">منافسان مستقلان، 52 ورقة لكل لاعب، مدة 4 دقائق. احتساب النقاط مؤقت ومحلي: +10 لكل ورقة بالأساس، خصم إعادة المخزون، مكافأة الوقت = ⌊الثواني المتبقية × أوراق الأساسات ÷ 52⌋، ولا مكافأة بدون إنجاز. هذا ليس نظام نقاط جواكر المعتمد ولا لعبًا شبكيًا.</p><div class="sol-controls"><button class="ghost" data-action="sol-race-exit">↶ تدريب فردي</button>${!h.done&&s.phase==='play'?'<button class="ghost" data-action="sol-race-finish">إنهاء وتسليم نتيجتي</button>':''}</div></div>${board}`;
}
function solitaireView(s){if(s.variant==='jawaker-duel-local')return solitaireRaceView(s);const timed=s.variant==='jawaker-timed-practice';return `<div class="solitaire-board" dir="ltr"><div class="sol-top"><button class="card-back stock" data-action="sol-draw" aria-label="اسحب من المخزن" ${s.phase!=='play'?'disabled':''}>${s.stock.length?'♠':'↶'}<small>${s.stock.length}</small></button><div class="sol-waste">${s.waste.length?s.waste.slice(-3).map((c,i,visible)=>card(c,{disabled:i!==visible.length-1,selected:i===visible.length-1&&selection?.type==='waste',attr:i===visible.length-1?'data-sol-type="waste" data-sol-index="0"':'aria-hidden="true" tabindex="-1"',style:'left:'+(i*25)+'%;z-index:'+(i+1)})).join(''):'<span class="empty-pile">↶</span>'}</div>${s.foundations.map((p,i)=>`<div class="foundation">${p.length?card(p.at(-1),{attr:`data-sol-type="foundation" data-sol-index="${i}"`}):`<button class="empty-pile" data-sol-type="foundation" data-sol-index="${i}" aria-label="أساس ${C.suitName[C.suits[i]]}">${C.symbol[C.suits[i]]}</button>`}</div>`).join('')}</div><div class="sol-columns">${s.tableau.map((p,i)=>`<div class="sol-pile" style="height:${Math.max(155,(p.length-1)*25+125)}px"><button class="empty-pile" data-sol-type="tableau" data-sol-index="${i}" aria-label="عمود ${i+1}">K</button>${p.map((c,j)=>c.up?card(c,{selected:selection?.type==='tableau'&&selection.index===i&&j>=selection.cardIndex,attr:`data-sol-type="tableau" data-sol-index="${i}" data-sol-card="${j}"`,style:`top:${j*25}px;z-index:${j+1}`}):`<div class="card-back" style="top:${j*25}px;z-index:${j+1}">♠</div>`).join('')}</div>`).join('')}</div></div><div class="sol-controls">${timed?`<span class="sol-timer" role="timer" aria-label="الوقت المتبقي">⏱ ${String(Math.floor(s.timeRemaining/60)).padStart(2,'0')}:${String(s.timeRemaining%60).padStart(2,'0')}</span><span class="sol-mode-note">تدريب محلي ضد الوقت؛ المنافسة مع لاعب آخر غير متاحة.</span>${s.phase==='play'?'<button class="ghost" data-action="sol-finish">إنهاء وتسليم النتيجة</button>':''}`:''}<button class="ghost" data-action="sol-mode">${timed?'↶ وضع بدون توقيت':'⏱ جرّب تحدي 4 دقائق'}</button><button class="ghost" data-action="sol-race-start">⚔ منافسة محلية ضد الكمبيوتر</button><span class="sol-penalty" role="status">إعادة المخزون: ${s.recycles||0} · خصم النقاط: −${s.penalty||0}</span><button class="ghost" data-action="sol-undo" ${s.phase!=='play'||!s.undos.length?'disabled':''}>↶ تراجع</button><p>${selection?'اختار العمود أو الأساس الذي تريد النقل إليه.':'اضغط الورقة أو بداية التسلسل، ثم الوجهة.'}</p><button class="ghost" data-action="clear-selection">إلغاء الاختيار</button></div>`;}

function basraView(s){
 const chosen=s.hands[0].find(c=>c.id===selection),ids=chosen?Basra.capture(s.table,chosen):[];
 return `<div class="basra-layout"><div class="basra-opponent"><span class="avatar">ع</span><div><b>${esc(name(1))}</b><p>${s.hands[1].length} أوراق مخفية · المخزن ${s.stock.length}</p></div>${trixSeatHandBadge(s,1)}${cardBackFan(s,1)}${seatCounter(1,'أوراق مأخوذة',s.captured[1].length)}<span class="offline-pill">الجولة ${s.round}</span></div><div class="basra-floor"><span class="eyebrow">ورق الطاولة</span><div class="basra-cards">${s.table.length?s.table.map(c=>card(c,{disabled:true,selected:ids.includes(c.id)})).join(''):'<p class="empty-floor">الطاولة فاضية — الورقة القادمة تبدأ تجميعة جديدة</p>'}</div></div><div class="basra-status" role="status"><b>${phaseMessage(s)}</b><p>${s.lastMove?esc(name(s.lastMove.p))+' لعب '+C.label(s.lastMove.card)+' '+C.symbol[s.lastMove.card.s]+' · أخذ '+s.lastMove.picked.length+' أوراق'+(s.lastMove.basra?' · باصرة +10!':''):'اختار ورقة من يدك لتعاين الأوراق التي ستأخذها'}</p></div><div class="hand-label">أوراقك · اختار ثم أكّد الحركة ${trixSeatHandBadge(s,0)} ${seatCounter(0,'أوراق مأخوذة',s.captured[0].length)}</div><div class="basra-cards" ${tableHandAttrs()}>${s.hands[0].map(c=>card(c,{selected:c.id===selection,disabled:s.turn!==0||s.phase!=='play',attr:`data-basra-card="${c.id}"`})).join('')}</div><div class="sol-controls"><button class="primary" data-action="basra-play" ${!chosen||s.turn!==0||s.phase!=='play'?'disabled':''}>${chosen?(ids.length?'خذ '+ids.length+' أوراق':'ضع الورقة على الطاولة'):'اختار ورقة أولًا'}</button><p>${s.carry?'مكافأة أغلبية مؤجلة: '+s.carry+' نقطة':'تجمع المجموعات المتاحة تلقائيًا بأكبر عدد أوراق'}</p></div></div>`;
}
function spiderView(s){const timed=s.variant==='jawaker-timed-practice';
 return `<div class="spider-toolbar"><div><h2>العنكبوت · نوع واحد</h2><p>رتّب من K إلى A. اضغط بداية السلسلة ثم عمود الوجهة.</p></div><button class="primary" data-action="spider-draw" ${s.stock.length<10||s.tableau.some(p=>!p.length)||s.phase!=='play'?'disabled':''}>وزّع صفًا · ${s.stock.length/10} متبقية</button></div><div class="spider-completed" aria-label="السلاسل المكتملة">${Array.from({length:8},(_,i)=>`<span class="${i<s.completed.length?'done':''}">${i<s.completed.length?'♠':'·'}</span>`).join('')}</div><p class="spider-scroll-hint" role="note">↔ مرّر الجدول أفقيًا لرؤية الأعمدة العشرة، أو اختر الجدول ثم استخدم الأسهم من لوحة المفاتيح.</p><div class="spider-scroll" role="region" aria-label="أعمدة سوليتير العنكبوت العشرة، قابلة للتمرير أفقيًا" tabindex="0"><div class="spider-columns" dir="ltr">${s.tableau.map((pile,i)=>`<div class="sol-pile ${selection?.spider&&Spider.canMove(s,selection.from,selection.index,i)?'spider-destination':''}" style="height:${Math.max(135,(pile.length-1)*28+120)}px"><button class="empty-pile" data-spider-column="${i}" aria-label="عمود ${i+1}">↧</button>${pile.map((c,j)=>c.up?card(c,{disabled:s.phase!=='play',selected:selection?.spider&&selection.from===i&&j>=selection.index,attr:`data-spider-column="${i}" data-spider-index="${j}"`,style:`top:${j*28}px;z-index:${j+1}`}):`<div class="card-back" style="top:${j*28}px;z-index:${j+1}">♠</div>`).join('')}</div>`).join('')}</div></div><div class="sol-controls">${timed?`<span class="sol-timer" role="timer" aria-label="الوقت المتبقي">⏱ ${String(Math.floor(s.timeRemaining/60)).padStart(2,"0")}:${String(s.timeRemaining%60).padStart(2,"0")}</span><span class="sol-mode-note">تدريب محلي مدته عشر دقائق، وليس منافسة مباشرة على جواكر.</span>${s.phase==="play"?`<button class="ghost" data-action="spider-finish">إنهاء التدريب</button>`:``}`:``}<button class="ghost" data-action="spider-mode">${timed?"↶ وضع بدون توقيت":"⏱ جرّب تحدي 10 دقائق"}</button><button class="ghost" data-action="spider-undo" ${!s.undos.length||timed&&s.phase!=="play"?"disabled":""}>↶ تراجع</button><p>${s.tableau.some(p=>!p.length)&&s.stock.length?'املأ كل الأعمدة قبل توزيع صف جديد.':selection?.spider?'الأعمدة المضيئة تقبل السلسلة المختارة.':'الأعمدة الفارغة تقبل أي رتبة.'}</p><button class="ghost" data-action="clear-selection">إلغاء الاختيار</button></div>`;
}

function resultView(s){if(!['over','roundEnd'].includes(s.phase))return '';const score400=s?.kind==='individual'&&s.variant==='400'&&Array.isArray(s.scores)&&s.scores.length===4;const dual400=score400&&s.phase==='over'&&[0,1].every(t=>[t,t+2].some(p=>s.scores[p]>=41&&s.scores[(p+2)%4]>0));const teamA=score400?s.scores[0]+s.scores[2]:0,teamB=score400?s.scores[1]+s.scores[3]:0;const draw400=s.variant==='400'&&s.phase==='over'&&!!s.tieBreakAfter&&s.draw===true&&s.winners?.length===4;const extra400=s.variant==='400'&&s.phase==='roundEnd'&&Number.isInteger(s.tieBreakAfter)&&[s.tieBreakAfter,s.tieBreakAfter+1].includes(s.history?.length);const second400=extra400&&s.history.length===s.tieBreakAfter+1;const totalWinner=(dual400||s.variant==='400'&&s.tieBreakAfter&&s.phase==='over')&&teamA!==teamB&&!s.draw;let title=extra400?(second400?'استمرار التعادل — فتّة فاصلة ثانية':'تعادل مجموع الفريقين — فتّة فاصلة أولى'):s.phase==='roundEnd'?'خلصت الجولة':s.draw?'تعادل، انتهت المباراة':s.winners?.includes(0)?'مبروك، الفوز إلك!':'خلصت المباراة، نعوّضها؟';return `<section class="result-panel" role="status"><span class="result-medal">${s.phase==='over'&&!s.draw&&s.winners?.includes(0)?'♜':'◇'}</span><h2>${title}</h2>${draw400?'<p class="game400-decision-note" role="note">انتهت الفتّتان الفاصلتان وبقي مجموع الفريقين متساويًا؛ انتهت المباراة بالتعادل وفق القرار المعتمد.</p>':''}${extra400?`<p class="game400-decision-note" role="note">${second400?'استمر تعادل مجموع الفريقين بعد الفتّة الأولى؛ العبوا الفتّة الفاصلة الثانية، وبعدها يفوز الأعلى مجموعًا.':'الفريقان حققا شرط الفوز وتساوى مجموع نقاطهما؛ العبوا الفتّة الفاصلة الأولى، وإن استمر التعادل تُلعب فتّة ثانية.'}</p>`:''}${totalWinner?`<p class="game400-decision-note" role="note">تأهل الفريقان معًا؛ تم حسم الفوز بمجموع النقاط حسب القرار المعتمد: فريقك <b dir="ltr">${teamA}</b> · الفريق الآخر <b dir="ltr">${teamB}</b>.</p>`:''}${(s.scores||s.kind==='mines'&&(s.variant==='jawaker-competitive'||s.variant==='jawaker-timed-practice'))?`<div class="result-scores">${scores(s)}</div>`:''}${s.history?.length?`<p>آخر جولة: ${s.kind==='tarneeb'?esc(name(s.history.at(-1).bidder))+' طلب '+s.history.at(-1).bid+' لمات، جمع فريقه '+s.history.at(-1).tricks[s.history.at(-1).bidder%2]+' لمات · ':''}${s.variant==='400'?`<bdi class="game400-round-delta" dir="ltr">${(s.history.at(-1).delta||[]).map(n=>(n>0?'+':'')+n).join(' / ')}</bdi>`:(s.history.at(-1).delta||[]).map(n=>(n>0?'+':'')+n).join(' / ')}</p>`:''}<div class="dialog-actions">${s.phase==='roundEnd'?'<button class="primary" data-action="next-round">الجولة التالية ←</button>':`<button class="primary" data-new-game="${active.id}">العب مرة ثانية</button>`}<button class="ghost" data-page="library">مكتبة الألعاب</button></div></section>`;}
function gameView(){if(!active)return home();const s=active.state,g=game();let body=MoreViews.supported.includes(s.kind)?MoreViews.render(s,{esc,name,card,E:ENGINES[s.kind],selection,phaseMessage,tableHandAttrs,seatCounter,cardBackFan,trixSeatHandBadge,lastTrickPanel,approvedTurnRing}):['tarneeb','individual','trix','sevens','oldmaid'].includes(s.kind)?tableCards(s):s.kind==='basra'?basraView(s):s.kind==='spider'?spiderView(s):s.kind==='domino'?dominoView(s):s.kind==='chess'?chessView(s):s.kind==='mines'?minesView(s):s.kind==='snakes'?snakeView(s):solitaireView(s);const roundInfo=s.kind==='trix'?`المملكة ${s.kingdom} · ${Trix.labels[s.contract]||'اختيار الطلبة'}`:s.round?`الجولة ${s.round}${s.variant==='batak'?' / '+(s.roundLimit??5):''}`:'';return `<section class="game-toolbar" aria-label="أدوات المباراة"><button class="ghost" data-page="home" aria-label="الرجوع إلى المجلس">→ المجلس</button><strong class="mobile-room-name" aria-label="${esc(g.name)}">${esc(active.id==='trix-complex-partner'?'كمبلكس شراكة':g.name)}</strong>${APPROVED_SIX_CLOCK_IDS.has(active.id)?`<div class="scoreboard scoreboard-compat" aria-hidden="true"><div class="scoreboard-values">${scores(s)}</div></div>`:`<div class="scoreboard" role="group" aria-labelledby="scoreboard-label"><span class="scoreboard-label" id="scoreboard-label">${s.scores||s.kind==='mines'&&s.variant!=='classic'?'النتيجة':'حالة اللعب'}</span><div class="scoreboard-values">${scores(s)}</div></div>`}<div class="table-tools">${approvedClockApplies(s)&&['chess','solitaire','spider','mines','basra','snakes'].includes(s.kind)?'<output class="owner-solo-turn-seconds" role="timer" aria-label="30 ثانية لكل حركة">⏱ <span data-turn-seconds-seat="0">'+Math.ceil(approvedClockRemaining()/1000)+'</span></output>':''}<button class="icon-button room-theme-button" data-action="room-themes" title="تغيير ثيم الطاولة" aria-label="تغيير ثيم الطاولة، الحالي ثيم ${data.profile.roomTheme}">ثيم ${data.profile.roomTheme}</button><span class="round-label">${roundInfo}${s.kind==='tarneeb'?' · '+(s.trump?'الطرنيب '+C.symbol[s.trump]:'المزايدة'):s.trump?' · '+C.symbol[s.trump]+(s.bid?' · الطلب '+s.bid:''):''}</span>${['tarneeb','individual','trix','sevens','oldmaid'].includes(s.kind)&&s.turn===0&&s.phase==='play'?'<button class="icon-button" data-action="hint" title="تلميح لورقة قانونية" aria-label="تلميح لورقة قانونية">✦</button>':''}<button class="icon-button" data-action="pause" aria-label="${paused?'استئناف':'إيقاف مؤقت'}">${paused?'▶':'Ⅱ'}</button><button class="icon-button" data-action="rules" aria-label="قواعد اللعبة" title="قواعد اللعبة">?</button><button class="icon-button" data-action="restart" aria-label="مباراة جديدة" title="مباراة جديدة">↻</button></div></section><div class="session-status" role="status" aria-live="polite"><span class="session-status-dot"></span><strong>${paused?"المباراة متوقفة مؤقتًا":s.phase==="over"?"انتهت المباراة":s.phase==="roundEnd"?"انتهت الجولة":s.turn===0?"دورك الآن":"دور "+esc(name(s.turn))}</strong>${s.kind==='tarneeb'?'':'<small>اللعب محليًا ضد الكمبيوتر · بدون تسجيل دخول</small>'}</div><section class="play-surface ${s.kind}${!['tarneeb','individual','trix','sevens','oldmaid'].includes(s.kind)?' owner-extra-scoreboard':''}">${resultView(s)}${!['tarneeb','individual','trix','sevens','oldmaid'].includes(s.kind)?approvedSixScorePanel(s):''}<div ${paused?'inert':''} class="${['over','roundEnd'].includes(s.phase)?'finished-surface':''} ${paused?'paused-surface':''}">${body}</div>${paused?'<button class="pause-overlay" data-action="pause">▶<span>اضغط لتكمل الجلسة</span></button>':''}</section><div class="game-footnote"><span><i class="live-dot"></i> ${storageOK?'يتم الحفظ تلقائيًا':'الحفظ غير متاح'}</span>${active.id==='tarneeb'?'':'<span>'+esc(g.subtitle)+'</span>'}${active.id==='tarneeb'?`<div class="concan-modes" role="group" aria-label="هدف نقاط الطرنيب"><button class="ghost" data-tarneeb-dealer="random" title="اختيار أول موزّع عشوائي كما في قواعد جواكر">🎲 قرعة الموزّع</button><span>نقاط الفوز:</span>${[31,41,61].map(n=>`<button class="ghost" data-tarneeb-target="${n}" aria-pressed="${s.target===n}" ${s.target===n?'disabled':''}>${n}</button>`).join('')}</div>`:''}${['hand','hand-saudi'].includes(active.id)?`<div class="concan-modes" role="group" aria-label="عدد لاعبي الهاند الفردي"><span>اللاعبون:</span>${[2,3,4,5].map(n=>`<button class="ghost" data-hand-players="${n}" aria-pressed="${s.hands.length===n}" ${s.hands.length===n?'disabled':''}>${n}</button>`).join('')}</div>`:''}${['oono','oono-plus'].includes(active.id)?`<div class="concan-modes" role="group" aria-label="عدد لاعبي ${esc(g.name)}"><span>اللاعبون:</span>${[2,3,4].map(n=>`<button class="ghost" data-oono-players="${n}" aria-pressed="${s.hands.length===n}" ${s.hands.length===n?'disabled':''}>${n}</button>`).join('')}</div>`:''}${active.id==='batak'?`<div class="concan-modes" role="group" aria-label="عدد جولات باتاك"><span>الجولات:</span>${[1,3,5,10].map(n=>`<button class="ghost" data-batak-rounds="${n}" aria-pressed="${(s.roundLimit??5)===n}" ${(s.roundLimit??5)===n?'disabled':''}>${n}</button>`).join('')}</div>`:''}${active.id==='egyptian'?`<div class="concan-modes" role="group" aria-label="هدف نقاط الطرنيب المصراوي"><span>نقاط الفوز في الطرنيب المصراوي:</span>${[31,41].map(n=>`<button class="ghost" data-egyptian-target="${n}" aria-pressed="${s.target===n}" ${s.target===n?'disabled':''}>${n}</button>`).join('')}</div>`:''}${active.id==='banakil'?`<div class="concan-modes" role="group" aria-label="اختيار نمط بناكل"><span>نمط بناكل:</span>${[2,4].map(n=>`<button class="ghost" data-banakil-players="${n}" aria-pressed="${s.hands.length===n}" ${s.hands.length===n?'disabled':''}>${n===2?'فردي 1 ضد 1 · 150 نقطة':'شراكة 4 لاعبين · 222 نقطة'}</button>`).join('')}</div>`:''}${active.id==='concan'?`<div class="concan-modes" role="group" aria-label="حد افتتاح كونكان"><span>حد افتتاح كونكان:</span>${[51,71].map(n=>`<button class="ghost" data-concan-mode="${n}" aria-pressed="${s.threshold===n}" ${s.threshold===n?'disabled':''}>${n} نقطة</button>`).join('')}</div><div class="concan-modes" role="group" aria-label="عدد لاعبي كونكان"><span>اللاعبون:</span>${[2,3,4,5].map(n=>`<button class="ghost" data-concan-players="${n}" aria-pressed="${s.hands.length===n}" ${s.partner||s.hands.length===n?'disabled':''}>${n}</button>`) .join('')}</div><div class="concan-modes" role="group" aria-label="نمط كونكان"><span>النمط:</span><button class="ghost" data-concan-partner="solo" aria-pressed="${!s.partner}" ${!s.partner?'disabled':''}>فردي</button><button class="ghost" data-concan-partner="team" aria-pressed="${s.partner}" ${s.partner?'disabled':''}>شراكة</button></div>`:''}<button class="text-button" data-action="rules">كيف نلعب؟</button></div>`;}
let handScroll=0,handScrollSession=null;
function render(){
 const session=active?.key??null;
 if(handScrollSession!==session){
  handScrollSession=session;
  handScroll=0;
 }else{
  const oldHand=$('[data-table-hand]');
  if(Number.isFinite(oldHand?.scrollLeft))handScroll=oldHand.scrollLeft;
 }
 clearTimeout(timer);clearTimeout(turnTimer);clearTimeout(turnTicker);stopTurnVisualFrame();
 syncApprovedTurnClock(page!=='game'||paused||!!$('#dialog')?.open||!!document.hidden);
 try{
  shell(page==='home'?home():page==='library'?library():page==='records'?records():page==='settings'?settings():page==='roadmap'?roadmap():gameView());
  const hand=$('[data-table-hand]');
  if(hand)hand.scrollLeft=handScroll;
  schedule();
 }catch(e){
  console.error(e);
  shell('<div class="empty-state"><h2>تعذر استعادة هذه الطاولة</h2><p>يمكنك بدء مباراة جديدة، وسيبقى سجل نتائجك محفوظًا.</p><button class="primary" data-action="clear-active">ارجع للألعاب</button></div>');
 }
}
document.addEventListener('click',event=>{
 const el=event.target.closest('button,a');
 if(!el||el.disabled)return;
 const d=el.dataset;
 if(d.favorite){
  const id=d.favorite;
  data.favorites=data.favorites.includes(id)?data.favorites.filter(v=>v!==id):[...data.favorites,id];
  save();render();
  ($(`[data-favorite="${id}"]`)||$('[data-filter="favorites"]'))?.focus({preventScroll:true});
  return;
 }
 if(d.category){filter=d.category;query='';openWebPage('library');return;}
 if(d.page){event.preventDefault();openWebPage(d.page);return;}
 if(d.recordFilter){
  recordFilter=d.recordFilter;
  render();
  $(`[data-record-filter="${recordFilter}"]`)?.focus({preventScroll:true});
  return;
 }
 if(d.filter){
  filter=d.filter;
  render();
  $(`[data-filter="${d.filter}"]`)?.focus({preventScroll:true});
  return;
 }
 if(d.action==='library-clear'){
  query='';
  const input=$('#search');
  input.value='';
  updateLibraryResults();
  input.focus();
  return;
 }
 if(d.action==='library-reset'){
  filter='all';query='';render();
  $('#search').focus();
  return;
 }
 if(d.roomTheme){
  if(!['1','2','3','4'].includes(d.roomTheme))return;
  data.profile.roomTheme=d.roomTheme;
  if($('#dialog').open)$('#dialog').close();
  save();render();
  toast('تم اختيار ثيم '+d.roomTheme);
  return;
 }
 if(d.launch){start(d.launch);return;}if(d.banakilPlayers){const n=Number(d.banakilPlayers);if(active?.id!=='banakil'||![2,4].includes(n)||active.state.hands.length===n)return;dialog('تغيير نمط بناكل؟',`<p>ستبدأ مباراة بناكل جديدة ${n===2?'فردية حتى 150 نقطة':'بشراكة أربعة لاعبين حتى 222 نقطة'}، وسيستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-banakil-players="${n}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newBanakilPlayers){const n=Number(d.newBanakilPlayers);if(active?.id==='banakil'&&[2,4].includes(n))createGame('banakil',{players:n});return;}if(d.handPlayers){const n=Number(d.handPlayers);if(!['hand','hand-saudi'].includes(active?.id)||![2,3,4,5].includes(n)||active.state.hands.length===n)return;dialog('تغيير عدد لاعبي الهاند؟',`<p>ستبدأ مباراة ${esc(game().name)} فردية جديدة بعدد ${n} لاعبين، وسيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-hand-players="${n}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newHandPlayers){const n=Number(d.newHandPlayers);if(['hand','hand-saudi'].includes(active?.id)&&[2,3,4,5].includes(n))createGame(active.id,{players:n});return;}if(d.batakRounds){const n=Number(d.batakRounds);if(active?.id!=='batak'||![1,3,5,10].includes(n)||(active.state.roundLimit??5)===n)return;dialog('تغيير عدد جولات باتاك؟',`<p>ستبدأ مباراة باتاك محلية جديدة من ${n} جولات، وسيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-batak-rounds="${n}">تأكيد مباراة ${n} جولات</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newBatakRounds){const n=Number(d.newBatakRounds);if(active?.id==='batak'&&[1,3,5,10].includes(n))createGame('batak',{roundLimit:n});return;}if(d.oonoPlayers){const n=Number(d.oonoPlayers);if(!['oono','oono-plus'].includes(active?.id)||![2,3,4].includes(n)||active.state.hands.length===n)return;dialog('تغيير عدد لاعبي '+game().name+'؟',`<p>ستبدأ مباراة ${esc(game().name)} محلية جديدة بين ${n} لاعبين (أنت و${n-1} كمبيوتر)، وسيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-oono-players="${n}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newOonoPlayers){const n=Number(d.newOonoPlayers);if(['oono','oono-plus'].includes(active?.id)&&[2,3,4].includes(n))createGame(active.id,{players:n});return;}if(d.egyptianTarget){const n=Number(d.egyptianTarget);if(active?.id!=='egyptian'||![31,41].includes(n)||active.state.target===n)return;dialog('تغيير نقاط الفوز في طرنيب مصراوي؟',`<p>ستبدأ مباراة جديدة بهدف ${n} نقطة، وستُستبدل المباراة المحفوظة.</p><div class="dialog-actions"><button class="primary" data-new-egyptian-target="${n}">تأكيد مباراة ${n} نقطة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newEgyptianTarget){const n=Number(d.newEgyptianTarget);if(active?.id==='egyptian'&&[31,41].includes(n))createGame('egyptian',{target:n,randomDealer:active.state.randomDealer===true});return;}if(d.tarneebDealer){if(active?.id!=='tarneeb')return;dialog('قرعة الموزّع الأول؟','<p>سيتم اختيار الموزّع الأول عشوائيًا، وستبدأ مباراة طرنيب جديدة بدل المحفوظة.</p><div class="dialog-actions"><button class="primary" data-new-tarneeb-dealer="random">تأكيد القرعة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');return;}if(d.newTarneebDealer){if(active?.id==='tarneeb'&&d.newTarneebDealer==='random')createGame('tarneeb',{target:active.state.target,randomDealer:true});return;}if(d.tarneebTarget){const n=Number(d.tarneebTarget);if(active?.id!=='tarneeb'||![31,41,61].includes(n)||active.state.target===n)return;dialog('تغيير نقاط الفوز في الطرنيب؟',`<p>ستبدأ مباراة جديدة بهدف ${n} نقطة، وسيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-tarneeb-target="${n}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newTarneebTarget){const n=Number(d.newTarneebTarget);if(active?.id==='tarneeb'&&[31,41,61].includes(n))createGame('tarneeb',{target:n,randomDealer:active.state.randomDealer===true});return;}if(d.concanMode){if(active?.id!=='concan'||![51,71].includes(Number(d.concanMode)))return;if(active.state.threshold===Number(d.concanMode))return;dialog('تغيير قواعد كونكان؟',`<p>ستبدأ مباراة كونكان جديدة بحد افتتاح ${Number(d.concanMode)} نقطة. سيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-concan-mode="${Number(d.concanMode)}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newConcanMode){if(active?.id==='concan'&&[51,71].includes(Number(d.newConcanMode)))createGame('concan',{openingThreshold:Number(d.newConcanMode),players:active.state.hands.length,partner:active.state.partner});return;}if(d.concanPlayers){const n=Number(d.concanPlayers);if(active?.id!=='concan'||active.state.partner||![2,3,4,5].includes(n)||active.state.hands.length===n)return;dialog('تغيير عدد اللاعبين؟',`<p>ستبدأ مباراة كونكان جديدة فيها ${n} لاعبين، وسيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-concan-players="${n}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newConcanPlayers){const n=Number(d.newConcanPlayers);if(active?.id==='concan'&&!active.state.partner&&[2,3,4,5].includes(n))createGame('concan',{openingThreshold:active.state.threshold,players:n});return;}if(d.concanPartner){const partner=d.concanPartner==='team';if(active?.id!=='concan'||!['team','solo'].includes(d.concanPartner)||active.state.partner===partner)return;dialog('تغيير نمط كونكان؟',`<p>ستبدأ مباراة كونكان جديدة ${partner?'بالشراكة مع اللاعب المقابل (أربعة لاعبين)':'بنمط فردي'}. سيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-concan-partner="${partner?'team':'solo'}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newConcanPartner){const partner=d.newConcanPartner==='team';if(active?.id==='concan'&&['team','solo'].includes(d.newConcanPartner))createGame('concan',{openingThreshold:active.state.threshold,players:partner?4:active.state.hands.length,partner});return;}if(d.newSpiderMode){if(active?.id==='spider'&&['normal','timed'].includes(d.newSpiderMode))createGame('spider',{variant:d.newSpiderMode==='timed'?'jawaker-timed-practice':'spider'});return;}if(d.newSolMode){if(active?.id==='solitaire'&&['solo','timed','duel'].includes(d.newSolMode))createGame('solitaire',{variant:d.newSolMode==='duel'?'jawaker-duel-local':d.newSolMode==='timed'?'jawaker-timed-practice':'solitaire'});return;}if(d.newMinesMode){if(active?.id==='mines'&&['practice','timed'].includes(d.newMinesMode))createGame('mines',{variant:d.newMinesMode==='timed'?'jawaker-timed-practice':'jawaker-competitive'});return;}if(d.ludoPlayers){const n=Number(d.ludoPlayers);if(active?.id!=='ludo'||![2,3,4].includes(n)||n===(active.state.players||4))return;dialog('تغيير عدد لاعبي لودو؟',`<p>ستبدأ مباراة لودو جديدة بعدد ${n} لاعبين مع الحفاظ على نمط اللعب الحالي. سيتم استبدال حفظ المباراة السابقة.</p><div class="dialog-actions"><button class="primary" data-new-ludo-players="${n}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newLudoPlayers){const n=Number(d.newLudoPlayers);if(active?.id==='ludo'&&[2,3,4].includes(n))createGame('ludo',{quick:active.state.quick===true,players:n});return;}if(d.ludoMode){if(active?.id!=='ludo'||!['quick','normal'].includes(d.ludoMode)||!!active.state.quick===(d.ludoMode==='quick'))return;dialog('تغيير نمط لودو؟',`<p>ستبدأ مباراة لودو ${d.ludoMode==='quick'?'سريعة':'عادية'} جديدة ويُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-ludo-mode="${d.ludoMode}">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);return;}if(d.newLudoMode){if(active?.id==='ludo'&&['quick','normal'].includes(d.newLudoMode))createGame('ludo',{quick:d.newLudoMode==='quick',players:active.state.players||4});return;}if(d.newGame){createGame(d.newGame,d.newGame==='batak'&&active?.id==='batak'?{roundLimit:active.state.roundLimit??5}:['oono','oono-plus'].includes(d.newGame)&&active?.id===d.newGame?{players:active.state.hands.length}:['hand','hand-saudi','banakil'].includes(d.newGame)&&active?.id===d.newGame?{players:active.state.hands.length}:d.newGame==='tarneeb'&&active?.id==='tarneeb'?{target:active.state.target,randomDealer:active.state.randomDealer===true}:d.newGame==='egyptian'&&active?.id==='egyptian'?{target:active.state.target,randomDealer:active.state.randomDealer===true}:d.newGame==='concan'&&active?.id==='concan'?{openingThreshold:active.state.threshold,players:active.state.hands.length,partner:active.state.partner}:d.newGame==='solitaire'&&active?.id==='solitaire'?{variant:active.state.variant}:d.newGame==='spider'&&active?.id==='spider'?{variant:active.state.variant}:d.newGame==='mines'&&active?.id==='mines'?{variant:active.state.variant}:d.newGame==='snakes'&&active?.id==='snakes'?{variant:active.state.variant,players:active.state.positions.length,randomStarter:active.state.variant==='jawaker-practice'}:d.newGame==='ludo'&&active?.id==='ludo'?{quick:active.state.quick===true,players:active.state.players||4}:{});return;}const s=active?.state;if(s&&MoreViews.supported.includes(s.kind)&&MoreViews.click(d,s,{E:ENGINES[s.kind],selection,dispatch,toast,select:value=>{selection=value;render();}}))return;
if(d.sevensBid){dispatch(()=>Sevens.bid(s,0,d.sevensBid));return;}
if(d.oldCard){let ids=selection?.old||[];selection={old:ids.includes(d.oldCard)?ids.filter(id=>id!==d.oldCard):[...ids,d.oldCard]};render();return;}
if(d.individualBid){dispatch(()=>Individual.bid(s,0,+d.individualBid));return;}
if(d.basraCard){selection=selection===d.basraCard?null:d.basraCard;render();return;}
if(d.spiderColumn!==undefined&&s?.kind==='spider'&&s.phase==='play'){const to=+d.spiderColumn,index=d.spiderIndex!==undefined?+d.spiderIndex:undefined;if(selection?.spider&&Spider.canMove(s,selection.from,selection.index,to)){dispatch(()=>Spider.move(s,selection.from,selection.index,to));return;}selection=Spider.movable(s.tableau[to],index)?{spider:true,from:to,index}:null;render();return;}
if(d.trixDoubleCard){
 if(s?.kind!=='trix'||s.phase!=='double'||s.turn!==0||!Trix.eligible(s,0).some(c=>c.id===d.trixDoubleCard))return;
 const ids=selection?.trixDoubleIds||[];
 selection={trixDoubleIds:ids.includes(d.trixDoubleCard)?ids.filter(id=>id!==d.trixDoubleCard):[...ids,d.trixDoubleCard]};
 render();return;
}
if(d.card){dispatch(()=>ENGINES[s.kind].play(s,0,d.card));return;}if(d.bid){dispatch(()=>Tarneeb.bid(s,0,+d.bid));return;}if(d.trump){dispatch(()=>ENGINES[s.kind].trump(s,0,d.trump));return;}if(d.contract){dispatch(()=>Trix.choose(s,0,d.contract));return;}if(d.oldDraw!==undefined){dispatch(()=>Oldmaid.draw(s,0,+d.oldDraw));return;}
if(d.tile){const options=Domino.legal(s,0).filter(x=>x.id===d.tile);if(options.length===2)dialog('وين بدك تركّب الحجر؟',`<div class="dialog-actions"><button class="primary" data-tile-side="left" data-tile-id="${d.tile}">الطرف الأيسر · ${s.chain[0].a}</button><button class="primary" data-tile-side="right" data-tile-id="${d.tile}">الطرف الأيمن · ${s.chain.at(-1).b}</button></div>`);else if(options.length)dispatch(()=>Domino.play(s,0,d.tile,options[0].side));return;}
if(d.tileSide){$('#dialog').close();dispatch(()=>Domino.play(s,0,d.tileId,d.tileSide));return;}
if(d.square&&s?.kind==='chess'&&s.turn===0&&s.phase==='play'){getChess();if(selection){const moves=chess.moves({square:selection,verbose:true}).filter(m=>m.to===d.square);if(moves.length){if(moves.some(m=>m.promotion)){dialog('ترقية البيدق',`<div class="dialog-actions">${[['q','وزير'],['r','قلعة'],['b','فيل'],['n','حصان']].map(([p,t])=>`<button class="primary" data-promotion="${p}" data-from="${selection}" data-to="${d.square}">${t}</button>`).join('')}</div>`);}else dispatch(()=>{chess.move({from:selection,to:d.square});chessFinish();});return;}}selection=chess.get(d.square)?.color==='w'?d.square:null;render();return;}
if(d.promotion){$('#dialog').close();dispatch(()=>{getChess();chess.move({from:d.from,to:d.to,promotion:d.promotion});chessFinish();});return;}
if(d.snakePower){dispatch(()=>Snakes.activate(s,0,d.snakePower,d.snakeSteps?+d.snakeSteps:1));return;}
if(d.mine!==undefined){dispatch(()=>s.variant==='jawaker-duel-local'?(flagMode?MinesDuel.flag(s,0,+d.mine):MinesDuel.open(s,0,+d.mine)):(flagMode?Mines.flag(s,+d.mine):Mines.open(s,+d.mine)));return;}
if(d.solType){if(s?.kind!=='solitaire'||s.phase!=='play')return;const loc={type:d.solType,index:+d.solIndex,cardIndex:d.solCard!==undefined?+d.solCard:undefined},isRace=s.variant==='jawaker-duel-local',board=isRace?s.boards[0].board:s;if(isRace&&s.boards[0].done)return;if(selection&&Solitaire.canMove(board,selection,loc)){dispatch(()=>isRace?SolitaireRace.move(s,0,selection,loc):Solitaire.move(s,selection,loc));return;}const pile=loc.type==='waste'?board.waste:loc.type==='foundation'?board.foundations[loc.index]:board.tableau[loc.index];if(pile.length){selection=loc;render();}else toast('اختار ورقة قابلة للنقل أولًا');return;}
switch(d.action){case 'room-themes':if(active?.id==='tarneeb'&&page==='game'){const options=['1','2','3','4'];const next=options[(options.indexOf(String(data.profile.roomTheme))+1)%options.length];data.profile.roomTheme=next;document.body.dataset.roomTheme=next;el.textContent='ثيم '+next;el.setAttribute('aria-label','تغيير ثيم الطاولة، الحالي ثيم '+next);save();break;}dialog('اختر ثيم الطاولة',roomThemePicker());break;case 'backup-export':try{exportBackup();toast('بدأ تنزيل النسخة الاحتياطية على جهازك');}catch{toast('تعذر تنزيل النسخة الاحتياطية');}break;case 'backup-confirm-import':if(pendingBackup){clearTimeout(timer);data=pendingBackup;active=data.active;pendingBackup=null;hint=null;flagMode=false;paused=false;$('#dialog').close();save();openWebPage('home');toast('تمت استعادة البيانات من الملف');}break;case 'sevens-announce':dispatch(()=>Sevens.announce(s,0));break;case 'old-discard':dispatch(()=>Oldmaid.discard(s,0,selection?.old||[]));break;case 'old-skip':dispatch(()=>Oldmaid.discard(s,0,[]));break;case 'basra-play':if(selection)dispatch(()=>Basra.play(s,0,selection));break;case 'spider-draw':dispatch(()=>Spider.draw(s));break;case 'spider-undo':dispatch(()=>Spider.undo(s));break;case 'spider-mode':if(s?.kind==='spider'){const goingTimed=s.variant!=='jawaker-timed-practice';dialog('تغيير نمط العنكبوت؟',`<p>ستبدأ لعبة عنكبوت جديدة ${goingTimed?'بتدريب مؤقت مدته عشر دقائق':'بدون توقيت'}. سيُستبدل حفظ اللعبة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-spider-mode="${goingTimed?'timed':'normal'}">تأكيد وبدء لعبة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);}break;case 'spider-finish':if(s?.kind==='spider'&&s.variant==='jawaker-timed-practice'&&s.phase==='play')dialog('إنهاء تدريب العنكبوت؟',`<p>الوقت المتبقي: ${s.timeRemaining} ثانية. السلاسل المكتملة: ${s.completed.length}. إنهاء التدريب لا يعني فوزًا على لاعب آخر.</p><div class="dialog-actions"><button class="primary" data-action="spider-confirm-finish">تأكيد إنهاء التدريب</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);break;case 'spider-confirm-finish':if(s?.kind==='spider'&&s.variant==='jawaker-timed-practice'){$('#dialog').close();dispatch(()=>Spider.stop(s));}break;case 'close-dialog':$('#dialog').close();render();break;case 'resume':$('#dialog').close();resumeGame();break;case 'help':dialog('أهلًا في فتة لعبت','<p>اختار لعبة متاحة، واقرأ قواعدها من زر ؟ داخل الطاولة. جميع الخصوم كمبيوتر. النتائج والمباراة الجارية محفوظة على هذا الجهاز.</p><button class="primary" data-action="close-dialog">يلا نلعب</button>');break;case 'rules':dialog(game().name,`<p class="rules-text">${esc(game().rules)}</p>${['hand','hand-saudi'].includes(active?.id)?`<p class="rules-text"><strong>عدد اللاعبين في هذه المباراة:</strong> ${s.hands.length} لاعبين، دون شراكة.</p>`:''}${active?.id==='tarneeb'?`<p class="rules-text"><strong>هدف الفوز في هذه المباراة:</strong> ${s.target} نقطة. تغييره يبدأ مباراة جديدة.</p>`:''}${active?.id==='concan'?`<p class="rules-text"><strong>إعداد هذه المباراة:</strong> حد الافتتاح الأول ${s.threshold} نقطة. عدد اللاعبين ${s.hands.length}، النمط ${s.partner?'شراكة':'فردي'}. هذا الإعداد يبقى ثابتًا عبر الجولات الخمس، وتغييره يبدأ مباراة جديدة.</p>`:''}<button class="primary" data-action="close-dialog">فهمت، كمّل</button>`);break;case 'pause':if(s?.kind==='chess'){toast('الشطرنج مؤقت رسميًا ولا يمكن إيقاف الوقت مؤقتًا');break;}paused=!paused;render();break;case 'sort-hand':data.profile.handOrder=data.profile.handOrder==='rank'?'suit':'rank';save();render();break;case 'hint':{if(!s||s.turn!==0||paused){toast('التلميح متاح في دورك فقط');break;}const cards=ENGINES[s.kind]?.legal?.(s,0)||[];const hand=s.hands?.[0]||[];const first=hand.find(c=>cards.includes(c.id));if(!first){toast('لا توجد ورقة قانونية متاحة للتلميح');break;}hint=first.id;render();toast('الورقة المقترحة مضيئة — القرار إلك');break;}case 'restart':dialog('مباراة جديدة؟',`<p>سيتم استبدال حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-game="${active.id}">ابدأ مباراة جديدة</button><button class="ghost" data-action="close-dialog">كمّل الحالية</button></div>`);break;case 'bid-pass':dispatch(()=>Tarneeb.bid(s,0,null));break;case 'double':if(s?.kind==='trix'&&s.phase==='double'&&s.turn===0){const ids=(selection?.trixDoubleIds||[]).filter(id=>Trix.eligible(s,0).some(c=>c.id===id));selection=null;dispatch(()=>Trix.double(s,0,ids));}break;case 'pass':dispatch(()=>ENGINES[s.kind].pass(s,0));break;case 'next-round':dispatch(()=>ENGINES[s.kind].next(s));break;case 'domino-draw':dispatch(()=>Domino.draw(s,0));break;case 'snakes-mode':if(s?.kind==='snakes'){if(s.phase==='play'&&s.moves?.length){dialog('تغيير نمط الحية والسلم؟','<p>ستفقد تقدم المباراة الحالية عند تغيير النمط. هل تريد بدء مباراة جديدة؟</p><div class="dialog-actions"><button class="primary" data-action="snakes-confirm-mode">تأكيد التغيير</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');}else createGame('snakes',{variant:s.variant==='jawaker-practice'?'classic':'jawaker-practice'});}break;case 'snakes-confirm-mode':if(s?.kind==='snakes')createGame('snakes',{variant:s.variant==='jawaker-practice'?'classic':'jawaker-practice'});break;case 'snakes-players':if(s?.kind==='snakes'&&s.variant==='jawaker-practice'){if(s.phase==='play'&&s.moves?.length){dialog('تغيير عدد اللاعبين؟',`<p>ستفقد تقدم المباراة الحالية وسيبدأ تدريب جديد بين ${s.positions.length===4?'لاعبين':'أربعة لاعبين'}. هل تريد المتابعة؟</p><div class="dialog-actions"><button class="primary" data-action="snakes-confirm-players">تأكيد التغيير</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);}else createGame('snakes',{variant:'jawaker-practice',players:s.positions.length===4?2:4});}break;case 'snakes-confirm-players':if(s?.kind==='snakes'&&s.variant==='jawaker-practice')createGame('snakes',{variant:'jawaker-practice',players:s.positions.length===4?2:4});break;case 'snakes-start-draw':if(s?.kind==='snakes'&&s.variant==='jawaker-practice')dialog('إعادة قرعة البداية بالنرد؟','<p>تم إجراء قرعة البداية تلقائيًا. عند التأكيد ستبدأ مباراة تدريبية جديدة بقرعة أخرى، وسيُستبدل حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-action="snakes-confirm-start-draw">تأكيد القرعة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'snakes-confirm-start-draw':if(s?.kind==='snakes'&&s.variant==='jawaker-practice'){createGame('snakes',{variant:'jawaker-practice',players:s.positions.length,randomStarter:true});}break;case 'roll':dispatch(()=>Snakes.roll(s,0));break;case 'mines-duel':if(s?.kind==='mines')dialog('بدء منافسة محلية؟','<p>ستبدأ شبكة متطابقة لك وللكمبيوتر، مدة ٥ دقائق، مع احتساب النقاط لكل لاعب. هذه منافسة تدريبية محلية وليست شبكة جواكر.</p><div class="dialog-actions"><button class="primary" data-action="mines-confirm-duel">ابدأ المنافسة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'mines-confirm-duel':if(s?.kind==='mines')createGame('mines',{variant:'jawaker-duel-local'});break;case 'mines-duel-exit':if(s?.variant==='jawaker-duel-local')dialog('العودة للتدريب الفردي؟','<p>ستفقد المباراة الحالية ويبدأ تدريب جديد بخمس دقائق.</p><div class="dialog-actions"><button class="primary" data-new-mines-mode="timed">تأكيد</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'mines-mode':if(s?.kind==='mines'&&s.variant!=='jawaker-duel-local'){if(s.started||s.phase==='over'||s.cells.some(c=>c.flag)){dialog('تغيير نمط كاسحة الألغام؟','<p>سيُستبدل تقدم المباراة الحالية وتبدأ شبكة جديدة. هل تريد المتابعة؟</p><div class="dialog-actions"><button class="primary" data-action="mines-confirm-mode">تأكيد وبدء مباراة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');}else createGame('mines',{variant:s.variant==='classic'?'jawaker-competitive':'classic'});}break;case 'mines-confirm-mode':if(s?.kind==='mines'&&s.variant!=='jawaker-duel-local')createGame('mines',{variant:s.variant==='classic'?'jawaker-competitive':'classic'});break;case 'mines-timed':if(s?.kind==='mines'&&s.variant!=='classic'){const goingTimed=s.variant!=='jawaker-timed-practice';dialog('تغيير نمط كاسحة الألغام؟',`<p>ستبدأ شبكة جديدة ${goingTimed?'بتدريب مؤقت مدته خمس دقائق':'بدون توقيت'}. سيتم استبدال حفظ اللعبة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-mines-mode="${goingTimed?'timed':'practice'}">تأكيد وبدء لعبة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);}break;case 'mines-finish':if(s?.kind==='mines'&&s.variant==='jawaker-timed-practice'&&s.phase==='play')dialog('إنهاء تدريب كاسحة الألغام؟',`<p>الوقت المتبقي: ${s.timeRemaining} ثانية. النقاط الحالية: ${s.score}. إنهاء التدريب لا يعني فوزًا على لاعب آخر.</p><div class="dialog-actions"><button class="primary" data-action="mines-confirm-finish">تأكيد إنهاء التدريب</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);break;case 'mines-confirm-finish':if(s?.kind==='mines'&&s.variant==='jawaker-timed-practice'){$('#dialog').close();dispatch(()=>Mines.finish(s));}break;case 'flag-mode':flagMode=!flagMode;render();break;case 'sol-race-start':if(s?.kind==='solitaire'&&s.variant!=='jawaker-duel-local')dialog('بدء منافسة سوليتير محلية؟','<p>مباراة 4 دقائق بينك وبين الكمبيوتر، لكل طرف 52 ورقة مستقلة. النقاط تجريبية وليست معادلة جواكر الأصلية. ستُستبدل المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-sol-mode="duel">ابدأ المنافسة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'sol-race-finish':if(s?.variant==='jawaker-duel-local'&&s.phase==='play'&&!s.boards[0].done)dialog('تسليم نتيجة المنافسة؟','<p>سيتوقف احتساب أوراقك، ويستمر الكمبيوتر حتى نهاية الوقت أو تقديم نتيجته.</p><div class="dialog-actions"><button class="primary" data-action="sol-race-confirm-finish">سلّم النتيجة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'sol-race-confirm-finish':if(s?.variant==='jawaker-duel-local'){$('#dialog').close();dispatch(()=>SolitaireRace.finish(s,0));}break;case 'sol-race-exit':if(s?.variant==='jawaker-duel-local')dialog('العودة للتدريب الفردي؟','<p>ستبدأ لعبة فردية جديدة وتُستبدل نتيجة المنافسة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-sol-mode="timed">تأكيد</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'sol-mode':if(s?.kind==='solitaire'){const goingTimed=s.variant!=='jawaker-timed-practice';dialog('تغيير نمط سوليتير؟',`<p>ستبدأ لعبة جديدة ${goingTimed?'بتدريب مؤقت مدته أربع دقائق':'بدون توقيت'}. سيتم استبدال حفظ المباراة الحالية.</p><div class="dialog-actions"><button class="primary" data-new-sol-mode="${goingTimed?'timed':'solo'}">تأكيد وبدء لعبة جديدة</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);}break;case 'sol-finish':if(s?.kind==='solitaire'&&s.variant==='jawaker-timed-practice'&&s.phase==='play')dialog('إنهاء تدريب سوليتير؟',`<p>الوقت المتبقي: ${s.timeRemaining} ثانية. الأوراق التي وصلت للأساسات: ${s.foundations.reduce((n,p)=>n+p.length,0)}. إنهاء التدريب لا يعني فوزًا على لاعب آخر.</p><div class="dialog-actions"><button class="primary" data-action="sol-confirm-finish">تأكيد إنهاء التدريب</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>`);break;case 'sol-confirm-finish':if(s?.kind==='solitaire'&&s.variant==='jawaker-timed-practice'){$('#dialog').close();dispatch(()=>Solitaire.finish(s));}break;case 'sol-draw':dispatch(()=>s.variant==='jawaker-duel-local'?SolitaireRace.draw(s,0):Solitaire.draw(s));break;case 'sol-undo':dispatch(()=>s.variant==='jawaker-duel-local'?SolitaireRace.undo(s,0):Solitaire.undo(s));break;case 'clear-selection':selection=null;render();break;case 'chess-offer-draw':if(s?.kind==='chess')dispatch(()=>chessOfferDraw(s));break;case 'chess-resign':if(s?.kind==='chess'&&s.phase==='play')dialog('استسلام من الشطرنج؟','<p>الاستسلام ينهي المباراة بفوز الكمبيوتر.</p><div class="dialog-actions"><button class="primary" data-action="chess-confirm-resign">تأكيد الاستسلام</button><button class="ghost" data-action="close-dialog">إلغاء</button></div>');break;case 'chess-confirm-resign':if(s?.kind==='chess'){$('#dialog').close();dispatch(()=>chessResign(s));}break;case 'clear-active':active=null;save();page='library';render();break;}
});

/* A backgrounded tab must not silently consume a saved turn.  Restore the
   exact remaining time and restart its CSS ring when the page is visible. */
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearTimeout(timer);clearTimeout(turnTimer);clearTimeout(turnTicker);stopTurnVisualFrame();syncApprovedTurnClock(true);}
 else if(page==='game'&&active&&approvedClockApplies())render();
});
globalThis.addEventListener?.('pagehide',()=>syncApprovedTurnClock(true));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('#dialog').open){$('#dialog').close();return;}if(event.key==='Escape'&&page==='game'&&!$('#dialog').open){paused=false;openWebPage('library');return;}if((event.key===' '||event.key==='Spacebar')&&page==='game'&&!$('#dialog').open&&event.target===document.body){event.preventDefault();if(active?.state.kind==='chess'){toast('الشطرنج مؤقت ولا يمكن إيقاف الوقت مؤقتًا');return;}paused=!paused;render();}});
document.addEventListener('dblclick',event=>{const cell=event.target.closest('[data-mine]');if(!cell||paused||document.querySelector('#dialog')?.open||page!=='game'||active?.state.kind!=='mines')return;const s=active.state;const i=+cell.dataset.mine;const cells=s.variant==='jawaker-duel-local'?s.boards?.[0]?.cells:s.cells;if(cells?.[i]?.open)dispatch(()=>s.variant==='jawaker-duel-local'?MinesDuel.chord(s,0,i):Mines.chord(s,i));});
document.addEventListener('contextmenu',event=>{const el=event.target.closest('[data-mine]');if(el&&!paused&&page==='game'&&active?.state.kind==='mines'){event.preventDefault();if(document.querySelector('#dialog')?.open)return;dispatch(()=>active.state.variant==='jawaker-duel-local'?MinesDuel.flag(active.state,0,+el.dataset.mine):Mines.flag(active.state,+el.dataset.mine));}});
document.addEventListener('input',event=>{
 if(event.target.id==='search'){query=event.target.value;updateLibraryResults();}
});
document.addEventListener('change',event=>{if(event.target.id==='backup-input'){const file=event.target.files?.[0];if(file)void readBackup(file);event.target.value='';}});
document.addEventListener('submit',event=>{if(event.target.id==='settings-form'){event.preventDefault();const f=new FormData(event.target);data.profile={name:String(f.get('name')).trim().slice(0,24)||'لاعب',speed:+f.get('speed'),theme:f.get('theme'),roomTheme:['1','2','3','4'].includes(f.get('roomTheme'))?f.get('roomTheme'):'1',cardStyle:'clean',largeCards:f.get('largeCards')==='on',handOrder:(f.get('handOrder')||data.profile.handOrder)==='rank'?'rank':'suit',sound:f.get('sound')==='on'};save();render();$('#settings-form button[type=submit]')?.focus({preventScroll:true});toast(storageOK?'تم حفظ إعداداتك':'تعذر حفظ الإعدادات على هذا الجهاز');}});
// Direct Game03 approval link. Respect any other unfinished saved game:
// start() will request confirmation before replacing it.
render();
// Owner previews may deep-link to any local card game. Reject unknown and
// non-card IDs, and keep existing start() confirmation for unfinished saves.
const approvalGame=/(?:^\?|&)play=([a-z0-9-]+)(?:&|$)/.exec(globalThis.location?.search||'')?.[1];
if(approvalGame&&Catalog.some(g=>g.id===approvalGame&&g.engine&&
 (g.category==='ورق'||['jackaroo','jackaroo-complex','solitaire','spider'].includes(g.id))))start(approvalGame);

