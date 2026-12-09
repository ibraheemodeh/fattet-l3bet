/* SOURCE src/engines/cards.js */
(function(root) {
'use strict';
const suits=['S','H','D','C'];
const symbol={S:'♠',H:'♥',D:'♦',C:'♣',R:'★',B:'★',N:'∅'};
const suitName={S:'بستوني',H:'كبة',D:'ديناري',C:'سنك',R:'جوكر أحمر',B:'جوكر أسود',N:'بدون طرنيب'};
const label=c=>c.joker||['R','B'].includes(c.s)?'★':c.ronda?String(c.r):({11:'J',12:'Q',13:'K',14:'A'}[c.r]||String(c.r));
function shuffle(a,rand=Math.random){
 if(typeof rand!=='function')throw Error('مولد خلط الأوراق غير صالح');
 a=[...a];
 for(let i=a.length-1;i>0;i--){
  const value=rand();
  // A value of 1 picks index i+1 and silently creates a sparse, oversized
  // deck. NaN and other invalid values can likewise destroy a match.
  if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة خلط الأوراق العشوائية غير صالحة');
  const j=Math.floor(value*(i+1));[a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
function deck(){return suits.flatMap(s=>Array.from({length:13},(_,i)=>({id:s+(i+2),s,r:i+2})));}
function sort(a){return a.sort((a,b)=>suits.indexOf(a.s)-suits.indexOf(b.s)||a.r-b.r);}
function deal(rand){const d=shuffle(deck(),rand);return Array.from({length:4},(_,i)=>sort(d.slice(i*13,i*13+13)));}
function winner(trick,trump){return trick.reduce((best,x)=>{if(x.card.s===best.card.s)return x.card.r>best.card.r?x:best;if(x.card.s===trump)return x;return best;}).p;}
function legal(hand,trick){if(!trick.length)return hand;const follow=hand.filter(c=>c.s===trick[0].card.s);return follow.length?follow:hand;}
function pick(hand,trick,trump,partner=true,avoid=false,p=0){let options=legal(hand,trick);const sorted=[...options].sort((a,b)=>(a.s===trump)-(b.s===trump)||a.r-b.r);if(!trick.length)return avoid?sorted[0]:sorted[sorted.length-1];const win=winner(trick,trump);if(avoid){const losing=options.filter(c=>winner([...trick,{p,card:c}],trump)!==p);return [...(losing.length?losing:options)].sort((a,b)=>b.r-a.r)[0];}if(partner&&win%2===p%2)return sorted[0];return sorted.find(c=>winner([...trick,{p,card:c}],trump)===p)||sorted[0];}
const api={suits,symbol,suitName,label,shuffle,deck,sort,deal,winner,legal,pick};
root.Cards=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/tarneeb-scoring.js */
(function(root){
'use strict';
// Game01 settlement, extracted without altering score rules or historical save format.
// Owner-confirmed Jawaker scoring: an individual taking all 13 tricks
// scores 26; partners sharing the team's 13 tricks score 16.
// This applies to either contracting or defending team. An older saved
// round without personal counts cannot prove a solo sweep; score it as
// a shared sweep (16) rather than inventing an individual winner.
function fullSweepPoints(state,team){
 if(state.tricks[team]!==13)return state.tricks[team];
 return Array.isArray(state.personalTricks)&&
  state.personalTricks.some((count,p)=>p%2===team&&count===13)?26:16;
}
function scoreRound(s){
 const team=s.bidder%2,other=1-team,n=s.tricks[team],delta=[0,0];
 if(n>=s.bid)delta[team]=fullSweepPoints(s,team);
 else{
  // Current owner decision matches published Jawaker: failed 13 Kaboot = -16.
  delta[team]=s.bid===13?-16:-s.bid;
  delta[other]=fullSweepPoints(s,other);
 }
 s.scores=s.scores.map((v,i)=>v+delta[i]);
 const record={
  round:s.round,bid:s.bid,trump:s.trump,bidder:s.bidder,
  auction:(s.auction||[]).map(x=>({...x})),tricks:[...s.tricks],
  // v4 preserves historical v3 (-13 failed Kaboot) without changing old scores.
  scoringRule:'individual-13-v4',delta,scores:[...s.scores]
 };
 if(Array.isArray(s.personalTricks))record.personalTricks=[...s.personalTricks];
 s.history.push(record);
 s.phase=s.scores.some(x=>x>=s.target)?'over':'roundEnd';
 if(s.phase==='over')s.winners=s.scores[0]>s.scores[1]?[0,2]:[1,3];
 return s;
}
const api={fullSweepPoints,scoreRound};
root.TarneebScoring=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/tarneeb.js */
(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
const Scoring=root.TarneebScoring||(typeof require==='function'?require('./tarneeb-scoring.js'):null);
if(!Scoring)throw Error('Tarneeb scoring module unavailable');
function create(opts={}){let dealer=3;if(opts.randomDealer){const source=opts.rand===undefined?Math.random:opts.rand;if(typeof source!=='function')throw Error('مولد خلط الأوراق غير صالح');const n=source();if(!Number.isFinite(n)||n<0||n>=1)throw Error('نتيجة القرعة غير صالحة');dealer=Math.floor(n*4);}else if(opts.dealer!==undefined){if(!Number.isInteger(opts.dealer)||opts.dealer<0||opts.dealer>3)throw Error('الموزع غير صالح');dealer=opts.dealer;}const s={kind:'tarneeb',phase:'bid',turn:0,dealer,randomDealer:!!opts.randomDealer,round:0,target:[31,41,61].includes(opts.target)?opts.target:31,scores:[0,0],history:[],names:opts.names||['أنت','عمر','ليان','سامي']};return deal(s,opts.rand);}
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
  s.dealer=dealer;s.round++;s.hands=hands;s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;
  s.tricks=[0,0];s.personalTricks=[0,0,0,0];s.bid=6;s.bidder=null;s.passed=[];s.auction=[];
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
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('يجب اتباع نوع الورقة المطلوبة');const idx=s.hands[p].findIndex(c=>c.id===id);const card=s.hands[p].splice(idx,1)[0];s.trick.push({p,card});if(s.trick.length===4){s.turn=C.winner(s.trick,s.trump);s.tricks[s.turn%2]++;if(Array.isArray(s.personalTricks))s.personalTricks[s.turn]++;s.phase='collect';}else s.turn=(p+1)%4;return s;}
// Stable public facade: scoring lives in its own Game01 module.
const fullSweepPoints=Scoring.fullSweepPoints;
function scoreRound(s){return Scoring.scoreRound(s);}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.lastTrickWinner=s.turn;s.trick=[];if(s.hands.every(h=>!h.length))return scoreRound(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');return deal(s,rand,(s.dealer+1)%4);}
function estimate(hand){let best={s:'S',value:0};for(const suit of C.suits){const h=hand.filter(c=>c.s===suit),honors=hand.filter(c=>c.r===14||c.r===13).length;const v=h.length+Math.max(0,h.filter(c=>c.r>=11).length-1)*.45+honors*.5;if(v>best.value)best={s:suit,value:v};}return {s:best.s,n:Math.max(6,Math.min(13,Math.floor(best.value+1.4)))};}
function bot(s,rand){const p=s.turn;if(s.phase==='bid'){const e=estimate(s.hands[p]);return bid(s,p,e.n>s.bid?e.n:null,rand);}if(s.phase==='trump')return trump(s,p,estimate(s.hands[p]).s);if(s.phase==='play')return play(s,p,C.pick(s.hands[p],s.trick,s.trump,true,false,p).id);if(s.phase==='collect')return collect(s);return s;}
function validSaved(s){
 try{
  if(!s||typeof s!=='object'||Array.isArray(s)||s.kind!=='tarneeb')return false;
  const phases=['bid','trump','play','collect','roundEnd','over'];
  const seat=n=>Number.isInteger(n)&&n>=0&&n<4;
  const integer=n=>Number.isSafeInteger(n);
  const card=c=>!!c&&typeof c==='object'&&!Array.isArray(c)&&
    C.suits.includes(c.s)&&Number.isInteger(c.r)&&c.r>=2&&c.r<=14&&c.id===c.s+c.r;
  if(!phases.includes(s.phase)||!seat(s.turn)||!seat(s.dealer)||
     !integer(s.round)||s.round<1||![31,41,61].includes(s.target)||
     !Array.isArray(s.scores)||s.scores.length!==2||!s.scores.every(integer)||
     !Array.isArray(s.tricks)||s.tricks.length!==2||
     !s.tricks.every(n=>Number.isInteger(n)&&n>=0&&n<=13)||
     !Number.isInteger(s.bid)||s.bid<6||s.bid>13||
     !(s.bidder===null||seat(s.bidder))||
     !(s.trump===null||C.suits.includes(s.trump))||
     !Array.isArray(s.passed)||s.passed.length>4||
     !s.passed.every(seat)||new Set(s.passed).size!==s.passed.length||
     !Array.isArray(s.hands)||s.hands.length!==4||
     !s.hands.every(h=>Array.isArray(h)&&h.length<=13&&h.every(card))||
     !Array.isArray(s.trick)||s.trick.length>4||
     !s.trick.every(x=>x&&seat(x.p)&&card(x.card))||
     !Array.isArray(s.history)||s.history.length>s.round||
     !Array.isArray(s.lastTrick)||s.lastTrick.length>4||
     !s.lastTrick.every(x=>x&&seat(x.p)&&card(x.card)))return false;
  // A corrupt auction object formerly passed validation and then caused
  // the bidding UI to throw on s.auction.map(). Preserve pre-auction-history
  // legacy saves where this optional field is absent.
  if(s.auction!==undefined){
   if(!Array.isArray(s.auction)||s.auction.length>16)return false;
   // An explicitly present, empty transcript is valid only before any
   // action in this deal. Legacy saves with no auction field remain loadable.
   if(s.auction.length===0&&
      (s.bid!==6||s.bidder!==null||s.passed.length!==0||
       s.turn!==(s.dealer+1)%4))return false;
   let high=6,leadingSeat=null,expectedTurn=(s.dealer+1)%4,closed=false;
   const alreadyPassed=new Set();
   for(const entry of s.auction){
    // Replay each recorded bid in the actual seat order. Previously a
    // falsified or post-kaboot entry could pass the high-bid-only checks.
    if(!entry||!seat(entry.p)||entry.p!==expectedTurn||closed)return false;
    if(entry.bid===null){
     if(alreadyPassed.has(entry.p))return false;
     alreadyPassed.add(entry.p);
    }else{
     if(!Number.isInteger(entry.bid)||entry.bid<=high||
        entry.bid>13||alreadyPassed.has(entry.p))return false;
     high=entry.bid;leadingSeat=entry.p;
    }
    closed=high===13||(leadingSeat!==null&&alreadyPassed.size===3)||
      alreadyPassed.size===4;
    if(!closed){
     do{expectedTurn=(expectedTurn+1)%4;}
     while(alreadyPassed.has(expectedTurn));
    }
   }
   if(s.auction.length&&(
       high!==s.bid||leadingSeat!==s.bidder||
       alreadyPassed.size!==s.passed.length||
       s.passed.some(p=>!alreadyPassed.has(p))||
       (s.phase==='bid'?(closed||s.turn!==expectedTurn):!closed)))return false;
  }
  // Passing permanently excludes a seat from this auction. Restoring an
  // impossible turn or contract owner can otherwise dead-end the game.
  if(s.bidder!==null&&s.passed.includes(s.bidder))return false;
  if(s.phase==='bid'&&s.passed.includes(s.turn))return false;
  // Optional for pre-upgrade saves: earlier Tarneeb sessions tracked
  // only team totals and cannot reconstruct individual winners.
  if(s.personalTricks!==undefined&&(
      !Array.isArray(s.personalTricks)||s.personalTricks.length!==4||
      !s.personalTricks.every(n=>Number.isInteger(n)&&n>=0&&n<=13)||
      s.personalTricks[0]+s.personalTricks[2]!==s.tricks[0]||
      s.personalTricks[1]+s.personalTricks[3]!==s.tricks[1]))return false;
  const cards=[...s.hands.flat(),...s.trick.map(x=>x.card)];
  if(new Set(cards.map(c=>c.id)).size!==cards.length)return false;
  // The previous completed trick has already left every hand and the
  // current trick. Reject duplicated/forged evidence and impossible seat
  // order, even when the forged winner happens to be unchanged.
  const lastIds=s.lastTrick.map(x=>x.card.id);
  if(new Set(lastIds).size!==lastIds.length||
     lastIds.some(id=>cards.some(c=>c.id===id))||
     !s.lastTrick.every((x,i)=>x.p===(s.lastTrick[0].p+i)%4))return false;
  if(!s.trick.every((x,i)=>x.p===(s.trick[0].p+i)%4))return false;
  // A player who discards an off-suit card must have no cards of the
  // leading suit left in their hand. Validate that rule on restored partial
  // and completed tricks; legitimate play() already enforces it live.
  if(s.trick.length>1){
   const leadSuit=s.trick[0].card.s;
   for(let i=1;i<s.trick.length;i++){
    const entry=s.trick[i];
    if(entry.card.s!==leadSuit&&s.hands[entry.p].some(c=>c.s===leadSuit))
     return false;
   }
  }
  if(s.trick.length&&s.phase==='play'&&
     s.turn!==(s.trick[0].p+s.trick.length)%4)return false;
  if(s.phase==='collect'&&s.turn!==C.winner(s.trick,s.trump))return false;
  const taken=s.tricks[0]+s.tricks[1];
  // The auction winner must pick trump and lead the first trick.
  // Reject damaged persisted turns instead of silently allowing the wrong
  // player to select trump or open a restored game.
  if(s.phase==='trump'&&s.turn!==s.bidder)return false;
  if(s.phase==='play'&&taken===0&&s.trick.length===0&&
     s.turn!==s.bidder)return false;
  // The contract winner must lead the first trick, including after a
  // save made mid-trick or immediately before collecting its four cards.
  // The same first-trick provenance is kept in lastTrick until trick 2.
  if(((s.phase==='play'&&taken===0&&s.trick.length>0)||
      (s.phase==='collect'&&taken===1))&&
     s.trick[0].p!==s.bidder)return false;
  if(((s.phase==='play'&&taken===1)||
      (s.phase==='collect'&&taken===2))&&
     (s.lastTrick.length!==4||s.lastTrick[0].p!==s.bidder))return false;
  // A completed thirteenth trick must be collected and scored; a saved
  // 'play' phase with no cards left would otherwise dead-end bot recovery.
  if(taken>13||(s.phase==='play'&&taken===13))return false;
  // After a completed trick was collected, its winner leads the next one.
  // During collect, the current trick is counted in taken, so the previous
  // one exists only when taken > 1. Never restore a forged turn or leader.
  if((s.phase==='play'&&taken>0)||(s.phase==='collect'&&taken>1)){
   if(s.lastTrick.length!==4)return false;
   const previousWinner=C.winner(s.lastTrick,s.trump);
   if(s.trick.length ? s.trick[0].p!==previousWinner
                     : s.turn!==previousWinner)return false;
  }
  // The trick's four cards are already counted among 'tricks' during collect,
  // but remain in 's.trick' until collected. In 'play', they are not yet counted.
  if(cards.length!==52-4*taken+(s.phase==='collect'?4:0))return false;
  // Every completed trick removes one card from every hand. During 'play'
  // the seats already in the active trick have played one extra card.
  for(let p=0;p<4;p++){
   const inPlay=s.phase==='play'&&s.trick.some(x=>x.p===p);
   if(s.hands[p].length!==13-taken-(inPlay?1:0))return false;
  }
  if(s.phase==='collect'&&(s.trick.length!==4||taken<1))return false;
  if(s.phase==='play'&&s.trick.length>3)return false;
  if(['bid','trump','roundEnd','over'].includes(s.phase)&&s.trick.length)return false;
  if(['bid','trump'].includes(s.phase)&&taken!==0)return false;
  if(['play','collect','roundEnd','over'].includes(s.phase)&&
     (!seat(s.bidder)||s.bid<7||!C.suits.includes(s.trump)))return false;
  // Auction-phase saves cannot already have a trump suit. The current
  // contract and bidder are either both unset, or both established.
  if(s.phase==='bid'&&(
     s.trump!==null||(s.bid===6)!==(s.bidder===null)||
     s.bid===13||(s.bidder!==null&&s.passed.length===3)))return false;
  // Bid thirteen ends the auction immediately; three passed opponents
  // also close an auction with a standing bidder. A persisted trump-choice
  // phase cannot be entered before a real bid has been made.
  if(s.phase==='trump'&&(
     s.trump!==null||s.bidder===null||s.bid<7))return false;
  if(['roundEnd','over'].includes(s.phase)&&(taken!==13||!s.history.length))return false;
  let last=0,totals=[0,0];
  for(const row of s.history){
   if(!row||!integer(row.round)||row.round<=last||row.round>s.round||
      !Number.isInteger(row.bid)||row.bid<7||row.bid>13||!seat(row.bidder)||
      !Array.isArray(row.tricks)||row.tricks.length!==2||
      !row.tricks.every(n=>Number.isInteger(n)&&n>=0&&n<=13)||
      row.tricks[0]+row.tricks[1]!==13||
      !Array.isArray(row.scores)||row.scores.length!==2||!row.scores.every(integer)||
      !Array.isArray(row.delta)||row.delta.length!==2||!row.delta.every(integer)||
      !C.suits.includes(row.trump)||
      !(row.scoringRule===undefined||
        row.scoringRule==='individual-13-v2'||
        row.scoringRule==='individual-13-v3'||
        row.scoringRule==='individual-13-v4'))return false;
   if(row.personalTricks!==undefined&&(
      !Array.isArray(row.personalTricks)||row.personalTricks.length!==4||
      !row.personalTricks.every(n=>Number.isInteger(n)&&n>=0&&n<=13)||
      row.personalTricks[0]+row.personalTricks[2]!==row.tricks[0]||
      row.personalTricks[1]+row.personalTricks[3]!==row.tricks[1]))return false;
   // Recompute every recorded contract independently of persisted deltas.
   const team=row.bidder%2,other=1-team,w=row.tricks[team],delta=[0,0];
   if(w>=row.bid)delta[team]=w===13?(
     (row.scoringRule==='individual-13-v2'||
      row.scoringRule==='individual-13-v3'||
      row.scoringRule==='individual-13-v4')?fullSweepPoints(row,team):
     (row.bid===13?26:16)):w;
   else{
    // v3 history retains -13; v2/legacy and current v4 use -16.
    delta[team]=row.bid===13?(row.scoringRule==='individual-13-v3'?-13:-16):-row.bid;
    delta[other]=row.tricks[other]===13?(
      (row.scoringRule==='individual-13-v2'||
       row.scoringRule==='individual-13-v3'||
       row.scoringRule==='individual-13-v4')?fullSweepPoints(row,other):16
    ):row.tricks[other];
   }
   totals=totals.map((score,i)=>score+delta[i]);
   if(delta.some((v,i)=>v!==row.delta[i])||
      totals.some((v,i)=>v!==row.scores[i]))return false;
   last=row.round;
  }
  // A scored round is recorded exactly when the current deal finishes.
  // In an ongoing deal, its number must be newer than every scored row.
  // Otherwise a forged saved round counter could misrepresent a finished
  // game or reuse a previously scored round as an active auction.
  if(['roundEnd','over'].includes(s.phase)?last!==s.round:last>=s.round)return false;
  if(totals.some((n,i)=>n!==s.scores[i]))return false;
  // A finished deal must still describe the deal that was just scored.
  // Without this, changing trump or erasing the final trick could make
  // the restored UI contradict the independently verified score history.
  if(['roundEnd','over'].includes(s.phase)){
   const finalRow=s.history[s.history.length-1];
   if(s.bid!==finalRow.bid||s.bidder!==finalRow.bidder||
      s.trump!==finalRow.trump||
      s.tricks.some((n,i)=>n!==finalRow.tricks[i])||
      (finalRow.personalTricks!==undefined&&(
        !Array.isArray(s.personalTricks)||
        s.personalTricks.some((n,i)=>n!==finalRow.personalTricks[i])))||
      s.lastTrick.length!==4||
      C.winner(s.lastTrick,s.trump)!==s.turn)return false;
  }
  // A target-reaching score must end the match, not offer another round.
  // Otherwise a forged roundEnd snapshot can reopen a completed game.
  if(s.phase==='roundEnd'&&s.scores.some(n=>n>=s.target))return false;
  if(s.phase==='over'){
   if(!s.scores.some(n=>n>=s.target))return false;
   const expected=s.scores[0]>s.scores[1]?[0,2]:[1,3];
   if(!Array.isArray(s.winners)||s.winners.length!==2||
      s.winners.some((n,i)=>n!==expected[i]))return false;
  }else if(s.scores.some(n=>n>=s.target))return false;
  return true;
 }catch{return false;}
}
const api={create,legal,bid,trump,play,collect,next,bot,scoreRound,validSaved};root.Tarneeb=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/trix.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
const labels={king:'شيخ الكبة',queens:'بنات',diamonds:'ديناري',tricks:'لطوش',sequence:'تركس',complex:'كمبلكس',tarneeb:'طرنيب · +١٠ لكل لمة',lasttwo:'آخر لمتين'};
function contracts(s){return s.variant?.startsWith('kasra')?['complex','tarneeb','lasttwo','sequence']:['complex-cc','cc-partner'].includes(s.variant)?['complex']:s.complex?['complex','sequence']:['king','queens','diamonds','tricks','sequence'];}
function create(opts={}){let s={kind:'trix',variant:opts.variant||'trix',complex:!!opts.complex,partner:!!opts.partner,closedDoubling:opts.closedDoubling??['trix-complex','trix-complex-partner'].includes(opts.variant),kingdom:1,round:0,scores:[0,0,0,0],history:[],names:opts.names||['أنت','عمر','ليان','سامي']};s.hands=C.deal(opts.rand);s.king=s.hands.findIndex(h=>h.some(c=>c.id==='H7'));s.remaining=contracts(s);return reset(s,true);}
function reset(s,keep=false,rand){s.round++;if(!keep)s.hands=C.deal(rand);s.phase='contract';s.turn=s.king;s.contract=null;s.trump=null;s.taken=0;s.personalTricks=[0,0,0,0];s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;s.delta=[0,0,0,0];s.finished=[];s.board={};s.doubles={};s.pendingDoubles={};s.doubledTurns=0;return s;}
function choose(s,p,type){if(s.phase!=='contract'||p!==s.turn||!s.remaining.includes(type))throw Error('طلبة غير متاحة');s.contract=type;s.remaining=s.remaining.filter(c=>c!==type);s.phase=type==='tarneeb'?'trump':type==='sequence'?'sequence':['king','queens','complex'].includes(type)?'double':'play';s.turn=s.king;return s;}
function eligible(s,p){return s.hands[p].filter(c=>(['king','complex'].includes(s.contract)&&c.id==='H13')||(['queens','complex'].includes(s.contract)&&c.r===12));}
function double(s,p,ids){if(s.phase!=='double'||p!==s.turn)throw Error('ليس دور التدبيل');const valid=eligible(s,p).map(c=>c.id);if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!valid.includes(id)))throw Error('ورقة لا يمكن تدبيلها');const target=s.closedDoubling?(s.pendingDoubles??={}):s.doubles;for(const id of ids)target[id]=p;s.doubledTurns++;s.turn=(p+1)%4;if(s.doubledTurns===4){if(s.closedDoubling){s.doubles={...s.pendingDoubles};s.pendingDoubles={};}s.phase='play';s.turn=s.king;}return s;}
function legal(s,p=s.turn){if(p!==s.turn)return [];if(s.phase==='play')return C.legal(s.hands[p],s.trick).map(c=>c.id);if(s.phase==='sequence')return s.hands[p].filter(c=>{const b=s.board[c.s];return b?(c.r===b.lo-1||c.r===b.hi+1):c.r===11;}).map(c=>c.id);return [];}
function penalty(c,contract){let n=0;if((contract==='king'||contract==='complex')&&c.id==='H13')n+=75;if((contract==='queens'||contract==='complex')&&c.r===12)n+=25;if((contract==='diamonds'||contract==='complex')&&c.s==='D')n+=10;return n;}
function end(s){s.scores=s.scores.map((v,i)=>v+s.delta[i]);s.history.push({round:s.round,contract:s.contract,delta:[...s.delta],scores:[...s.scores]});s.phase=s.kingdom===4&&!s.remaining.length?'over':'roundEnd';if(s.phase==='over'){let scores=s.partner?[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]]:s.scores;const max=Math.max(...scores);s.draw=scores.filter(v=>v===max).length>1;s.winners=[0,1,2,3].filter(i=>scores[s.partner?i%2:i]===max);}return s;}
function advanceSequence(s){if(s.finished.length>=3){const last=[0,1,2,3].find(p=>!s.finished.includes(p));s.delta[last]=50;s.finished.push(last);return end(s);}do{s.turn=(s.turn+1)%4;}while(s.finished.includes(s.turn));return s;}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('ورقة غير متاحة');const card=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0];if(s.phase==='sequence'){const b=s.board[card.s];s.board[card.s]=b?{lo:Math.min(b.lo,card.r),hi:Math.max(b.hi,card.r)}:{lo:11,hi:11};if(!s.hands[p].length){s.delta[p]=200-50*s.finished.length;s.finished.push(p);}return advanceSequence(s);}s.trick.push({p,card});if(s.trick.length===4){s.turn=C.winner(s.trick,s.trump);s.taken++;if(Array.isArray(s.personalTricks))s.personalTricks[s.turn]++;let loss=['complex','tricks'].includes(s.contract)?15:0;for(const x of s.trick){let n=penalty(x.card,s.contract);if(Object.hasOwn(s.doubles,x.card.id)){const base=x.card.id==='H13'?75:25;loss+=base;s.delta[s.doubles[x.card.id]]+=base;}loss+=n;}s.delta[s.turn]-=loss;if(s.contract==='tarneeb')s.delta[s.turn]+=10;if(s.contract==='lasttwo')s.delta[s.turn]-=s.taken===12?60:s.taken===13?70:0;s.phase='collect';}else s.turn=(p+1)%4;return s;}
function pass(s,p){if(s.phase!=='sequence'||p!==s.turn||legal(s,p).length)throw Error('لديك ورقة متاحة');return advanceSequence(s);}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.lastTrickWinner=s.turn;s.trick=[];if(s.hands.every(h=>!h.length))return end(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');if(!s.remaining.length){s.kingdom++;s.king=(s.king+1)%4;s.remaining=contracts(s);}return reset(s,false,rand);}
function bot(s){const p=s.turn;if(s.phase==='contract')return choose(s,p,s.remaining[0]);if(s.phase==='double')return double(s,p,[]);if(s.phase==='trump')return trump(s,p,[...C.suits].sort((a,b)=>s.hands[p].filter(c=>c.s===b).length-s.hands[p].filter(c=>c.s===a).length)[0]);if(s.phase==='play')return play(s,p,C.pick(s.hands[p],s.trick,s.trump,s.partner,s.contract!=='tarneeb',p).id);if(s.phase==='sequence'){let l=legal(s,p);return l.length?play(s,p,l[0]):pass(s,p);}if(s.phase==='collect')return collect(s);return s;}
function trump(s,p,suit){if(s.phase!=='trump'||s.turn!==p||!C.suits.includes(suit))throw Error('اختيار غير مسموح');s.trump=suit;s.phase='play';return s;}
const api={trump,create,choose,eligible,double,legal,play,pass,collect,next,bot,labels};root.Trix=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/table.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function dominoCreate(opts={}){const s={kind:'domino',partner:!!opts.partner,count:opts.partner?4:2,scores:[0,0],target:100,round:0,history:[],names:['أنت','عمر','ليان','سامي']};return dominoDeal(s,opts.rand);}
function dominoDeal(s,rand){s.round++;let d=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)d.push({id:a+'-'+b,a,b});d=C.shuffle(d,rand);s.hands=Array.from({length:s.count},()=>d.splice(0,7));s.stock=d;s.chain=[];s.passes=0;s.phase='play';if(s.round===1){let highest=-1;s.turn=0;s.hands.forEach((h,p)=>h.forEach(t=>{if(t.a===t.b&&t.a>highest){highest=t.a;s.turn=p;s.firstTile=t.id;}}));}else{s.turn=s.roundWinner??0;s.firstTile=null;}return s;}
function dominoLegal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];return s.hands[p].flatMap(t=>{if(!s.chain.length)return s.firstTile&&t.id!==s.firstTile?[]:[{id:t.id,side:'right'}];let out=[];const l=s.chain[0].a,r=s.chain.at(-1).b;if(t.a===l||t.b===l)out.push({id:t.id,side:'left'});if(t.a===r||t.b===r)out.push({id:t.id,side:'right'});return out;});}
function dominoEnd(s,winner){let sums=s.hands.map(h=>h.reduce((a,t)=>a+t.a+t.b,0));if(winner===undefined){if(s.partner){const totals=[sums[0]+sums[2],sums[1]+sums[3]];if(totals[0]===totals[1])winner=null;else{const team=totals[0]<totals[1]?0:1;winner=sums[team]<=sums[team+2]?team:team+2;}}else{let min=Math.min(...sums),w=sums.map((x,i)=>x===min?i:-1).filter(x=>x>=0);winner=w.length===1?w[0]:null;}}s.roundWinner=winner;let delta=[0,0];if(winner!==null){const team=s.partner?winner%2:winner;delta[team]=sums.reduce((n,x,p)=>n+((s.partner?p%2!==team:p!==winner)?x:0),0);s.scores[team]+=delta[team];}s.history.push({round:s.round,delta,scores:[...s.scores]});s.phase=s.scores.some(x=>x>=s.target)?'over':'roundEnd';if(s.phase==='over')s.winners=s.partner?(s.scores[0]>s.scores[1]?[0,2]:[1,3]):[s.scores[0]>s.scores[1]?0:1];return s;}
function dominoPlay(s,p,id,side){if(!dominoLegal(s,p).some(x=>x.id===id&&x.side===side))throw Error('الحجر لا يطابق هذا الطرف');let t={...s.hands[p].splice(s.hands[p].findIndex(t=>t.id===id),1)[0]};if(!s.chain.length)s.chain.push(t);else if(side==='right'){if(t.a!==s.chain.at(-1).b)[t.a,t.b]=[t.b,t.a];s.chain.push(t);}else{if(t.b!==s.chain[0].a)[t.a,t.b]=[t.b,t.a];s.chain.unshift(t);}s.firstTile=null;s.passes=0;if(!s.hands[p].length)return dominoEnd(s,p);s.turn=(p+1)%s.count;return s;}
function dominoDraw(s,p){if(p!==s.turn||s.phase!=='play'||dominoLegal(s,p).length)throw Error('لديك حجر متاح');if(s.stock.length){s.hands[p].push(s.stock.pop());return s;}s.passes++;if(s.passes>=s.count)return dominoEnd(s);s.turn=(p+1)%s.count;return s;}
function dominoNext(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');return dominoDeal(s,rand);}
function dominoBot(s){let l=dominoLegal(s);l.sort((a,b)=>b.id.split('-').reduce((x,v)=>x+ +v,0)-a.id.split('-').reduce((x,v)=>x+ +v,0));return l.length?dominoPlay(s,s.turn,l[0].id,l[0].side):dominoDraw(s,s.turn);}
function sevensCreate(opts={}){const rand=opts.rand||Math.random;return sevensDeal({kind:'sevens',partner:true,dealer:Math.floor(rand()*4),round:0,target:500,scores:[0,0],history:[],names:['أنت','عمر','ليان','سامي']},rand);}
function sevensDeal(s,rand){const cards=C.shuffle(C.deck().filter(c=>c.r>=7),rand);s.hands=Array.from({length:4},(_,i)=>C.sort(cards.slice(i*8,i*8+8)));s.board={};s.round++;s.phase='auction';s.turn=(s.dealer+1)%4;s.opening=true;s.pendingAnnouncement=null;s.lastAnnouncement=null;s.auctionCount=0;s.multiplier=1;s.doubleTeam=null;return s;}
function sevensBid(s,p,choice){if(p!==s.turn||s.phase!=='auction')throw Error('ليست مزايدتك');if(s.multiplier===1){if(!['pass','double'].includes(choice))throw Error('اختيار غير صالح');if(choice==='double'){s.multiplier=2;s.doubleTeam=p%2;s.responseCount=0;}else if(++s.auctionCount===4){s.phase='play';s.turn=s.hands.findIndex(h=>h.some(c=>c.id==='D7'));return s;}}else{if(p%2===s.doubleTeam)throw Error('الدور للفريق الآخر');if(!['pass','triple'].includes(choice))throw Error('اختيار غير صالح');if(choice==='triple'){s.multiplier=3;s.phase='play';s.turn=s.hands.findIndex(h=>h.some(c=>c.id==='D7'));return s;}if(++s.responseCount===2){s.phase='play';s.turn=s.hands.findIndex(h=>h.some(c=>c.id==='D7'));return s;}}do{s.turn=(s.turn+1)%4;}while(s.multiplier===2&&s.turn%2===s.doubleTeam);return s;}
function sevensLegal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];return s.hands[p].filter(c=>{if(s.opening)return c.id==='D7';let b=s.board[c.s];return b?(c.r===b.hi+1||(!s.scores&&c.r===b.lo-1)):c.r===7;}).map(c=>c.id);}
function sevensAnnounce(s,p){if(s.phase!=='play'||s.turn!==p||!s.scores||s.hands[p].length!==2)throw Error('الإعلان متاح قبل لعب الورقة قبل الأخيرة');s.pendingAnnouncement=p;return s;}
function sevensPlay(s,p,id){if(!sevensLegal(s,p).includes(id))throw Error('الورقة لا تكمل السلسلة');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0],b=s.board[c.s];s.board[c.s]=b?{lo:Math.min(b.lo,c.r),hi:Math.max(b.hi,c.r)}:{lo:7,hi:7};s.opening=false;s.lastAnnouncement=null;if(s.scores&&s.hands[p].length===1){s.lastAnnouncement={player:p,announced:s.pendingAnnouncement===p};}s.pendingAnnouncement=null;if(!s.hands[p].length){if(!s.scores){s.phase='over';s.winners=[p];return s;}const team=p%2;let value=s.hands.flatMap((h,i)=>i%2!==team?h:[]).reduce((n,x)=>n+(x.r===14?20:x.r>=11?10:0),0);let bonus=c.r===7?200:0;const delta=[0,0];delta[team]=(value+bonus)*s.multiplier;s.scores[team]+=delta[team];s.history.push({round:s.round,winner:p,delta,multiplier:s.multiplier,bonus,points:value});s.phase=s.scores[team]>=s.target?'over':'roundEnd';if(s.phase==='over')s.winners=[team,team+2];}else s.turn=(p+1)%4;return s;}
function sevensPass(s,p){if(p!==s.turn||s.phase!=='play'||sevensLegal(s,p).length)throw Error('يجب لعب ورقة متاحة');s.pendingAnnouncement=null;s.lastAnnouncement=null;s.turn=(p+1)%4;return s;}
function sevensNext(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return sevensDeal(s,rand);}
function sevensBot(s){if(s.phase==='auction')return sevensBid(s,s.turn,'pass');let l=sevensLegal(s);if(l.length&&s.scores&&s.hands[s.turn].length===2)sevensAnnounce(s,s.turn);return l.length?sevensPlay(s,s.turn,l[0]):sevensPass(s,s.turn);}
function removePairs(hand){const out=[];for(const c of hand){const i=out.findIndex(x=>x.r===c.r);if(i<0)out.push(c);else out.splice(i,1);}return out;}
function oldCreate(opts={}){return oldDeal({kind:'oldmaid',round:0,dealer:3,scores:[0,0,0,0],history:[],names:['أنت','عمر','ليان','سامي']},opts.rand);}
function oldDeal(s,rand){const d=C.shuffle(C.deck().filter(c=>!(c.r===13&&c.s!=='H')),rand);s.round++;s.startTurn=(s.dealer+1)%4;s.turn=s.startTurn;s.phase='old-initial';s.manual=true;s.initialIndex=0;s.finished=[];s.hands=Array.from({length:4},()=>[]);d.forEach((c,i)=>s.hands[(s.startTurn+i)%4].push(c));s.hands=s.hands.map(C.sort);s.discard=[];s.source=null;s.lastDraw=null;return s;}
function oldCheck(s){for(let p=0;p<4;p++)if(!s.hands[p].length&&!s.finished.includes(p))s.finished.push(p);const active=s.hands.map((h,p)=>h.length?p:-1).filter(p=>p>=0);if(active.length<=1){s.loser=active[0];if(s.loser!==undefined&&!s.finished.includes(s.loser))s.finished.push(s.loser);const delta=[0,0,0,0];s.finished.forEach((p,i)=>delta[p]=[300,150,75,25][i]);s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,order:[...s.finished],delta,scores:[...s.scores]});s.phase=s.round>=5?'over':'roundEnd';if(s.phase==='over'){const top=Math.max(...s.scores);s.winners=s.scores.map((v,p)=>v===top?p:-1).filter(p=>p>=0);}}else {while(!s.hands[s.turn].length)s.turn=(s.turn+1)%4;s.source=(s.turn+3)%4;while(!s.hands[s.source].length)s.source=(s.source+3)%4;}return s;}
function oldDraw(s,p,index){if(s.phase!=='play'||p!==s.turn||!Number.isInteger(index)||index<0||index>=s.hands[s.source].length)throw Error('سحب غير صالح');if(!Array.isArray(s.finished)){s.finished=[];s.round=1;s.dealer=3;s.scores=[0,0,0,0];s.history=[];for(let q=0;q<4;q++)if(!s.hands[q].length)s.finished.push(q);}const source=s.source,c=s.hands[source].splice(index,1)[0];s.hands[p].push(c);s.lastDraw={p,card:c};if(!s.hands[source].length&&!s.finished.includes(source))s.finished.push(source);if(s.manual){s.phase='old-discard';return s;}const kept=removePairs(s.hands[p]),keepIds=new Set(kept.map(c=>c.id));s.discard??=[];s.discard.push(...s.hands[p].filter(c=>!keepIds.has(c.id)));s.hands[p]=kept;if(!s.hands[p].length&&!s.finished.includes(p))s.finished.push(p);s.turn=(p+1)%4;return oldCheck(s);}
function oldDiscard(s,p,ids){if(!['old-initial','old-discard'].includes(s.phase)||s.turn!==p||!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.length%2)throw Error('اختيار الأزواج غير صالح');const selected=ids.map(id=>s.hands[p].find(c=>c.id===id));if(selected.some(c=>!c))throw Error('الورقة غير موجودة');const counts={};for(const c of selected)counts[c.r]=(counts[c.r]||0)+1;if(Object.values(counts).some(n=>n%2))throw Error('اختار أوراقًا متطابقة على شكل أزواج');s.discard??=[];s.discard.push(...selected);s.hands[p]=s.hands[p].filter(c=>!ids.includes(c.id));if(!s.hands[p].length&&!s.finished.includes(p))s.finished.push(p);if(s.phase==='old-initial'){s.initialIndex++;if(s.initialIndex<4){s.turn=(s.startTurn+s.initialIndex)%4;return s;}s.turn=s.startTurn;}else s.turn=(p+1)%4;s.phase='play';return oldCheck(s);}
function oldBot(s,rand){if(['old-initial','old-discard'].includes(s.phase)){let h=s.hands[s.turn],kept=removePairs(h),ids=h.filter(c=>!kept.some(k=>k.id===c.id)).map(c=>c.id);return oldDiscard(s,s.turn,ids);}return oldDraw(s,s.turn,Math.floor((rand?rand():Math.random())*s.hands[s.source].length));}
function oldNext(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return oldDeal(s,rand);}
const Domino={create:dominoCreate,legal:dominoLegal,play:dominoPlay,draw:dominoDraw,next:dominoNext,bot:dominoBot};
const Sevens={create:sevensCreate,legal:sevensLegal,play:sevensPlay,pass:sevensPass,bid:sevensBid,announce:sevensAnnounce,next:sevensNext,bot:sevensBot};
const Oldmaid={create:oldCreate,draw:oldDraw,discard:oldDiscard,next:oldNext,bot:oldBot};
Object.assign(root,{Domino,Sevens,Oldmaid});if(typeof module!=='undefined')module.exports={Domino,Sevens,Oldmaid};
})(globalThis);

