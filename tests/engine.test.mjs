import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogIndex,calculate,allocateHomogeneousBatch,gramsFromMeasure,checkCandidate,chooseIdeas,consolidateShopping,suggestSwaps } from '../src/engine.mjs';
const json=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const catalog=json('catalog.json'),ideas=json('meal-ideas.json'),index=catalogIndex(catalog);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
test('172 traced unique records with numeric or explicitly unknown values',()=>{
 assert.equal(index.size,172);
 for(const f of index.values()){
  assert.ok(f.sourceId&&f.sourceRecord&&f.sourceLine);
  assert.equal(Object.keys(f.nutrients).length,26);
  for(const n of Object.values(f.nutrients))assert.ok(n.status==='reported'?Number.isFinite(n.value)&&n.value>=0:n.value===null);
 }
});
test('official rice and chicken references',()=>{
 assert.equal(index.get('taco:3').nutrients.energy_kcal.value,128);
 assert.equal(index.get('taco:4').nutrients.energy_kcal.value,358);
 assert.equal(index.get('taco:410').nutrients.protein_g.value,32);
 assert.equal(index.get('taco:561').nutrients.fibre_g.value,8.5);
});
test('raw and cooked remain separate',()=>{
 assert.equal(index.get('taco:4').state,'raw');assert.equal(index.get('taco:3').state,'prepared');
});
test('numeric portion calculation on explicit weighed input',()=>{
 const r=calculate([{foodId:'taco:3',grams:150}],index);
 near(r.nutrients.energy_kcal.value,192);near(r.nutrients.protein_g.value,3.75);
});
test('true zero distinct from NA and trace',()=>{
 const r=calculate([{foodId:'taco:410',grams:100},{foodId:'taco:3',grams:100}],index);
 assert.equal(r.nutrients.carbohydrate_total_g.value,28.1);
 assert.equal(r.nutrients.fibre_g.value,null);near(r.nutrients.fibre_g.knownSubtotal,1.6);
 near(r.nutrients.fibre_g.coverageMassFraction,.5);
 const p=calculate([{foodId:'taco:91',grams:100}],index);assert.equal(p.nutrients.fat_g.value,null);assert.equal(p.nutrients.fat_g.gaps[0].status,'trace');
});
test('unknown food and invalid grams rejected',()=>{
 for(const grams of [-1,0,Infinity,NaN,'100'])assert.throws(()=>calculate([{foodId:'taco:3',grams}],index));
 assert.throws(()=>calculate([{foodId:'invalid',grams:10}],index));
});
test('homogeneous batch preserves allocated share and leftovers',()=>{
 const x=allocateHomogeneousBatch([{foodId:'taco:3',grams:300}],300,[{personId:'A',servedG:100},{personId:'B',servedG:150}],index);
 assert.equal(x.remainingG,50);near(x.portions[0].nutrition.nutrients.energy_kcal.value,128);near(x.portions[1].nutrition.nutrients.energy_kcal.value,192);
});
test('duplicate person or excess allocation rejected',()=>{
 assert.throws(()=>allocateHomogeneousBatch([{foodId:'taco:3',grams:200}],200,[{personId:'A',servedG:120},{personId:'B',servedG:120}],index));
 assert.throws(()=>allocateHomogeneousBatch([{foodId:'taco:3',grams:200}],200,[{personId:'A',servedG:20},{personId:'A',servedG:20}],index));
});
test('household measure requires a specific confirmed source',()=>{
 assert.throws(()=>gramsFromMeasure(2,{gramsPerUnit:25}));
 near(gramsFromMeasure(2,{foodId:'taco:3',state:'prepared',source:'synthetic test measure',confirmed:true,gramsPerUnit:25}),50);
});
test('all 30 original meal ideas reference known foods; no prescribed portions',()=>{
 assert.equal(ideas.length,30);for(const i of ideas){assert.equal(i.recipeComplete,false);for(const c of i.components){assert.ok(index.has(c.foodId));assert.equal(c.grams,undefined);}}
});
test('7 days, 14 distinct draft slots, no portions or personalized targets',()=>{
 const r=chooseIdeas(ideas,index,[{excludedFoodIds:['taco:1']},{}]);
 assert.equal(r.status,'draft');assert.equal(r.slots.length,14);assert.equal(new Set(r.slots.map(s=>s.date)).size,7);assert.equal(new Set(r.slots.map(s=>s.ideaId)).size,14);
 for(const s of r.slots){assert.equal(s.portions,null);assert.ok(ideas.find(i=>i.id===s.ideaId).components.every(c=>c.foodId!=='taco:1'));}
});
test('allergy and exclusion fail closed; personalized target gate',()=>{
 assert.equal(checkCandidate(index.get('taco:3'),{allergies:['example']}).ok,false);
 assert.equal(chooseIdeas(ideas,index,[{allergies:['example']}]).status,'no_compatible_ideas');
 assert.equal(chooseIdeas(ideas,index,[{personalizedTarget:{}}]).status,'review_required');
 assert.equal(chooseIdeas(ideas,index,[{requiresProfessionalCare:true}]).status,'review_required');
});
test('substitution based on culinary role; no equivalence or automatic grams',()=>{
 const r=suggestSwaps({role:'base',foodId:'taco:1'},ideas,index,[{excludedFoodIds:['taco:1']}]);
 assert.ok(r.some(x=>x.foodId==='taco:3'));assert.ok(r.every(x=>x.grams===null&&x.notNutritionallyEquivalent));
 assert.equal(suggestSwaps({role:'base',foodId:'taco:1'},ideas,index,[{allergies:['x']}]).length,0);
});
test('shopping consolidates verified conversions and flags missing',()=>{
 const r=consolidateShopping([{lineId:'1',grams:100,purchaseKey:'rice',purchaseName:'Arroz',conversion:{confirmed:true,source:'test-only',purchaseGramsPerEdibleGram:.5}},{lineId:'2',grams:200,purchaseKey:'rice',purchaseName:'Arroz',conversion:{confirmed:true,source:'test-only',purchaseGramsPerEdibleGram:.5}},{lineId:'3',grams:100,purchaseName:'Frango'}]);
 assert.equal(r.items.length,1);near(r.items[0].grams,150);assert.equal(r.unresolved.length,1);assert.equal(r.status,'review_required');assert.equal(r.exported,false);
});
test('calendar supports crossing month and rejects invalid date',()=>{
 const r=chooseIdeas(ideas,index,[{}],{start:'2027-01-29'});assert.equal(r.slots.at(-1).date,'2027-02-04');
 assert.throws(()=>chooseIdeas(ideas,index,[{}],{start:'2027-02-30'}));
});

test('duplicate shopping lines rejected before consolidation',()=>{const l={lineId:'same',grams:100};assert.throws(()=>consolidateShopping([l,l]));});
