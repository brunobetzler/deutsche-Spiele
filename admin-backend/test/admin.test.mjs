import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createAdminServer, configuration } from '../server.mjs';
import { cleanPublishedHtml, embedPublished, readPublished } from '../publishing.mjs';

const fixture='<!DOCTYPE html><html><head><script src="assets/js/study-editor-loader.js"></script></head><body><p>Original · Grüße</p></body></html>';
const json=value=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
async function setup(t) {
  let source=fixture, publicSource=null, userId=42, writes=0, exchangeBody;
  const config={...configuration({PUBLIC_ORIGIN:'https://admin.example',GITHUB_CLIENT_ID:'test-client',GITHUB_CLIENT_SECRET:'test-secret'}),port:0};
  const fakeFetch=async(url,options={})=>{
    if(url==='https://github.com/login/oauth/access_token'){exchangeBody=JSON.parse(options.body);return json({access_token:'server-only-test-token',expires_in:28800});}
    if(url==='https://api.github.com/user')return json({id:userId,login:'brunobetzler'});
    if(url==='https://api.github.com/repos/brunobetzler/deutsche-Spiele')return json({full_name:'brunobetzler/deutsche-Spiele',owner:{id:42,type:'User'},permissions:{push:true}});
    if(url.startsWith('https://api.github.com/repos/brunobetzler/deutsche-Spiele/contents/')){
      if(options.method==='PUT'){
        const body=JSON.parse(options.body);assert.equal(body.sha,'blob-'+writes);assert.equal(body.branch,'main');source=Buffer.from(body.content,'base64').toString();writes++;return json({commit:{sha:'commit-'+writes,html_url:'https://github.com/brunobetzler/deutsche-Spiele/commit/test'}});
      }
      return json({encoding:'base64',content:Buffer.from(source).toString('base64'),sha:'blob-'+writes});
    }
    if(url.startsWith(config.site))return new Response(publicSource??source,{headers:{'content-type':'text/html; charset=utf-8'}});
    throw Error('Unexpected outbound URL '+url);
  };
  const server=createAdminServer(config,{fetchImpl:fakeFetch,pages:['index.html','pruefung/a2.html']});server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const origin='http://127.0.0.1:'+server.address().port;
  const request=(path,options={})=>fetch(origin+path,{redirect:'manual',...options});
  async function login(){
    const begin=await request('/auth/login?return='+encodeURIComponent('/deutsche-Spiele/pruefung/a2.html#sprechen'));
    assert.equal(begin.status,302);const authorize=new URL(begin.headers.get('location'));
    assert.equal(authorize.origin,'https://github.com');assert.equal(authorize.searchParams.get('code_challenge_method'),'S256');assert.equal(authorize.searchParams.get('scope'),null);
    const state=authorize.searchParams.get('state');
    const callback=await request('/auth/callback?state='+state+'&code=test-code',{headers:{cookie:'__Host-study_oauth='+state}});
    assert.equal(callback.status,302);assert.equal(callback.headers.get('location'),'/deutsche-Spiele/pruefung/a2.html#sprechen');
    const setCookie=callback.headers.getSetCookie().find(value=>value.startsWith('__Host-study_session='));
    assert(setCookie.includes('HttpOnly')&&setCookie.includes('SameSite=Lax')&&setCookie.includes('Secure'));
    assert(setCookie.includes('Max-Age=28740'),'Owner session lasts up to the GitHub token lifetime, capped at eight hours');
    const cookie=setCookie.split(';')[0];const info=await request('/api/admin/session',{headers:{cookie}});const session=await info.json();
    assert.equal(session.user.id,42);assert(!JSON.stringify(session).includes('server-only-test-token'));
    assert.equal(exchangeBody.client_secret,'test-secret');assert.equal(exchangeBody.code_verifier.length,43);
    return {cookie,csrf:session.csrf};
  }
  const headers=s=>({Cookie:s.cookie,Origin:config.origin,'Content-Type':'application/json','X-Study-CSRF':s.csrf});
  return {request,login,headers,config,source:()=>source,writes:()=>writes,setUser:value=>{userId=value;},stalePublic:()=>{publicSource=fixture;}};
}

