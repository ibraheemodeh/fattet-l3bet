(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const suits=['C','D','H','S','N'],label=s=>s==='N'?'صن':C.symbol[s];
function create(o={}){const variant=o.variant||'estimation',count=variant==='kout6'?6:4;const rand=o.rand||Math.random,randomDealer=variant==='batak'||(variant==='egyptian'&&o.randomDealer===true);return deal({kind:'auction',variant,count,partner:['egyptian','kout4','kout6'].includes(variant),dealer:randomDealer?Math.floor(rand()*count):count-1,randomDealer,target:variant==='egyptian'&&[31,41].includes(o.target)?o.target:31,round:0,scores:Array(['egyptian','kout4','kout6'].includes(variant)?2:4).fill(0),history:[],carry:1},rand);}
function kout(s){return s.variant.startsWith('kout');}
function deck(s){let d=C.deck();if(kout(s)){if(s.count===4)d=d.filter(c=>c.r>=6&&!(c.r===6&&['H','D'].includes(c.s)));d.push({id:'JR',s:'R',r:16,joker:true},{id:'JB',s:'B',r:15,joker:true});}return d;}
function deal(s,rand){const d=C.shuffle(deck(s),rand),n=d.length/s.count;s.hands=Array.from({length:s.count},(_,i)=>C.sort(d.slice(i*n,(i+1)*n)));s.round++;s.phase=s.variant==='estimation'?'dash':'auction';s.turn=(s.dealer+1)%s.count;s.leader=s.turn;s.trick=[];s.played=[];s.taken=Array(s.count).fill(0);s.bid=0;s.bidder=null;s.trump=null;s.passes=0;s.multiplier=1;s.compelled=false;s.auctionPassed=[];s.dash=Array(s.count).fill(false);s.bids=Array(s.count).fill(null);s.risk=Array(s.count).fill(0);s.announced=0;s.fixed=s.variant==='estimation'&&s.round>13?['N','S','H','D','C'][s.round-14]:null;
 s.voids=s.hands.map(h=>C.suits.filter(su=>!h.some(c=>c.s===su)));s.dakak=s.hands.map(h=>h.reduce((v,c)=>v+Math.max(0,c.r-10),0)<=4);s.out=s.hands.map(h=>C.suits.some(su=>h.filter(c=>c.s===su).length>=9));return s;}
function higher(s,n,suit){const order=s.variant==='egyptian'?['D','H','S','C']:suits;return n>s.bid||(n===s.bid&&order.indexOf(suit)>order.indexOf(s.trump));}
function eligible(s,p,n,suit){if(s.variant!=='egyptian')return true;if(s.out[p])return false;const own=s.dakak.some((v,i)=>v&&i%2===p%2),enemy=s.dakak.some((v,i)=>v&&i%2!==p%2);return (!own||n>=8)&&(!enemy||n>=12||(n===11&&suit==='C'));}
function choices(s,p=s.turn){if(p!==s.turn)return [];const out=[];
 if(s.phase==='dash'){out.push({id:'dash:no',label:'بدون داش كول'});if(s.dash.filter(Boolean).length<2)out.push({id:'dash:yes',label:'داش كول · لن آخذ أي لمة'});return out;}
 if(s.phase==='auction'){
  out.push({id:'pass',label:kout(s)?'طف':'باس'});
  if(s.variant==='egyptian'&&s.bidder!==null&&p%2!==s.bidder%2&&s.multiplier===1)out.push({id:'double',label:'دبل · ضاعف النتيجة'});
  if(s.dash[p]||(s.variant==='batak'&&s.auctionPassed.includes(p)))return out;
  const min=kout(s)||s.variant==='batak'?5:s.variant==='egyptian'?7:1,max=kout(s)?9:13;
  for(let n=min;n<=max;n++)for(const su of kout(s)||s.variant==='batak'?['N']:s.variant==='egyptian'?['C','S','H','D']:suits){if(s.fixed&&su!==s.fixed&&n<8)continue;if(higher(s,n,su)&&eligible(s,p,n,su))out.push({id:`bid:${n}:${su}`,label:`${s.variant==='egyptian'?n-6:n} ${kout(s)||s.variant==='batak'?'لمة':label(su)}${s.variant==='egyptian'?' · '+n+' لمات':''}`});}return out;
 }
 if(s.phase==='trump')return C.suits.map(su=>({id:'trump:'+su,label:'الحكم '+label(su)}));
 if(s.phase==='estimate'){
  const last=s.bids.filter(x=>x===null).length===1,total=s.bids.reduce((a,b)=>a+(b||0),0),zeros=s.bids.filter(x=>x===0).length;
  for(let n=0;n<=s.bid;n++){if((n===0&&zeros>=2)||(last&&total+n===13))continue;out.push({id:`estimate:${n}:0`,label:n===0?'داش · صفر لمات':`${n} لمات${n===s.bid?' · ويذ':''}`});const level=4-Math.abs(total+n-13);if(last&&level>=1&&level<=3)out.push({id:`estimate:${n}:${level}`,label:`${n} لمات · ريسك ×${level}`});}return out;
 }return [];
}
function begin(s){s.turn=s.bidder;if(kout(s)||s.variant==='batak'){s.phase='trump';return s;}if(s.variant==='egyptian'){s.phase='play';return s;}s.bids[s.bidder]=s.bid;s.dash.forEach((v,p)=>{if(v)s.bids[p]=0;});s.phase='estimate';return nextEstimate(s);}
function nextEstimate(s){if(s.bids.every(x=>x!==null)){s.phase='play';s.turn=s.bidder;return s;}do{s.turn=(s.turn+1)%s.count;}while(s.bids[s.turn]!==null);return s;}
function act(s,p,id,rand){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');const [type,n,su]=id.split(':');
 if(type==='dash'){s.dash[p]=n==='yes';s.announced++;s.turn=(p+1)%s.count;if(s.announced===s.count){s.phase='auction';s.turn=s.leader;}return s;}
 if(type==='trump'){s.trump=n;s.phase='play';return s;}
 if(type==='estimate'){s.bids[p]=+n;s.risk[p]=+su;return nextEstimate(s);}
 if(type==='bid'){s.bid=+n;s.trump=su;s.bidder=p;s.passes=0;}else{s.passes++;if(type==='pass'&&s.variant==='batak')s.auctionPassed.push(p);if(type==='double')s.multiplier=2;}
 if(s.bidder!==null&&s.passes>=s.count-1)return begin(s);
 if(s.bidder===null&&s.passes>=s.count){if(s.variant==='egyptian')return deal(s,rand);s.bidder=s.dash[p]?s.dash.findIndex(v=>!v):p;s.bid=s.variant==='batak'?4:kout(s)?5:1;s.trump=s.fixed||'S';s.compelled=kout(s);return begin(s);}
 s.turn=(p+1)%s.count;return s;
}
function jokerLeading(s,c){return s.bid===9||(s.bid===8&&c.s==='R')||[11,12,13,14].every(r=>s.played.some(x=>x.s===s.trump&&x.r===r));}
function lead(s){const first=s.trick[0];if(!first)return null;if(!first.card.joker)return first.card.s;if(!first.dead)return s.trump;return s.trick.find(x=>!x.card.joker)?.card.s||null;}
function win(s,trick=s.trick){const led=(()=>{const x=trick[0];return x.card.joker?(x.dead?trick.find(t=>!t.card.joker)?.card.s:s.trump):x.card.s;})();let best=trick[0],v=-1;for(const x of trick){let n=x.dead?0:x.card.s==='R'?1000:x.card.s===s.trump&&x.card.r===14&&kout(s)?900:x.card.s==='B'?800:x.card.s===s.trump?500+x.card.r:x.card.s===led?100+x.card.r:0;if(n>v){v=n;best=x;}}return best.p;}
function legal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];const h=s.hands[p];if(!s.trick.length&&s.variant==='batak'&&s.trump&&!s.played.some(c=>c.s===s.trump)){const nonTrump=h.filter(c=>c.s!==s.trump);if(nonTrump.length)return nonTrump.map(c=>c.id);}if(!s.trick.length&&kout(s)){const allowed=h.filter(c=>!c.joker||jokerLeading(s,c));return (allowed.length?allowed:h).map(c=>c.id);}const suit=lead(s),follow=h.filter(c=>c.s===suit);let opts=follow.length?follow:h;if(kout(s))opts=[...new Map([...opts,...h.filter(c=>c.joker)].map(c=>[c.id,c])).values()];if(s.variant==='batak'&&s.trick.length){if(follow.length){const highest=Math.max(...s.trick.filter(x=>x.card.s===suit).map(x=>x.card.r));const over=follow.filter(c=>c.r>highest);if(over.length)opts=over;}else{const trump=h.filter(c=>c.s===s.trump);if(trump.length){const prior=s.trick.filter(x=>x.card.s===s.trump);const over=prior.length?trump.filter(c=>c.r>Math.max(...prior.map(x=>x.card.r))):trump;opts=over.length?over:trump;}}}return opts.map(c=>c.id);}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('ورقة غير قانونية');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0];s.trick.push({p,card:c,dead:kout(s)&&c.joker&&(!s.trick.length?!jokerLeading(s,c):s.trick.every(x=>x.dead))});if(s.trick.length===s.count){s.turn=win(s);s.taken[s.turn]++;s.phase='collect';}else s.turn=(p+1)%s.count;return s;}
function end(s){let delta=Array(s.scores.length).fill(0);const team=s.bidder%2,taken=s.partner?s.taken.reduce((n,v,p)=>n+(p%2===team?v:0),0):s.taken[s.bidder];
 if(kout(s)){if(taken>=s.bid)delta[team]=s.bid===9?36:s.bid;else delta[1-team]=s.compelled?5:s.bid*2;}
 else if(s.variant==='egyptian'){if(taken>=s.bid)delta[team]=taken===13?(s.bid===13?26:16):taken;else{delta[team]=s.bid===13?-16:-s.bid;delta[1-team]=13-taken===13?16:13-taken;}delta=delta.map(v=>v*s.multiplier);}
 else if(s.variant==='batak'){delta=s.taken.map((n,p)=>p===s.bidder?(n>=s.bid?n:-s.bid):(s.auctionPassed.includes(p)&&n===0?-s.bid:n));}
 else{const winners=s.bids.map((n,p)=>n===s.taken[p]),won=winners.filter(Boolean).length,over=s.bids.reduce((a,b)=>a+b,0)>13;if(!won){s.carry*=2;}else{
 // All bonus terms are independently additive, including dash-call and risk.
 delta=s.bids.map((n,p)=>{const bonus=(p===s.bidder||n===s.bid?10:0)+(s.risk[p]*10)+(s.dash[p]?(over?25:33):0);return (winners[p]?10+n+bonus+(won===1?10:0):-Math.abs(n-s.taken[p])-bonus-(won===3?10:0))*s.carry;});s.carry=1;}}
 s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,delta,taken:[...s.taken],bid:s.bid,trump:s.trump,bids:[...s.bids]});let over=s.variant==='estimation'?s.round>=18:s.variant==='batak'?s.round>=5:s.variant==='egyptian'?Math.max(...s.scores)>=s.target:s.scores.some((v,t)=>v>=101||(v>=51&&s.scores[1-t]===0))||(s.round===1&&s.bid===9&&taken===9);s.phase=over?'over':'roundEnd';if(over){const max=Math.max(...s.scores);s.winners=Array.from({length:s.count},(_,p)=>p).filter(p=>s.scores[s.partner?p%2:p]===max);s.draw=s.winners.length===s.count;}return s;
}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.played.push(...s.trick.map(x=>x.card));s.trick=[];const n=s.taken.reduce((a,b)=>a+b,0),team=s.bidder%2,taken=s.taken.reduce((a,b,p)=>a+(p%2===team?b:0),0);if(!s.hands.some(h=>h.length)||(kout(s)&&(taken>=s.bid||taken+9-n<s.bid)))return end(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%s.count;return deal(s,rand);}
function bot(s,rand){const p=s.turn;if(s.phase==='collect')return collect(s);if(s.phase==='play'){const opts=s.hands[p].filter(c=>legal(s,p).includes(c.id));const avoid=s.variant==='estimation'&&s.taken[p]>=s.bids[p];const sorted=[...opts].sort((a,b)=>a.r-b.r);const winning=sorted.filter(c=>s.trick.length&&win(s,[...s.trick,{p,card:c}])===p);return play(s,p,(avoid?(sorted.filter(c=>!winning.includes(c)).at(-1)||sorted[0]):winning[0]||sorted[0]).id);}const opts=choices(s,p);if(s.phase==='dash')return act(s,p,'dash:no');if(s.phase==='trump')return act(s,p,[...opts].sort((a,b)=>s.hands[p].filter(c=>c.s===b.id.split(':')[1]).length-s.hands[p].filter(c=>c.s===a.id.split(':')[1]).length)[0].id);if(s.phase==='estimate'){const estimate=Math.max(1,Math.min(s.bid,Math.floor(s.hands[p].filter(c=>c.r>=13).length*.6+s.hands[p].filter(c=>c.s===s.trump).length*.3)));return act(s,p,opts.find(x=>x.id===`estimate:${estimate}:0`)?.id||opts[0].id);}let candidates=opts.filter(x=>x.id.startsWith('bid:'));candidates=candidates.filter(x=>{const [,n,su]=x.id.split(':');let estimate=s.hands[p].filter(c=>c.r>=13||c.joker).length+(s.partner?2:1)+s.hands[p].filter(c=>c.s===su).length*.4;return +n<=Math.max(kout(s)||s.variant==='batak'?5:s.variant==='egyptian'?7:1,estimate);});return act(s,p,candidates.at(-1)?.id||'pass',rand);}
const api={create,choices,act,legal,play,collect,next,bot,end,win,deck};root.Auction=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
