import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
let engine=read('src/engine.mjs').replace(/^export /gm,'');
let html=read('prototype/shell.html').replace('/* ENGINE */',()=>engine).replace('/* DATA */',()=> 'const CATALOG='+read('data/catalog.json')+'; const IDEAS='+read('data/meal-ideas.json')+';').replace('/* UI */',()=>read('prototype/ui.js'));
writeFileSync(new URL('../prototype/Nutrition-Prototype-v0.2.html',import.meta.url),html);
console.log('Prototype built');
