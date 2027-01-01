import ideas from '../data/meal-ideas.json' with {type:'json'};

const ideaIndex=new Map(ideas.map(x=>[x.id,x]));
const roleFoods=new Map();
for(const idea of ideas)for(const c of idea.components){
 if(!roleFoods.has(c.role))roleFoods.set(c.role,new Set());
 roleFoods.get(c.role).add(c.foodId);
}
const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const validRevision=v=>Number.isSafeInteger(v)&&v>=0&&v<2**31-1;
export function validWeek(week){
 if(typeof week!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(week))return false;
 const d=new Date(week+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===week&&d.getUTCDay()===1;
}
export function authorizedHousehold(identity,env){
 // Independent defense in depth, in addition to the DEV-specific Access policy.
 let members;
 try{members=JSON.parse(env.HOUSEHOLD_MEMBERS??'null');}catch{return false;}
 const email=identity?.email?.toLowerCase().trim();
 return typeof email==='string'&&Array.isArray(members)&&members.length===2&&
   members.every(x=>typeof x==='string'&&/^[^\s@]+@[^\s@]+$/.test(x.trim()))&&
   new Set(members.map(x=>x.trim().toLowerCase())).size===2&&
   members.some(x=>x.trim().toLowerCase()===email);
}
export function normalizePlan(week,slots){
 if(!validWeek(week)||!Array.isArray(slots)||slots.length!==14)throw Error('Invalid week');
 return slots.map((s,i)=>{
  const expectedDate=new Date(Date.parse(week+'T00:00:00Z')+Math.floor(i/2)*86400000).toISOString().slice(0,10);
  if(!exact(s,['date','meal','ideaId','components','grams','prepared','locked'])||
     s.date!==expectedDate||s.meal!==(i%2?'dinner':'lunch')||
     typeof s.locked!=='boolean'||!['fresh','batch'].includes(s.prepared))throw Error('Invalid slot');
  const idea=ideaIndex.get(s.ideaId);
  if(!idea||!idea.slots.includes(s.meal)||!Array.isArray(s.components)||s.components.length!==idea.components.length)throw Error('Invalid idea');
  const ids=new Set();
  const components=s.components.map((c,j)=>{
   if(!exact(c,['role','foodId'])||c.role!==idea.components[j].role||
      !roleFoods.get(c.role)?.has(c.foodId)||ids.has(c.foodId))throw Error('Invalid component');
   ids.add(c.foodId);return {role:c.role,foodId:c.foodId};
  });
  if(!s.grams||typeof s.grams!=='object'||Array.isArray(s.grams))throw Error('Invalid portions');
  const grams={};
  for(const [key,v] of Object.entries(s.grams)){
   // Technical data size bounds only, not suggested serving sizes.
   if(!/^[0-9]:[01]$/.test(key)||Number(key[0])>=components.length||typeof v!=='number'||!Number.isFinite(v)||v<=0||v>100000)throw Error('Invalid portions');
   grams[key]=v;
  }
  return {date:s.date,meal:s.meal,ideaId:s.ideaId,components,grams,prepared:s.prepared,locked:s.locked};
 });
}
async function boundedJSON(request){
 const max=32768;
 if(!request.body||Number(request.headers.get('content-length'))>max)throw Error('Invalid body');
 const reader=request.body.getReader();let length=0;const decoder=new TextDecoder('utf-8',{fatal:true});let text='';
 try{
  while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>max)throw Error('Body too large');text+=decoder.decode(value,{stream:true});}
  text+=decoder.decode();return JSON.parse(text);
 }finally{await reader.cancel().catch(()=>{});}
}
export async function handleSharedPlan(request,env,identity,week,headers){
 const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
 if(!authorizedHousehold(identity,env))return json({error:'household_not_configured_or_forbidden'},403);
 if(!validWeek(week))return json({error:'invalid_week'},400);
 if(!env.DB)return json({error:'database_unavailable'},503);
 if(!['GET','PUT','DELETE'].includes(request.method))return json({error:'method_not_allowed'},405);
 if(request.method!=='GET'&&(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('content-type')?.split(';')[0].trim()!=='application/json'))return json({error:'same_origin_json_required'},403);
 try{
  if(request.method==='GET'){
   const row=await env.DB.prepare('SELECT revision, plan_json FROM shared_week_plans WHERE week_start=?').bind(week).first();
   return json({revision:row?.revision??0,slots:row?.plan_json?normalizePlan(week,JSON.parse(row.plan_json)):null});
  }
  let body,plan;
  try{
   body=await boundedJSON(request);
   if(!exact(body,request.method==='PUT'?['revision','slots']:['revision'])||!validRevision(body.revision))throw Error('Invalid revision');
   plan=request.method==='PUT'?JSON.stringify(normalizePlan(week,body.slots)):null;
  }catch{return json({error:'invalid_plan'},400);}
  // Atomic compare-and-swap. Deletion retains a revision tombstone to prevent stale writes.
  let result;
  if(body.revision===0){
   if(request.method==='DELETE')return json({error:'no_plan'},409);
   result=await env.DB.prepare('INSERT INTO shared_week_plans(week_start,revision,plan_json) VALUES(?,1,?) ON CONFLICT(week_start) DO NOTHING').bind(week,plan).run();
  }else{
   result=await env.DB.prepare('UPDATE shared_week_plans SET revision=revision+1,plan_json=?,updated_at=CURRENT_TIMESTAMP WHERE week_start=? AND revision=?').bind(plan,week,body.revision).run();
  }
  if(result.meta.changes!==1)return json({error:'revision_conflict'},409);
  return json({revision:body.revision+1,slots:plan?JSON.parse(plan):null});
 }catch{return json({error:'database_unavailable'},503);}
}
