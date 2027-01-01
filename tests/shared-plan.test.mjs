import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {makeWorker} from '../src/worker.mjs';
import {normalizePlan,authorizedHousehold} from '../src/shared-plan.mjs';
import {chooseIdeas,catalogIndex} from '../src/engine.mjs';
import {generateKeyPair,SignJWT,exportJWK,createLocalJWKSet} from 'jose';
import ideas from '../data/meal-ideas.json' with {type:'json'};
import catalog from '../data/catalog.json' with {type:'json'};

const week='2027-01-04',host='https://nutrition-dev.marcelobiondo.com.br',issuer='https://example.cloudflareaccess.com',audience='nutrition-test';
const {privateKey,publicKey}=await generateKeyPair('RS256',{extractable:true});
const jwk=await exportJWK(publicKey);jwk.kid='shared';jwk.alg='RS256';
const worker=makeWorker(()=>createLocalJWKSet({keys:[jwk]}));
const identityA='a@example.com',identityB='b@example.com';
const validSlots=()=>chooseIdeas(ideas,catalogIndex(catalog),[{},{}],{start:week}).slots.map(s=>({date:s.date,meal:s.meal,ideaId:s.ideaId,components:ideas.find(x=>x.id===s.ideaId).components,grams:{},prepared:'fresh',locked:false}));
function setup(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../migrations/0003_shared_week.sql',import.meta.url),'utf8'));
 const env={TEAM_DOMAIN:issuer,POLICY_AUD:audience,HOUSEHOLD_MEMBERS:JSON.stringify([identityA,identityB]),
  DB:{prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}})};}}}}};
 async function request(email,method='GET',body,origin=host,override={},path=week){
  const headers={'Content-Type':'application/json',Origin:origin};
  if(email)headers['Cf-Access-Jwt-Assertion']=await new SignJWT({email}).setProtectedHeader({alg:'RS256',kid:'shared'}).setIssuer(issuer).setAudience(audience).setSubject(email).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  return worker.fetch(new Request(host+'/api/plans/'+path,{headers,method,...(body===undefined?{}:{body:JSON.stringify(body)})}),{...env,...override});
 }
 return {request,db};
}
test('shared household rejects missing JWT, third user and incomplete household configuration',async()=>{
 const {request,db}=setup();
 try{
 assert.equal((await request()).status,403);
 assert.equal((await request('third@example.com')).status,403);
 assert.equal((await request(identityA,'GET',undefined,host,{HOUSEHOLD_MEMBERS:''})).status,403);
 assert.equal(authorizedHousehold({email:identityA},{HOUSEHOLD_MEMBERS:JSON.stringify([identityA,identityA])}),false);
 assert.equal((await request(identityA,'GET',undefined,host,{},'2027-01-05')).status,400);
 }finally{db.close();}
});
test('both authorized members read the same week; stale updates and deletion cannot overwrite newer versions',async()=>{
 const {request,db}=setup();
 try{
 assert.deepEqual(await (await request(identityA)).json(),{revision:0,slots:null});
 const original=validSlots();
 original[0].grams={'0:0':125,'0:1':150};
 let r=await request(identityA,'PUT',{revision:0,slots:original});
 assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal((await request(identityB,'PUT',{revision:0,slots:original})).status,409);
 let data=await (await request(identityB)).json();assert.equal(data.revision,1);assert.equal(data.slots[0].grams['0:1'],150);
 data.slots[0].locked=true;
 assert.equal((await request(identityB,'PUT',{revision:1,slots:data.slots})).status,200);
 assert.equal((await request(identityA,'DELETE',{revision:1})).status,409);
 assert.equal((await request(identityA,'DELETE',{revision:2})).status,200);
 assert.deepEqual(await (await request(identityB)).json(),{revision:3,slots:null});
 assert.equal((await request(identityB,'PUT',{revision:0,slots:original})).status,409);
 }finally{db.close();}
});
test('same-origin mutations only; malformed, extra health fields and unknown foods rejected',async()=>{
 const {request,db}=setup();
 try{
 const s=validSlots();
 assert.equal((await request(identityA,'PUT',{revision:0,slots:s},'https://evil.example')).status,403);
 assert.equal((await request(identityA,'PUT',{revision:0,slots:s,clinicalNotes:'x'})).status,400);
 const bad=structuredClone(s);bad[0].components[0].foodId='taco:9999';
 assert.equal((await request(identityA,'PUT',{revision:0,slots:bad})).status,400);
 assert.throws(()=>normalizePlan(week,s.slice(0,13)));
 const badWeight=structuredClone(s);badWeight[0].grams={'0:0':-100};
 assert.throws(()=>normalizePlan(week,badWeight));
 const duplicate=structuredClone(s);duplicate[0].components[0].role='base';
 assert.throws(()=>normalizePlan(week,duplicate));
 assert.deepEqual(await (await request(identityA)).json(),{revision:0,slots:null});
 }finally{db.close();}
});
