import {readFileSync} from 'node:fs';
import {catalogIndex,chooseIdeas,suggestSwaps} from '../src/engine.mjs';
const load=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const catalog=load('catalog.json'), ideas=load('meal-ideas.json'), index=catalogIndex(catalog);
const profiles=[{excludedFoodIds:['taco:1']},{}];
const draft=chooseIdeas(ideas,index,profiles);
console.log('Technical smoke test, not a personalized diet: '+draft.status+'; '+draft.slots.length+' slots. Portion quantities unspecified.');
console.log('Culinary swap candidates: '+suggestSwaps({foodId:'taco:1',role:'base'},ideas,index,profiles).map(x=>x.name).join('; '));
