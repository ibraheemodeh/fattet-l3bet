(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function create(opts={}){let dealer=3;if(opts.randomDealer){const n=(opts.rand||Math.random)();if(!Number.isFinite(n)||n<0||n>=1)throw Error('نتيجة القرعة غير صالحة');dealer=Math.floor(n*4);}else if(opts.dealer!==undefined){if(!Number.isInteger(opts.dealer)||opts.dealer<0||opts.dealer>3)throw Error('الموزع غير صالح');dealer=opts.dealer;}const s={kind:'tarneeb',phase:'bid',turn:0,dealer,randomDealer:!!opts.randomDealer,round:0,target:[31,41,61].includes(opts.target)?opts.target:31,scores:[0,0],history:[],names:opts.names||['أنت','عمر','ليان','سامي']};return deal(s,opts.rand);}
function deal(s,rand,dealer=s.dealer){
  // Generate and validate the full deal BEFORE mutating saved game state.
  // A bad or throwing random source must never produce an undefined card,
  // advance the dealer, or leave a partially reset round.
  const source=rand===undefined?Math.random:rand;
  if(typeof source!=='function')throw Error('مولد خلط الأوراق غير صالح');
  const hands=C.deal(()=>{
    const n=source();
    if(!Number.isFinite(n)||n<0||n>=1)throw Error('نتيجة خلط الأوراق غير صالحة');
    return n;
  });
  s.dealer=dealer;s.round++;s.hands=hands;s.trick=[];s.lastTrick=[];
  s.tricks=[0,0];s.bid=6;s.bidder=null;s.passed=[];s.auction=[];
  s.trump=null;s.phase='bid';s.turn=(s.dealer+1)%4;return s;
}
function legal(s,p=s.turn){if(s.phase==='play'&&p===s.turn)return C.legal(s.hands[p],s.trick).map(c=>c.id);return [];}
function bid(s,p,n,rand){if(s.phase!=='bid'||p!==s.turn)throw Error('ليس دورك للمزايدة');if(n!==null&&(!Number.isInteger(n)||n<7||n>13||n<=s.bid))throw Error('الطلب يجب أن يكون أعلى');
  // All four have passed. Shuffle first: failure cannot record a pass or
  // change the dealer/round, and success discards this unscored auction.
  if(n===null&&s.bidder===null&&s.passed.length===3)
    return deal(s,rand,(s.dealer+1)%4);
  s.auction??=[];s.auction.push({p,bid:n});if(n===null){s.passed.push(p);}else{s.bid=n;s.bidder=p;}if(s.passed.length===4)return deal(s,rand,(s.dealer+1)%4);if(s.bid===13||(s.bidder!==null&&s.passed.length===3)){s.turn=s.bidder;s.phase='trump';return s;}do{s.turn=(s.turn+1)%4;}while(s.passed.includes(s.turn));return s;}
function trump(s,p,suit){if(s.phase!=='trump'||p!==s.turn||!C.suits.includes(suit))throw Error('اختيار غير مسموح');s.trump=suit;s.phase='play';return s;}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('يجب اتباع نوع الورقة المطلوبة');const idx=s.hands[p].findIndex(c=>c.id===id);const card=s.hands[p].splice(idx,1)[0];s.trick.push({p,card});if(s.trick.length===4){s.turn=C.winner(s.trick,s.trump);s.tricks[s.turn%2]++;s.phase='collect';}else s.turn=(p+1)%4;return s;}
function scoreRound(s){const team=s.bidder%2,other=1-team,n=s.tricks[team];let delta=[0,0];if(n>=s.bid)delta[team]=n===13?(s.bid===13?26:16):n;else{delta[team]=s.bid===13?-16:-s.bid;delta[other]=s.tricks[other]===13?16:s.tricks[other];}s.scores=s.scores.map((v,i)=>v+delta[i]);s.history.push({round:s.round,bid:s.bid,trump:s.trump,bidder:s.bidder,auction:(s.auction||[]).map(x=>({...x})),tricks:[...s.tricks],delta,scores:[...s.scores]});s.phase=s.scores.some(x=>x>=s.target)?'over':'roundEnd';if(s.phase==='over')s.winners=s.scores[0]>s.scores[1]?[0,2]:[1,3];return s;}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.trick=[];if(s.hands.every(h=>!h.length))return scoreRound(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');return deal(s,rand,(s.dealer+1)%4);}
function estimate(hand){let best={s:'S',value:0};for(const suit of C.suits){const h=hand.filter(c=>c.s===suit),honors=hand.filter(c=>c.r===14||c.r===13).length;const v=h.length+Math.max(0,h.filter(c=>c.r>=11).length-1)*.45+honors*.5;if(v>best.value)best={s:suit,value:v};}return {s:best.s,n:Math.max(6,Math.min(13,Math.floor(best.value+1.4)))};}
function bot(s,rand){const p=s.turn;if(s.phase==='bid'){const e=estimate(s.hands[p]);return bid(s,p,e.n>s.bid?e.n:null,rand);}if(s.phase==='trump')return trump(s,p,estimate(s.hands[p]).s);if(s.phase==='play')return play(s,p,C.pick(s.hands[p],s.trick,s.trump,true,false,p).id);if(s.phase==='collect')return collect(s);return s;}
const api={create,legal,bid,trump,play,collect,next,bot,scoreRound};root.Tarneeb=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
