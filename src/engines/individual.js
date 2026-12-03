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
function minBid(s,p=s.turn){if(s.variant!=='400')return 2;return s.scores[p]>=50?5:s.scores[p]>=40?4:s.scores[p]>=30?3:2;}
function minTotal(s){const n=Math.max(...s.scores);return s.variant!=='400'?11:n>=50?14:n>=40?13:n>=30?12:11;}
function bid(s,p,n,rand){
 if(s.phase!=='bid'||p!==s.turn||!Number.isInteger(n)||n<minBid(s,p)||n>13)throw Error('طلب غير مسموح؛ لكل لاعب طلب واحد');
 const previousBids=[...s.bids],previousTurn=s.turn;
 s.bids[p]=n;s.turn=(p+1)%4;
 if(s.bids.every(x=>x!==null)){
  if(s.bids.reduce((a,b)=>a+b,0)<minTotal(s)){
   // Stage the redeal: a failed RNG must not consume the fourth bid or destroy the round.
   try{
    const candidate={...s,redeals:s.redeals+1};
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
function scoreRound(s){
 const delta=s.bids.map((n,p)=>points(s,p)*(s.tricks[p]>=n?1:-1));s.scores=s.scores.map((n,p)=>n+delta[p]);
 s.history.push({round:s.round,bids:[...s.bids],tricks:[...s.tricks],delta,scores:[...s.scores]});
 const teams=[0,1].filter(t=>[t,t+2].some(p=>s.scores[p]>=41&&s.scores[(p+2)%4]>0));
 s.phase=teams.length?'over':'roundEnd';
 if(teams.length===2){s.draw=true;s.winners=[0,1,2,3];}else if(teams.length)s.winners=[teams[0],teams[0]+2];return s;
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
const api={create,deal,minBid,minTotal,bid,legal,play,points,scoreRound,collect,next,bot};root.Individual=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
