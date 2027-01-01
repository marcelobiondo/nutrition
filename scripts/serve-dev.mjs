import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const files = {'/':'index.html','/index.html':'index.html','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js','/icon-180.png':'icon-180.png','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/healthy-food.webp':'healthy-food.webp'};
const types = {html:'text/html; charset=utf-8',webmanifest:'application/manifest+json',js:'application/javascript; charset=utf-8',png:'image/png',webp:'image/webp'};
const headers={
 'Cache-Control':'no-store',
 'X-Robots-Tag':'noindex, nofollow',
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
const port=Number(process.env.PORT??4173);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
const server=createServer((req,res)=>{
 const pathname=new URL(req.url??'/', 'http://localhost').pathname;
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
 const file=files[pathname];
 if(!file){res.writeHead(404,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end('Not found');}
 res.writeHead(200,{...headers,'Content-Type':types[file.split('.').at(-1)]});res.end(req.method==='HEAD'?undefined:readFileSync(new URL('../dist/'+file,import.meta.url)));
});
server.listen(port,'127.0.0.1',()=>console.log('Nutrition DEV: http://127.0.0.1:'+port));