;
/* SOURCE src/engines/puzzles.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
function mineCreate(opts={}){const timed=opts.variant==='jawaker-timed-practice',versus=opts.variant==='jawaker-competitive'||timed;const now=timed?(opts.now??Date.now()):null;if(timed&&!Number.isFinite(now))throw Error('وقت بداية كاسحة الألغام غير صالح');const width=versus?10:9,height=versus?25:9,bombs=versus?40:10;return {kind:'mines',variant:timed?'jawaker-timed-practice':versus?'jawaker-competitive':'classic',phase:'play',width,height,bombs,started:false,cells:Array.from({length:width*height},()=>({mine:false,open:false,flag:false,n:0})),turn:0,...(versus?{lives:3,score:0,hits:0,opened:0}:{}),...(timed?{deadlineAt:now+300000,timeRemaining:300,timeBonus:0,totalScore:0,timedOut:false,finishedEarly:false}:{})};}
function neighbors(s,i){const x=i%s.width,y=Math.floor(i/s.width),out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((dx||dy)&&nx>=0&&nx<s.width&&ny>=0&&ny<s.height)out.push(ny*s.width+nx);}return out;}
function mineTick(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice'||s.phase!=='play')return s;if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('وقت كاسحة الألغام غير صالح');const remaining=Math.max(0,Math.min(300,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(300,s.timeRemaining)):300,remaining);if(s.timeRemaining===0){s.phase='over';s.winners=[];s.timedOut=true;s.timeBonus=0;s.totalScore=s.score;}return s;}
function mineEnd(s,winners,now=Date.now()){mineTick(s,now);if(s.phase!=='play')return s;s.phase='over';s.winners=winners;if(s.variant==='jawaker-timed-practice'){s.timeBonus=s.timeRemaining;s.totalScore=s.score+s.timeBonus;}return s;}
function mineFinish(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice')return s;mineTick(s,now);if(s.phase!=='play')return s;mineEnd(s,[],now);s.finishedEarly=true;return s;}
function mineOpen(s,i,now=Date.now()){if(s.phase!=='play'||!Number.isInteger(i)||!s.cells[i])return s;mineTick(s,now);if(s.phase!=='play'||s.cells[i].flag)return s;if(!s.started){const safe=new Set([i,...neighbors(s,i)]);const candidates=C.shuffle(s.cells.map((_,j)=>j).filter(j=>!safe.has(j)));candidates.slice(0,s.bombs).forEach(j=>s.cells[j].mine=true);s.cells.forEach((c,j)=>c.n=neighbors(s,j).filter(k=>s.cells[k].mine).length);s.started=true;}if(s.cells[i].open)return s;if(s.cells[i].mine){s.cells[i].open=true;if(s.variant==='jawaker-competitive'||s.variant==='jawaker-timed-practice'){s.lives--;s.hits++;s.score-=100;if(s.lives<=0)mineEnd(s,[],now);return s;}return mineEnd(s,[],now);}const queue=[i];while(queue.length){const j=queue.pop(),c=s.cells[j];if(c.open||c.flag||c.mine)continue;c.open=true;if(s.variant==='jawaker-competitive'||s.variant==='jawaker-timed-practice'){s.opened++;s.score+=10;}if(!c.n)queue.push(...neighbors(s,j));}if(s.cells.filter(c=>!c.mine&&!c.open).length===0)mineEnd(s,[0],now);return s;}
function mineFlag(s,i,now=Date.now()){if(s.phase!=='play'||!Number.isInteger(i)||!s.cells[i])return s;mineTick(s,now);if(s.phase==='play'&&!s.cells[i].open)s.cells[i].flag=!s.cells[i].flag;return s;}
function mineChord(s,i,now=Date.now()){if(s.phase!=='play'||!s.started||!Number.isInteger(i)||!s.cells[i]?.open||s.cells[i].mine||!s.cells[i].n)return s;mineTick(s,now);if(s.phase!=='play')return s;const adjacent=neighbors(s,i);if(adjacent.filter(j=>s.cells[j].flag).length!==s.cells[i].n)return s;for(const j of adjacent){if(s.phase!=='play')break;if(!s.cells[j].flag&&!s.cells[j].open)mineOpen(s,j,now);}return s;}
const jumps={1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100,16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78};
const snakePracticeObstacles={13:'thorn',27:'trap',39:'push',58:'thorn',74:'trap',89:'push'};
const snakePracticePowers={7:'advance',18:'shield',32:'double',45:'storm',53:'reverse',69:'swap',83:'red'};
const snakePowerNames={advance:'تقدّم',shield:'درع',double:'مضاعفة',storm:'عاصفة',reverse:'عكس الاتجاه',swap:'تبديل',red:'الزر الأحمر'};
// The opening starter is chosen with genuine dice only. Never select a
// random/undefined player when an injected RNG returns NaN or out-of-range.
function snakeRandomDie(rand){if(typeof rand!=='function')throw Error('مولد النرد غير صالح');const value=rand();if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return 1+Math.floor(value*6);}
function snakeFirstPlayer(count,rand=Math.random){
 // Local dice-draw approximation; Jawaker publishes dice-determined start but
 // not a precise tie-break specification. Always terminate on pathological RNG.
 let candidates=Array.from({length:count},(_,i)=>i),rounds=[];
 for(let attempt=0;attempt<24&&candidates.length>1;attempt++){
  const throws=candidates.map(p=>({p,dice:snakeRandomDie(rand)}));
  rounds.push(throws);
  const top=Math.max(...throws.map(t=>t.dice));
  candidates=throws.filter(t=>t.dice===top).map(t=>t.p);
 }
 return {starter:candidates[0],rounds,localTieFallback:candidates.length>1};
}
function snakeCreate(o={}){const practice=o.variant==='jawaker-practice',count=practice&&o.players===2?2:4,draw=practice&&o.randomStarter===true?snakeFirstPlayer(count,o.rand):null;return {kind:'snakes',variant:practice?'jawaker-practice':'classic',phase:'play',turn:draw?draw.starter:0,...(draw?{startingPlayer:draw.starter,startDiceRounds:draw.rounds,localTieFallback:draw.localTieFallback}:{}),positions:Array(count).fill(0),names:['أنت','عمر','ليان','سامي'].slice(0,count),dice:null,moves:[],...(practice?{obstacles:{...snakePracticeObstacles},powerSpots:{...snakePracticePowers},held:Array(count).fill(null),usedPower:false,activePower:null,shield:false,storm:false,reverse:false,direction:1}:{} )};}
function snakeResolve(s,p,land){let to=land,obstacle=null,card=null;
 if(s.variant==='jawaker-practice'){
   if(!s.storm&&jumps[land]>land)to=jumps[land];
   else if(jumps[land]<land&&!s.shield)to=jumps[land];
   const kind=s.obstacles?.[to];
   if(kind&&(!s.shield||kind==='push')){obstacle=kind;to=kind==='thorn'?Math.max(1,to-1):kind==='push'?Math.min(100,to+1):Math.max(1,to-5);}
   if(s.powerSpots?.[to]&&!s.held[p]){card=s.powerSpots[to];s.held[p]=card;}
 }
 else to=jumps[land]||land;
 return {to,obstacle,card};
}
function snakeActivate(s,p,power,steps=1,rand=Math.random){
 if(s.variant!=='jawaker-practice'||s.phase!=='play'||s.turn!==p||s.usedPower||s.held[p]!==power||!Object.hasOwn(snakePowerNames,power))throw Error('لا يمكن تفعيل هذه البطاقة الآن');
 if(power==='advance'&&(!Number.isInteger(steps)||steps<1||steps>3))throw Error('التقدم من ١ إلى ٣ خطوات فقط');
 // Shuffle a separate array, validating each sample *before* consuming the
 // card or changing any turn/power state. Invalid RNG must be fully atomic.
 let swapPositions;
 if(power==='swap'){
  if(typeof rand!=='function')throw Error('مولد النرد غير صالح');
  swapPositions=C.shuffle(s.positions,()=>{const v=rand();if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>=1)throw Error('نتيجة النرد العشوائية غير صالحة');return v;});
 }
 s.held[p]=null;s.usedPower=true;s.activePower=power;
 if(power==='shield')s.shield=true;
 else if(power==='storm')s.storm=true;
 else if(power==='reverse')s.reverse=true;
 else if(power==='red')s.held=s.held.map(()=>null);
 else if(power==='swap'){s.positions=swapPositions;}
 else if(power==='advance'){const from=s.positions[p],land=from+steps;const result=land<=100?snakeResolve(s,p,land):{to:from,obstacle:null,card:null};s.positions[p]=result.to;s.moves.push({p,n:0,from,land,to:result.to,power:'advance',obstacle:result.obstacle,card:result.card});if(result.to===100){s.phase='over';s.winners=[p];}}
 return s;
}
function snakeRoll(s,p,n=1+Math.floor(Math.random()*6)){
 if(s.phase!=='play'||s.turn!==p||n<1||n>6||!Number.isInteger(n))throw Error('رمية غير صالحة');
 const from=s.positions[p],rolled=s.activePower==='double'?n*2:n,land=from+rolled;
 const resolved=land<=100?snakeResolve(s,p,land):{to:from,obstacle:null,card:null};
 s.positions[p]=resolved.to;s.dice=n;s.moves.push({p,n,from,land,to:resolved.to,obstacle:resolved.obstacle,card:resolved.card,power:s.activePower??null});
 if(resolved.to===100){s.phase='over';s.winners=[p];}
 else if(s.variant==='jawaker-practice'){
  s.turn=(p+(s.reverse?-1:s.direction)+s.positions.length)%s.positions.length;
  s.usedPower=false;s.activePower=null;s.shield=false;s.storm=false;s.reverse=false;
 }else s.turn=(p+1)%4;
 return s;
}
function snakeBot(s){const p=s.turn;if(s.variant==='jawaker-practice'&&s.held[p]&&!s.usedPower){const power=s.held[p];if(power==='advance')snakeActivate(s,p,power,Math.min(3,Math.max(1,100-s.positions[p])));else snakeActivate(s,p,power);}if(s.phase==='play')snakeRoll(s,p);return s;}
function solitaireCreate(o={}){const timed=o.variant==='jawaker-timed-practice',now=timed?(o.now??Date.now()):null;if(timed&&!Number.isFinite(now))throw Error('وقت بداية السوليتير غير صالح');let d=C.shuffle(C.deck(),o.rand),tableau=[];for(let i=0;i<7;i++)tableau.push(d.splice(0,i+1).map((c,j)=>({...c,up:j===i})));return {kind:'solitaire',phase:'play',stock:d,waste:[],foundations:C.suits.map(()=>[]),tableau,moves:0,turn:0,undos:[],recycles:0,penalty:0,...(timed?{variant:'jawaker-timed-practice',deadlineAt:now+240000,timeRemaining:240,timedOut:false,finishedEarly:false}:{} )};}
const red=c=>c.s==='H'||c.s==='D';const solRank=c=>c.r===14?1:c.r;
function snapshot(s){const {undos,...rest}=s;return JSON.stringify(rest);}
function getPile(s,loc){if(!loc||typeof loc!=='object'||Array.isArray(loc))return null;return loc.type==='waste'?s.waste:loc.type==='foundation'?s.foundations[loc.index]:loc.type==='tableau'?s.tableau[loc.index]:null;}
function canMove(s,from,to){const a=getPile(s,from),b=getPile(s,to);if(!a||!b||a===b||!a.length||!['tableau','foundation'].includes(to.type))return false;const start=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1,c=a[start];if(!c||(from.type==='tableau'&&!c.up))return false;const stack=a.slice(start);if(to.type==='foundation')return stack.length===1&&C.suits[to.index]===c.s&&solRank(c)===b.length+1;for(let j=1;j<stack.length;j++)if(!stack[j].up||red(stack[j])===red(stack[j-1])||solRank(stack[j])!==solRank(stack[j-1])-1)return false;return b.length?red(b.at(-1))!==red(c)&&solRank(b.at(-1))===solRank(c)+1:c.r===13;}
function solMove(s,from,to,now=Date.now()){if(s.phase!=='play'||!canMove(s,from,to))throw Error('رتب تنازليًا بألوان متعاكسة، أو تصاعديًا في الأساسات');solTick(s,now);if(s.phase!=='play')throw Error('انتهى وقت السوليتير');s.undos.push(snapshot(s));const a=getPile(s,from),b=getPile(s,to),start=from.type==='tableau'?(from.cardIndex??a.length-1):a.length-1;b.push(...a.splice(start).map(c=>({...c,up:true})));if(from.type==='tableau'&&a.length)a.at(-1).up=true;s.moves++;if(s.foundations.every(p=>p.length===13)){solFinish(s,now);s.winners=[0];}return s;}
function solDraw(s,now=Date.now()){solTick(s,now);if(s.phase!=='play')return s;s.undos.push(snapshot(s));if(s.stock.length){for(let i=0;i<3&&s.stock.length;i++)s.waste.push({...s.stock.pop(),up:true});}else if(s.waste.length){s.stock=s.waste.reverse().map(c=>({...c,up:false}));s.waste=[];s.recycles=(s.recycles||0)+1;if(s.recycles>3)s.penalty=(s.penalty||0)+20;}else{s.undos.pop();return s;}s.moves++;return s;}
function solUndo(s,now=Date.now()){
 if(s.phase!=='play'||!Array.isArray(s.undos)||!s.undos.length)return s;
 // A corrupted localStorage undo entry must not consume the last snapshot
 // or advance the saved four-minute clock before reporting the error.
 let old;
 try{old=JSON.parse(s.undos.at(-1));}
 catch{throw Error('سجل تراجع السوليتير غير صالح');}
 if(!old||typeof old!=='object'||Array.isArray(old)||
    Object.prototype.hasOwnProperty.call(old,'__proto__')||
    old.kind!=='solitaire'||old.phase!=='play'||old.variant!==s.variant||
    !Array.isArray(old.stock)||!Array.isArray(old.waste)||
    !Array.isArray(old.tableau)||old.tableau.length!==7||old.tableau.some(p=>!Array.isArray(p))||
    !Array.isArray(old.foundations)||old.foundations.length!==4||old.foundations.some(p=>!Array.isArray(p))||
    !Number.isSafeInteger(old.moves)||old.moves<0||
    !Number.isSafeInteger(old.recycles)||old.recycles<0||
    !Number.isFinite(old.penalty))throw Error('سجل تراجع السوليتير غير صالح');
 // A shape-valid JSON undo record can still fabricate, duplicate or delete
 // cards. Never restore a deck unless all 52 physically unique cards survive.
 const cards=[...old.stock,...old.waste,...old.tableau.flat(),...old.foundations.flat()];
 if(cards.length!==52||cards.some(c=>!c||typeof c!=='object'||Array.isArray(c)||
    !C.suits.includes(c.s)||!Number.isInteger(c.r)||c.r<2||c.r>14||
    c.id!==c.s+c.r||(c.up!==undefined&&typeof c.up!=='boolean'))||
    new Set(cards.map(c=>c.id)).size!==52)throw Error('سجل تراجع السوليتير غير صالح');
 // A complete 52-card deck may still hide an impossible saved layout.
 // Stock cards are face down, waste cards face up, and foundation piles must
 // ascend Ace-to-King in the corresponding suit. Tableau must have zero or
 // more face-down cards followed by a legal alternating descending face-up run.
 const layoutValid=
   old.stock.every(c=>c.up===undefined||c.up===false) &&
   old.waste.every(c=>c.up===true) &&
   old.foundations.every((pile,i)=>pile.length<=13&&pile.every((c,j)=>
     c.up===true&&c.s===C.suits[i]&&solRank(c)===j+1)) &&
   old.tableau.every(pile=>{
    if(!pile.length)return true;
    if(pile.at(-1).up!==true)return false;
    let exposed=false;
    for(let j=0;j<pile.length;j++){
     const c=pile[j];
     if(typeof c.up!=='boolean')return false;
     if(!c.up){if(exposed)return false;continue;}
     if(exposed&&(red(c)===red(pile[j-1])||solRank(c)!==solRank(pile[j-1])-1))return false;
     exposed=true;
    }
    return true;
   });
 if(!layoutValid)throw Error('سجل تراجع السوليتير غير صالح');
 solTick(s,now);
 if(s.phase!=='play')return s;
 const remaining=s.timeRemaining,deadline=s.deadlineAt,undos=s.undos.slice(0,-1);
 Object.assign(s,old,{undos});
 if(s.variant==='jawaker-timed-practice'){s.timeRemaining=remaining;s.deadlineAt=deadline;}
 return s;
}
function solTick(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice'||s.phase!=='play')return s;if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('وقت السوليتير غير صالح');const remaining=Math.max(0,Math.min(240,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(240,s.timeRemaining)):240,remaining);if(s.timeRemaining===0){s.phase='over';s.winners=[];s.timedOut=true;}return s;}
function solFinish(s,now=Date.now()){solTick(s,now);if(s.phase!=='play')return s;s.phase='over';s.winners=s.foundations.every(p=>p.length===13)?[0]:[];if(s.variant==='jawaker-timed-practice'){s.finishedEarly=true;s.remainingAtFinish=s.timeRemaining;}return s;}
const Mines={create:mineCreate,open:mineOpen,flag:mineFlag,chord:mineChord,neighbors,tick:mineTick,finish:mineFinish};
const Snakes={create:snakeCreate,roll:snakeRoll,bot:snakeBot,activate:snakeActivate,resolve:snakeResolve,jumps,powerNames:snakePowerNames};
const Solitaire={create:solitaireCreate,move:solMove,canMove,draw:solDraw,undo:solUndo,tick:solTick,finish:solFinish};
Object.assign(root,{Mines,Snakes,Solitaire});if(typeof module!=='undefined')module.exports={Mines,Snakes,Solitaire};
})(globalThis);

;
/* SOURCE src/engines/solitaire-race.js */
(function(root){
'use strict';
// Two-seat local Solitaire race prototype; NOT Jawaker online multiplayer.
// Jawaker publishes 4 min / 52 cards per player and a time bonus, but not the
// complete point formula. Ten points per foundation card and one per remaining
// second are disclosed, provisional LOCAL comparison values.
const S=root.Solitaire||(typeof require==='function'?require('./puzzles.js').Solitaire:null);
if(!S)throw Error('Solitaire engine required before SolitaireRace');
const LIMIT=240;
function foundationCount(board){return board.foundations.reduce((n,p)=>n+p.length,0);}
function localScore(board){return foundationCount(board)*10-(board.penalty||0);}
// Provisional LOCAL rule only: no free time reward without foundation progress.
function localTimeBonus(board,remaining){return Math.floor(Math.max(0,remaining)*foundationCount(board)/52);}
function create(opts={}){
 const now=opts.now??Date.now();
 if(!Number.isFinite(now))throw Error('Invalid race start clock');
 const boards=[S.create({rand:opts.rand}),S.create({rand:opts.rand})];
 const state={kind:'solitaire',variant:'jawaker-duel-local',phase:'play',turn:0,deadlineAt:now+LIMIT*1000,
  timeRemaining:LIMIT,boards:boards.map(b=>({board:b,done:false,reason:null,
   score:localScore(b),timeBonus:0,totalScore:0})),
  scores:[0,0],winners:[],draw:false,botActions:0,
  scoringPolicy:'LOCAL_PROXY_FOUNDATION_10_EACH_RECYCLE_PENALTY_TIME_WEIGHTED_BY_PROGRESS',
  scope:'Local CPU versus human, not official Jawaker points or network'};
 return sync(state);
}
function sync(s){
 s.scores=s.boards.map(x=>x.done?x.totalScore:x.score);
 return s;
}
function finalize(s){
 if(s.phase==='over')return s;
 if(s.timeRemaining>0&&!s.boards.every(x=>x.done))return sync(s);
 if(s.timeRemaining===0){
  for(const x of s.boards)if(!x.done){x.done=true;x.reason='timeout';x.board.phase='over';
   x.score=localScore(x.board);x.timeBonus=0;x.totalScore=x.score;}
 }
 s.phase='over';
 sync(s);s.draw=s.scores[0]===s.scores[1];
 s.winners=s.draw?[]:[s.scores[0]>s.scores[1]?0:1];
 return s;
}
function tick(s,now=Date.now()){
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play')return s;
 if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('Invalid race clock');
 const remaining=Math.max(0,Math.min(LIMIT,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(LIMIT,s.timeRemaining)):LIMIT,remaining);
 return finalize(s);
}
function valid(s,seat,now){
 // Rejected seats must not tick or mutate the clock/state.
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play'||(seat!==0&&seat!==1)||s.boards[seat].done)return false;
 tick(s,now);
 return s.phase==='play'&&!s.boards[seat].done;
}
function stop(s,seat,reason,now=Date.now()){
 if(!valid(s,seat,now))return s;
 const x=s.boards[seat];x.score=localScore(x.board);
 x.done=true;x.reason=reason;x.board.phase='over';
 // Local proxy; Jawaker's official time-bonus formula is NOT published.
 x.timeBonus=localTimeBonus(x.board,s.timeRemaining);x.totalScore=x.score+x.timeBonus;
 return finalize(s);
}
function move(s,seat,from,to,now=Date.now()){
 if(!valid(s,seat,now))return s;
 const board=s.boards[seat].board;
 S.move(board,from,to,now);s.boards[seat].score=localScore(board);
 if(board.phase==='over')return stopAfterAutoSolve(s,seat);
 return sync(s);
}
function stopAfterAutoSolve(s,seat){
 const x=s.boards[seat];x.done=true;x.reason='solved';x.score=localScore(x.board);
 x.timeBonus=localTimeBonus(x.board,s.timeRemaining);x.totalScore=x.score+x.timeBonus;
 return finalize(s);
}
function draw(s,seat,now=Date.now()){
 if(!valid(s,seat,now))return s;
 const board=s.boards[seat].board;
 S.draw(board,now);s.boards[seat].score=localScore(board);
 return sync(s);
}
function undo(s,seat,now=Date.now()){
 if(!valid(s,seat,now))return s;
 S.undo(s.boards[seat].board,now);s.boards[seat].score=localScore(s.boards[seat].board);
 return sync(s);
}
function finish(s,seat,now=Date.now()){
 if(!valid(s,seat,now))return s;
 return stop(s,seat,'submitted',now);
}
function botMove(board){
 // No cheating: select only face-up cards visible on the bot's own board.
 const froms=[];
 if(board.waste.length)froms.push({type:'waste'});
 for(let i=0;i<7;i++)if(board.tableau[i].some(c=>c.up)){
  const last=board.tableau[i].length-1;
  froms.push({type:'tableau',index:i,cardIndex:last});
 }
 for(const from of froms)for(let i=0;i<4;i++){
  const to={type:'foundation',index:i};
  if(S.canMove(board,from,to))return {from,to};
 }
 // Reveal covered cards whenever possible.
 for(let i=0;i<7;i++){
  const pile=board.tableau[i];
  const first=pile.findIndex(c=>c.up);
  if(first<=0)continue;
  for(let j=0;j<7;j++){
   const to={type:'tableau',index:j},from={type:'tableau',index:i,cardIndex:first};
   if(S.canMove(board,from,to))return {from,to};
  }
 }
 // Otherwise move the exposed waste top to a legal tableau (local heuristic).
 if(board.waste.length)for(let j=0;j<7;j++){
  const from={type:'waste'},to={type:'tableau',index:j};
  if(S.canMove(board,from,to))return {from,to};
 }
 return null;
}
function bot(s,now=Date.now()){
 if(!valid(s,1,now))return s;
 const board=s.boards[1].board;
 const action=botMove(board);
 if(action)move(s,1,action.from,action.to,now);else draw(s,1,now);
 s.botActions++;
 return sync(s);
}
const SolitaireRace={create,move,draw,undo,finish,tick,bot,localScore,foundationCount,localTimeBonus};
root.SolitaireRace=SolitaireRace;
if(typeof module!=='undefined')module.exports=SolitaireRace;
})(typeof globalThis!=='undefined'?globalThis:this);

