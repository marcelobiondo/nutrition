import {createRemoteJWKSet, jwtVerify} from 'jose';
import {handleSharedPlan} from './shared-plan.mjs';

const teamPattern = /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i;
const host = 'nutrition-dev.marcelobiondo.com.br';
const cache = new Map();
const headers = {
  'Cache-Control':'no-store',
  'X-Robots-Tag':'noindex, nofollow',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
function response(text,status) {
  return new Response(text,{status,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
}
function remoteKeys(issuer) {
  if (!cache.has(issuer)) cache.set(issuer,createRemoteJWKSet(new URL('/cdn-cgi/access/certs',issuer)));
  return cache.get(issuer);
}
export async function authenticateIdentity(request, env, getKeys=remoteKeys) {
  const issuer=env.TEAM_DOMAIN, audience=env.POLICY_AUD;
  if (typeof issuer!=='string'||!teamPattern.test(issuer)||typeof audience!=='string'||!audience.trim()) return false;
  const token=request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token||token.length>16384) return false;
  try {
    const {payload}=await jwtVerify(token,getKeys(issuer),{
      issuer,audience,algorithms:['RS256'],requiredClaims:['exp','sub','iat'],
    });
    return typeof payload.sub==='string'&&payload.sub.length>0&&typeof payload.email==='string'&&payload.email.length>0?{sub:payload.sub,email:payload.email}:null;
  } catch { return false; }
}
export async function authenticated(request,env,getKeys=remoteKeys){return Boolean(await authenticateIdentity(request,env,getKeys));}
export function makeWorker(getKeys=remoteKeys) {
  return {
    async fetch(request, env) {
      if(new URL(request.url).hostname!==host)return response('Acesso restrito.',403);
      const identity=await authenticateIdentity(request,env,getKeys);
      if(!identity)return response('Acesso restrito.',403);
      const path=new URL(request.url).pathname;
      const weekMatch=path.match(/^\/api\/plans\/([^/]+)$/);
      if(weekMatch)return handleSharedPlan(request,env,identity,weekMatch[1],headers);
      if(request.method!=='GET'&&request.method!=='HEAD') return response('Método não permitido.',405);
      if(path==='/api/status') {
        if(!env.DB) return response('Banco DEV não configurado.',503);
        try {
          const result=await env.DB.prepare('SELECT COUNT(*) AS total FROM catalog_foods').first();
          return new Response(JSON.stringify({environment:'dev',catalogRecords:result.total}),{
            headers:{...headers,'Content-Type':'application/json'}
          });
        } catch { return response('Catálogo DEV indisponível.',503); }
      }
      if(path.startsWith('/api/')) return response('Não encontrado.',404);
      const asset=await env.ASSETS.fetch(request);
      const out=new Response(asset.body,asset);
      for(const [name,value] of Object.entries(headers)) out.headers.set(name,value);
      return out;
    }
  };
}
export default makeWorker();
