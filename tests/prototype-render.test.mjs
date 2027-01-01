import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('prototype/Nutrition-Prototype-v0.2.html');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
test('standalone prototype parses and renders through each screen without network',()=>{
 const elems=new Map();
 const element=id=>{if(!elems.has(id))elems.set(id,{innerHTML:'',value:'',querySelectorAll:()=>[],querySelector:()=>({focus(){}}),addEventListener(){}});return elems.get(id);};
 const document={getElementById:element,querySelectorAll:()=>[],addEventListener(){}};
 const context=vm.createContext({document,console,alert(){}});
 for(const script of scripts)vm.runInContext(script,context);
 assert.match(element('app').innerHTML,/Cardápio da semana/);assert.match(element('app').innerHTML,/class="home-hero"/);assert.match(element('app').innerHTML,/workout\.marcelobiondo\.com\.br/);
 assert.equal((element('app').innerHTML.match(/class="meal"/g)||[]).length,2);
 vm.runInContext("const originalWeek=weekStart;slots[0].locked=true;moveWeek(1);if(weekStart===originalWeek)throw Error('week did not advance');moveWeek(-1);if(weekStart!==originalWeek||!slots[0].locked)throw Error('week draft not restored');slots[0].locked=false;day=6;render()",context);assert.match(element('app').innerHTML,/Domingo/);
 vm.runInContext("const before=slots[0].ideaId;choiceShift=1;generate();if(before===slots[0].ideaId)throw Error('same');page='groceries';render()",context);assert.match(element('app').innerHTML,/Ingredientes da semana/);assert.match(element('app').innerHTML,/Copiar lista para Groceries/);assert.match(element('app').innerHTML,/financial\.marcelobiondo\.com\.br/);const data=vm.runInContext('groceryExport()',context);assert.match(data,/Nutrition — semana/);assert.doesNotMatch(data,/Pessoa A|Pessoa B|kcal|[0-9]+ g\b/);
 vm.runInContext("page='catalog';render()",context);assert.match(element('foodgrid').innerHTML,/Arroz/);
 vm.runInContext("detail('taco:3')",context);assert.match(element('overlay').innerHTML,/Ferro/);
 vm.runInContext("page='settings';render()",context);assert.match(element('app').innerHTML,/Metas individualizadas desativadas/);
 vm.runInContext("declaredAllergy=true;generate();page='plan';render()",context);assert.match(element('app').innerHTML,/Planejamento precisa de revisão/);
});
test('catalog micronutrient enrichment keeps original source rows and uncertainty',()=>{
 const c=JSON.parse(read('data/catalog.json'));
 assert.equal(c.entries.length,172);
 for(const f of c.entries){assert.ok(f.microSourceLine);assert.equal(Object.keys(f.nutrients).length,26);}
 const rice=c.entries.find(x=>x.id==='taco:3');assert.equal(rice.nutrients.sodium_mg.value,1);assert.equal(rice.nutrients.potassium_mg.value,15);assert.equal(rice.nutrients.iron_mg.value,.1);
 assert.equal(rice.nutrients.vitamin_c_mg.value,null);
});
