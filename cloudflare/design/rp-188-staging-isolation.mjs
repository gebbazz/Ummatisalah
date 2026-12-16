// Offline planning reference, no network, provisioning, secrets, or deployment.
// Trusted production reference must be derived from verified repository/account
// configuration, not supplied by a client. A successful structural check does
// NOT prove resource ownership, existence, isolation or deployment approval.
const FIELDS=['workerName','workerOrigin','appOrigin','databaseName','databaseId','cronEnabled','pushMode','providerMode','vapidMode','dataMode','approvedForDeployment'];
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NAME=/^[a-z0-9][a-z0-9-]{0,62}$/;
function httpsOrigin(value){
  if(typeof value!=='string')return null;
  try{
    const u=new URL(value);
    return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&
      u.pathname==='/'&&!u.port&&u.hostname.includes('.')?u.origin:null;
  }catch{return null;}
}
function validId(value){return typeof value==='string'&&UUID.test(value)&&value.toLowerCase()!=='00000000-0000-0000-0000-000000000000';}
export function validateStagingIsolation(plan,production){
  const blockers=[];
  const finish=()=>({ok:blockers.length===0,status:blockers.length?'blocked':'structural-check-only',deploymentAuthorized:false,blockers});
  if(!production||!NAME.test(production.workerName??'')||!NAME.test(production.databaseName??'')||
    !validId(production.databaseId)||!httpsOrigin(production.appOrigin)||!httpsOrigin(production.workerOrigin)){
    blockers.push('production-reference-unverified');return finish();
  }
  if(!plan||typeof plan!=='object'||Array.isArray(plan)||Object.keys(plan).length!==FIELDS.length||!FIELDS.every(x=>Object.hasOwn(plan,x))){
    blockers.push('invalid-plan-fields');return finish();
  }
  if(typeof plan.workerName!=='string'||!NAME.test(plan.workerName)||!plan.workerName.endsWith('-staging')||plan.workerName===production.workerName)
    blockers.push('separate-staging-worker-name-required');
  if(typeof plan.databaseName!=='string'||!NAME.test(plan.databaseName)||!plan.databaseName.endsWith('-staging')||plan.databaseName===production.databaseName)
    blockers.push('separate-staging-database-name-required');
  if(!validId(plan.databaseId)||plan.databaseId.toLowerCase()===production.databaseId.toLowerCase())blockers.push('separate-confirmed-database-id-required');
  const worker=httpsOrigin(plan.workerOrigin),app=httpsOrigin(plan.appOrigin);
  const prodWorker=httpsOrigin(production.workerOrigin),prodApp=httpsOrigin(production.appOrigin);
  if(!worker||worker===prodWorker||worker===prodApp||!new URL(worker).hostname.endsWith('.workers.dev')||
     new URL(worker).hostname.split('.')[0]!==plan.workerName)blockers.push('separate-staging-worker-origin-required');
  if(!app||app===prodApp||app===prodWorker||app===worker)blockers.push('distinct-https-staging-frontend-origin-required');
  if(plan.cronEnabled!==false)blockers.push('dispatch-cron-must-be-disabled');
  if(plan.pushMode!=='disabled')blockers.push('push-must-be-disabled');
  if(plan.providerMode!=='disabled')blockers.push('provider-must-be-disabled');
  if(plan.vapidMode!=='separate-unconfigured')blockers.push('production-vapid-must-not-be-reused');
  if(plan.dataMode!=='synthetic-only')blockers.push('synthetic-data-only');
  if(plan.approvedForDeployment!==false)blockers.push('this-plan-cannot-authorize-deployment');
  return finish();
}
