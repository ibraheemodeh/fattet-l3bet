'use strict';
const { test }=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const catalog=require('../src/catalog');
const machine=require('../docs/jawaker-50-acceptance-machine-register.json');
const games=machine.games;
const shaRE=/^[0-9a-f]{40}$/;
const gates=['officialRulesSource','independentRulesOracle','realBotWebOnChromiumAndEdge'];
const evidenceSHA=g=>[
 g.acceptanceSourceSha,
 g.evidence?.verifiedSha,g.evidence?.browserSourceSha,g.evidence?.sourceBrowserSha,
 g.evidence?.sourceSha,g.evidence?.testedGameplaySha
].find(x=>typeof x==='string'&&shaRE.test(x));
test('Machine register: exactly the 50 distinct catalog variants in stable order',()=>{
 assert.equal(games.length,50);
 assert.equal(catalog.length,50);
 assert.deepEqual(games.map(g=>g.number),Array.from({length:50},(_,i)=>i+1));
 assert.deepEqual(games.map(g=>g.id),catalog.map(g=>g.id));
 assert.equal(new Set(games.map(g=>g.id)).size,50);
});
test('Machine register: offline approval is backed by all required local gates and a reference',()=>{
 for(const g of games){
  assert.equal(typeof g.offlineAccepted,'boolean','offlineAccepted type '+g.number);
  assert.equal(typeof g.fullAccepted,'boolean','fullAccepted type '+g.number);
  assert.equal(typeof g.checks,'object','checks missing '+g.number);
  assert.match(g.referenceUrl,/^https:\/\/blog\.jawaker\.com\/(?:en\/)?[^?# ]+\/$/,'official url '+g.number);
  assert.ok(Array.isArray(g.requiredGates)&&g.requiredGates.length>0,'required gates missing '+g.number);
  for(const gate of gates)assert.ok(Object.hasOwn(g.checks,gate),'local gate missing '+g.number+' '+gate);
  if(g.offlineAccepted){
   assert.equal(g.status,'FINAL_ACCEPTED_OFFLINE_WEB','misleading status '+g.number);
   for(const gate of g.requiredGates)assert.equal(g.checks[gate],true,'failed offline gate '+g.number+' '+gate);
  }
  if(g.status==='FINAL_ACCEPTED_OFFLINE_WEB')assert.equal(g.offlineAccepted,true);
 }
});
test('Machine register: acceptance has a reproducible SHA and named actual QA proof',()=>{
 for(const g of games){
  if(!g.offlineAccepted)continue;
  const pinned=evidenceSHA(g);
  assert.ok(pinned,'historical acceptance lacks source SHA '+g.number+' '+g.id);
  const references=JSON.stringify({evidence:g.evidence||{},acceptanceWorkflow:g.acceptanceWorkflow||null});
  assert.match(references,/https:\/\/github\.com\/ibraheemodeh\/fattet-l3bet\/actions\/runs\/\d+/,'missing CI run '+g.number);
  if(g.evidence?.report){
   assert.ok(!path.isAbsolute(g.evidence.report),'report must be a relative path');
   const report=path.resolve(__dirname,'..',g.evidence.report);
   assert.ok(report.startsWith(path.resolve(__dirname,'..')+path.sep),'report traverses repository');
   assert.ok(fs.existsSync(report),'missing report '+g.number+' '+g.evidence.report);
  }
 }
});
test('Machine register: full parity may never be inferred from offline gates',()=>{
 assert.deepEqual(machine.finalAcceptanceRequires,[
  'officialRulesSource','independentRulesOracle','realBotWebOnChromiumAndEdge',
  'fourHumanCompleteMatchStaging','oneToThreeHumanMixedMatchesStaging',
  'stagingRebootReconnect','secureHostedHttpsPublic','externalNetworkFourClients',
  'productionAbuseAndLoadQA','finalHumanUXSignoff'
 ]);
 for(const g of games){
  if(g.fullAccepted){
   for(const gate of machine.finalAcceptanceRequires)assert.equal(g.checks[gate],true,'full false positive '+g.number+' '+gate);
  }else if(machine.finalAcceptanceRequires.every(gate=>g.checks[gate]===true)){
   assert.fail('all full gates complete but game not accepted '+g.number);
  }
 }
});
test('Machine register: current scoped policy cannot claim queued final games or online parity',()=>{
 assert.equal(games.filter(g=>g.offlineAccepted).length,50);
 assert.equal(games.filter(g=>g.fullAccepted).length,0);
 // Historical and current wording must both describe the same audited scope.
 // The structured ledger counts and gate assertions above remain authoritative.
 assert.match(machine.policy,/(?:all 50 named game variants|50\/50 historical scoped local\/offline web variants accepted)/i);
 assert.match(machine.policy,/(?:fullAccepted remains false for all 50|All 50 fullAccepted values remain false)/i);
 assert.doesNotMatch(machine.policy,/Games48.?50 queued|Games48.?50 not yet/i);
 for(const n of [48,49,50]){
  const g=games[n-1];
  assert.match(g.acceptanceSourceSha,shaRE);
  assert.equal(g.evidence.fullRepoRegressionStatus,'SUCCESS');
  assert.ok(g.unverifiedMechanics?.length>=2,'unverified rule caveat missing '+n);
 }
});

test('Human acceptance matrix must match the machine ledger for all 50 entries',()=>{
 const document=fs.readFileSync(path.resolve(__dirname,'../docs/JAWAKER_50_GAMES_OFFICIAL_RULES_FULL_ACCEPTANCE_REGISTER_20261129.md'),'utf8');
 const lines=document.split(/\r?\n/).filter(line=>/^\|\s*(?:0?[1-9]|[1-4]\d|50)\s*\|/.test(line));
 assert.equal(lines.length,50,'human register is missing or duplicating named game rows');
 for(const game of games){
  const line=lines[game.number-1];
  const cols=line.split('|');
  assert.equal(Number(cols[1].trim()),game.number,'human register has unsorted games');
  assert.ok(cols[2].includes('(\x60'+game.id+'\x60)'),'human register ID mismatch '+game.number);
  assert.ok(cols[4].includes('\x60'+game.status+'\x60'),'human register status contradicts machine '+game.number);
 }
});

test('Registry freshness: Batak configurable rounds are implemented, evidenced, and not labelled missing',()=>{
 const Auction=require('../src/engines/auction.js');
 const {harness}=require('./harness.cjs');
 const game=games[43];
 assert.equal(game.id,'batak');
 assert.equal(game.fullAccepted,false,'local Batak duration does not prove online Jawaker parity');
 assert.ok(game.unverifiedMechanics.every(x=>!/has not been verified or implemented|not implemented in the offline UI/i.test(x)),
  'Batak machine register falsely claims selectable rounds are not built');
 assert.match(game.evidence.configurableRoundLocalRegression.url,/\/actions\/runs\/46714549502$/);
 assert.match(game.evidence.configurableRoundLocalRegression.testSha,shaRE);
 assert.match(game.evidence.configurableRoundLocalRegression.releaseGate,/\/actions\/runs\/46722812211$/);
 for(const rounds of [1,3,5,10])assert.equal(Auction.create({variant:'batak',roundLimit:rounds,rand:()=>0.42}).roundLimit,rounds);
 const h=harness();
 h.click('[data-page="library"]');
 h.click('[data-launch="batak"]');
 assert.equal(h.state().roundLimit,5);
 for(const n of [1,3,5,10])assert.ok(h.document.querySelector('[data-batak-rounds="'+n+'"]'),'missing Batak UI selector '+n);
 assert.deepEqual(h.errors,[]);
});
test('Registry freshness: Chess latest source-pinned browsers and oracle must not claim pending proof',()=>{
 const game=games[35];
 assert.equal(game.id,'chess');
 assert.equal(game.fullAccepted,false,'Chess local CPU CI is not online multiplayer acceptance');
 assert.ok(game.unverifiedMechanics.every(x=>!/No source-pinned 3\/3 GitHub CI pass yet/i.test(x)),
  'Chess CI was proven successful and must not be misreported as missing');
 assert.match(game.evidence.latestOfflineCIExactSha,shaRE);
 assert.match(game.evidence.latestThreeJobCI,/\/actions\/runs\/46722812150$/);
 assert.match(game.evidence.latestIndependentOracleCI,/\/actions\/runs\/46722812167$/);
});
