import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));
function sql(value) {
  if(value===null||value===undefined)return 'NULL';
  if(typeof value==='number'&&Number.isFinite(value))return String(value);
  if(typeof value==='string')return "'"+value.replaceAll("'","''")+"'";
  throw Error('Invalid SQL value');
}
const insert=(table,cols,values)=>'INSERT OR IGNORE INTO '+table+' ('+cols.join(',')+') VALUES ('+values.map(sql).join(',')+');';
const s=catalog.source;
const statements=[insert('catalog_sources',['id','institution','citation','source_url','terms_url','accessed_on'],[s.id,s.institution,s.citation,s.url,s.terms,s.accessed])];
for(const f of catalog.entries){
  statements.push(insert('catalog_foods',['id','catalog_version','source_id','source_record','source_line','micro_source_line','name','food_state','food_group','basis','allergen_review'],[f.id,catalog.version,f.sourceId,f.sourceRecord,f.sourceLine,f.microSourceLine,f.name,f.state,f.group,f.basis,f.allergenReview]));
  for(const [name,n] of Object.entries(f.nutrients))statements.push(insert('catalog_nutrients',['id','catalog_version','nutrient_key','value','status','original_value'],[f.id,catalog.version,name,n.value,n.status,n.original]));
}
mkdirSync(new URL('../.local/',import.meta.url),{recursive:true});
writeFileSync(new URL('../.local/catalog-seed.sql',import.meta.url),statements.join('\n')+'\n');
console.log('Generated local seed: '+catalog.entries.length+' records; '+statements.length+' statements.');
