import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {configFromEnv} from '../scripts/configure-deploy.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('PWA manifest and its PNG assets exist and match sizes',()=>{
 const m=JSON.parse(read('dist/manifest.webmanifest'));
 assert.equal(m.display,'standalone');assert.equal(m.start_url,'/');
 for(const icon of m.icons){const b=read('dist'+icon.src);assert.equal(b.readUInt32BE(16),Number(icon.sizes.split('x')[0]));}
 assert.match(read('dist/index.html').toString(),/rel="manifest"/);assert.equal(read('dist/healthy-food.webp').subarray(8,12).toString(),'WEBP');
 assert.match(read('dist/_headers').toString(),/worker-src 'self'/);
});
test('service worker does not cache authenticated content',()=>{
 const sw=read('dist/sw.js').toString();
 assert.doesNotMatch(sw,/caches\.|cache\.put/);assert.match(sw,/fetch\(event.request\)/);
});
test('CI config rejects incomplete secrets and exclusively targets DEV',()=>{
 assert.throws(()=>configFromEnv({}));
 const config=configFromEnv({NUTRITION_D1_ID:'00000000-0000-0000-0000-000000000001',NUTRITION_TEAM_DOMAIN:'https://demo.cloudflareaccess.com',NUTRITION_POLICY_AUD:'a'.repeat(64)});
 assert.equal(config.name,'nutrition-dev');assert.equal(config.routes,undefined);assert.equal(config.keep_vars,true);
 assert.equal(config.workers_dev,false);assert.equal(config.preview_urls,false);assert.equal(config.d1_databases[0].database_name,'nutrition-dev-db');
});
test('deploy promotion accepts only an uploaded Nutrition DEV version',async()=>{
 const {versionId}=await import('../scripts/read-deploy-version.mjs');
 const entry={type:'version-upload',worker_name:'nutrition-dev',version_id:'00000000-0000-0000-0000-000000000001'};
 assert.equal(versionId(JSON.stringify(entry)),entry.version_id);
 assert.throws(()=>versionId(JSON.stringify({...entry,worker_name:'workout'})));
 assert.throws(()=>versionId(JSON.stringify(entry)+'\n'+JSON.stringify(entry)));
});
test('production CI config is a different Worker and D1 name, with no routes or previews',()=>{
 const config=configFromEnv({NUTRITION_DEPLOY_TARGET:'production',NUTRITION_D1_ID:'00000000-0000-0000-0000-000000000002',NUTRITION_TEAM_DOMAIN:'https://demo.cloudflareaccess.com',NUTRITION_POLICY_AUD:'b'.repeat(64)});
 assert.equal(config.name,'nutrition');assert.equal(config.d1_databases[0].database_name,'nutrition-db');assert.equal(config.vars.NUTRITION_ENV,'production');assert.equal(config.preview_urls,false);assert.equal(config.routes,undefined);
});

test('new brand assets are distinct from the N and consistent across PWA and launch',()=>{
 const manifest=JSON.parse(read('dist/manifest.webmanifest'));
 assert.ok(manifest.icons.every(i=>i.src.startsWith('/nutrition-icon-')));
 const html=read('dist/index.html').toString();
 assert.match(html,/rel="manifest" href="\/manifest.webmanifest" crossorigin="use-credentials"/);
 assert.match(html,/rel="apple-touch-icon" href="\/nutrition-icon-180.png"/);
 assert.match(html,/id="nutrition-launch"/);
 assert.match(html,/class="launch-symbol" src="\/nutrition-icon-192.png"/);
 assert.match(html,/nutrition-launch-symbol 600ms 80ms/);
 assert.match(html,/nutrition-launch-word 520ms 550ms/);
 assert.match(html,/nutrition-launch-out 280ms/);
 assert.match(html,/nutrition-launch-safety 0s 5s/);
 assert.match(html,/prefers-reduced-motion:reduce/);
 assert.deepEqual(read('dist/nutrition-icon-192.png'),read('dist/icon-192.png'));
});
