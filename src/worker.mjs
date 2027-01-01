import {createRemoteJWKSet, jwtVerify} from 'jose';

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
export async function authenticated(request, env, getKeys=remoteKeys) {
  const issuer=env.TEAM_DOMAIN, audience=env.POLICY_AUD;
  if (typeof issuer!=='string'||!teamPattern.test(issuer)||typeof audience!=='string'||!audience.trim()) return false;
  const token=request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token||token.length>16384) return false;
  try {
    const {payload}=await jwtVerify(token,getKeys(issuer),{
      issuer,audience,algorithms:['RS256'],requiredClaims:['exp','sub','iat'],
    });
    return typeof payload.sub==='string'&&payload.sub.length>0&&typeof payload.email==='string'&&payload.email.length>0;
  } catch { return false; }
}
export function makeWorker(getKeys=remoteKeys) {
  return {
    async fetch(request, env) {
      if(new URL(request.url).hostname!==host||!await authenticated(request,env,getKeys)) return response('Acesso restrito.',403);
      if(request.method!=='GET'&&request.method!=='HEAD') return response('Método não permitido.',405);
      const path=new URL(request.url).pathname;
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
