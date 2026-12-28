import http from 'node:http';
import { Readable } from 'node:stream';
import { readFileSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GitHub, ApiError } from './github.mjs';
import { embedPublished, readPublished, jsonForHtml } from './publishing.mjs';

const nonce = () => randomBytes(32).toString('base64url');
export function configuration(env = process.env) {
  const origin = new URL(env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:8787');
  if (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && ['127.0.0.1','localhost','[::1]'].includes(origin.hostname))) throw new Error('Admin requires HTTPS outside localhost');
  const site = new URL(env.PUBLIC_SITE_URL || 'https://brunobetzler.github.io/deutsche-Spiele/');
  if (site.protocol !== 'https:' || site.search || site.hash || site.username || site.password || !site.pathname.endsWith('/')) throw new Error('Invalid public site URL');
  const owner = env.GITHUB_OWNER || 'brunobetzler', repo = env.GITHUB_REPO || 'deutsche-Spiele';
  if (![owner,repo].every(value => /^[a-z\d_.-]+$/i.test(value))) throw new Error('Invalid repository');
  return { origin: origin.origin, site: site.href, prefix: site.pathname, owner, repo,
    branch: env.GITHUB_BRANCH || 'main', clientId: env.GITHUB_CLIENT_ID || '', clientSecret: env.GITHUB_CLIENT_SECRET || '',
    port: Number(env.PORT || 8787), secure: origin.protocol === 'https:' };
}
export function createAdminServer(config, { fetchImpl = fetch, pages = JSON.parse(readFileSync(new URL('./pages.json', import.meta.url))), now = Date.now } = {}) {
  const github = new GitHub(config, fetchImpl);
  const allowed = new Set(pages), sessions = new Map(), flows = new Map(), rates = new Map();
  const sessionCookie = config.secure ? '__Host-study_session' : 'study_local_session';
  const flowCookie = config.secure ? '__Host-study_oauth' : 'study_local_oauth';
  const configured = Boolean(config.clientId && config.clientSecret);
  const cookie = (name,value,seconds) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${config.secure ? '; Secure' : ''}`;
  const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(item=>item.trim().split('=')).filter(item=>item.length===2));
  function session(req) {
    const id = cookies(req)[sessionCookie], value = sessions.get(id);
    if (!value || value.expires <= now()) { if (id) sessions.delete(id); return null; }
    return value;
  }
  function pagePath(value) {
    let decoded; try { decoded = decodeURIComponent(value); } catch { return null; }
    if (!decoded.startsWith(config.prefix) || /[\\\0?#]/.test(decoded)) return null;
    const file = decoded.slice(config.prefix.length) || 'index.html';
    return allowed.has(file) ? file : null;
  }
  function returnPath(value) {
    try { const url = new URL(value || config.prefix, config.origin); return url.origin === config.origin && pagePath(url.pathname) ? url.pathname + url.hash : config.prefix; }
    catch { return config.prefix; }
  }
  function json(res,status,value,headers={}) { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(value)); }
  function redirect(res,url,headers={}) { res.writeHead(302,{Location:url,'Cache-Control':'no-store',...headers});res.end(); }
  function requireSession(req) { const value=session(req);if(!value)throw new ApiError(401,'Sign in with GitHub first.');return value; }
  function requireWrite(req) {
    const value = requireSession(req);
    if (req.headers.origin !== config.origin || req.headers['x-study-csrf'] !== value.csrf || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw new ApiError(403,'Invalid publishing request.');
    return value;
  }
  async function body(req) {
    let bytes=0;const chunks=[];
    for await (const chunk of req) { bytes+=chunk.length;if(bytes>2*1024*1024)throw new ApiError(413,'Edits are too large to publish in one request.');chunks.push(chunk); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new ApiError(400,'Invalid publishing data.'); }
  }
  function limit(req) {
    const key=req.socket.remoteAddress || 'unknown', minute=Math.floor(now()/60000), current=rates.get(key);
    if(!current || current.minute!==minute)rates.set(key,{minute,count:1});else if(++current.count>40)throw new ApiError(429,'Too many requests. Please wait a minute.');
    if(rates.size>2000)rates.clear();
  }
  function prune() { for(const map of [sessions,flows])for(const [key,value]of map)if(value.expires<=now())map.delete(key); }
  return http.createServer(async (req,res) => {
    res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('X-Content-Type-Options','nosniff');
    try {
      prune();const url=new URL(req.url,config.origin);
      if(url.pathname==='/healthz')return json(res,200,{ok:true,configured});
      if(url.pathname==='/auth/login' && req.method==='GET') {
        limit(req);
        if(!configured)throw new ApiError(503,'GitHub administration is not configured yet.');
        if(flows.size>=500)throw new ApiError(429,'Please try signing in again shortly.');
        const state=nonce(),verifier=nonce();
        flows.set(state,{verifier,returnTo:returnPath(url.searchParams.get('return')),expires:now()+600000});
        const login=new URL('https://github.com/login/oauth/authorize');
        for(const [key,value]of Object.entries({client_id:config.clientId,redirect_uri:config.origin+'/auth/callback',state,
          code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',login:config.owner,allow_signup:'false'}))login.searchParams.set(key,value);
        return redirect(res,login.href,{'Set-Cookie':cookie(flowCookie,state,600)});
      }
      if(url.pathname==='/auth/callback' && req.method==='GET') {
        limit(req);const state=url.searchParams.get('state'), flow=flows.get(state);
        if(!state || !flow || flow.expires<=now() || cookies(req)[flowCookie]!==state || !url.searchParams.get('code'))throw new ApiError(403,'GitHub sign-in expired or could not be verified. Start again.');
        flows.delete(state);
        const token=await github.exchange(url.searchParams.get('code'),flow.verifier);
        const user=await github.owner(token.access_token);
        const id=nonce(),seconds=Math.min(28800,Math.max(1,Number(token.expires_in || 28800)-60));
        sessions.set(id,{token:token.access_token,user,csrf:nonce(),expires:now()+seconds*1000});
        return redirect(res,flow.returnTo,{'Set-Cookie':[cookie(sessionCookie,id,seconds),cookie(flowCookie,'',0)]});
      }
      if(url.pathname==='/api/admin/session' && req.method==='GET') {
        const value=requireSession(req);
        return json(res,200,{authenticated:true,user:value.user,csrf:value.csrf});
      }
      if(url.pathname==='/api/admin/logout' && req.method==='POST') {
        requireWrite(req);sessions.delete(cookies(req)[sessionCookie]);
        return json(res,200,{ok:true},{'Set-Cookie':cookie(sessionCookie,'',0)});
      }
      if(url.pathname==='/api/admin/publish' && req.method==='POST') {
        limit(req);const value=requireWrite(req), input=await body(req), file=pagePath(input.path);
        if(!file)throw new ApiError(400,'This file cannot be published by the page editor.');
        // Authorize against the repository owner again for every write, never just in the UI.
        await github.owner(value.token);
        const current=await github.file(file,value.token);
        if(current.encoding!=='base64' || typeof current.content!=='string' || !current.sha)throw new ApiError(502,'Could not read the current source.');
        const source=Buffer.from(current.content,'base64').toString('utf8');
        if((input.revision || null)!==readPublished(source).revision)throw new ApiError(409,'A newer version is already published. Export your draft, then reload after the website updates.');
        let published;
        try { published=embedPublished(source,input.patches); } catch { throw new ApiError(400,'Invalid page edits.'); }
        if(Buffer.byteLength(published.html)>900*1024)throw new ApiError(413,'This page has too many saved edits. Export a backup so its source can be consolidated before publishing.');
        const result=await github.write(file,current,published.html,value.token);
        return json(res,200,{ok:true,revision:published.content.revision,updatedAt:published.content.updatedAt,
          commit:result.commit?.sha,commitUrl:result.commit?.html_url,patches:published.content.patches});
      }
      if(url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/'))throw new ApiError(404,'Not found.');
      if(!['GET','HEAD'].includes(req.method))throw new ApiError(405,'Method not allowed.');
      if(url.pathname==='/')return redirect(res,config.prefix);
      if(!url.pathname.startsWith(config.prefix))throw new ApiError(404,'Not found.');
      const upstream=new URL(url.pathname.slice(config.prefix.length),config.site);
      upstream.search=url.search;
      if(upstream.origin!==new URL(config.site).origin || !upstream.pathname.startsWith(config.prefix))throw new ApiError(400,'Invalid page path.');
      // Serve large public media directly from Pages, keeping the admin service lightweight.
      if(/\.(?:pdf|mp3|mp4|wav|ogg|png|jpe?g|webp|gif|svg|ico|css|js|woff2?)$/i.test(upstream.pathname))return redirect(res,upstream.href);
      // The editor must read the same revision that Publish writes. Pages can
      // lag behind a successful commit and otherwise cause repeated conflicts.
      const ownerSession=session(req), editableFile=pagePath(url.pathname);
      if(req.method==='GET' && ownerSession && editableFile){
        const current=await github.file(editableFile,ownerSession.token);
        if(current.encoding!=='base64' || typeof current.content!=='string')throw new ApiError(502,'Could not read the latest lesson.');
        const context={authenticated:true,csrf:ownerSession.csrf,user:ownerSession.user,api:'/api/admin'};
        const html=Buffer.from(current.content,'base64').toString('utf8').replace('</head>','<script type="application/json" id="study-admin-context">'+jsonForHtml(context)+'</script></head>');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"});return res.end(html);
      }
      const headers={};if(req.headers.range)headers.Range=req.headers.range;
      const response=await fetchImpl(upstream.href,{method:req.method,headers,redirect:'error',signal:AbortSignal.timeout(30000)});
      const type=response.headers.get('content-type') || 'application/octet-stream';
      if(req.method==='GET' && response.ok && type.includes('text/html') && pagePath(url.pathname)) {
        const value=session(req), context=value ? {authenticated:true,csrf:value.csrf,user:value.user,api:'/api/admin'} :
          {authenticated:false,login:'/auth/login?return='+encodeURIComponent(url.pathname+url.search)};
        const html=(await response.text()).replace('</head>','<script type="application/json" id="study-admin-context">'+jsonForHtml(context)+'</script></head>');
        res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"});return res.end(html);
      }
      const output={'Content-Type':type};
      for(const key of ['content-length','content-range','accept-ranges','etag','cache-control'])if(response.headers.has(key))output[key]=response.headers.get(key);
      res.writeHead(response.status,output);
      if(req.method==='HEAD' || !response.body)return res.end();
      Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res);
    } catch(error) {
      if(res.headersSent){res.destroy();return;}
      json(res,error instanceof ApiError ? error.status : 500,{error:error instanceof ApiError ? error.message : 'The admin service could not complete this request.'});
    }
  });
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
  const config=configuration();
  createAdminServer(config).listen(config.port,config.secure?'0.0.0.0':'127.0.0.1',()=>console.log('Study admin is listening on port '+config.port+'; GitHub sign-in '+(config.clientId&&config.clientSecret?'configured':'not configured')));
}