;
/* SOURCE src/engines/mines-duel.js */
(function(root){
'use strict';
// Local two-seat rules prototype, NOT an exact Jawaker hosted multiplayer client.
// Both competitors receive the same 250-cell board and pre-opened start region.
// No hidden-information separation is claimed: all data is in one local browser.
const W=10,H=25,LENGTH=W*H,MINES=40,DURATION=300000;
function adjacent(i){
 const x=i%W,y=Math.floor(i/W),out=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const nx=x+dx,ny=y+dy;
  if((dx||dy)&&nx>=0&&nx<W&&ny>=0&&ny<H)out.push(ny*W+nx);
 }
 return out;
}
function revealed(board,i){
 const todo=[i],changed=[];
 while(todo.length){
  const j=todo.pop(),c=board[j];
  if(!c||c.open||c.flag||c.mine)continue;
  c.open=true;changed.push(j);
  if(c.n===0)todo.push(...adjacent(j));
 }
 return changed;
}
function makeBoard(random=Math.random){
 if(typeof random!=='function')throw Error('Invalid random source');
 const start=124; // documented local choice, not a verified Jawaker opening coordinate
 const safe=new Set([start,...adjacent(start)]);
 const candidates=Array.from({length:LENGTH},(_,i)=>i).filter(i=>!safe.has(i));
 for(let i=candidates.length-1;i>0;i--){
  const r=random();
  if(!Number.isFinite(r)||r<0||r>=1)throw Error('Invalid RNG');
  const j=Math.floor(r*(i+1));
  [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
 }
 const bombs=new Set(candidates.slice(0,MINES));
 const board=Array.from({length:LENGTH},(_,i)=>({mine:bombs.has(i),open:false,flag:false,n:0}));
 board.forEach((c,i)=>c.n=adjacent(i).filter(j=>bombs.has(j)).length);
 const initial=revealed(board,start);
 return {board,initial};
}
function create(opts={}){
 const now=opts.now??Date.now();
 if(!Number.isFinite(now))throw Error('Invalid start time');
 const {board,initial}=makeBoard(opts.rand);
 const boards=[0,1].map(()=>({
  cells:board.map(c=>({...c})),lives:3,score:0,hits:0,
  opened:initial.length,initialOpened:initial.length,
  done:false,reason:null,bonus:0,totalScore:0
 }));
 const s={kind:'mines',variant:'jawaker-duel-local',phase:'play',width:W,height:H,bombs:MINES,
  started:true,turn:0,deadlineAt:now+DURATION,timeRemaining:300,
  sharedOpening:initial,boards,winners:[],draw:false,botActions:0,
  scope:'local two-seat training, NOT network or full Jawaker parity'};
 sync(s);return s;
}
function sync(s){
 const self=s.boards[0];s.cells=self.cells;s.score=self.score;s.lives=self.lives;
 s.opened=self.opened;s.hits=self.hits;s.scores=s.boards.map(p=>p.done?p.totalScore:p.score);return s;
}
function decide(s){
 if(s.phase==='over')return s;
 const p0=s.boards[0],p1=s.boards[1];
 const a=p0.done?p0.totalScore:p0.score,b=p1.done?p1.totalScore:p1.score;
 const finished=p0.done&&p1.done;
 const hitDeadline=s.timeRemaining===0;
 const surpassed=(p0.done&&!p1.done&&b>a)||(p1.done&&!p0.done&&a>b);
 if(!(finished||hitDeadline||surpassed))return s;
 if(hitDeadline){
  for(const p of s.boards)if(!p.done){p.done=true;p.reason='timeout';p.totalScore=p.score;}
 }
 s.phase='over';s.scores=s.boards.map(p=>p.done?p.totalScore:p.score);
 s.draw=s.scores[0]===s.scores[1];
 s.winners=s.draw?[]:[s.scores[0]>s.scores[1]?0:1];
 return sync(s);
}
function tick(s,now=Date.now()){
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play')return s;
 if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('Invalid game clock');
 // A device-clock rollback or out-of-order event must never restore lost seconds.
 const remaining=Math.max(0,Math.min(300,Math.ceil((s.deadlineAt-now)/1000)));
 s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(300,s.timeRemaining)):300,remaining);
 return decide(s);
}
function stop(s,p,reason,now){
 const player=s.boards[p];if(player.done)return s;
 player.done=true;player.reason=reason;
 // The published rule awards one point per second still available.
 // Freeze the bonus when this participant's run ends (solved or out of lives).
 player.bonus=s.timeRemaining;
 player.totalScore=player.score+player.bonus;
 // Keep the persisted aggregate scoreboard in sync even if the opponent continues.
 return decide(sync(s));
}
function open(s,p,i,now=Date.now()){
 // Ignore invalid client actions before touching the persisted match clock.
 if(s.phase!=='play'||![0,1].includes(p)||!Number.isInteger(i)||i<0||i>=LENGTH)return s;
 tick(s,now);
 if(s.phase!=='play')return s;
 const player=s.boards[p],cells=player.cells,c=cells[i];
 if(player.done||c.open||c.flag)return s;
 if(c.mine){
  c.open=true;player.hits++;player.lives--;player.score-=100;
  if(player.lives===0)stop(s,p,'lives',now);
 }else{
  player.opened+=revealed(cells,i).length;
  player.score=(player.opened-player.initialOpened)*10-player.hits*100;
  if(player.opened===LENGTH-MINES)stop(s,p,'solved',now);
 }
 // A finished opponent's saved score can be overtaken by this very move.
 // Resolve immediately rather than waiting for the next one-second clock tick.
 return decide(sync(s));
}
function flag(s,p,i,now=Date.now()){
 if(s.phase!=='play'||![0,1].includes(p)||!Number.isInteger(i)||i<0||i>=LENGTH)return s;
 tick(s,now);
 if(s.phase!=='play')return s;
 const player=s.boards[p],c=player.cells[i];
 if(!player.done&&!c.open)c.flag=!c.flag;
 return sync(s);
}
function chord(s,p,i,now=Date.now()){
 if(s.phase!=='play'||![0,1].includes(p)||!Number.isInteger(i)||i<0||i>=LENGTH)return s;
 tick(s,now);
 if(s.phase!=='play')return s;
 const player=s.boards[p],c=player.cells[i];
 if(player.done||!c.open||c.mine||!c.n)return s;
 const around=adjacent(i);
 if(around.filter(j=>player.cells[j].flag).length!==c.n)return s;
 for(const j of around){
  if(s.phase!=='play'||player.done)break;
  if(!player.cells[j].open&&!player.cells[j].flag)open(s,p,j,now);
 }
 return sync(s);
}
function bot(s,now=Date.now(),random=Math.random){
 // A rejected random sample must not silently advance the saved game clock.
 // Decide which square to reveal before calling tick(), then commit both
 // time and move together only after the random source passes validation.
 if(s.variant!=='jawaker-duel-local'||s.phase!=='play')return s;
 if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('Invalid game clock');
 // An expired game must end on time, without consulting the random source.
 if(s.boards[1].done||now>=s.deadlineAt)return tick(s,now);
 const choices=[];
 s.boards[1].cells.forEach((c,i)=>{if(!c.open&&!c.flag)choices.push(i);});
 let target=null;
 if(choices.length){
  if(typeof random!=='function')throw Error('Invalid bot RNG');
  const value=random();
  if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>=1)throw Error('Invalid bot RNG');
  target=choices[Math.floor(value*choices.length)];
 }
 tick(s,now);
 if(target!==null&&s.phase==='play'){
  open(s,1,target,now);
  s.botActions++;
 }
 return sync(s);
}
const MinesDuel={create,open,flag,chord,tick,bot,adjacent};
root.MinesDuel=MinesDuel;
if(typeof module!=='undefined')module.exports=MinesDuel;
})(typeof globalThis!=='undefined'?globalThis:this);

