(function(root){'use strict';
const supported=['auction','baloot','penalties','rummy','concan','oono','tonj','deal','dama','backgammon','race','ronda'];
const phases={auction:'المزايدة',dash:'إعلان الداش',estimate:'توقّع لماتك',trump:'اختيار الطرنيب',buy:'شراء اللعب',confirm:'تثبيت الشراء',double:'المضاعفة',declare:'الإعلانات',exchange:'تبادل ثلاث أوراق',draw:'اسحب لتبدأ دورك',meld:'نزّل أو ركّب ثم ارمِ',discardFirst:'ارمِ الورقة الزائدة',offer:'الورقة المعروضة',discard:'اختار ورقة للرمي',color:'اختار اللون',respond:'ردّ على الطلب',placePayment:'اختر لون الأرض التي استلمتها',pay:'ادفع من ممتلكاتك',action:'حتى ثلاث حركات',roll:'ارمِ النرد',move:'اختار حركة',play:'اللعب',collect:'جمع اللمة',over:'انتهت المباراة',roundEnd:'انتهت الجولة'};
function penaltyDoublePhase(s){return s.kind==='penalties'&&s.variant==='bent'&&s.phase==='declare';}
function penaltyDoubleEligible(c){return c.id==='S12'||c.id==='D10';}
function penaltyDoubleSeat(s,p,card,esc,name){
 if(s.kind!=='penalties'||s.variant!=='bent')return '';
 // This engine exposes declarations in s.doubles. Never read a private hand
 // to draw another player's announced card, or invent an undisclosed double.
 const own=Object.entries(s.doubles||{}).filter(([id,owner])=>
  owner===p&&(id==='S12'||id==='D10'));
 if(!own.length)return '';
 return '<div class="card-seat-doubles" data-card-doubles-seat="'+p+
  '" role="group" aria-label="'+esc(name(p))+': أوراق مدبلة">'+
  own.map(([id])=>card({id,s:id[0],r:Number(id.slice(1))},{disabled:true,doubled:true,
   attr:'data-doubled-card="'+id+'" data-double-owner="'+p+'"'})).join('')+
  '</div>';
}
function penaltyDoubleTurn(s,p){
 if(!penaltyDoublePhase(s))return '';
 const message=s.turn===p?'يدبّل الآن':p<(s.declared||0)?'أنهى دوره':'بانتظار دوره';
 return '<span class="card-double-turn-chip '+(s.turn===p?'card-double-active':'')+
  '" data-card-double-turn-seat="'+p+'">'+message+'</span>';
}
function playerProgress(s,p,E,seatCounter){
 if(!Array.isArray(s.taken)){
  if(s.kind==='race'){
   const arrived=s.positions[p].filter(r=>s.jack?r>=E.home(s):r===E.finish(s)).length;
   return seatCounter(p,s.jack?'قطع آمنة':'قطع وصلت',arrived);
  }
  if(s.kind==='dama')return seatCounter(p,'أحجار',s.board.filter(piece=>piece?.p===p).length);
  if(s.hands?.[p])return seatCounter(p,'أوراق',s.hands[p].length);
  if(s.off)return seatCounter(p,'خارج اللوح',s.off[p]);
  if(s.stocks?.[p])return seatCounter(p,'أوراق المخزون',s.stocks[p].length);
  return '';
 }
 const team=s.kind==='baloot'||(s.kind==='auction'&&s.partner);
 const taken=s.kind==='baloot'?s.taken[p%2]:team?s.taken.reduce((sum,n,i)=>i%2===p%2?sum+n:sum,0):s.taken[p];
 if(!Number.isInteger(taken))return '';
 const exact=s.variant==='estimation';
 const hasContract=s.kind==='auction'&&Number.isInteger(s.bidder)&&(team?p%2===s.bidder%2:p===s.bidder);
 const bid=exact?s.bids[p]:hasContract?s.bid:null;
 const target=Number.isInteger(bid)&&bid>=(exact?0:1)?bid:null;
 const finished=['roundEnd','over'].includes(s.phase);
 const met=target!==null&&(exact?finished&&taken===target:taken>=target);
 const label=team?'أكلات الفريق':'أكلات';
 // Team-level result remains the primary value; the extra line counts only
 // tricks actually won by this seat. Old Baloot saves without personalTaken
 // continue to show the truthful team number rather than fabricated totals.
 const own=team?(s.kind==='baloot'?s.personalTaken?.[p]:s.taken[p]):null;
 const extra=Number.isInteger(own)&&own>=0?{label:'أكلاتي',value:own}:null;
 return seatCounter(p,target===null?label:label+' / طلب',target===null?taken:`${taken} / ${target}`,met,extra);
}
function render(s,h){const {esc,name,card,E,selection,tableHandAttrs,seatCounter,cardBackFan,trixSeatHandBadge,lastTrickPanel,lastTrickPlaceholder,approvedTurnRing}=h,C=root.Cards,sel=Array.isArray(selection)?selection:[];
 const btn=(label,attr,disabled=false,cls='ghost')=>`<button class="${cls}" ${attr} ${disabled?'disabled':''}>${esc(label)}</button>`;
 const cards=(a,interactive=false,ownHand=false)=>`<div class="more-cards" ${ownHand?tableHandAttrs():''}>${(a||[]).map(c=>card(c,{disabled:!interactive||s.turn!==0,selected:sel.includes(c.id)||selection===c.id,attr:interactive?`data-more-card="${c.id}"`:''})).join('')}</div>`;
 const ludoSeats=s.kind==='race'&&!s.jack&&s.players===2?[0,2]:s.kind==='race'&&!s.jack&&s.players===3?[0,1,2]:[0,1,2,3];
 const players=(s.hands||s.positions||Array.from({length:2})).map((a,p)=>s.kind==='race'&&!s.jack&&!ludoSeats.includes(p)?'':`<div class="seat-chip ${p===s.turn?'current':''}"><i class="pawn pawn-${p}">${p+1}</i><b${approvedTurnRing(s,p)?' class="approved-timed-name"':''}>${esc(name(p))}${p===2&&s.partner?' · شريكك':''}${approvedTurnRing(s,p)}</b>${playerProgress(s,p,E,seatCounter)}${trixSeatHandBadge(s,p)}${penaltyDoubleTurn(s,p)}${penaltyDoubleSeat(s,p,card,esc,name)}${cardBackFan(s,p)}</div>`).join('');
 let options=s.turn===0?(E.choices?.(s,0)||[]):[];
 if(s.phase!=='placePayment'&&typeof selection==='string'&&['deal','race'].includes(s.kind)){options=options.filter(x=>!x.id.includes(':')||x.id.split(':').includes(selection));}
 const choices=()=>`<div class="action-grid" aria-label="الحركات المتاحة">${options.map(x=>btn(x.label,`data-game-choice="${esc(x.id)}"`,false,'choice-button')).join('')}</div>`;
 const own=(interactive=true)=>`<div class="hand-label">أوراقك${s.kind==='rummy'?' · اضغط لاختيار عدة أوراق':''}</div>${cards(s.hands?.[0],interactive,true)}`;
 let body='';
 if(['auction','baloot','penalties'].includes(s.kind)){
  body=`${lastTrickPanel(s)||lastTrickPlaceholder(s)}<div class="more-felt">${s.offer?`<div class="offer-card"><span>المعروضة</span>${card(s.offer,{disabled:true})}</div>`:''}<div class="trick-row">${(s.trick||[]).map(x=>`<div>${card(x.card,{disabled:true})}<small>${esc(name(x.p))}</small></div>`).join('')||'<span class="felt-emblem">♠</span>'}</div><p>${s.mode?esc(({sun:'صن',hukm:'حكم',tito:'تيتو'})[s.mode]||s.mode):''} ${s.trump?'الطرنيب '+C.symbol[s.trump]:''}${s.bid?' · الطلب '+s.bid:''}${s.multiplier?' · المضاعفة '+s.multiplier:''}</p></div>`;
  if(s.kind==='penalties'&&s.turn===0){
   if(s.phase==='exchange')body+=`<p class="penalty-exchange-hint" role="note">اختار ثلاث أوراق من يدك ثم أكّد التبادل.</p>${btn('بادل الأوراق الثلاث','data-more-action="exchange"',sel.length!==3,'primary')}`;
   if(penaltyDoublePhase(s)){
    const selected=sel.filter(id=>s.hands[0].some(c=>c.id===id&&penaltyDoubleEligible(c)));
    const minus=sel.includes('__minus__');
    body+=`<div class="card-double-controls" data-penalty-double-stage="true" role="group" aria-label="مرحلة التدبيل">
      <strong class="card-double-selection-count" data-penalty-selected-count="${selected.length}" aria-live="polite">${selected.length} ×٢</strong>
      <button class="ghost card-double-minus" data-penalty-minus="1" aria-pressed="${minus}">مينس${minus?' ✓':''}</button>
      ${btn(selected.length?'تأكيد تدبيل '+selected.length+' ورقة':'كمّل بدون تدبيل','data-more-action="penalty-declare"',false,'primary card-double-confirm')}
     </div>`;
   }
  }
  const penaltyDeclaring=penaltyDoublePhase(s)&&s.turn===0;
  body+=choices()+`<div class="hand-label">أوراقك</div><div class="more-cards${penaltyDeclaring?' penalty-doubling-hand':''}" ${penaltyDeclaring?'data-penalty-doubling-hand ':''}${tableHandAttrs(penaltyDeclaring?'أوراقك أثناء التدبيل':undefined)}>${(s.hands[0]||[]).map(c=>{
   const eligible=penaltyDeclaring&&penaltyDoubleEligible(c);
   const revealed=s.kind==='penalties'&&s.variant==='bent'&&Object.hasOwn(s.doubles||{},c.id);
   const disabled=s.turn!==0||(penaltyDeclaring?!eligible:!(s.kind==='penalties'&&s.phase==='exchange')&&!(E.legal?.(s,0)||[]).includes(c.id));
   const attr=eligible?`data-penalty-double-card="${c.id}" aria-pressed="${sel.includes(c.id)}"`:
    s.kind==='penalties'&&s.phase==='exchange'?`data-more-card="${c.id}"`:`data-card="${c.id}"`;
   return card(c,{selected:eligible&&sel.includes(c.id)||!penaltyDeclaring&&sel.includes(c.id),
    doubleEligible:eligible,doubled:revealed,dim:penaltyDeclaring&&!eligible,disabled,attr,
    style:penaltyDeclaring||revealed?'--angle:0deg':undefined});
  }).join('')}</div>`;
 }else if(s.kind==='rummy'){
  body=`<div class="rummy-top"><div><h2>مجموعات الطاولة</h2><p>الافتتاح ${s.variant==='banakil'?'دون حد نقاط':(E.thresholdFor?E.thresholdFor(s,0):s.threshold)+' نقطة'} · ${s.opened[0]?'نزّلت افتتاحك':'لم تفتتح بعد'}${s.mustMeld?' · أخذت من النار: نزّل مجموعة قبل الرمي':''}</p></div><div class="stock-summary"><span>الكومة ${s.stock.length}</span>${s.discard.length?card(s.discard.at(-1),{disabled:true}):'<span class="empty-pile">النار</span>'}</div></div>${s.variant==='concan'&&s.concanDeclared?.[0]&&!s.opened[0]?'<p class="rummy-concan-commitment" role="status">أعلنت تجميع الكونكان. لا يمكن تنزيل مجموعات عادية الآن: أكمل تسلسلاً من ١٠ ورقات ومجموعة من ٤، أو تسلسلاً من ١١ ومجموعة من ٣.</p>':''}<div class="meld-grid">${s.melds.map((g,i)=>`<div class="meld-group"><small>${esc(name(g.owner))} · مجموعة ${i+1}</small>${cards(g.cards)}${s.turn===0&&s.phase==='meld'&&s.opened[0]?btn('ركّب المختار هنا',`data-more-extend="${i}"`,!sel.length)+g.cards.filter(c=>E.wild(s,c)).map(c=>btn('استبدل الجوكر',`data-more-replace="${i}" data-joker="${c.id}"`,!sel.length)).join(''):''}</div>`).join('')||'<p class="muted">المجموعات التي تنزّلها أنت والخصوم تظهر هنا.</p>'}</div>${s.pending.length?`<div class="pending-melds"><h3>افتتاحك قبل التثبيت · ${s.pending.reduce((n,g)=>n+g.model.value,0)} نقطة</h3>${s.pending.map(g=>cards(g.cards)).join('')}</div>`:''}${choices()}${own()}<div class="sol-controls">${btn('نزّل المختار كمجموعة','data-more-action="stage"',s.turn!==0||s.phase!=='meld'||sel.length<3,'primary')}${btn('ارمِ الورقة المختارة','data-more-action="rummy-discard"',s.turn!==0||!['meld','discardFirst'].includes(s.phase)||sel.length!==1||s.pending.length||s.mustMeld&&!s.melded)}${btn('ألغِ الاختيار','data-action="clear-selection"')}</div>`;
 }else if(s.kind==='concan'){
  body=`<div class="more-felt"><h3>مجموعات ${esc(name(1))}</h3>${s.melds[1].map(g=>cards(g)).join('')}<div class="offer-card"><span>المعروضة · ${s.stock.length} في الكومة</span>${s.offer?card(s.offer,{disabled:true}):'—'}</div></div><h3>مجموعاتك · ${s.melds[0].flat().length} / 11</h3><div class="meld-grid">${s.melds[0].map(g=>cards(g)).join('')}</div>${own(false)}<p>اختار ترتيبًا قانونيًا لضمّ المعروضة، أو اتركها إن أمكن.</p>${choices()}`;
 }else if(s.kind==='oono'){
  const uno=(c,live=false)=>`<button class="uno-card uno-${c.color}" ${live?`data-card="${c.id}"`:''} ${!live||!E.legal(s,0).includes(c.id)?'disabled':''} aria-label="${esc((E.names[c.color]||'متعدد')+' '+(E.labels[c.value]||c.value))}"><small>${esc(E.names[c.color]||'ألوان')}</small><b>${esc(E.labels[c.value]||c.value)}</b></button>`;
  body=`<div class="more-felt uno-center">${uno(s.discard.at(-1))}<div><h2>اللون الحالي: ${esc(E.names[s.color])}</h2><p>${s.direction===1?'←':'→'} اتجاه اللعب · الكومة ${s.stock.length}</p>${s.debt?`<strong>عقوبة معلّقة: ${s.debt} أوراق</strong>`:''}${s.vulnerable!==null?'<p>لاعب لم يعلن أونو؛ التحدي متاح قبل الحركة التالية.</p>':''}</div></div>${choices()}<div class="hand-label">أوراقك · أعلن أونو قبل رمي الورقة قبل الأخيرة</div><div class="more-cards" ${tableHandAttrs()}>${s.hands[0].map(c=>uno(c,true)).join('')}</div>`;
 }else if(s.kind==='tonj'){
  const pile=(a,title)=>`<div class="tonj-pile"><small>${esc(title)} · ${a.length}</small>${a.length?card(a.at(-1),{disabled:true}):'<span class="empty-pile">·</span>'}</div>`;
  body=`<div class="tonj-reserves">${[1,0].map(p=>`<div><h3>${esc(name(p))} · كومة ${s.stocks[p].length}</h3><div class="more-cards">${pile(s.reserves[p],'الاحتياط')}${pile(s.wastes[p],'النار')}${pile(s.exposed[p]?[s.exposed[p]]:[],'المكشوفة')}</div></div>`).join('')}</div><h3>الأساسات المشتركة · A إلى K</h3><div class="tonj-row">${s.foundations.map((a,i)=>pile(a,'أساس '+(i+1))).join('')}</div><h3>البيوت · لونان متعاكسان نزولًا</h3><div class="tonj-row">${s.houses.map((a,i)=>pile(a,'بيت '+(i+1))).join('')}</div>${s.turn===1&&!s.interruptLocked?btn('طنج · اقطع دور الخصم','data-more-action="tonj-interrupt"',false,'primary'):''}${choices()}`;
 }else if(s.kind==='deal'){
  const dc=(c)=>`<button class="deal-card ${selection===c.id?'selected-deal':''}" data-more-card="${c.id}" ${s.turn!==0?'disabled':''}><span>${esc(c.type==='property'?'عقار':c.type==='money'?'نقد':c.type==='rent'?'إيجار':'أكشن')}</span><b>${esc(c.label)}</b><small>${c.value} مليون</small></button>`;
  body=`${Number.isInteger(s.dealer)?`<p class="deal-bank-turn">${s.variant==='bank'?'بنك الحظ':'مونوبو ديل'} · الموزّع ${esc(name(s.dealer))} · البداية من يمين الموزّع · عكس عقارب الساعة</p>`:''}${s.phase==='draw'&&s.turn===0?choices():''}<div class="property-tables">${s.plots.map((plots,p)=>`<section class="property-player ${p===s.actor?'active-property':''}"><h3>${esc(name(p))} <small>بنك ${s.banks[p].reduce((n,c)=>n+c.value,0)} مليون · ${E.complete(s,p)} مجموعات</small></h3><div class="property-groups">${Object.entries(plots).filter(([,a])=>a.length).map(([color,a])=>`<div class="property-set color-${color} ${E.full(s,p,color)?'full-set':''}"><b>${esc(E.meta[color].name)} ${a.length}/${E.meta[color].need}</b>${a.map(c=>`<small>${esc(c.label)}</small>`).join('')}${s.buildings[p][color].map(c=>`<small>⌂ ${esc(c.label)}</small>`).join('')}<em>إيجار ${E.rent(s,p,color)}</em></div>`).join('')||'<span class="muted">لم يضع عقارات بعد</span>'}</div></section>`).join('')}</div>${s.pending?`<p class="request-banner">طلب من ${esc(name(s.actor))} إلى ${esc(name(s.pending.target))}${s.pending.amount?' · '+s.pending.amount+' مليون':''}${s.phase==='pay'?' · الباقي '+Math.max(0,s.pending.remaining):''}${s.pending.cancelled?' · ملغى، يمكن الرد بلا!':''}</p>`:`<p>المتبقي ${s.left??3} حركات · اسحب ثم العب بطاقاتك.</p>`}<div class="hand-label">بطاقاتك · اختار بطاقة لتصفية حركاتها</div><div class="more-cards" ${tableHandAttrs()}>${s.hands[0].map(dc).join('')}</div>${typeof selection==='string'?btn('اعرض جميع الحركات','data-action="clear-selection"'):''}${s.phase==='draw'&&s.turn===0?'':choices()}`;
 }else if(s.kind==='dama'){
  const legal=E.choices(s,0),from=typeof selection==='number'?selection:null,targets=legal.filter(m=>m.from===from);body=`<div class="dama-layout"><div class="dama-board" dir="ltr">${s.board.map((c,i)=>`<button class="dama-square ${(Math.floor(i/8)+i)%2?'dark':'light'} ${from===i?'selected-square':''} ${targets.some(m=>m.path.at(-1)===i)?'legal-square':''}" data-dama-square="${i}" aria-label="مربع ${i+1}${c?' · '+name(c.p)+(c.king?' دام':' حجر'):''}"><small>${i+1}</small>${c?`<span class="dama-stone stone-${c.p}">${c.king?'♛':''}</span>`:''}</button>`).join('')}</div><aside><h2>الأخذ الأكبر إلزامي</h2><p>اضغط حجرك ثم الوجهة المضيئة. إن تعددت طرق الأخذ، اختار مسارًا أدناه.</p><p>أحجارك ${s.board.filter(c=>c?.p===0).length} · الخصم ${s.board.filter(c=>c?.p===1).length}</p>${from!==null?`<div class="action-grid">${targets.map(x=>btn(x.label,`data-game-choice="${x.id}"`)).join('')}</div>`:''}</aside></div>`;
 }else if(s.kind==='backgammon'){
  const point=i=>`<div class="bg-point ${i%2?'ochre':'wine'}"><b>${i+1}</b><div class="checker-stack">${s.points[i].slice(-5).map(p=>`<i class="dama-stone stone-${p}"></i>`).join('')}${s.points[i].length>5?`<strong>${s.points[i].length}</strong>`:''}</div>${new Set(s.points[i]).size>1?'<span class="pin-label">محبوس</span>':''}</div>`;
  body=`${['shesh','mahbooseh','tawla31'].includes(s.variant)&&s.openingRolls?.length?`<p class="${s.variant==='tawla31'?'tawla31-opening':s.variant==='shesh'?'shesh-opening':'mahbooseh-opening'}">البداية: ${esc(name(s.startTurn))} · قرعة النرد ${s.openingRolls.map(pair=>pair.join(' : ')).join(' ← ')}</p>`:''}<div class="bg-board" dir="ltr"><div class="bg-row">${Array.from({length:12},(_,i)=>point(23-i)).join('')}</div><div class="bg-bar"><span>البار: أنت ${s.bar[0]} · الخصم ${s.bar[1]}</span><span>النرد: ${s.dice.join(' · ')||'—'} · المتبقي ${s.remaining.join(' · ')||'—'}</span><span>خارج اللوح: أنت ${s.off[0]} · الخصم ${s.off[1]}</span></div><div class="bg-row bottom">${Array.from({length:12},(_,i)=>point(i)).join('')}</div></div><p>مسارك: ${Array.from({length:4},(_,i)=>E.index(s,0,i*6)+1).join(' ← ')} ← إخراج. استعمل كل النرد الممكن.</p>${choices()}`;
 }else if(s.kind==='race'){
  const L=E.size(s),pawn=(p,i)=>`<span class="race-pawn pawn-${p}" title="${esc(name(p))} · القطعة ${i+1}">${i+1}</span>`;
  const boardHTML=()=>{if(s.jack)return `<div class="race-board" dir="ltr">${Array.from({length:L},(_,n)=>{const angle=2*Math.PI*n/L+Math.PI/2,x=50+44*Math.cos(angle),y=50+44*Math.sin(angle);return `<div class="race-cell ${n%(L/4)===0?'race-start':''}" style="left:${x}%;top:${y}%"><small>${n+1}</small>${E.occupants(s,n).map(x=>pawn(x.p,x.i)).join('')}</div>`;}).join('')}<div class="race-center"><b>جاكارو</b><small>شراكة · ٨ قطع آمنة</small>${[0,1,2,3].map(p=>`<div class="race-yard"><b>${esc(name(p))}</b><span>البيت ${s.positions[p].map((r,i)=>r<0?pawn(p,i):'').join('')}</span><span>الأمان ${s.positions[p].map((r,i)=>r>=64?pawn(p,i)+`<small>${r-63}</small>`:'').join('')}</span></div>`).join('')}</div></div>`;
   const base=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]],rotate=(xy,p)=>{let [x,y]=xy;while(p--)[x,y]=[14-y,x];return [x,y];},path=[0,1,2,3].flatMap(p=>base.map(xy=>rotate(xy,p))),pos=([x,y])=>`grid-column:${x+1};grid-row:${y+1};`;
   return `<div class="ludo-board" dir="ltr">${ludoSeats.map(p=>`<div class="ludo-yard yard-${p}" style="grid-column:${p===0||p===3?'1 / 7':'10 / 16'};grid-row:${p<2?'1 / 7':'10 / 16'}"><b>${esc(name(p))}</b><div>${s.positions[p].map((r,i)=>r===-1?pawn(p,i):'<i class="yard-empty"></i>').join('')}</div></div>`).join('')}${path.map((xy,n)=>`<div class="ludo-cell ${n%13===0?'ludo-start color-player-'+Math.floor(n/13):''}" style="${pos(xy)}"><small>${n%13===8?'★':n+1}</small>${E.occupants(s,n).map(x=>pawn(x.p,x.i)).join('')}</div>`).join('')}${[0,1,2,3].flatMap(p=>Array.from({length:6},(_,j)=>`<div class="ludo-cell color-player-${p}" style="${pos(rotate([j+1,7],p))}">${s.positions[p].map((r,i)=>r===51+j?pawn(p,i):'').join('')||'<small>↑</small>'}</div>`)).join('')}<div class="ludo-center" style="grid-column:8;grid-row:8">⌂</div></div>`;
  };
  body=`<div class="race-layout">${boardHTML()}<aside>${!s.jack?`<div class="game-mode-selector"><strong>${s.quick?'لودو سريع':'لودو عادي'}</strong><button class="ghost" data-ludo-mode="${s.quick?'normal':'quick'}">${s.quick?'التحويل إلى العادي':'اللعب السريع'}</button><div class="ludo-player-count" aria-label="عدد لاعبي لودو">${[2,3,4].map(n=>`<button class="ghost" data-ludo-players="${n}" ${n===(s.players||4)?'disabled':''}>${n} لاعبين</button>`).join('')}</div></div>`:''}<h2>${s.jack?'اختار ورقة وحركة':'ارمِ النرد ثم اختار قطعتك'}</h2>${!s.jack?`<div class="ludo-die">${s.dice||'⚄'}</div>`:''}<p>${s.last?esc(s.last.label):'كل قطعة تحمل رقمًا، وألوان اللاعبين ثابتة.'}</p>${s.jack?own():''}${typeof selection==='string'?btn('كل الأوراق','data-action="clear-selection"'):''}${choices()}</aside></div>`;
 }else if(s.kind==='ronda'){
  body=`<div class="more-felt"><h3>ورق الطاولة · الكومة ${s.stock.length}</h3>${cards(s.table)}<p>${s.last?'آخر حركة: '+name(s.last.p)+' لعب '+s.last.card.r+' '+C.symbol[s.last.card.s]+' · '+s.last.picked.length+' أوراق، مكافأة '+s.last.bonus:'طابق الرتبة لتأخذ معها الأرقام المتتابعة.'}</p></div><div class="ronda-score-summary" aria-label="حصيلة الروندا">${s.captured.map((a,p)=>`<span><b>${esc(name(p))}</b> · ${a.length} ورقة + ${s.bonus[p]} مكافآت</span>`).join('')}</div><div class="hand-label">أوراقك</div><div class="more-cards" ${tableHandAttrs()}>${s.hands[0].map(c=>card(c,{disabled:s.turn!==0||s.phase!=='play',attr:`data-card="${c.id}"`})).join('')}</div>`;
 }
 return `<div class="expanded-game"><div class="seat-row">${players}</div><div class="phase-banner" role="status"><b>${esc(phases[s.phase]||s.phase)}</b><span>${penaltyDoublePhase(s)?(s.turn===0?'دورك في التدبيل':esc(name(s.turn))+' يدبّل'):h.phaseMessage(s)}</span></div>${body}</div>`;
}
function click(d,s,h){const E=h.E,sel=h.selection,multi=Array.isArray(sel)?sel:[];
 if(d.gameChoice!==undefined){h.dispatch(()=>E.act(s,0,d.gameChoice));return true;}
 if(d.penaltyDoubleCard!==undefined){
  if(!penaltyDoublePhase(s)||s.turn!==0||
   !s.hands[0].some(c=>c.id===d.penaltyDoubleCard&&penaltyDoubleEligible(c)))return true;
  h.select(multi.includes(d.penaltyDoubleCard)?
   multi.filter(id=>id!==d.penaltyDoubleCard):[...multi,d.penaltyDoubleCard]);
  return true;
 }
 if(d.penaltyMinus!==undefined){
  if(!penaltyDoublePhase(s)||s.turn!==0)return true;
  h.select(multi.includes('__minus__')?multi.filter(id=>id!=='__minus__'):[...multi,'__minus__']);
  return true;
 }
 if(d.moreCard!==undefined){if(['rummy','penalties'].includes(s.kind))h.select(multi.includes(d.moreCard)?multi.filter(id=>id!==d.moreCard):[...multi,d.moreCard]);else h.select(sel===d.moreCard?null:d.moreCard);return true;}
 if(d.damaSquare!==undefined){if(s.phase!=='play'||s.turn!==0)return true;const i=+d.damaSquare,options=E.choices(s,0).filter(m=>m.from===sel&&m.path.at(-1)===i);if(options.length===1)h.dispatch(()=>E.act(s,0,options[0].id));else if(s.board[i]?.p===0)h.select(i);else if(options.length>1)h.toast('اختار مسار الأخذ من قائمة الحركات بجانب اللوح');return true;}
 if(d.moreExtend!==undefined){h.dispatch(()=>E.extension(s,0,+d.moreExtend,multi));return true;}
 if(d.moreReplace!==undefined){h.dispatch(()=>E.replace(s,0,+d.moreReplace,d.joker,multi));return true;}
 if(d.moreAction){h.dispatch(()=>{if(d.moreAction==='exchange')E.exchange(s,0,multi);if(d.moreAction==='penalty-declare')E.declare(s,0,multi.filter(id=>s.hands[0].some(c=>c.id===id&&penaltyDoubleEligible(c))),multi.includes('__minus__'));if(d.moreAction==='tonj-interrupt')E.interrupt(s,0);if(d.moreAction==='stage')E.stage(s,0,multi);if(d.moreAction==='rummy-discard')E.discard(s,0,multi[0]);});return true;}return false;
}
root.MoreViews={supported,render,click};
})(globalThis);
