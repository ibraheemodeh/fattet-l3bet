(function(root){
'use strict';
const C=root.Cards||(typeof require==='function'?require('./cards.js'):null);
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
  s.dealer=dealer;s.round++;s.hands=hands;s.trick=[];s.lastTrick=[];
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
function collect(s){if(s.phase!=='collect')throw Error('لا توجد لمة');s.lastTrick=[...s.trick];s.trick=[];if(s.hands.every(h=>!h.length))return scoreRound(s);s.phase='play';return s;}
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
