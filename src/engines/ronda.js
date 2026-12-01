(function(root){'use strict';const C=root.Cards||(typeof require==='function'?require('./cards'):null),ranks=[1,2,3,4,5,6,7,10,11,12];
function deck(){return C.suits.flatMap(s=>ranks.map(r=>({id:s+r,s,r,ronda:true})));}
function create(o={}){const stock=C.shuffle(deck(),o.rand),table=[];for(let i=stock.length-1;i>=0&&table.length<4;i--)if(!table.some(c=>c.r===stock[i].r))table.push(stock.splice(i,1)[0]);const s={kind:'ronda',phase:'play',turn:0,dealer:1,stock,table,hands:[[],[]],captured:[[],[]],scores:[0,0],bonus:[0,0],last:null,lastCapture:null,chain:null,moves:0};return deal(s);}
function deal(s){for(let p=0;p<2;p++)s.hands[p]=s.stock.splice(0,3);return s;}
function capture(s,c){const out=[];let r=ranks.indexOf(c.r);if(!s.table.some(x=>x.r===c.r))return [];while(r<ranks.length){const found=s.table.filter(x=>x.r===ranks[r]);if(!found.length)break;out.push(...found.map(x=>x.id));r++;}return out;}
function legal(s,p=s.turn){return p===s.turn&&s.phase==='play'?s.hands[p].map(c=>c.id):[];}
function play(s,p,id){if(!legal(s,p).includes(id))throw Error('ليست ورقتك');const c=s.hands[p].splice(s.hands[p].findIndex(c=>c.id===id),1)[0],chain=s.chain;let picked=[],bonus=0,n=0;
 if(chain&&chain.rank===c.r&&chain.p!==p&&chain.count<4){n=chain.count+1;const prior=chain.ids.map(id=>s.captured[chain.p].find(x=>x.id===id)).filter(Boolean);s.captured[chain.p]=s.captured[chain.p].filter(x=>!chain.ids.includes(x.id));s.bonus[chain.p]-=chain.bonus;picked=[...prior,c];bonus=n===3?5:10;}
 else{const ids=capture(s,c);if(ids.length){picked=[c,...s.table.filter(x=>ids.includes(x.id))];s.table=s.table.filter(x=>!ids.includes(x.id));if(s.last?.p!==p&&s.last?.card.r===c.r&&ids.includes(s.last.card.id)){n=2;bonus=1;}if(!s.table.length)bonus++;}else s.table.push(c);}
 if(picked.length){s.captured[p].push(...picked);s.bonus[p]+=bonus;s.lastCapture={p,card:c};s.chain=n?{p,rank:c.r,count:n,ids:picked.map(x=>x.id),bonus}:null;}else s.chain=null;
 s.last={p,card:c,picked:picked.map(x=>x.id),bonus};s.moves++;s.turn=1-p;if(s.hands.every(h=>!h.length)){if(s.stock.length)deal(s);else{const taker=s.lastCapture?.p??s.dealer;s.captured[taker].push(...s.table);s.table=[];if(s.last?.p===s.dealer){const didCapture=Boolean(s.last.picked?.length);if(didCapture&&s.last.card.r===12)s.bonus[s.dealer]+=5;else if(!didCapture||s.last.card.r===1)s.bonus[1-s.dealer]+=5;}s.scores=s.captured.map((a,p)=>a.length+s.bonus[p]);s.phase='over';s.winners=s.scores[0]===s.scores[1]?[0,1]:[s.scores[0]>s.scores[1]?0:1];s.draw=s.winners.length===2;}}return s;}
function choices(s,p=s.turn){return legal(s,p).map(id=>{const c=s.hands[p].find(x=>x.id===id);return {id,label:c.r+' '+C.symbol[c.s]+' · '+(capture(s,c).length?'خذ '+capture(s,c).length+' أوراق':'ضع على الطاولة')};});}
function act(s,p,id){return play(s,p,id);}
function bot(s,rand){const h=s.hands[s.turn],score=c=>capture(s,c).length+(s.chain?.rank===c.r?10:0)+(rand?rand():Math.random())*.1;return play(s,s.turn,[...h].sort((a,b)=>score(b)-score(a))[0].id);}
const api={create,deck,capture,legal,play,choices,act,bot};root.Ronda=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
