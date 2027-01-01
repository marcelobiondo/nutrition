import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT,exportJWK,createLocalJWKSet} from 'jose';
import {makeWorker} from '../src/worker.mjs';

const issuer='https://example.cloudflareaccess.com', aud='nutrition-dev-test';
const {privateKey,publicKey}=await generateKeyPair('RS256',{extractable:true});
const jwk=await exportJWK(publicKey);jwk.kid='test';jwk.alg='RS256';
const worker=makeWorker(()=>createLocalJWKSet({keys:[jwk]}));
let served=0;
const env={TEAM_DOMAIN:issuer,POLICY_AUD:aud,ASSETS:{async fetch(){served++;return new Response('demo');}}};
const url='https://nutrition-dev.marcelobiondo.com.br';
async function token({audience=aud,iss=issuer,expiration='5m',email='demo@example.com'}={}) {
 return new SignJWT({email}).setProtectedHeader({alg:'RS256',kid:'test'}).setIssuer(iss).setAudience(audience).setSubject('test-user').setIssuedAt().setExpirationTime(expiration).sign(privateKey);
}
const request=(t,base=url,path='/')=>new Request(base+path,{headers:t?{'Cf-Access-Jwt-Assertion':t}:{}});
test('denies unauthenticated requests and does not call assets',async()=>{
 const before=served; assert.equal((await worker.fetch(request(),env)).status,403);assert.equal(served,before);
});
test('fails closed with missing configuration or forged header',async()=>{
 assert.equal((await worker.fetch(request(await token()),{...env,POLICY_AUD:''})).status,403);
 assert.equal((await worker.fetch(request('not-a-jwt'),env)).status,403);
});
test('denies wrong audience, issuer, expired token, non-user identity and hostname',async()=>{
 for(const opts of [{audience:'other'},{iss:'https://other.cloudflareaccess.com'},{expiration:'-5m'},{email:''}])assert.equal((await worker.fetch(request(await token(opts)),env)).status,403);
 assert.equal((await worker.fetch(request(await token(),'https://other.example.com'),env)).status,403);
});
test('allows verified user and sets no-store on assets',async()=>{
 const r=await worker.fetch(request(await token()),env);assert.equal(r.status,200);assert.equal(await r.text(),'demo');assert.equal(r.headers.get('cache-control'),'no-store');
});
test('status only returns catalog count and fails when DB is absent',async()=>{
 const t=await token();
 assert.equal((await worker.fetch(request(t,url,'/api/status'),env)).status,503);
 const r=await worker.fetch(request(t,url,'/api/status'),{...env,DB:{prepare(q){assert.match(q,/COUNT/);return {first:async()=>({total:172})}}}});
 assert.deepEqual(await r.json(),{environment:'dev',catalogRecords:172});
});
test('production and DEV trust only their own host and audience',async()=>{
 const prod='https://nutrition.marcelobiondo.com.br',prodAud='nutrition-production-test';
 const prodEnv={...env,NUTRITION_ENV:'production',POLICY_AUD:prodAud,DB:{prepare(){return {first:async()=>({total:172})}}}};
 const tDev=await token(),tProd=await token({audience:prodAud});
 assert.equal((await worker.fetch(request(tProd,prod),env)).status,403);
 assert.equal((await worker.fetch(request(tDev,prod),prodEnv)).status,403);
 assert.equal((await worker.fetch(request(tProd,url),prodEnv)).status,403);
 assert.equal((await worker.fetch(request(tProd,prod),{...prodEnv,NUTRITION_ENV:'anything'})).status,403);
 assert.deepEqual(await (await worker.fetch(request(tProd,prod,'/api/status'),prodEnv)).json(),{environment:'production',catalogRecords:172,catalogStorage:'bundle',plansDatabase:'ready'});
});