test('Unauthenticated access, forged OAuth callback and cross-site publishing are denied',async t=>{
  const app=await setup(t);
  assert.equal((await app.request('/api/admin/session')).status,401);
  assert.equal((await app.request('/auth/callback?code=bad&state=bad')).status,403);
  assert.equal((await app.request('/api/admin/publish',{method:'POST',body:'{}'})).status,401);
  const session=await app.login();
  assert.equal((await app.request('/api/admin/publish',{method:'POST',headers:{...app.headers(session),Origin:'https://attacker.example'},body:'{}'})).status,403);
  assert.equal((await app.request('/api/admin/publish',{method:'POST',headers:{...app.headers(session),'X-Study-CSRF':'wrong'},body:'{}'})).status,403);
  assert.equal(app.writes(),0);
});
test('Publishing saves sanitized shared content while keeping original lesson source and rejecting stale edits',async t=>{
  const app=await setup(t),session=await app.login();
  const patches=[{id:'u0',hash:'abc123',html:'<p>Neue Grüße <strong>für alle</strong><script>alert(1)</script><img src="x" onerror="bad()"></p>'}];
  const save=()=>app.request('/api/admin/publish',{method:'POST',headers:app.headers(session),body:JSON.stringify({path:'/deutsche-Spiele/pruefung/a2.html',revision:null,patches})});
  const response=await save();assert.equal(response.status,200);const result=await response.json();
  assert.equal(app.writes(),1);assert(result.revision);assert(!JSON.stringify(result).includes('server-only-test-token'));
  const shared=readPublished(app.source());assert.equal(shared.revision,result.revision);assert(!shared.patches[0].html.includes('<script'));assert(!shared.patches[0].html.includes('onerror'));
  assert(app.source().includes('<p>Original · Grüße</p>'),'Canonical lesson source is retained');
  assert(app.source().includes('\\u003c'),'Embedded JSON cannot close its script element');
  assert.equal((await save()).status,409);assert.equal(app.writes(),1);
});
test('Only approved HTML paths and the current repository owner can publish',async t=>{
  const app=await setup(t),session=await app.login();
  for(const path of ['/deutsche-Spiele/../assets/js/study-editor.js','/deutsche-Spiele/.github/workflows/pwn.yml','//elsewhere/index.html','/deutsche-Spiele/unknown.html']){
    const response=await app.request('/api/admin/publish',{method:'POST',headers:app.headers(session),body:JSON.stringify({path,revision:null,patches:[]})});assert.equal(response.status,400);
  }
  app.setUser(99);
  const response=await app.request('/api/admin/publish',{method:'POST',headers:app.headers(session),body:JSON.stringify({path:'/deutsche-Spiele/index.html',revision:null,patches:[]})});
  assert.equal(response.status,403);assert.equal(app.writes(),0);
});
test('Admin context stays on the admin origin and sign-out invalidates the session',async t=>{
  const app=await setup(t);
  const publicView=await (await app.request('/deutsche-Spiele/')).text();assert(publicView.includes('study-admin-context'));assert(publicView.includes('"authenticated":false'));
  const session=await app.login();
  const adminView=await (await app.request('/deutsche-Spiele/',{headers:{Cookie:session.cookie}})).text();
  assert(adminView.includes('"authenticated":true'));assert(!adminView.includes('server-only-test-token'));assert(!adminView.includes('test-secret'));
  const logout=await app.request('/api/admin/logout',{method:'POST',headers:app.headers(session),body:'{}'});assert.equal(logout.status,200);
  assert.equal((await app.request('/api/admin/session',{headers:{Cookie:session.cookie}})).status,401);
});
test('HTML sanitization retains German text and table formatting and rejects script-bearing markup',()=>{
  const result=cleanPublishedHtml('<table><tr><td colspan="2" style="color:red;background-image:url(javascript:bad)">größer <mark>Übung</mark></td></tr></table><a href="javascript:alert(1)">bad</a><iframe src="https://evil.example"></iframe><svg><path d="M0 0" onload="bad()"></path></svg>');
  assert(result.includes('größer'));assert(result.includes('<mark>Übung</mark>'));assert(result.includes('colspan="2"'));assert(!result.includes('javascript:'));assert(!result.includes('onload'));assert(!result.includes('<iframe'));
  const edited=embedPublished(fixture,[{id:'card:Stadt:0:answer',hash:'abc',html:'Ich wohne hier.'}],{revision:'one'});
  const again=embedPublished(edited.html,[{id:'card:Stadt:0:answer',hash:'abc',html:'Ich wohne dort.'}],{revision:'two'});
  assert.equal(again.html.split('id="study-published-edits"').length-1,1);assert.equal(readPublished(again.html).patches[0].html,'Ich wohne dort.');
});

test('Owner reload reads the latest GitHub revision while Pages is still stale',async t=>{
 const app=await setup(t),session=await app.login();app.stalePublic();
 const first=await app.request('/api/admin/publish',{method:'POST',headers:app.headers(session),body:JSON.stringify({path:'/deutsche-Spiele/pruefung/a2.html',revision:null,patches:[{id:'u0',hash:'abc',html:'First save'}]})});assert.equal(first.status,200);const saved=await first.json();
 const reload=await app.request('/deutsche-Spiele/pruefung/a2.html',{headers:{Cookie:session.cookie}});const html=await reload.text();assert.equal(readPublished(html).revision,saved.revision);assert(html.includes('First save'));assert.equal(reload.headers.get('cache-control'),'no-store');
 const second=await app.request('/api/admin/publish',{method:'POST',headers:app.headers(session),body:JSON.stringify({path:'/deutsche-Spiele/pruefung/a2.html',revision:readPublished(html).revision,patches:[{id:'u0',hash:'abc',html:'Second save'}]})});assert.equal(second.status,200);assert.equal(app.writes(),2);
});

test('Migrated topic units retain owner publishing support',()=>{
 const id='topic:lesson-123456789abc:17';const saved=embedPublished(fixture,[{id,hash:'abc',html:'Grüße <mark>bleiben</mark>'}]);assert.equal(readPublished(saved.html).patches[0].id,id);assert.equal(readPublished(saved.html).patches[0].html,'Grüße <mark>bleiben</mark>');assert.throws(()=>embedPublished(fixture,[{id:'topic:invalid',hash:'abc',html:'Bad ID'}]));
});
