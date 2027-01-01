import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export function versionId(text){
 const records=text.trim().split('\n').map(s=>JSON.parse(s));
 const events=records.filter(r=>r.type==='version-upload');
 if(events.length!==1||events[0].worker_name!=='nutrition-dev'||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(events[0].version_id))throw Error('Expected one verified Nutrition DEV version.');
 return events[0].version_id;
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(versionId(readFileSync(process.argv[2],'utf8')));