;
/* SOURCE src/engines/individual.js */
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
 s.round++;s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;s.tricks=[0,0,0,0];s.bids=[null,null,null,null];s.phase='bid';s.turn=(s.dealer+1)%4;return s;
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
// 3. Owner-approved: a tie after the SECOND extra scored hand ENDS in a confirmed draw.
// tieBreakAfter records the original qualifying hand; low-bid redeals do not
// consume either extra scored hand. This decision applies only to Game 400.
function decideWinner(s){
 const qualifying=[0,1].filter(t=>[t,t+2].some(p=>s.scores[p]>=41&&s.scores[(p+2)%4]>0));
 if(s.variant==='400'&&s.tieBreakAfter){
  if(s.history.length===s.tieBreakAfter)return {qualifying,winners:[],draw:false,end:false,tiePending:true};
  const a=s.scores[0]+s.scores[2],b=s.scores[1]+s.scores[3];
  // Two extra scored hands are the approved limit; a remaining equality is a final draw.
  if(a===b){
   if(s.history.length===s.tieBreakAfter+1)return {qualifying,winners:[],draw:false,end:false,tiePending:true};
   return {qualifying,winners:[0,1,2,3],draw:true,end:true,tiePending:false};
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
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=s.trick;s.lastTrickWinner=s.turn;s.trick=[];if(s.hands.every(h=>!h.length))return scoreRound(s);s.phase='play';return s;}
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

;
/* SOURCE src/engines/basra.js */
(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
const value=c=>c.r===14?1:c.r;
const sweep=c=>c.r===11||(c.r===7&&c.s==='D');
function create(opts={}){return deal({kind:'basra',phase:'play',dealer:1,turn:0,round:0,target:opts.target||121,scores:[0,0],history:[],carry:0},opts.rand);}
function deal(s,rand){
 s.stock=C.shuffle(C.deck(),rand);s.hands=[s.stock.splice(0,4),s.stock.splice(0,4)];s.table=[];
 // Pick legal opening cards without a retry loop, even with a deterministic RNG.
 for(let i=0;i<4;i++){const k=s.stock.findIndex(c=>!sweep(c));s.table.push(s.stock.splice(k,1)[0]);}
 s.captured=[[],[]];s.basras=[0,0];s.lastCapture=null;s.lastMove=null;s.phase='play';s.turn=1-s.dealer;s.round++;return s;
}
function capture(table,card){
 if(sweep(card))return table.map(c=>c.id);
 if(card.r===12||card.r===13)return table.filter(c=>c.r===card.r).map(c=>c.id);
 const target=value(card),buckets=Array.from({length:target},(_,i)=>table.filter(c=>value(c)===i+1));
 const patterns=[];
 function build(i,left,a){if(!left){patterns.push([...a,...Array(target-a.length).fill(0)]);return;}if(i>=target)return;for(let n=0;n<=Math.min(buckets[i].length,Math.floor(left/(i+1)));n++)build(i+1,left-n*(i+1),[...a,n]);}
 build(0,target,[]);
 const memo=new Map();
 function solve(counts){const key=counts.join(',');if(memo.has(key))return memo.get(key);let best={n:0,used:Array(target).fill(0)};
  for(const pattern of patterns){if(pattern.some((n,i)=>n>counts[i]))continue;const sub=solve(counts.map((n,i)=>n-pattern[i]));const n=sub.n+pattern.reduce((a,b)=>a+b,0);if(n>best.n)best={n,used:sub.used.map((n,i)=>n+pattern[i])};}
  memo.set(key,best);return best;
 }
 const best=solve(buckets.map(b=>b.length));return buckets.flatMap((b,i)=>b.slice(0,best.used[i]).map(c=>c.id));
}
function legal(s,p=s.turn){return s.phase==='play'&&p===s.turn?s.hands[p].map(c=>c.id):[];}
function scoreRound(s){
 if(s.table.length){s.captured[s.lastCapture??s.dealer].push(...s.table);s.table=[];}
 const delta=s.captured.map((pile,p)=>s.basras[p]*10+pile.reduce((n,c)=>n+(c.r===14||c.r===11?1:c.r===2&&c.s==='C'?2:c.r===10&&c.s==='D'?3:0),0));
 const major=s.captured.findIndex(h=>h.length>=27);
 if(major<0){s.carry+=30;delta.fill(0);}else{delta[major]+=30+s.carry;s.carry=0;}
 s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,delta,cards:s.captured.map(h=>h.length),basras:[...s.basras],carry:s.carry});
 s.phase=Math.max(...s.scores)>=s.target&&s.scores[0]!==s.scores[1]?'over':'roundEnd';if(s.phase==='over')s.winners=[s.scores[0]>s.scores[1]?0:1];return s;
}
function play(s,p,id){
 if(!legal(s,p).includes(id))throw Error('ليست ورقتك أو ليس دورك');
 const card=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0],ids=capture(s.table,card),picked=s.table.filter(c=>ids.includes(c.id));
 let basra=false;
 if(ids.length){basra=ids.length===s.table.length&&card.r!==11&&(!(card.r===7&&card.s==='D')||s.table.every(c=>value(c)<=10)&&s.table.reduce((n,c)=>n+value(c),0)<=10);s.captured[p].push(card,...picked);s.table=s.table.filter(c=>!ids.includes(c.id));s.lastCapture=p;if(basra)s.basras[p]++;}else s.table.push(card);
 s.lastMove={p,card,picked,basra};s.turn=1-p;
 if(s.hands.every(h=>!h.length)){if(s.stock.length)s.hands=[s.stock.splice(0,4),s.stock.splice(0,4)];else return scoreRound(s);}return s;
}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=1-s.dealer;return deal(s,rand);}
function bot(s){if(s.phase!=='play')return s;const p=s.turn;const hand=[...s.hands[p]].sort((a,b)=>capture(s.table,b).length-capture(s.table,a).length||Number(sweep(a))-Number(sweep(b)));return play(s,p,hand[0].id);}
const api={create,deal,capture,legal,play,next,bot,scoreRound};root.Basra=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/spider.js */
(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null),rank=c=>c.r===14?1:c.r;
function create(opts={}){
 const suits=[1,2,4].includes(opts.suits)?opts.suits:1,timed=opts.variant==='jawaker-timed-practice';
 const deck=C.shuffle(Array.from({length:8},(_,set)=>Array.from({length:13},(_,i)=>({id:`sp-${set}-${i}`,s:C.suits[set%suits],r:i===0?14:i+1,up:false}))).flat(),opts.rand);
 const tableau=Array.from({length:10},(_,i)=>deck.splice(0,i<4?6:5));tableau.forEach(p=>p.at(-1).up=true);
 return {kind:'spider',phase:'play',turn:0,suits,stock:deck,tableau,completed:[],moves:0,undos:[],...(timed?{variant:'jawaker-timed-practice',deadlineAt:(opts.now??Date.now())+600000,timeRemaining:600,timedOut:false,finishedEarly:false}:{})};
}
function movable(p,i){return Number.isInteger(i)&&i>=0&&i<p.length&&p.slice(i).every((c,j,a)=>c.up&&(!j||(c.s===a[j-1].s&&rank(a[j-1])===rank(c)+1)));}
function canMove(s,from,index,to){if(s.phase!=='play'||from===to||!s.tableau[from]||!s.tableau[to]||!movable(s.tableau[from],index))return false;const top=s.tableau[to].at(-1);return !top||rank(top)===rank(s.tableau[from][index])+1;}
function snapshot(s){const {undos,...rest}=s;s.undos.push(JSON.stringify(rest));}
function tick(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice'||s.phase!=='play')return s;if(!Number.isFinite(now)||!Number.isFinite(s.deadlineAt))throw Error('وقت العنكبوت غير صالح');const remaining=Math.max(0,Math.min(600,Math.ceil((s.deadlineAt-now)/1000)));s.timeRemaining=Math.min(Number.isFinite(s.timeRemaining)?Math.max(0,Math.min(600,s.timeRemaining)):600,remaining);if(s.timeRemaining===0){s.phase='over';s.winners=[];s.timedOut=true;}return s;}
function stop(s,now=Date.now()){if(s.variant!=='jawaker-timed-practice')return s;tick(s,now);if(s.phase!=='play')return s;s.phase='over';s.winners=[];s.finishedEarly=true;return s;}
function finish(s){
 if(s.phase!=='play')return s;
 let changed;do{changed=false;for(const p of s.tableau){if(p.length)p.at(-1).up=true;const i=p.length-13;if(i>=0&&rank(p[i])===13&&movable(p,i)){s.completed.push(p.splice(i));changed=true;if(p.length)p.at(-1).up=true;}}}while(changed);
 if(s.completed.length===8){s.phase='over';s.winners=[0];}return s;
}
function move(s,from,index,to,now=Date.now()){if(!canMove(s,from,index,to))throw Error('انقل تسلسلًا مكشوفًا إلى رتبة أعلى بواحد أو عمود فارغ');tick(s,now);if(s.phase!=='play')throw Error('انتهى وقت العنكبوت');snapshot(s);s.tableau[to].push(...s.tableau[from].splice(index));s.moves++;return finish(s);}
function draw(s,now=Date.now()){if(s.phase!=='play'||s.stock.length<10)throw Error('لا يوجد توزيع إضافي');if(s.tableau.some(p=>!p.length))throw Error('املأ الأعمدة الفارغة قبل التوزيع');tick(s,now);if(s.phase!=='play')throw Error('لا يوجد توزيع إضافي');snapshot(s);s.tableau.forEach(p=>p.push({...s.stock.pop(),up:true}));s.moves++;return finish(s);}
function undo(s,now=Date.now()){
 if(s.phase!=='play')return s;
 if(!Array.isArray(s.undos)||!s.undos.length){
  tick(s,now);
  if(s.variant==='jawaker-timed-practice'&&s.phase!=='play')return s;
  throw Error('لا توجد حركة للتراجع');
 }
 // Parse and verify a checkpoint BEFORE consuming history or changing the clock.
 // A malformed local save must not destroy the current 104-card game.
 let prev;
 try{prev=JSON.parse(s.undos.at(-1));}
 catch{throw Error('سجل تراجع العنكبوت غير صالح');}
 if(!prev||typeof prev!=='object'||Array.isArray(prev)||
    Object.prototype.hasOwnProperty.call(prev,'__proto__')||
    prev.kind!=='spider'||prev.phase!=='play'||prev.variant!==s.variant||
    prev.suits!==s.suits||!Number.isSafeInteger(prev.moves)||prev.moves<0||
    !Array.isArray(prev.stock)||!Array.isArray(prev.tableau)||prev.tableau.length!==10||
    prev.tableau.some(p=>!Array.isArray(p))||
    !Array.isArray(prev.completed)||prev.completed.some(p=>!Array.isArray(p)))
  throw Error('سجل تراجع العنكبوت غير صالح');
 const cards=[...prev.stock,...prev.tableau.flat(),...prev.completed.flat()];
 if(cards.length!==104||cards.some(c=>!c||typeof c!=='object'||Array.isArray(c)||
    typeof c.id!=='string'||!c.id||!C.suits.includes(c.s)||
    !Number.isInteger(c.r)||c.r<2||c.r>14||typeof c.up!=='boolean')||
    new Set(cards.map(c=>c.id)).size!==104)
  throw Error('سجل تراجع العنكبوت غير صالح');
 tick(s,now);
 if(s.variant==='jawaker-timed-practice'&&s.phase!=='play')return s;
 const remaining=s.timeRemaining,deadline=s.deadlineAt,undos=s.undos.slice(0,-1);
 for(const key of Object.keys(s))delete s[key];
 Object.assign(s,prev,{undos});
 if(s.variant==='jawaker-timed-practice'){s.timeRemaining=remaining;s.deadlineAt=deadline;}
 return s;
}
function legal(s){const out=[];for(let f=0;f<10;f++)for(let i=0;i<s.tableau[f].length;i++)for(let t=0;t<10;t++)if(canMove(s,f,i,t))out.push({from:f,index:i,to:t});return out;}
const api={create,movable,canMove,move,draw,undo,finish,legal,tick,stop};root.Spider=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/penalties.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const special=c=>c.id==='S12'||c.id==='D10';
function create(o={}){return deal({kind:'penalties',variant:o.variant||'leekha',partner:o.variant!=='bent',scores:[0,0,0,0],history:[],dealer:3,round:0},o.rand);}
function deal(s,rand){s.hands=C.deal(rand);s.round++;s.phase='exchange';s.turn=0;s.exchanges=[null,null,null,null];s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;s.taken=[0,0,0,0];s.delta=[0,0,0,0];s.doubles={};s.minus=[false,false,false,false];s.declared=0;return s;}
function exchange(s,p,ids){if(s.phase!=='exchange'||s.turn!==p||!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||ids.some(id=>!s.hands[p].some(c=>c.id===id)))throw Error('اختار ثلاث أوراق من يدك');s.exchanges[p]=ids;s.turn=(p+1)%4;if(s.exchanges.every(Boolean)){const giving=s.hands.map((h,i)=>h.filter(c=>s.exchanges[i].includes(c.id)));s.hands=s.hands.map((h,i)=>C.sort([...h.filter(c=>!s.exchanges[i].includes(c.id)),...giving[(i+(s.round%2?1:3))%4]]));s.phase=s.variant==='bent'?'declare':'play';s.turn=s.phase==='declare'?0:(s.dealer+1)%4;}return s;}
function declare(s,p,ids=[],minus=false){if(s.phase!=='declare'||s.turn!==p||!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!s.hands[p].some(c=>c.id===id&&special(c))))throw Error('تدبيل غير صالح');ids.forEach(id=>s.doubles[id]=p);s.minus[p]=!!minus;s.declared++;s.turn=(p+1)%4;if(s.declared===4){s.phase='play';s.turn=(s.dealer+1)%4;}return s;}
function legal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];let cards=C.legal(s.hands[p],s.trick);if(s.variant==='leekha'&&s.trick.length&&!s.hands[p].some(c=>c.s===s.trick[0].card.s)&&cards.some(special))cards=cards.filter(special);return cards.map(c=>c.id);}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('اتبع النوع أو طبّق الليخة');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0];s.trick.push({p,card:c});if(s.trick.length===4){s.turn=C.winner(s.trick,null);s.taken[s.turn]++;let v=s.trick.reduce((n,x)=>n+(x.card.id==='S12'?13*(Object.hasOwn(s.doubles,'S12')?2:1):x.card.id==='D10'?10*(Object.hasOwn(s.doubles,'D10')?2:1):x.card.s==='H'?(Object.keys(s.doubles).length===2?2:1):0),0);s.delta[s.turn]+=v*(s.minus[s.turn]?2:1);s.phase='collect';}else s.turn=(p+1)%4;return s;}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.lastTrickWinner=s.turn;s.trick=[];if(s.hands.some(h=>h.length)){s.phase='play';return s;}if(s.variant==='bent')s.delta=s.delta.map((v,p)=>s.taken[p]===0?(s.minus[p]?-20:-10):v);s.scores=s.scores.map((v,p)=>v+s.delta[p]);s.history.push({round:s.round,delta:[...s.delta],scores:[...s.scores]});const lowest=Math.min(...s.scores),bentTie=s.variant==='bent'&&s.scores.filter(v=>v===lowest).length>1;s.phase=Math.max(...s.scores)>=(s.variant==='bent'?151:101)&&!bentTie?'over':'roundEnd';if(s.phase==='over'){const triggered=s.partner?[0,1].filter(t=>s.scores[t]>=101||s.scores[t+2]>=101):[];if(s.partner&&triggered.length===1){const team=1-triggered[0];s.winners=[team,team+2];s.draw=false;}else{const scores=s.partner?[s.scores[0]+s.scores[2],s.scores[1]+s.scores[3]]:s.scores;const min=Math.min(...scores);s.winners=[0,1,2,3].filter(p=>scores[s.partner?p%2:p]===min);s.draw=s.winners.length===4;}}return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return deal(s,rand);}
function bot(s){const p=s.turn;if(s.phase==='exchange')return exchange(s,p,[...s.hands[p]].sort((a,b)=>b.r-a.r).slice(0,3).map(c=>c.id));if(s.phase==='declare')return declare(s,p,[],false);if(s.phase==='collect')return collect(s);if(s.phase==='play'){const ids=legal(s,p);return play(s,p,C.pick(s.hands[p].filter(c=>ids.includes(c.id)),s.trick,null,s.partner,true,p).id);}return s;}
const api={create,exchange,declare,legal,play,collect,next,bot};root.Penalties=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/auction.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const suits=['C','D','H','S','N'],label=s=>s==='N'?'صن':C.symbol[s];
function create(o={}){const variant=o.variant||'estimation',count=variant==='kout6'?6:4;const rand=o.rand||Math.random,randomDealer=variant==='batak'||(variant==='egyptian'&&o.randomDealer===true);if(variant==='batak'&&o.roundLimit!==undefined&&(!Number.isInteger(o.roundLimit)||o.roundLimit<1||o.roundLimit>20))throw Error('عدد جولات باتاك يجب أن يكون بين ١ و٢٠');return deal({kind:'auction',variant,count,partner:['egyptian','kout4','kout6'].includes(variant),dealer:randomDealer?Math.floor(rand()*count):count-1,randomDealer,...(variant==='batak'?{roundLimit:o.roundLimit??5}:{}),target:variant==='egyptian'&&[31,41].includes(o.target)?o.target:31,round:0,scores:Array(['egyptian','kout4','kout6'].includes(variant)?2:4).fill(0),history:[],carry:1},rand);}
function kout(s){return s.variant.startsWith('kout');}
function deck(s){let d=C.deck();if(kout(s)){if(s.count===4)d=d.filter(c=>c.r>=6&&!(c.r===6&&['H','D'].includes(c.s)));d.push({id:'JR',s:'R',r:16,joker:true},{id:'JB',s:'B',r:15,joker:true});}return d;}
function deal(s,rand){const d=C.shuffle(deck(s),rand),n=d.length/s.count;s.hands=Array.from({length:s.count},(_,i)=>C.sort(d.slice(i*n,(i+1)*n)));s.round++;s.phase=s.variant==='estimation'?'dash':'auction';s.turn=(s.dealer+1)%s.count;s.leader=s.turn;s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;s.played=[];s.taken=Array(s.count).fill(0);s.bid=0;s.bidder=null;s.trump=null;s.passes=0;s.multiplier=1;s.compelled=false;s.auctionPassed=[];s.dash=Array(s.count).fill(false);s.bids=Array(s.count).fill(null);s.risk=Array(s.count).fill(0);s.announced=0;s.fixed=s.variant==='estimation'&&s.round>13?['N','S','H','D','C'][s.round-14]:null;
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
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('ورقة غير قانونية');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0];s.trick.push({p,card:c,dead:Boolean(kout(s)&&c.joker&&(!s.trick.length?!jokerLeading(s,c):s.trick.every(x=>x.dead)))});if(s.trick.length===s.count){s.turn=win(s);s.taken[s.turn]++;s.phase='collect';}else s.turn=(p+1)%s.count;return s;}
function end(s){let delta=Array(s.scores.length).fill(0);const team=s.bidder%2,taken=s.partner?s.taken.reduce((n,v,p)=>n+(p%2===team?v:0),0):s.taken[s.bidder];
 if(kout(s)){if(taken>=s.bid)delta[team]=s.bid===9?36:s.bid;else delta[1-team]=s.compelled?5:s.bid*2;}
 else if(s.variant==='egyptian'){if(taken>=s.bid)delta[team]=taken===13?(s.bid===13?26:16):taken;else{delta[team]=s.bid===13?-16:-s.bid;delta[1-team]=13-taken===13?16:13-taken;}delta=delta.map(v=>v*s.multiplier);}
 else if(s.variant==='batak'){delta=s.taken.map((n,p)=>p===s.bidder?(n>=s.bid?n:-s.bid):(s.auctionPassed.includes(p)&&n===0?-s.bid:n));}
 else{const winners=s.bids.map((n,p)=>n===s.taken[p]),won=winners.filter(Boolean).length,over=s.bids.reduce((a,b)=>a+b,0)>13;if(!won){s.carry*=2;}else{
 // All bonus terms are independently additive, including dash-call and risk.
 delta=s.bids.map((n,p)=>{const bonus=(p===s.bidder||n===s.bid?10:0)+(s.risk[p]*10)+(s.dash[p]?(over?25:33):0);return (winners[p]?10+n+bonus+(won===1?10:0):-Math.abs(n-s.taken[p])-bonus-(won===3?10:0))*s.carry;});s.carry=1;}}
 s.scores=s.scores.map((v,p)=>v+delta[p]);s.history.push({round:s.round,delta,taken:[...s.taken],bid:s.bid,trump:s.trump,bids:[...s.bids]});let over=s.variant==='estimation'?s.round>=18:s.variant==='batak'?s.round>=(s.roundLimit??5):s.variant==='egyptian'?Math.max(...s.scores)>=s.target:s.scores.some((v,t)=>v>=101||(v>=51&&s.scores[1-t]===0))||(s.round===1&&s.bid===9&&taken===9);s.phase=over?'over':'roundEnd';if(over){const max=Math.max(...s.scores);s.winners=Array.from({length:s.count},(_,p)=>p).filter(p=>s.scores[s.partner?p%2:p]===max);s.draw=s.winners.length===s.count;}return s;
}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.lastTrickWinner=s.turn;s.played.push(...s.trick.map(x=>x.card));s.trick=[];const n=s.taken.reduce((a,b)=>a+b,0),team=s.bidder%2,taken=s.taken.reduce((a,b,p)=>a+(p%2===team?b:0),0);if(!s.hands.some(h=>h.length)||(kout(s)&&(taken>=s.bid||taken+9-n<s.bid)))return end(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%s.count;return deal(s,rand);}
function bot(s,rand){const p=s.turn;if(s.phase==='collect')return collect(s);if(s.phase==='play'){const opts=s.hands[p].filter(c=>legal(s,p).includes(c.id));const avoid=s.variant==='estimation'&&s.taken[p]>=s.bids[p];const sorted=[...opts].sort((a,b)=>a.r-b.r);const winning=sorted.filter(c=>s.trick.length&&win(s,[...s.trick,{p,card:c}])===p);return play(s,p,(avoid?(sorted.filter(c=>!winning.includes(c)).at(-1)||sorted[0]):winning[0]||sorted[0]).id);}const opts=choices(s,p);if(s.phase==='dash')return act(s,p,'dash:no');if(s.phase==='trump')return act(s,p,[...opts].sort((a,b)=>s.hands[p].filter(c=>c.s===b.id.split(':')[1]).length-s.hands[p].filter(c=>c.s===a.id.split(':')[1]).length)[0].id);if(s.phase==='estimate'){const estimate=Math.max(1,Math.min(s.bid,Math.floor(s.hands[p].filter(c=>c.r>=13).length*.6+s.hands[p].filter(c=>c.s===s.trump).length*.3)));return act(s,p,opts.find(x=>x.id===`estimate:${estimate}:0`)?.id||opts[0].id);}let candidates=opts.filter(x=>x.id.startsWith('bid:'));candidates=candidates.filter(x=>{const [,n,su]=x.id.split(':');let estimate=s.hands[p].filter(c=>c.r>=13||c.joker).length+(s.partner?2:1)+s.hands[p].filter(c=>c.s===su).length*.4;return +n<=Math.max(kout(s)||s.variant==='batak'?5:s.variant==='egyptian'?7:1,estimate);});return act(s,p,candidates.at(-1)?.id||'pass',rand);}
const api={create,choices,act,legal,play,collect,next,bot,end,win,deck};root.Auction=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

