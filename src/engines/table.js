(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function dominoCreate(opts={}){const s={kind:'domino',partner:!!opts.partner,count:opts.partner?4:2,scores:[0,0],target:100,round:0,history:[],names:['أنت','عمر','ليان','سامي']};return dominoDeal(s);}
function dominoDeal(s){s.round++;let d=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)d.push({id:a+'-'+b,a,b});d=C.shuffle(d);s.hands=Array.from({length:s.count},()=>d.splice(0,7));s.stock=d;s.chain=[];s.passes=0;s.phase='play';if(s.round===1){let highest=-1;s.turn=0;s.hands.forEach((h,p)=>h.forEach(t=>{if(t.a===t.b&&t.a>highest){highest=t.a;s.turn=p;s.firstTile=t.id;}}));}else{s.turn=s.roundWinner??0;s.firstTile=null;}return s;}
function dominoLegal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];return s.hands[p].flatMap(t=>{if(!s.chain.length)return s.firstTile&&t.id!==s.firstTile?[]:[{id:t.id,side:'right'}];let out=[];const l=s.chain[0].a,r=s.chain.at(-1).b;if(t.a===l||t.b===l)out.push({id:t.id,side:'left'});if(t.a===r||t.b===r)out.push({id:t.id,side:'right'});return out;});}
function dominoEnd(s,winner){
 const sums=s.hands.map(h=>h.reduce((total,tile)=>total+tile.a+tile.b,0));
 const blocked=winner===undefined;
 if(blocked){
  const minimum=Math.min(...sums);
  const lowest=sums.flatMap((total,p)=>total===minimum?[p]:[]);
  winner=lowest.length===1?lowest[0]:null;
 }
 s.roundWinner=winner;
 const delta=[0,0];
 if(winner!==null){
  const team=s.partner?winner%2:winner;
  delta[team]=sums.reduce((total,points,p)=>{
   const counts=s.partner?p%2!==team:p!==winner;
   return total+(counts?points:0);
  },0);
  s.scores[team]+=delta[team];
 }
 s.history.push({round:s.round,delta,scores:[...s.scores]});
 s.phase=s.scores.some(x=>x>=s.target)?'over':'roundEnd';
 if(s.phase==='over'){
  const team=s.scores[0]>s.scores[1]?0:1;
  s.winners=s.partner?[team,team+2]:[team];
 }
 return s;
}
function dominoPlay(s,p,id,side){if(!dominoLegal(s,p).some(x=>x.id===id&&x.side===side))throw Error('الحجر لا يطابق هذا الطرف');let t={...s.hands[p].splice(s.hands[p].findIndex(t=>t.id===id),1)[0]};if(!s.chain.length)s.chain.push(t);else if(side==='right'){if(t.a!==s.chain.at(-1).b)[t.a,t.b]=[t.b,t.a];s.chain.push(t);}else{if(t.b!==s.chain[0].a)[t.a,t.b]=[t.b,t.a];s.chain.unshift(t);}s.firstTile=null;s.passes=0;if(!s.hands[p].length)return dominoEnd(s,p);s.turn=(p+1)%s.count;return s;}
function dominoDraw(s,p){if(p!==s.turn||s.phase!=='play'||dominoLegal(s,p).length)throw Error('لديك حجر متاح');if(s.stock.length){s.hands[p].push(s.stock.pop());return s;}s.passes++;if(s.passes>=s.count)return dominoEnd(s);s.turn=(p+1)%s.count;return s;}
function dominoBot(s){let l=dominoLegal(s);l.sort((a,b)=>b.id.split('-').reduce((x,v)=>x+ +v,0)-a.id.split('-').reduce((x,v)=>x+ +v,0));return l.length?dominoPlay(s,s.turn,l[0].id,l[0].side):dominoDraw(s,s.turn);}
function sevensCreate(){return sevensDeal({kind:'sevens',partner:true,dealer:3,round:0,target:500,scores:[0,0],history:[],names:['أنت','عمر','ليان','سامي']});}
function sevensDeal(s){const cards=C.shuffle(C.deck().filter(c=>c.r>=7));s.hands=Array.from({length:4},(_,i)=>C.sort(cards.slice(i*8,i*8+8)));s.board={};s.round++;s.phase='auction';s.turn=(s.dealer+1)%4;s.opening=true;s.pendingAnnouncement=null;s.lastAnnouncement=null;s.auctionCount=0;s.multiplier=1;s.doubleTeam=null;return s;}
function sevensBid(s,p,choice){if(p!==s.turn||s.phase!=='auction')throw Error('ليست مزايدتك');if(s.multiplier===1){if(!['pass','double'].includes(choice))throw Error('اختيار غير صالح');if(choice==='double'){s.multiplier=2;s.doubleTeam=p%2;s.responseCount=0;}else if(++s.auctionCount===4){s.phase='play';s.turn=s.hands.findIndex(h=>h.some(c=>c.id==='D7'));return s;}}else{if(p%2===s.doubleTeam)throw Error('الدور للفريق الآخر');if(!['pass','triple'].includes(choice))throw Error('اختيار غير صالح');if(choice==='triple'){s.multiplier=3;s.phase='play';s.turn=s.hands.findIndex(h=>h.some(c=>c.id==='D7'));return s;}if(++s.responseCount===2){s.phase='play';s.turn=s.hands.findIndex(h=>h.some(c=>c.id==='D7'));return s;}}do{s.turn=(s.turn+1)%4;}while(s.multiplier===2&&s.turn%2===s.doubleTeam);return s;}
function sevensLegal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];return s.hands[p].filter(c=>{if(s.opening)return c.id==='D7';let b=s.board[c.s];return b?(c.r===b.hi+1||(!s.scores&&c.r===b.lo-1)):c.r===7;}).map(c=>c.id);}
function sevensAnnounce(s,p){if(s.phase!=='play'||s.turn!==p||!s.scores||s.hands[p].length!==2)throw Error('الإعلان متاح قبل لعب الورقة قبل الأخيرة');s.pendingAnnouncement=p;return s;}
function sevensPlay(s,p,id){if(!sevensLegal(s,p).includes(id))throw Error('الورقة لا تكمل السلسلة');if(s.scores&&s.hands[p].length===2&&s.pendingAnnouncement!==p)throw Error('أعلن بقاء ورقة واحدة قبل اللعب');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0],b=s.board[c.s];s.board[c.s]=b?{lo:Math.min(b.lo,c.r),hi:Math.max(b.hi,c.r)}:{lo:7,hi:7};s.opening=false;s.lastAnnouncement=null;if(s.scores&&s.hands[p].length===1){s.lastAnnouncement={player:p,announced:s.pendingAnnouncement===p};}s.pendingAnnouncement=null;if(!s.hands[p].length){if(!s.scores){s.phase='over';s.winners=[p];return s;}const team=p%2;let value=s.hands.flatMap((h,i)=>i%2!==team?h:[]).reduce((n,x)=>n+(x.r===14?20:x.r>=11?10:0),0);let bonus=c.r===7?200:0;const delta=[0,0];delta[team]=(value+bonus)*s.multiplier;s.scores[team]+=delta[team];s.history.push({round:s.round,winner:p,delta,multiplier:s.multiplier,bonus,points:value});s.phase=s.scores[team]>=s.target?'over':'roundEnd';if(s.phase==='over')s.winners=[team,team+2];}else s.turn=(p+1)%4;return s;}
function sevensPass(s,p){if(p!==s.turn||s.phase!=='play'||sevensLegal(s,p).length)throw Error('يجب لعب ورقة متاحة');s.pendingAnnouncement=null;s.lastAnnouncement=null;s.turn=(p+1)%4;return s;}
function sevensNext(s){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return sevensDeal(s);}
function sevensBot(s){if(s.phase==='auction')return sevensBid(s,s.turn,'pass');let l=sevensLegal(s);if(l.length&&s.scores&&s.hands[s.turn].length===2)sevensAnnounce(s,s.turn);return l.length?sevensPlay(s,s.turn,l[0]):sevensPass(s,s.turn);}
function removePairs(hand){const out=[];for(const c of hand){const i=out.findIndex(x=>x.r===c.r);if(i<0)out.push(c);else out.splice(i,1);}return out;}
function oldCreate(){return oldDeal({kind:'oldmaid',round:0,dealer:3,scores:[0,0,0,0],history:[],names:['أنت','عمر','ليان','سامي']});}
function oldDeal(s){const d=C.shuffle(C.deck().filter(c=>!(c.r===13&&c.s!=='H')));s.round++;s.startTurn=(s.dealer+1)%4;s.turn=0;s.phase='old-initial';s.manual=true;s.initialIndex=0;s.finished=[];s.hands=Array.from({length:4},()=>[]);d.forEach((c,i)=>s.hands[(s.startTurn+i)%4].push(c));s.hands=s.hands.map(C.sort);s.lastDraw=null;return s;}
function oldCheck(s){for(let p=0;p<4;p++)if(!s.hands[p].length&&!s.finished.includes(p))s.finished.push(p);const active=s.hands.map((h,p)=>h.length?p:-1).filter(p=>p>=0);if(active.length<=1){s.loser=active[0];if(s.loser!==undefined&&!s.finished.includes(s.loser))s.finished.push(s.loser);const delta=[0,0,0,0];s.finished.forEach((p,i)=>delta[p]=[300,150,75,25][i]);s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,order:[...s.finished],delta,scores:[...s.scores]});s.phase=s.round>=5?'over':'roundEnd';if(s.phase==='over'){const top=Math.max(...s.scores);s.winners=s.scores.map((v,p)=>v===top?p:-1).filter(p=>p>=0);}}else {while(!s.hands[s.turn].length)s.turn=(s.turn+1)%4;s.source=(s.turn+1)%4;while(!s.hands[s.source].length)s.source=(s.source+1)%4;}return s;}
function oldDraw(s,p,index){if(s.phase!=='play'||p!==s.turn||!Number.isInteger(index)||index<0||index>=s.hands[s.source].length)throw Error('سحب غير صالح');if(!Array.isArray(s.finished)){s.finished=[];s.round=1;s.dealer=3;s.scores=[0,0,0,0];s.history=[];for(let q=0;q<4;q++)if(!s.hands[q].length)s.finished.push(q);}const source=s.source,c=s.hands[source].splice(index,1)[0];s.hands[p].push(c);s.lastDraw={p,card:c};if(!s.hands[source].length&&!s.finished.includes(source))s.finished.push(source);if(s.manual){s.phase='old-discard';return s;}s.hands[p]=removePairs(s.hands[p]);if(!s.hands[p].length&&!s.finished.includes(p))s.finished.push(p);s.turn=(p+1)%4;return oldCheck(s);}
function oldDiscard(s,p,ids){if(!['old-initial','old-discard'].includes(s.phase)||s.turn!==p||!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.length%2)throw Error('اختيار الأزواج غير صالح');const selected=ids.map(id=>s.hands[p].find(c=>c.id===id));if(selected.some(c=>!c))throw Error('الورقة غير موجودة');const counts={};for(const c of selected)counts[c.r]=(counts[c.r]||0)+1;if(Object.values(counts).some(n=>n%2))throw Error('اختار أوراقًا متطابقة على شكل أزواج');s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));if(!s.hands[p].length&&!s.finished.includes(p))s.finished.push(p);if(s.phase==='old-initial'){s.initialIndex++;if(s.initialIndex<4){s.turn=s.initialIndex;return s;}s.turn=s.startTurn;}else s.turn=(p+1)%4;s.phase='play';return oldCheck(s);}
function oldBot(s){if(['old-initial','old-discard'].includes(s.phase)){let h=s.hands[s.turn],kept=removePairs(h),ids=h.filter(c=>!kept.some(k=>k.id===c.id)).map(c=>c.id);return oldDiscard(s,s.turn,ids);}return oldDraw(s,s.turn,Math.floor(Math.random()*s.hands[s.source].length));}
function oldNext(s){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return oldDeal(s);}
const Domino={create:dominoCreate,legal:dominoLegal,play:dominoPlay,draw:dominoDraw,next:dominoDeal,bot:dominoBot};
const Sevens={create:sevensCreate,legal:sevensLegal,play:sevensPlay,pass:sevensPass,bid:sevensBid,announce:sevensAnnounce,next:sevensNext,bot:sevensBot};
const Oldmaid={create:oldCreate,draw:oldDraw,discard:oldDiscard,next:oldNext,bot:oldBot};
Object.assign(root,{Domino,Sevens,Oldmaid});if(typeof module!=='undefined')module.exports={Domino,Sevens,Oldmaid};
})(globalThis);
