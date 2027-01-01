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

test('cold launch holds 1400ms, fades and releases the home; reduced motion skips the delay',()=>{
 for(const reduced of [false,true]){
  const elems=new Map(),timers=[],classes=new Set(),bodyClasses=new Set();
  const element=id=>{if(!elems.has(id))elems.set(id,{innerHTML:'',value:'',dataset:{},classList:{add(x){classes.add(x)}},remove(){this.removed=true},querySelectorAll:()=>[],querySelector:()=>({focus(){}}),addEventListener(){}});return elems.get(id);};
  const document={getElementById:element,querySelectorAll:()=>[],addEventListener(){},documentElement:{dataset:{}},body:{classList:{toggle(){},add(x){bodyClasses.add(x)},remove(x){bodyClasses.delete(x)}}}};
  const window={matchMedia:()=>({matches:reduced}),setTimeout:(fn,delay)=>timers.push({fn,delay})};
  let clock=0;
  const context=vm.createContext({document,window,performance:{now:()=>clock+=100},console,alert(){}});
  for(const script of scripts)vm.runInContext(script,context);
  assert.equal(timers[0].delay,reduced?0:1300);
  timers.shift().fn();
  assert.ok(classes.has('launch-leaving'));
  assert.equal(bodyClasses.has('home-intro'),!reduced);
  const removal=timers.find(t=>t.delay===(reduced?0:280));assert.ok(removal);removal.fn();
  assert.ok(element('nutrition-launch').removed);
  if(!reduced){timers.find(t=>t.delay===1400).fn();assert.ok(!bodyClasses.has('home-intro'));}
 }
});

test('dark is the first-launch default, with a persistent appearance switch only in Preferences',()=>{
 assert.match(html,/<html lang="pt-BR" data-theme="dark">/);
 assert.match(html,/name="theme-color" content="#181b18"/);
 assert.doesNotMatch(html.slice(html.indexOf('<header class="top">'),html.indexOf('</header>')),/id="theme"/);
 const manifest=JSON.parse(read('pwa/manifest.webmanifest'));
 assert.equal(manifest.theme_color,'#181b18');assert.equal(manifest.background_color,'#181b18');
 const values=new Map();
 function start(){
  const elems=new Map(),listeners={},meta={};
  const document={documentElement:{dataset:{theme:'dark'}},querySelector:()=>meta,querySelectorAll:()=>[],getElementById(id){if(!elems.has(id))elems.set(id,{innerHTML:'',addEventListener(){}});return elems.get(id)},addEventListener(type,fn){listeners[type]=fn}};
  const localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const context=vm.createContext({document,localStorage,console});
  for(const script of scripts)vm.runInContext(script,context);
  assert.doesNotMatch(document.getElementById('app').innerHTML,/id="theme"/);
  vm.runInContext("page='settings';render()",context);
  return {document,meta,listeners,context};
 }
 const first=start();assert.equal(first.document.documentElement.dataset.theme,'dark');
 assert.match(first.document.getElementById('app').innerHTML,/id="theme" class="theme-switch" checked/);
 first.listeners.change({target:{id:'theme',checked:false}});
 assert.equal(first.document.documentElement.dataset.theme,'light');assert.equal(first.meta.content,'#f3f2ee');
 const second=start();assert.equal(second.document.documentElement.dataset.theme,'light');
 assert.doesNotMatch(second.document.getElementById('app').innerHTML,/id="theme" class="theme-switch" checked/);
 second.listeners.change({target:{id:'theme',checked:true}});
 assert.equal(start().document.documentElement.dataset.theme,'dark');
});
