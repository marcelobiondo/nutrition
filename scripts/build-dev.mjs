import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
const dir=new URL('../dist/',import.meta.url);
mkdirSync(dir,{recursive:true});
copyFileSync(new URL('../prototype/Nutrition-Prototype-v0.2.html',import.meta.url),new URL('index.html',dir));
writeFileSync(new URL('_headers',dir),`/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
`);
console.log('DEV assets compiled: dist/index.html');
