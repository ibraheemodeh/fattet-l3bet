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
