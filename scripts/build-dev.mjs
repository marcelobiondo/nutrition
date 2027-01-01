import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
const dir=new URL('../dist/',import.meta.url);
mkdirSync(dir,{recursive:true});
copyFileSync(new URL('../prototype/Nutrition-Prototype-v0.2.html',import.meta.url),new URL('index.html',dir));
for(const file of ['manifest.webmanifest','sw.js','healthy-food.webp'])copyFileSync(new URL('../pwa/'+file,import.meta.url),new URL(file,dir));
await import('./build-icons.mjs');
writeFileSync(new URL('_headers',dir),`/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
`);
console.log('DEV assets compiled: dist/index.html');
