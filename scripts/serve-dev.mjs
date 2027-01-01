import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const content=readFileSync(new URL('../dist/index.html',import.meta.url));
const headers={
 'Content-Type':'text/html; charset=utf-8',
 'Cache-Control':'no-store',
 'X-Robots-Tag':'noindex, nofollow',
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
const port=Number(process.env.PORT??4173);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
const server=createServer((req,res)=>{
 const pathname=new URL(req.url??'/', 'http://localhost').pathname;
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
 if(!['/','/index.html'].includes(pathname)){res.writeHead(404,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end('Not found');}
 res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:content);
});
server.listen(port,'127.0.0.1',()=>console.log('Nutrition DEV: http://127.0.0.1:'+port));