;
/* SOURCE src/engines/baloot.js */
(function(root){
'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null);
const normal=[7,8,9,11,12,13,10,14],strong=[7,8,12,13,10,14,9,11],sequence=[7,8,9,10,11,12,13,14];
function create(o={}){return deal({kind:'baloot',variant:o.variant||'baloot',partner:true,dealer:3,round:0,scores:[0,0],history:[]},o.rand);}
function deal(s,rand){const d=C.shuffle(C.deck().filter(c=>c.r>=7),rand);s.hands=Array.from({length:4},()=>C.sort(d.splice(0,5)));s.offer=d.shift();s.stock=d;s.round++;s.phase='buy';s.buyRound=1;s.seen=0;s.turn=(s.dealer+1)%4;s.buyer=null;s.mode=null;s.trump=null;s.ashkal=false;s.multiplier=1;s.closed=false;s.trick=[];s.lastTrick=[];s.lastTrickWinner=null;s.taken=[0,0];s.personalTaken=[0,0,0,0];s.raw=[0,0];s.declarations=[[],[],[],[]];s.projects=[0,0];s.baloot=[0,0];s.declared=0;return s;}
function projectOptions(s,p){const h=s.hands[p],out=[];let k=0;
 for(const suit of C.suits)for(let start=0;start<sequence.length;start++)for(let n=3;n<=5&&start+n<=sequence.length;n++){if(n===5&&s.mode!=='hukm')continue;const run=sequence.slice(start,start+n);if(run.every(r=>h.some(c=>c.s===suit&&c.r===r)))out.push({id:'p'+k++,cards:run.map(r=>suit+r),points:(n===3?2:n===4?5:10)*(s.mode==='hukm'?1:2),rank:n===5?100:n===4?50:20,high:run.at(-1),label:(n===3?'سرا':n===4?'خمسين':'مية')+' '+C.symbol[suit]+' '+C.label({r:run[0]})+'–'+C.label({r:run.at(-1)})});}
 // Jawaker: K-Q-J-10 of one suit is also a 100 project, but only in Hukm.
 if(s.mode==='hukm')for(const suit of C.suits){const ranks=[10,11,12,13];if(ranks.every(r=>h.some(c=>c.s===suit&&c.r===r)))out.push({id:'p'+k++,cards:ranks.map(r=>suit+r),points:10,rank:100,high:13,label:'مية '+C.symbol[suit]+' · ١٠ J Q K'});}
 for(const r of [14])if(h.filter(c=>c.r===r).length===4){let points=s.mode!=='hukm'&&r===14?40:s.mode==='hukm'?10:20;out.push({id:'p'+k++,cards:h.filter(c=>c.r===r).map(c=>c.id),points,rank:points*10,high:r,label:points===40?'أربعمية':'مية'});}
 // Jawaker Tito's 500/600 projects belong only to the buying partnership.
 if(s.mode==='tito'&&s.buyer!==null&&p%2===s.buyer%2)for(const r of [9,11])if(h.filter(c=>c.r===r).length===4){const points=r===9?50:60;out.push({id:'p'+k++,cards:h.filter(c=>c.r===r).map(c=>c.id),points,rank:points*10,high:r,label:r===9?'خمسمية':'ستمية'});}return out;
}
function choices(s,p=s.turn){if(p!==s.turn)return [];const out=[];
 if(s.phase==='buy'){
  out.push({id:'pass',label:s.buyRound===1?'بس':'ولا'});
  if(!s.mode||s.mode==='hukm')out.push({id:'buy:sun',label:'صن'});
  if(s.variant==='tito')out.push({id:'buy:tito',label:'تيتو'});
  if(!s.mode){if(s.buyRound===1)out.push({id:'buy:hukm:'+s.offer.s,label:'حكم '+C.symbol[s.offer.s]});else C.suits.filter(su=>su!==s.offer.s).forEach(su=>out.push({id:'buy:hukm:'+su,label:'حكم ثاني '+C.symbol[su]}));}
  if((p===s.dealer||p===(s.dealer+3)%4)&&(!s.mode||s.mode==='hukm')&&(s.variant!=='tito'||s.buyRound===1))out.push({id:'buy:ashkal',label:'أشكال · الورقة لشريكك'});return out;
 }
 if(s.phase==='confirm')return [{id:'confirm:keep',label:'ثبّت الحكم'},{id:'confirm:sun',label:'حوّل إلى صن'},...(s.variant==='tito'?[{id:'confirm:tito',label:'حوّل إلى تيتو'}]:[])];
 if(s.phase==='double'){
  out.push({id:'double:no',label:'بدون تصعيد'});
  const next=s.multiplier+1;
  if(next===2||next===4){out.push({id:'double:open',label:(next===2?'دبل':'فور')+' مفتوح'});if(s.variant!=='tito')out.push({id:'double:closed',label:(next===2?'دبل':'فور')+' مقفّل'});}else out.push({id:'double:open',label:next===3?'ثري':'قهوة · الفائز يحسم المباراة'});return out;
 }
 if(s.phase==='declare'){
  out.push({id:'declare:',label:'بدون مشاريع'});const all=projectOptions(s,p);
  for(let i=0;i<all.length;i++){out.push({id:'declare:'+all[i].id,label:all[i].label+' · '+all[i].points+' نقاط'});for(let j=i+1;j<all.length;j++)if(!all[i].cards.some(id=>all[j].cards.includes(id)))out.push({id:'declare:'+all[i].id+','+all[j].id,label:all[i].label+' + '+all[j].label+' · '+(all[i].points+all[j].points)+' نقاط'});}return out;
 }return [];
}
function bought(s){const receiver=s.ashkal?(s.buyer+2)%4:s.buyer;s.hands[receiver].push(s.offer);for(let p=0;p<4;p++){s.hands[p].push(...s.stock.splice(0,8-s.hands[p].length));C.sort(s.hands[p]);}s.phase='double';s.turn=(s.buyer+1)%4;s.doubleAsked=0;const allow=s.variant==='tito'||s.mode==='hukm'||(s.scores[s.buyer%2]>100&&s.scores[1-s.buyer%2]<100);if(!allow)beginDeclarations(s);return s;}
function beginDeclarations(s){s.phase='declare';s.turn=(s.dealer+1)%4;s.declared=0;if(s.mode==='hukm')for(let p=0;p<4;p++)if([12,13].every(r=>s.hands[p].some(c=>c.s===s.trump&&c.r===r)))s.baloot[p%2]+=2;return s;}
function declarationSeatOrder(s,player){
 if(s.variant==='tito')return (player-s.dealer+4)%4;
 // Seats increase to the right. Count from the first seat on the dealer's left.
 return (s.dealer+3-player)%4;
}
function act(s,p,id){if(!choices(s,p).some(x=>x.id===id))throw Error('خيار غير متاح');const [type,value,suit]=id.split(':');
 if(s.phase==='buy'){
  if(type==='buy'){s.buyer=p;s.mode=value==='ashkal'?'sun':value;s.ashkal=value==='ashkal';s.trump=value==='hukm'?suit:null;if(s.mode==='tito'||s.mode==='sun'&&s.variant!=='tito')return bought(s);}
  s.seen++;s.turn=(p+1)%4;if(s.seen===4){if(s.buyer!==null){if(s.mode==='hukm'){s.phase='confirm';s.turn=s.buyer;return s;}return bought(s);}if(s.buyRound===2){s.dealer=(s.dealer+1)%4;return deal(s);}s.buyRound=2;s.seen=0;}return s;
 }
 if(s.phase==='confirm'){if(value!=='keep'){s.mode=value;s.trump=null;}return bought(s);}
 if(s.phase==='double'){
  if(value==='no'){if(s.multiplier===1&&s.doubleAsked===0){s.doubleAsked++;s.turn=(p+2)%4;return s;}return beginDeclarations(s);}
  s.multiplier++;if(s.multiplier===2||s.multiplier===4)s.closed=value==='closed';if(s.multiplier===5)return beginDeclarations(s);s.turn=s.multiplier%2===0?s.buyer:(s.buyer+1)%4;return s;
 }
 if(s.phase==='declare'){
  const ids=value?value.split(','):[];s.declarations[p]=projectOptions(s,p).filter(x=>ids.includes(x.id));s.declared++;s.turn=(p+1)%4;
  if(s.declared===4){const all=s.declarations.flatMap((a,p)=>a.map(x=>({...x,p}))).sort((a,b)=>b.rank-a.rank||b.high-a.high||declarationSeatOrder(s,a.p)-declarationSeatOrder(s,b.p));if(all.length){const t=all[0].p%2;s.projects[t]=s.declarations.reduce((n,a,p)=>n+(p%2===t?a.reduce((x,v)=>x+v.points,0):0),0);}s.phase='play';s.turn=s.buyer;}return s;
 }return s;
}
function power(s,c){return (s.mode==='tito'||s.mode==='hukm'&&c.s===s.trump?strong:normal).indexOf(c.r);}
function win(s,trick=s.trick){const led=trick[0].card.s;return trick.reduce((best,x)=>{const a=(x.card.s===s.trump?100:x.card.s===led?50:0)+power(s,x.card),b=(best.card.s===s.trump?100:best.card.s===led?50:0)+power(s,best.card);return a>b?x:best;}).p;}
function legal(s,p=s.turn){if(s.phase!=='play'||p!==s.turn)return [];let h=s.hands[p],opts=C.legal(h,s.trick);if(!s.trick.length&&s.closed&&s.mode==='hukm'&&h.some(c=>c.s!==s.trump))opts=h.filter(c=>c.s!==s.trump);if(s.trick.length&&win(s)%2!==p%2){if(s.mode==='hukm'&&!h.some(c=>c.s===s.trick[0].card.s)&&h.some(c=>c.s===s.trump))opts=h.filter(c=>c.s===s.trump);if(s.mode==='tito'||s.mode==='hukm'&&opts.some(c=>c.s===s.trump)){const higher=opts.filter(c=>win(s,[...s.trick,{p,card:c}])===p);if(higher.length)opts=higher;}}return opts.map(c=>c.id);}
function value(s,c){return (s.mode==='tito'||s.mode==='hukm'&&c.s===s.trump?{9:14,10:10,11:20,12:3,13:4,14:11}:{10:10,11:2,12:3,13:4,14:11})[c.r]||0;}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('اتبع نوع الورقة وقواعد الحكم');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0];s.trick.push({p,card:c});if(s.trick.length===4){s.turn=win(s);s.taken[s.turn%2]++;if(Array.isArray(s.personalTaken))s.personalTaken[s.turn]++;s.raw[s.turn%2]+=s.trick.reduce((n,x)=>n+value(s,x.card),0);s.phase='collect';}else s.turn=(p+1)%4;return s;}
function rounded(s,n){const r=n%10;if(s.mode==='hukm')return Math.floor(n/10)+(r>5?1:0);const half=s.mode==='tito'?4:5;return Math.floor(n/10)*2+(r===half?1:r>half?2:0);}
function end(s){s.raw[s.turn%2]+=10;const t=s.buyer%2,bonus=s.projects.map((v,i)=>v+s.baloot[i]),strength=s.raw.map((v,i)=>v+bonus[i]*(s.mode==='hukm'?10:5));const won=s.mode==='tito'?strength[t]>=strength[1-t]:strength[t]>strength[1-t],winner=won?t:1-t;const total=s.mode==='hukm'?16:s.mode==='tito'?52:26;let delta=s.raw.map((n,i)=>rounded(s,n)+bonus[i]);
 if(!won||s.multiplier>1){delta=[0,0];delta[winner]=(total+bonus.reduce((a,b)=>a+b,0))*(s.multiplier===5?1:s.multiplier);}
 const sweep=s.taken.findIndex(n=>n===8);if(sweep>=0){delta=[0,0];delta[sweep]=((s.mode==='tito'?88:s.mode==='hukm'?25:44)+bonus[sweep])*(s.multiplier===5?1:s.multiplier);}
 s.scores=s.scores.map((v,i)=>v+delta[i]);s.history.push({round:s.round,delta,mode:s.mode,raw:[...s.raw],projects:[...s.projects],multiplier:s.multiplier});s.phase=s.multiplier===5||Math.max(...s.scores)>=(s.variant==='tito'?252:152)?'over':'roundEnd';if(s.phase==='over'){const w=s.multiplier===5?(sweep>=0?sweep:winner):s.scores[0]===s.scores[1]?null:s.scores[0]>s.scores[1]?0:1;s.winners=w===null?[0,1,2,3]:[w,w+2];s.draw=w===null;}return s;}
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.lastTrickWinner=s.turn;s.trick=[];if(!s.hands.some(h=>h.length))return end(s);s.phase='play';return s;}
function next(s,rand){if(s.phase!=='roundEnd')throw Error('الجولة لم تنته');s.dealer=(s.dealer+1)%4;return deal(s,rand);}
function bot(s){const p=s.turn;if(s.phase==='collect')return collect(s);if(s.phase==='play'){const options=s.hands[p].filter(c=>legal(s,p).includes(c.id)).sort((a,b)=>power(s,a)-power(s,b));const winning=options.filter(c=>s.trick.length&&win(s,[...s.trick,{p,card:c}])===p);return play(s,p,(s.trick.length&&win(s)%2===p%2?options[0]:winning[0]||options[0]).id);}const options=choices(s,p);if(s.phase==='double')return act(s,p,'double:no');if(s.phase==='confirm')return act(s,p,'confirm:keep');if(s.phase==='declare'){const rated=options.map(x=>({x,score:x.id.split(':')[1].split(',').reduce((n,id)=>n+(projectOptions(s,p).find(v=>v.id===id)?.points||0),0)})).sort((a,b)=>b.score-a.score);return act(s,p,rated[0].x.id);}if(s.phase==='buy'){const h=s.hands[p],pick=options.find(x=>x.id==='buy:tito'&&h.filter(c=>c.r===11||c.r===9).length>=2)||options.find(x=>x.id==='buy:sun'&&h.filter(c=>c.r>=13||c.r===10).length>=3)||options.find(x=>x.id.startsWith('buy:hukm:')&&h.filter(c=>c.s===x.id.split(':')[2]).length>=2);return act(s,p,pick?.id||options[0].id);}return s;}
const api={create,choices,act,legal,play,collect,next,bot,projectOptions,rounded,end,win,value};root.Baloot=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
