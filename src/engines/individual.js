(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function create(opts={}){
 let dealer=3;
 if(opts.randomDealer){const n=(opts.rand||Math.random)();if(!Number.isFinite(n)||n<0||n>=1)throw Error('نتيجة قرعة الموزع غير صالحة');dealer=Math.floor(n*4);}
 else if(opts.dealer!==undefined){if(!Number.isInteger(opts.dealer)||opts.dealer<0||opts.dealer>3)throw Error('الموزع غير صالح');dealer=opts.dealer;}
 const s={kind:'individual',variant:opts.variant==='400'?'400':'syrian',partner:true,phase:'bid',dealer,randomDealer:!!opts.randomDealer,round:0,scores:[0,0,0,0],history:[],redeals:0};
 return deal(s,opts.rand);
}
function deal(s,rand){
 const random=rand===undefined?Math.random:rand;
 if(typeof random!=='function')throw Error('مولد الخلط غير صالح');
 const checkedRandom=()=>{const n=random();if(!Number.isFinite(n)||n<0||n>=1)throw Error('نتيجة مولد الخلط غير صالحة');return n;};
 const deck=C.shuffle(C.deck(),checkedRandom);s.revealed={...deck.at(-1)};
 s.hands=Array.from({length:4},()=>[]);
 for(let i=0;i<4;i++)s.hands[(s.dealer+1+i)%4]=C.sort(deck.slice(i*13,i*13+13));
 s.trump=s.variant==='400'?'H':({S:'C',C:'S',H:'D',D:'H'}[s.revealed.s]);
 s.round++;s.trick=[];s.lastTrick=[];s.tricks=[0,0,0,0];s.bids=[null,null,null,null];s.phase='bid';s.turn=(s.dealer+1)%4;return s;
}
// Reject forged or corrupted Syrian 41 and 400 sessions before the renderer/bot resumes.
// Completed tricks are counted without retaining their cards in active hands.
function validSaved(s){
 try{
 const int=n=>Number.isSafeInteger(n),seat=n=>int(n)&&n>=0&&n<4;
 const four=a=>Array.isArray(a)&&a.length===4;
 const card=c=>c&&typeof c==='object'&&['S','H','D','C'].includes(c.s)&&int(c.r)&&c.r>=2&&c.r<=14&&c.id===c.s+c.r;
 const ordered=t=>Array.isArray(t)&&t.every(x=>x&&seat(x.p)&&card(x.card))&&t.every((x,i)=>i===0||x.p===(t[i-1].p+1)%4);
 if(!s||typeof s!=='object'||s.kind!=='individual'||!['syrian','400'].includes(s.variant))return false;
 if(!['bid','play','collect','roundEnd','over'].includes(s.phase)||!seat(s.dealer)||!seat(s.turn)||!int(s.round)||s.round<1||!int(s.redeals)||s.redeals<0||typeof s.randomDealer!=='boolean')return false;
 if(!card(s.revealed)||s.trump!==(s.variant==='400'?'H':({S:'C',C:'S',H:'D',D:'H'}[s.revealed.s])))return false;
 if(!four(s.hands)||s.hands.some(h=>!Array.isArray(h)||h.length>13||h.some(c=>!card(c))))return false;
 if(!four(s.scores)||!s.scores.every(int)||!four(s.tricks)||s.tricks.some(n=>!int(n)||n<0||n>13))return false;
 if(!four(s.bids)||s.bids.some(b=>b!==null&&(!int(b)||b<2||b>13)))return false;
 if(!ordered(s.trick)||s.trick.length>4||!ordered(s.lastTrick)||![0,4].includes(s.lastTrick.length))return false;
 // A saved off-suit card is impossible when the same player still holds lead-suit cards.
 // This is valid for the active trick and the most recently completed trick.
 const followsSuit=t=>t.length<2||t.slice(1).every(x=>x.card.s===t[0].card.s||!s.hands[x.p].some(c=>c.s===t[0].card.s));
 if(!followsSuit(s.trick)||!followsSuit(s.lastTrick))return false;
 const total=s.tricks.reduce((a,b)=>a+b,0);
 if(total>13||(s.trick.length&&s.phase!=='play'&&s.phase!=='collect'))return false;
 // Each saved trick count must agree with the single observable winner when the first trick ends.
 // Later completed tricks are not all retained, so verify only the latest winner has won at least once.
 const completedWinner=s.phase==='collect'?C.winner(s.trick,s.trump):s.lastTrick.length===4?C.winner(s.lastTrick,s.trump):null;
 if(total===0&&s.lastTrick.length)return false;
 if((total>1||(total===1&&s.phase!=='collect'))&&s.lastTrick.length!==4)return false;
 if(total>=1&&completedWinner!==null){
  if(s.tricks[completedWinner]<1)return false;
  if(total===1&&s.tricks.some((count,p)=>count!==(p===completedWinner?1:0)))return false;
 }
 if(s.phase==='bid'){
  if(total!==0||s.trick.length||s.lastTrick.length||s.hands.some(h=>h.length!==13))return false;
  const count=s.bids.filter(x=>x!==null).length;
  if(count>3||s.turn!==(s.dealer+1+count)%4)return false;
  for(let i=0;i<4;i++){
   const p=(s.dealer+1+i)%4;
   if((s.bids[p]!==null)!==(i<count)||(i<count&&s.bids[p]<minBid(s,p)))return false;
  }
 }else{
  // A finished round was bid against the scores before its delta, not after.
  const bidBasis=['roundEnd','over'].includes(s.phase)
   ?{variant:s.variant,scores:s.scores.map((n,p)=>n-(s.history?.at(-1)?.delta?.[p]??0))}:s;
  if(s.bids.some(b=>b===null)||s.bids.some((b,p)=>b<minBid(bidBasis,p))||s.bids.reduce((a,b)=>a+b,0)<minTotal(bidBasis))return false;
  if(s.phase==='collect'){
   const expectedLeader=s.lastTrick.length===4?C.winner(s.lastTrick,s.trump):(s.dealer+1)%4;
   if(s.trick.length!==4||total<1||s.trick[0].p!==expectedLeader||s.turn!==C.winner(s.trick,s.trump))return false;
  }else if(s.phase==='play'){
   if(s.trick.length>=4||total>=13)return false;
   const lead=s.lastTrick.length===4?C.winner(s.lastTrick,s.trump):(s.dealer+1)%4;
   if(s.trick.length){
    if(s.trick[0].p!==lead||s.turn!==(s.trick.at(-1).p+1)%4)return false;
   }else if(s.turn!==lead)return false;
  }else{
   if(total!==13||s.trick.length||s.lastTrick.length!==4||s.turn!==C.winner(s.lastTrick,s.trump))return false;
  }
  const complete=total-(s.phase==='collect'?1:0);
  if(s.hands.some((h,p)=>h.length!==13-complete-(s.trick.some(x=>x.p===p)?1:0)))return false;
 }
 const visible=[...s.hands.flat(),...s.trick.map(x=>x.card),...s.lastTrick.map(x=>x.card)];
 if(new Set(visible.map(x=>x.id)).size!==visible.length)return false;
 // The revealed last card was dealt to the dealer. Later it may already have
 // left the retained tricks; while observable, its seat must still be genuine.
 const revealInHand=s.hands.findIndex(h=>h.some(c=>c.id===s.revealed.id));
 const revealInTrick=s.trick.find(x=>x.card.id===s.revealed.id);
 const revealInLast=s.lastTrick.find(x=>x.card.id===s.revealed.id);
 const revealVisible=revealInHand!==-1||!!revealInTrick||!!revealInLast;
 // All 52 cards remain observable until the second trick is collected.
 if(total<=1&&!revealVisible)return false;
 if(revealInHand!==-1&&revealInHand!==s.dealer)return false;
 if(revealInTrick&&revealInTrick.p!==s.dealer)return false;
 if(revealInLast&&revealInLast.p!==s.dealer)return false;
 if(!Array.isArray(s.history)||s.history.length>10000)return false;
 let prev=[0,0,0,0];
 for(let i=0;i<s.history.length;i++){
  const h=s.history[i];
  if(!h||!int(h.round)||h.round<1||(i&&h.round<=s.history[i-1].round)||!four(h.bids)||!four(h.tricks)||!four(h.delta)||!four(h.scores))return false;
  if(h.bids.some((b,p)=>!int(b)||b<minBid({variant:s.variant,scores:prev},p)||b>13)||h.bids.reduce((a,b)=>a+b,0)<minTotal({variant:s.variant,scores:prev})||h.tricks.some(t=>!int(t)||t<0)||h.tricks.reduce((a,b)=>a+b,0)!==13)return false;
  if(h.delta.some((d,p)=>d!==(h.tricks[p]>=h.bids[p]?1:-1)*points({variant:s.variant,bids:h.bids,scores:prev},p))||h.scores.some((x,p)=>x!==prev[p]+h.delta[p]))return false;
  prev=h.scores;
 }
 if(s.scores.some((n,p)=>n!==prev[p]))return false;
 // Round is incremented exactly once on each failed low-bid redeal and at the
 // start of each new scored round; scoring itself does not advance it.
 const finished=['roundEnd','over'].includes(s.phase);
 if(s.round!==s.history.length+s.redeals+(finished?0:1))return false;
 if(['roundEnd','over'].includes(s.phase)){
  if(!s.history.length||s.history.at(-1).round!==s.round||s.history.at(-1).tricks.some((n,p)=>n!==s.tricks[p])||s.history.at(-1).bids.some((n,p)=>n!==s.bids[p]))return false;
 }else if(s.history.length&&s.history.at(-1).round>=s.round)return false;
 // A tiebreak marker records the first equal-score qualifying finish.
 // Exactly two extra scored hands are permitted if the first remains tied;
 // low-bid redeals never count as scored hands.
 if(s.tieBreakAfter!==undefined){
  if(s.variant!=='400'||!int(s.tieBreakAfter)||s.tieBreakAfter<1||
     ![s.tieBreakAfter,s.tieBreakAfter+1,s.tieBreakAfter+2].includes(s.history.length))return false;
  const trigger=s.history[s.tieBreakAfter-1]?.scores;
  if(!four(trigger)||trigger[0]+trigger[2]!==trigger[1]+trigger[3]||
     ![0,1].every(t=>[t,t+2].some(p=>trigger[p]>=41&&trigger[(p+2)%4]>0)))return false;
  if(s.history.length===s.tieBreakAfter+2&&s.phase!=='over')return false;
  if(s.history.length===s.tieBreakAfter&&s.phase==='over')return false;
 }
 const decision=decideWinner(s);
 if(s.phase==='over'){
  if(!decision.end||!Array.isArray(s.winners)||JSON.stringify(s.winners)!==JSON.stringify(decision.winners))return false;
  // A finished match must persist a boolean, not an omitted or stringified
  // value that coincidentally has the same truthiness.
  if(typeof s.draw!=='boolean'||s.draw!==decision.draw)return false;
 }else{
  // Winner and draw flags must never appear in an unfinished saved round.
  // Reject contradictory metadata instead of restoring a forged result.
  if(Object.prototype.hasOwnProperty.call(s,'winners')||Object.prototype.hasOwnProperty.call(s,'draw'))return false;
  if(decision.end||(decision.tiePending&&!s.tieBreakAfter))return false;
 }
 return true;
 }catch{return false;}
}
function minBid(s,p=s.turn){if(s.variant!=='400')return 2;return s.scores[p]>=50?5:s.scores[p]>=40?4:s.scores[p]>=30?3:2;}
function minTotal(s){const n=Math.max(...s.scores);return s.variant!=='400'?11:n>=50?14:n>=40?13:n>=30?12:11;}
function bid(s,p,n,rand){
 if(s.phase!=='bid'||p!==s.turn||!Number.isInteger(n)||n<minBid(s,p)||n>13)throw Error('طلب غير مسموح؛ لكل لاعب طلب واحد');
 const previousBids=[...s.bids],previousTurn=s.turn;
 s.bids[p]=n;s.turn=(p+1)%4;
 if(s.bids.every(x=>x!==null)){
  if(s.bids.reduce((a,b)=>a+b,0)<minTotal(s)){
   // Owner-approved 400 rule: a low-total-bid redeal moves the dealer
   // one seat forward. Syrian 41 retains its own existing dealer rule.
   // Stage the entire deal so a failed RNG leaves dealer, cards, turn,
   // redeal counter and the final bidder untouched.
   try{
    const candidate={...s,redeals:s.redeals+1,
      dealer:s.variant==='400'?(s.dealer+1)%4:s.dealer};
    deal(candidate,rand);
    Object.assign(s,candidate);
   }catch(error){s.bids=previousBids;s.turn=previousTurn;throw error;}
   return s;
  }
  s.phase='play';s.turn=(s.dealer+1)%4;
 }return s;
}
function legal(s,p=s.turn){return s.phase==='play'&&p===s.turn?C.legal(s.hands[p],s.trick).map(c=>c.id):[];}
function play(s,p,id){
 if(!legal(s,p).includes(id))throw Error('اتبع النوع المطلوب وانتظر دورك');
 s.trick.push({p,card:s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0]});
 if(s.trick.length===4){s.turn=C.winner(s.trick,s.trump);s.tricks[s.turn]++;s.phase='collect';}else s.turn=(p+1)%4;return s;
}
function points(s,p){const n=s.bids[p];if(s.variant!=='400'||n<=4)return n;if(n<=6)return s.scores[p]>=30?n:n*2;if(n<=8)return n*2;return n===9?27:40;}
// Owner-approved 400 tie rules apply to 400 only, not Syrian 41:
// 1. Both teams qualify: higher sum of both players' scores wins.
// 2. Equal totals: play one extra scored hand; if still equal, play a second.
// 3. A tie after the SECOND extra hand remains unresolved pending a separate ruling.
// tieBreakAfter records the original qualifying hand; low-bid redeals do not
// consume either extra scored hand. This decision applies only to Game 400.
function decideWinner(s){
 const qualifying=[0,1].filter(t=>[t,t+2].some(p=>s.scores[p]>=41&&s.scores[(p+2)%4]>0));
 if(s.variant==='400'&&s.tieBreakAfter){
  if(s.history.length===s.tieBreakAfter)return {qualifying,winners:[],draw:false,end:false,tiePending:true};
  const a=s.scores[0]+s.scores[2],b=s.scores[1]+s.scores[3];
  // The existing draw-shaped terminal result is a compatibility placeholder,
  // NOT an officially verified Jawaker draw. Let all consumers distinguish it.
  if(a===b){
   if(s.history.length===s.tieBreakAfter+1)return {qualifying,winners:[],draw:false,end:false,tiePending:true};
   return {qualifying,winners:[0,1,2,3],draw:true,end:true,tiePending:false,pendingOwnerRuling:true};
  }
  const team=a>b?0:1;
  return {qualifying,winners:[team,team+2],draw:false,end:true,tiePending:false};
 }
 if(!qualifying.length)return {qualifying,winners:[],draw:false,end:false,tiePending:false};
 if(qualifying.length===1)return {qualifying,winners:[qualifying[0],qualifying[0]+2],draw:false,end:true,tiePending:false};
 if(s.variant==='400'){
  const a=s.scores[0]+s.scores[2],b=s.scores[1]+s.scores[3];
  if(a!==b){const team=a>b?0:1;return {qualifying,winners:[team,team+2],draw:false,end:true,tiePending:false};}
  return {qualifying,winners:[],draw:false,end:false,tiePending:true};
 }
 return {qualifying,winners:[0,1,2,3],draw:true,end:true,tiePending:false};
}
function scoreRound(s){
 const delta=s.bids.map((n,p)=>points(s,p)*(s.tricks[p]>=n?1:-1));s.scores=s.scores.map((n,p)=>n+delta[p]);
 s.history.push({round:s.round,bids:[...s.bids],tricks:[...s.tricks],delta,scores:[...s.scores]});
 const result=decideWinner(s);
 if(result.tiePending&&!s.tieBreakAfter)s.tieBreakAfter=s.history.length;
 s.phase=result.end?'over':'roundEnd';
 if(result.end){s.draw=result.draw;s.winners=result.winners;}
 return s;
}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=s.trick;s.trick=[];if(s.hands.every(h=>!h.length))return scoreRound(s);s.phase='play';return s;}
function next(s,rand){
 if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');
 // Prepare the complete new round before advancing the dealer or mutating the saved state.
 const candidate={...s,dealer:(s.dealer+1)%4};
 deal(candidate,rand);
 Object.assign(s,candidate);
 return s;
}
function bot(s,rand){
 const p=s.turn;
 if(s.phase==='bid'){
  const h=s.hands[p];let n=Math.floor(h.reduce((sum,c)=>sum+(c.r===14?.85:c.r===13?.45:0)+(c.s===s.trump?.25:0),0));
  // The last bidder may raise a modest estimate to make a valid total.
  if(s.bids.filter(x=>x!==null).length===3)n=Math.max(n,minTotal(s)-s.bids.reduce((a,b)=>a+(b||0),0));
  return bid(s,p,Math.min(13,Math.max(minBid(s,p),n)),rand);
 }
 if(s.phase==='collect')return collect(s);
 if(s.phase==='play')return play(s,p,C.pick(s.hands[p],s.trick,s.trump,s.tricks[p]>=s.bids[p],false,p).id);
 return s;
}
const api={create,deal,validSaved,minBid,minTotal,bid,legal,play,points,decideWinner,scoreRound,collect,next,bot};root.Individual=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
