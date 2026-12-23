'use strict';
const fs = require('node:fs');
const roles = require('./roles.json');
const sha = /^[0-9a-f]{40}$/;
const text = v => typeof v === 'string' && v.trim().length > 0;
const flags = ['gameWrites', 'merge', 'deploy', 'release', 'purchase', 'scheduledExecution', 'autonomousCodeWrites', 'ownerApproved'];
function validateRun(run) {
  const errors = [];
  const requireCondition = (ok, message) => { if (!ok) errors.push(message); };
  requireCondition(run && typeof run === 'object' && !Array.isArray(run), 'Expected an object');
  if (!run || typeof run !== 'object' || Array.isArray(run)) return {ok:false, errors};
  requireCondition(run.schemaVersion === 1 && run.repository === 'ibraheemodeh/fattet-l3bet' && run.branch === 'brain/independent-lab', 'Invalid lab scope');
  requireCondition(typeof run.sourceSha === 'string' && sha.test(run.sourceSha) && !/^0{40}$/.test(run.sourceSha), 'Invalid pinned source SHA');
  requireCondition(text(run.task) && run.tasks === 1, 'Exactly one task required');
  requireCondition(run.mode === 'manual-hosted-session', 'Only manual hosted reports allowed');
  requireCondition(run.separatePaidApiCalls === 0, 'Separate paid API calls forbidden');
  for (const key of flags) requireCondition(run[key] === false, 'Prohibited or missing flag: '+key);
  requireCondition(Number.isInteger(run.correctionRounds) && run.correctionRounds >= 0 && run.correctionRounds <= roles.maxCorrectionRounds, 'Invalid correction rounds');
  requireCondition(Array.isArray(run.reports) && run.reports.length >= 2 && run.reports.length <= roles.maxSpecialistsPerRun, 'Expected 2-6 specialist reports');
  requireCondition(Number.isInteger(run.peakConcurrentSpecialists) && run.peakConcurrentSpecialists >= 1 && run.peakConcurrentSpecialists <= roles.maxConcurrentSpecialists && run.peakConcurrentSpecialists <= (Array.isArray(run.reports) ? run.reports.length : 0), 'Invalid concurrency claim');
  const known = new Set(roles.roles.map(r=>r.id)), seen = new Set();
  for (const r of Array.isArray(run.reports) ? run.reports : []) {
    if (!r || typeof r !== 'object') { errors.push('Invalid report'); continue; }
    requireCondition(known.has(r.role) && !seen.has(r.role), 'Unknown or duplicate role: '+r.role);
    seen.add(r.role);
    requireCondition(r.sourceSha === run.sourceSha, 'Specialist SHA mismatch: '+r.role);
    requireCondition(text(r.finding) && text(r.limitations) && Array.isArray(r.evidence) && r.evidence.length > 0 && r.evidence.every(text), 'Missing finding, evidence or limitations: '+r.role);
    requireCondition(['REVIEWED','BLOCKED'].includes(r.status), 'Invalid specialist status');
  }
  requireCondition(seen.has('qa') || seen.has('auditor'), 'Independent QA or Auditor required');
  requireCondition(text(run.reconciliation) && text(run.limitations), 'Missing reconciliation or limitations');
  requireCondition(Array.isArray(run.unresolved) && run.unresolved.every(text), 'Invalid unresolved items');
  requireCondition(['READY_FOR_OWNER_REVIEW','BLOCKED'].includes(run.status), 'Invalid result status');
  if (run.status === 'READY_FOR_OWNER_REVIEW') {
    requireCondition(Array.isArray(run.unresolved) && run.unresolved.length === 0, 'Unresolved items prevent readiness');
    requireCondition(Array.isArray(run.reports) && run.reports.every(r=>r?.status === 'REVIEWED'), 'Blocked specialist prevents readiness');
  }
  return {ok:errors.length===0,errors};
}
if (require.main === module) {
  try {
    if (process.argv.length !== 3) throw Error('Usage: node brain/team/verify-run.cjs <report.json>');
    const result=validateRun(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));
    console.log(JSON.stringify(result,null,2));
    process.exitCode=result.ok?0:1;
  } catch(err) { console.error(err.message); process.exitCode=1; }
}
module.exports={validateRun};
