import { readFileSync, writeFileSync } from 'node:fs';
const rows=JSON.parse(readFileSync(new URL('../data/taco-extract.json',import.meta.url)));
const microRows=JSON.parse(readFileSync(new URL('../data/taco-micro-extract.json',import.meta.url)));
const microById=new Map(microRows.map(x=>[Number(x.columns[0]),x]));
if(microById.size!==rows.length)throw Error('Micronutrient IDs mismatch');
const source={id:'taco-2011-ed4',institution:'NEPA/UNICAMP',citation:'NEPA/UNICAMP. Tabela brasileira de composição de alimentos (TACO). 4. ed. rev. e ampl. Campinas: NEPA-UNICAMP, 2011.',url:'https://nepa.unicamp.br/wp-content/uploads/sites/27/2023/10/taco_4_edicao_ampliada_e_revisada.pdf',terms:'https://nepa.unicamp.br/publicacoes/',accessed:'2027-01-01',extraction:'selected rows, official PDF table 1; web-indexed text, pending comparison to official Excel'};
const nutrients={water_g:2,energy_kcal:3,energy_kj:4,protein_g:5,fat_g:6,cholesterol_mg:7,carbohydrate_total_g:8,fibre_g:9,ash_g:10,calcium_mg:11,magnesium_mg:12};
const microKeys=['manganese_mg','phosphorus_mg','iron_mg','sodium_mg','potassium_mg','copper_mg','zinc_mg','retinol_ug','vitamin_a_re_ug','vitamin_a_rae_ug','thiamine_mg','riboflavin_mg','pyridoxine_mg','niacin_mg','vitamin_c_mg'];
function parse(s) {
 if(s==='Tr') return {value:null,status:'trace',original:s};
 if(s==='NA') return {value:null,status:'not_applicable',original:s};
 if(['','—','-','–','*'].includes(s)) return {value:null,status:'missing',original:s};
 if(!/^\d+(?:[,.]\d+)?[ᵃᵇᶜ]?$/.test(s)) throw new Error('Unknown token: '+s);
 return {value:Number(s.replace(',','.').replace(/[ᵃᵇᶜ]$/,'')),status:'reported',original:s};
}
const entries=rows.map(({line,columns:c})=>{
 if(c.length!==13||!/^\d+$/.test(c[0])||!c[1])throw new Error('Invalid row '+line);
 const n=Number(c[0]), name=c[1], micro=microById.get(n);
 if(!micro||micro.columns.length!==16)throw Error('Missing micro row '+n);
 let state='other';
 if(/\bcr[ua]s?\b/i.test(name))state='raw';
 else if(/cozid|grelhad|assad|refogad|frit|sauté/i.test(name))state='prepared';
 else if(/conserva|enlatad/i.test(name))state='preserved';
 const group=n<=63?'grain':n<=162?'vegetable_or_tuber':n<=258?'fruit':n<=272?'fat':n<=322?'seafood':n<=445?'meat':n<=469?'dairy':n<=490?'egg':'legume_or_seed';
 return {id:'taco:'+n,sourceId:source.id,sourceRecord:n,sourceLine:line,microSourceLine:micro.line,name,state,group,basis:'per_100g_edible',allergenReview:'unverified',nutrients:Object.fromEntries([...Object.entries(nutrients).map(([k,i])=>[k,parse(c[i])]),...microKeys.map((k,i)=>[k,parse(micro.columns[i+1])])])};
});
if(new Set(entries.map(x=>x.id)).size!==entries.length)throw Error('Duplicate source ID');
writeFileSync(new URL('../data/catalog.json',import.meta.url),JSON.stringify({version:'taco-pilot-v02-2027-01-01',source,entries},null,2)+'\n');
console.log('Imported '+entries.length+' source records');
