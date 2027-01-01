// CI only: build an allowlisted config for the isolated Worker target.
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export function configFromEnv(env){
 const {NUTRITION_D1_ID:database_id,NUTRITION_TEAM_DOMAIN:TEAM_DOMAIN,NUTRITION_POLICY_AUD:POLICY_AUD}=env;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(database_id??'') ||
    !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i.test(TEAM_DOMAIN??'') ||
    !/^[0-9a-f]{64}$/i.test(POLICY_AUD??''))throw new Error('Missing or invalid Nutrition DEV configuration.');
 const target=env.NUTRITION_DEPLOY_TARGET??'dev';
 if(!['dev','production'].includes(target))throw new Error('Invalid deployment target.');
 const name=target==='dev'?'nutrition-dev':'nutrition';
 const absolute=p=>fileURLToPath(new URL('../'+p,import.meta.url));
 return {name,main:absolute('src/worker.mjs'),compatibility_date:'2027-01-01',workers_dev:false,preview_urls:false,
  assets:{directory:absolute('dist'),binding:'ASSETS',run_worker_first:true},
  d1_databases:[{binding:'DB',database_name:name+'-db',database_id,migrations_dir:absolute('migrations')}],
  vars:{TEAM_DOMAIN,POLICY_AUD,NUTRITION_ENV:target},keep_vars:true};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const config=configFromEnv(process.env);
 mkdirSync(new URL('../.local/',import.meta.url),{recursive:true});
 writeFileSync(new URL('../.local/wrangler.ci.json',import.meta.url),JSON.stringify(config),{mode:0o600});
 console.log('Nutrition DEV configuration prepared.');
}
