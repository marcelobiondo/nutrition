// No personalized targets, automated diet prescription or calorie compensation.
export const CORE=['energy_kcal','protein_g','fat_g','carbohydrate_total_g','fibre_g','calcium_mg','magnesium_mg','iron_mg','sodium_mg','potassium_mg','zinc_mg','vitamin_c_mg'];
const positive=(v,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<=0)throw Error('Invalid '+label);return v;};
export function catalogIndex(catalog){
 const map=new Map();
 for(const record of catalog.entries){
  if(map.has(record.id)||record.basis!=='per_100g_edible'||!record.sourceId)throw Error('Invalid catalog record');
  map.set(record.id,record);
 }
 return map;
}
export function calculate(items,index,keys=CORE){
 if(!Array.isArray(items)||!items.length)throw Error('Empty meal');
 const totalMassG=items.reduce((s,i)=>s+positive(i.grams,'grams'),0);
 const result={};
 for(const k of keys){
  let knownSubtotal=0,knownMass=0;const gaps=[];
  for(const i of items){
   const f=index.get(i.foodId);if(!f)throw Error('Unknown food '+i.foodId);
   const n=f.nutrients[k];
   if(n?.status==='reported'&&Number.isFinite(n.value)&&n.value>=0){knownSubtotal+=n.value*i.grams/100;knownMass+=i.grams;}
   else gaps.push({foodId:i.foodId,status:n?.status??'missing'});
  }
  result[k]={value:gaps.length?null:knownSubtotal,knownSubtotal,coverageMassFraction:knownMass/totalMassG,gaps};
 }
 return {totalMassG,nutrients:result,informational:true};
}
// Each component is a weighed ready-to-eat amount, or separately modeled raw
// edible ingredient if calculating a homogeneous recipe (not mixed with a cooked duplicate).
export function allocateHomogeneousBatch(ingredients,finalYieldG,allocations,index){
 positive(finalYieldG,'final yield');if(!allocations.length)throw Error('No allocations');
 const personIds=new Set();let sum=0;
 for(const a of allocations){if(!a.personId||personIds.has(a.personId))throw Error('Duplicate/empty participant');personIds.add(a.personId);sum+=positive(a.servedG,'serving');}
 if(sum>finalYieldG+1e-8)throw Error('Allocation exceeds yield');
 const total=calculate(ingredients,index);
 const portions=allocations.map(a=>({personId:a.personId,servedG:a.servedG,nutrition:scaleSummary(total,a.servedG/finalYieldG)}));
 return {finalYieldG,remainingG:finalYieldG-sum,portions,assumption:'homogeneous; nutrient retention not modeled; use reviewed input basis'};
}
function scaleSummary(summary,factor){
 return {informational:true,nutrients:Object.fromEntries(Object.entries(summary.nutrients).map(([k,n])=>[k,{...n,value:n.value===null?null:n.value*factor,knownSubtotal:n.knownSubtotal*factor}]))};
}
export function gramsFromMeasure(count,measure){
 positive(count,'measure quantity');if(!measure?.confirmed||!measure.source||!measure.foodId||!measure.state)throw Error('Unverified measure');
 return count*positive(measure.gramsPerUnit,'grams per unit');
}
export function checkCandidate(food,profile){
 if(!food)return {ok:false,reason:'unknown_food'};
 if((profile.excludedFoodIds??[]).includes(food.id))return {ok:false,reason:'excluded'};
 // No allergy vetted catalog yet: all candidates blocked for declared allergy,
 // rather than interpreting the absence of tags as safety.
 if((profile.allergies??[]).length)return {ok:false,reason:'allergen_review_required'};
 return {ok:true};
}
export function chooseIdeas(ideas,index,profiles,{days=7,start='2027-01-04'}={}){
 if(days!==7)throw Error('Pilot supports 7 days only');
 if(!profiles.length)throw Error('No profiles');
 if(profiles.some(p=>p.requiresProfessionalCare||p.personalizedTarget!==undefined))return {status:'review_required',slots:[]};
 const d=new Date(start+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==start)throw Error('Invalid start');
 const eligible=ideas.filter(r=>r.components.every(c=>profiles.every(p=>checkCandidate(index.get(c.foodId),p).ok)));
 if(!eligible.length)return {status:'no_compatible_ideas',slots:[]};
 const slots=[];const used=new Map();
 for(let i=0;i<days;i++){
  const date=new Date(+d+i*86400000).toISOString().slice(0,10);
  for(const meal of ['lunch','dinner']){
   const candidates=eligible.filter(r=>r.slots.includes(meal)).sort((a,b)=>(used.get(a.id)??0)-(used.get(b.id)??0));
   const choice=candidates.find(r=>r.id!==slots.at(-1)?.ideaId)??candidates[0];
   if(!choice){slots.push({date,meal,status:'no_compatible_ideas'});continue;}
   used.set(choice.id,(used.get(choice.id)??0)+1);
   slots.push({date,meal,ideaId:choice.id,status:'draft',portions:null});
  }
 }
 return {status:slots.some(x=>!x.ideaId)?'partial':'draft',slots,notice:'Culinary ideas only; no portion or nutrient target prescribed.'};
}
// Build only from confirmed, explicit purchase amounts or confirmed conversion.
// A food from a ready-to-eat record is NOT automatically a raw purchase quantity.
export function consolidateShopping(lines){
 const groups=new Map(), unresolved=[],seen=new Set();
 for(const l of lines){
  if(!l.lineId||seen.has(l.lineId))throw Error('Duplicate/empty shopping line');seen.add(l.lineId);
  positive(l.grams,'meal grams');
  if(!l.purchaseKey||!l.purchaseName||!l.conversion?.source||!l.conversion?.confirmed){unresolved.push({lineId:l.lineId,reason:'purchase_conversion_required'});continue;}
  const g=l.grams*positive(l.conversion.purchaseGramsPerEdibleGram,'purchase conversion');
  const old=groups.get(l.purchaseKey);
  if(old&&old.name!==l.purchaseName)throw Error('Conflicting purchase identity');
  const item=old??{key:l.purchaseKey,name:l.purchaseName,grams:0,lineIds:[]};
  item.grams+=g;item.lineIds.push(l.lineId);groups.set(l.purchaseKey,item);
 }
 return {items:[...groups.values()],unresolved,status:unresolved.length?'review_required':'preview',exported:false};
}
export function suggestSwaps(component,ideas,index,profiles){
 if(!profiles.length||profiles.some(p=>p.requiresProfessionalCare||p.personalizedTarget!==undefined))return [];
 const ids=new Set(ideas.flatMap(r=>r.components.filter(c=>c.role===component.role).map(c=>c.foodId)));
 return [...ids].filter(id=>id!==component.foodId&&profiles.every(p=>checkCandidate(index.get(id),p).ok)).map(id=>({foodId:id,name:index.get(id).name,role:component.role,grams:null,requiresRecalculation:true,notNutritionallyEquivalent:true}));
}
