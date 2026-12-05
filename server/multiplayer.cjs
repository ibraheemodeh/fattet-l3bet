'use strict';
/*
 * Four-game authoritative online-room service (MVP).
 * Requires Node 22+. Run: node server/multiplayer.cjs
 * Rooms are RAM-only unless ROOMS_FILE points to a protected JSON checkpoint.
 * No account login, matchmaking, production scale guarantees or wager features.
 */
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const Tarneeb=require('../src/engines/tarneeb.js');
const Individual=require('../src/engines/individual.js');
const Trix=require('../src/engines/trix.js');
const ENGINES=Object.freeze({tarneeb:Tarneeb,syrian:Individual,'400':Individual,'trix-complex':Trix});
const NAMES=Object.freeze({tarneeb:'طرنيب',syrian:'طرنيب سوري 41','400':'400','trix-complex':'تركس كمبلكس'});
const PAGE=fs.readFileSync(path.join(__dirname,'../multiplayer/index.html'),'utf8');
const secureRandom=()=>crypto.randomInt(0x100000000)/0x100000000;
const ROOM_LIMIT=200,MAX_BODY=4096,TTL=6*60*60*1000;
const ABUSE_WINDOW_MS=60_000;
// Per physical connection IP. Do NOT trust client-supplied X-Forwarded-For.
// These limits defend open lobby and guessing; normal authenticated game
// actions are not capped by a low per-IP rate, since NAT rooms share an IP.
const ABUSE_LIMITS=Object.freeze({create:24,join:96,unauthorized:40});
function error(status,message){const e=new Error(message);e.status=status;return e;}
function json(res,status,body){const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};if(status===429)headers['retry-after']='60';res.writeHead(status,headers);res.end(JSON.stringify(body));}
function validName(s){if(typeof s!=='string')throw error(400,'اسم اللاعب مطلوب');const n=s.trim().replace(/[\x00-\x1f\x7f]/g,'').slice(0,28);if(!n)throw error(400,'اسم اللاعب فارغ');return n;}
function body(req){return new Promise((resolve,reject)=>{const chunks=[];let len=0,tooLarge=false;req.on('data',d=>{if(tooLarge)return;len+=d.length;if(len>MAX_BODY){tooLarge=true;reject(error(413,'بيانات كثيرة'));return;}chunks.push(d)});req.on('end',()=>{if(tooLarge)return;try{const x=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');if(!x||Array.isArray(x)||typeof x!=='object')throw Error('bad');resolve(x)}catch{reject(error(400,'JSON غير صالح'))}});req.on('error',reject);});}
function clone(v){return JSON.parse(JSON.stringify(v));}
function init(room){
 const opts=room.game==='tarneeb'?{randomDealer:true,target:room.target,rand:secureRandom}:
   room.game==='trix-complex'?{variant:room.game,complex:true,partner:false,closedDoubling:true,rand:secureRandom}:
   {variant:room.game,randomDealer:true,rand:secureRandom};
 room.state=ENGINES[room.game].create(opts);
 room.state.names=room.seats.map(s=>s.name);
 room.status='playing';
}
function advance(room){
 if(room.status!=='playing')return;
 const s=room.state,engine=ENGINES[room.game];
 for(let i=0;i<5000;i++){
   if(s.phase==='over'){room.status='finished';return;}
   if(s.phase==='roundEnd')return;
   if(s.phase==='collect'){engine.collect(s);continue;}
   if(!room.seats[s.turn]?.bot)return;
   engine.bot(s,secureRandom);
 }
 throw error(500,'توقفت محاكاة اللاعبين الآليين عند الحد الآمن');
}
function view(room,seat){
 const state=room.state?clone(room.state):null;
 let legal=[],eligible=[];
 if(state){
   state.handCounts=state.hands.map(h=>h.length);
   state.hands=state.hands.map((h,i)=>i===seat?h:[]);
   // No hidden doubled choices may be returned to any client.
   delete state.pendingDoubles;
   if(state.phase==='double'&&state.closedDoubling)state.doubles={};
   const s=room.state,e=ENGINES[room.game];
   if(s.turn===seat&&['play','sequence'].includes(s.phase))legal=e.legal(s,seat);
   if(s.turn===seat&&s.phase==='double'&&room.game==='trix-complex')
     eligible=e.eligible(s,seat).map(c=>c.id);
 }
 return {code:room.code,game:room.game,label:NAMES[room.game],status:room.status,
   revision:room.revision,seat,seats:room.seats.map((s,i)=>s?{seat:i,name:s.name,bot:s.bot}:null),
   state,legal,eligible,host:seat===0};
}
function action(room,seat,a){
 const s=room.state,e=ENGINES[room.game];
 if(room.status!=='playing'||!s)throw error(409,'اللعبة لم تبدأ');
 if(typeof a.type!=='string')throw error(400,'حركة غير صالحة');
 if(a.type==='next'){
   // The room owner alone advances between rounds. Without this check any
   // authenticated guest could skip the shared scoreboard for other players.
   if(seat!==0)throw error(403,'صاحب الغرفة فقط يمكنه بدء الجولة التالية');
   if(s.phase!=='roundEnd')throw error(409,'لا يمكن بدء الجولة التالية');
   e.next(s,secureRandom);return;
 }
 if(s.turn!==seat)throw error(403,'ليس دورك');
 switch(a.type){
  case 'bid':
    if(s.phase!=='bid')throw error(409,'ليست مرحلة المزايدة');
    e.bid(s,seat,a.value,secureRandom);break;
  case 'trump':
    if(s.phase!=='trump')throw error(409,'ليست مرحلة الطرنيب');
    e.trump(s,seat,a.value);break;
  case 'contract':
    if(room.game!=='trix-complex'||s.phase!=='contract')throw error(409,'ليست مرحلة اختيار العقد');
    e.choose(s,seat,a.value);break;
  case 'double':
    if(room.game!=='trix-complex'||s.phase!=='double')throw error(409,'ليست مرحلة التدبيل');
    e.double(s,seat,a.cards);break;
  case 'card':
    if(!['play','sequence'].includes(s.phase))throw error(409,'ليست مرحلة رمي الورق');
    e.play(s,seat,a.value);break;
  case 'pass':
    if(room.game!=='trix-complex'||s.phase!=='sequence')throw error(409,'التمرير غير متاح');
    e.pass(s,seat);break;
  default:throw error(400,'حركة غير معروفة');
 }
}
function createApp(options={}){
 const rooms=new Map();
 const abuse=new Map();
 const limits={...ABUSE_LIMITS,...(options.abuseLimits||{})};
 function meter(req,scope){
   const limit=limits[scope];
   if(!Number.isSafeInteger(limit)||limit<1)throw Error('invalid abuse limit '+scope);
   const now=Date.now(),key=scope+'|'+(req.socket.remoteAddress||'unknown');
   let item=abuse.get(key);
   if(!item||now>=item.until){item={until:now+ABUSE_WINDOW_MS,count:0};abuse.set(key,item)}
   if(item.count>=limit)throw error(429,'طلبات كثيرة؛ حاول لاحقًا');
   item.count++;
   // Small opportunistic garbage collection: no persistent timer required.
   if(abuse.size>5000)for(const [id,entry] of abuse){
     if(now>=entry.until)abuse.delete(id);
   }
 }
 function requireSameOrigin(req){
   // An Origin header from a browser must match the public Host forwarded
   // by the HTTPS reverse proxy. A raw cross-site form POST is not allowed.
   const header=req.headers.origin;
   if(header===undefined)return;
   let url;
   try{url=new URL(header)}catch{throw error(403,'مصدر الطلب غير مسموح')}
   if(!['http:','https:'].includes(url.protocol)||
      url.host!==(req.headers.host||'')||
      url.username||url.password)throw error(403,'مصدر الطلب غير مسموح');
 }
 const savePath=options.savePath===undefined?process.env.ROOMS_FILE:options.savePath;
 // This single-process checkpoint is suitable for staging. Production
 // multi-instance rooms require a transactional shared database.
 function persist(){
  if(!savePath)return;
  const parent=path.dirname(savePath);
  fs.mkdirSync(parent,{recursive:true,mode:0o700});
  const tmp=savePath+'.'+process.pid+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify([...rooms.values()]),{mode:0o600});
  fs.renameSync(tmp,savePath);
 }
 if(savePath&&fs.existsSync(savePath)){
  const raw=JSON.parse(fs.readFileSync(savePath,'utf8'));
  if(!Array.isArray(raw))throw Error('ROOMS_FILE must contain room array');
  for(const item of raw){
   if(!item||typeof item.code!=='string'||!Object.hasOwn(ENGINES,item.game)||
      !Array.isArray(item.seats)||item.seats.length!==4)continue;
   if(Date.now()-item.lastActive<=TTL)rooms.set(item.code,item);
  }
 }
 function lookup(code){const room=rooms.get(code);if(!room||Date.now()-room.lastActive>TTL){
  if(room){rooms.delete(code);persist();}
  throw error(404,'الغرفة غير موجودة أو انتهت');
 }return room;}
 function auth(room,session,req){
   const i=room.seats.findIndex(s=>s&&!s.bot&&s.token===session);
   if(i<0){meter(req,'unauthorized');throw error(401,'رمز اللاعب غير صحيح')}
   return i;
 }
 function touch(room){room.lastActive=Date.now();}
 async function handler(req,res){
   try{
     const url=new URL(req.url,'http://localhost');
     if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'",'referrer-policy':'no-referrer'});res.end(PAGE);return;}
     if(req.method==='GET'&&url.pathname==='/api/health'){json(res,200,{ok:true,rooms:rooms.size,games:Object.keys(ENGINES)});return;}
     if(req.method!=='POST')throw error(404,'المسار غير موجود');
     requireSameOrigin(req);
     // Stop cross-site simple form submissions and unexpected payload types.
     if(!/^application\/json(?:\s*;|\s*$)/i.test(req.headers['content-type']||''))
       throw error(415,'نوع البيانات يجب أن يكون JSON');
     const a=await body(req);
     if(url.pathname==='/api/rooms'){
       meter(req,'create');
       if(!Object.hasOwn(ENGINES,a.game))throw error(400,'اختار إحدى الألعاب الأربع');
       if(rooms.size>=ROOM_LIMIT){
         for(const [k,v] of rooms)if(Date.now()-v.lastActive>TTL)rooms.delete(k);
         if(rooms.size>=ROOM_LIMIT)throw error(503,'الغرف ممتلئة');
       }
       let code;do{code=crypto.randomBytes(4).toString('hex').slice(0,6).toUpperCase()}while(rooms.has(code));
       const name=validName(a.name),session=crypto.randomBytes(24).toString('hex');
       const room={code,game:a.game,target:[31,41,61].includes(a.target)?a.target:31,
         seats:[{name,token:session,bot:false},null,null,null],status:'waiting',
         revision:1,state:null,createdAt:Date.now(),lastActive:Date.now()};
       rooms.set(code,room);persist();json(res,201,{session,...view(room,0)});return;
     }
     const match=/^\/api\/rooms\/([A-F0-9]{6})\/(join|view|start|action)$/.exec(url.pathname);
     if(!match)throw error(404,'المسار غير موجود');
     const room=lookup(match[1]),cmd=match[2];
     if(cmd==='join'){
       meter(req,'join');
       if(room.status!=='waiting')throw error(409,'بدأت الغرفة بالفعل');
       const seat=room.seats.findIndex(s=>s===null);
       if(seat<0)throw error(409,'الغرفة ممتلئة');
       const session=crypto.randomBytes(24).toString('hex');
       room.seats[seat]={name:validName(a.name),token:session,bot:false};
       room.revision++;touch(room);persist();json(res,200,{session,...view(room,seat)});return;
     }
     const seat=auth(room,a.session,req);
     if(cmd==='view'){json(res,200,view(room,seat));return;}
     if(cmd==='start'){
       if(seat!==0)throw error(403,'صاحب الغرفة فقط يملك بدء اللعب');
       if(room.status!=='waiting')throw error(409,'بدأت المباراة');
       if(a.bots===true)for(let i=0;i<4;i++)if(!room.seats[i])room.seats[i]={name:'كمبيوتر '+i,bot:true};
       if(room.seats.some(x=>!x))throw error(409,'أكمل الأربعة مقاعد أو اختر إضافة بوتات');
       init(room);advance(room);room.revision++;touch(room);persist();json(res,200,view(room,seat));return;
     }
     if(!Number.isSafeInteger(a.revision)||a.revision!==room.revision)
       throw error(409,'المباراة تغيرت؛ حدث الصفحة قبل إعادة الحركة');
     if(room.seats[seat].bot)throw error(403,'لا يمكنك اللعب عن البوت');
     try{action(room,seat,a);}catch(e){if(e.status)throw e;throw error(422,e.message)}
     advance(room);room.revision++;touch(room);persist();json(res,200,view(room,seat));
   }catch(e){
     if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'خطأ خادم غير متوقع'});
   }
 }
 const server=http.createServer(handler);
 server.requestTimeout=15000;
 return {server,rooms};
}
if(require.main===module){
 const port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1';
 createApp().server.listen(port,host,()=>console.log('Fattet multiplayer ready at http://'+host+':'+port));
}
module.exports={createApp,ENGINES};
