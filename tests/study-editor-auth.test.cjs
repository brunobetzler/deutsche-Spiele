const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('assets/js/study-editor-loader.js','utf8');
function boot({host='brunobetzler.github.io',admin=null,published=null,drafts=[],unitId=null}={}){
  const unit={getAttribute:name=>name==='data-study-unit'?unitId:null,tagName:'P',dataset:{},innerHTML:'Original',parentElement:{closest(){return null;}},closest(){return null;},querySelector(){return null;},matches(){return false;}};
  Object.defineProperty(unit,'textContent',{get(){return this.innerHTML.replace(/<[^>]*>/g,'');}});
  const storage=new Map(),events={},children=[];
  const location={hostname:host,protocol:'https:',origin:'https://'+host,pathname:'/deutsche-Spiele/pruefung/a2.html',href:'https://'+host+'/deutsche-Spiele/pruefung/a2.html'};
  storage.set('deutsche-spiele:edits:v1:'+location.pathname,JSON.stringify(drafts));
  const document={
    currentScript:{src:'https://'+host+'/deutsche-Spiele/assets/js/study-editor-loader.js'},
    getElementById(id){const value=id==='study-admin-context'?admin:id==='study-published-edits'?published:null;return value?{textContent:JSON.stringify(value)}:null;},
    querySelectorAll(selector){return selector==='template[data-speaking-keyword]'?[]:[unit];},
    addEventListener(type,fn){events[type]=fn;},
    createElement(tag){if(tag==='template')return {innerHTML:'',content:{querySelectorAll(){return [];}}};return {dataset:{},listeners:{},setAttribute(){},addEventListener(type,fn){this.listeners[type]=fn;}};},
    body:{append(value){children.push(value);}}
  };
  const localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key),get length(){return storage.size;},key:index=>[...storage.keys()][index]};
  const context={document,window:{},location,localStorage,sessionStorage:{getItem(){return null;},removeItem(){}},URL,Blob,setTimeout};
  vm.runInNewContext(source,context);events.DOMContentLoaded();
  return {unit,app:context.window.StudyEditor,children,storage};
}
const first=boot({host:'localhost'});const hash=first.app.units[0].hash;
const patches=[{id:'u0',hash,html:'Published <strong>Grüße</strong>'}];
const draft=[{id:'u0',hash,html:'My old draft'}];
const publicPage=boot({published:{revision:'one',patches},drafts:draft});
assert.equal(publicPage.unit.innerHTML,patches[0].html,'Everyone sees the published original by default');
assert.equal(publicPage.app.canEdit,false,'Public visitors do not get an editor');
assert.equal(publicPage.children[0].textContent,'Export saved drafts','Old browser edits remain recoverable');
assert.equal(publicPage.storage.values().next().value,JSON.stringify(draft),'Never erase old drafts');
assert.equal(publicPage.app.publishedRevision,'one');
assert.equal(boot().children.length,0,'No edit button on the public site');
const local=boot({host:'localhost',drafts:draft});assert(local.app.canEdit);assert.equal(local.unit.innerHTML,'My old draft');assert.equal(local.children[0].textContent,'✎ Local draft');
const loggedOut=boot({host:'localhost',admin:{authenticated:false,login:'/auth/login'}});assert.equal(loggedOut.app.canEdit,false,'An admin origin cannot bypass authentication via localhost');assert.equal(loggedOut.children[0].textContent,'Sign in with GitHub');
const owner=boot({admin:{authenticated:true,csrf:'test',api:'/api/admin'},published:{revision:'one',patches}});assert(owner.app.canEdit);assert.equal(owner.children[0].textContent,'✎ Edit');assert.equal(owner.app.units[0].original,patches[0].html,'Reset restores the shared original, not an obsolete raw lesson');
console.log('Editor access: read-only public pages, owner authentication, shared originals, local drafts and recovery of existing browser edits passed.');

const stableId='topic:lesson-123456789abc:0',stable=boot({unitId:stableId,published:{revision:'migrated',patches:[{id:stableId,hash,html:'Migrated note'}]}});assert.equal(stable.app.units[0].id,stableId);assert.equal(stable.unit.innerHTML,'Migrated note','Published notes resolve by stable topic IDs');
