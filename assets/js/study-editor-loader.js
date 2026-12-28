/* Register source content before menus and tables are enhanced; load the editor on demand. */
(() => {
  function createProxyBridge({units,clean,isEditing=()=>false}) {
    const proxies=new Map();
    function prune(){for(const [element]of proxies)if(!element.isConnected)proxies.delete(element);}
    function bindProxy(element,source){prune();const unit=units.find(u=>u.element===source)||units.find(u=>u.kind==='card-structure'&&u.element.contains(source));if(!unit)return;proxies.set(element,{unit,source,lastHTML:element.innerHTML});element.dataset.editorUnit=unit.id;element.contentEditable=String(isEditing());}
    function flushProxies(){prune();const changed=new Map();for(const [element,record]of proxies){if(element.innerHTML!==record.lastHTML){record.source.innerHTML=clean(element.innerHTML);record.lastHTML=element.innerHTML;changed.set(record.source,element);}}for(const [element,record]of proxies)if(changed.has(record.source)&&changed.get(record.source)!==element){element.innerHTML=record.source.innerHTML;record.lastHTML=element.innerHTML;}return changed.size>0;}
    function refreshProxies(){prune();for(const [element,record]of proxies){element.innerHTML=record.source.innerHTML;record.lastHTML=element.innerHTML;}}
    return{proxies,bindProxy,flushProxies,refreshProxies};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={createProxyBridge};
  if(typeof document==='undefined')return;
  const readData=id=>{try{return JSON.parse(document.getElementById(id)?.textContent||'null');}catch{return null;}};
  const published=readData('study-published-edits')||{revision:null,patches:[]};
  const admin=readData('study-admin-context');
  const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const canEdit=admin?admin.authenticated===true:local;
  const storageKey='deutsche-spiele:edits:v1:'+location.pathname;
  const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0).toString(36);};
  const clean=html=>{const t=document.createElement('template');t.innerHTML=html;const allowed=new Set('A ABBR ASIDE AUDIO B BLOCKQUOTE BR CAPTION CIRCLE CODE COL COLGROUP DD DEL DETAILS DIV DL DT EM FIGCAPTION FIGURE G H1 H2 H3 H4 H5 H6 HR I IMG KBD LI LINE MARK OL P PATH POLYGON POLYLINE PRE RECT S SECTION SMALL SOURCE SPAN STRONG SUB SUMMARY SUP SVG TABLE TBODY TD TFOOT TH THEAD TITLE TR U UL BUTTON'.split(' '));t.content.querySelectorAll('*').forEach(e=>{if(!allowed.has(e.tagName.toUpperCase()))e.remove();});t.content.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes]){if(/^on/i.test(a.name)||/^data-editor/.test(a.name)||['contenteditable','srcdoc','srcset','formaction','formtarget','form','action'].includes(a.name)||(['href','src','xlink:href'].includes(a.name)&&! /^(?:https?:|mailto:|tel:|#|\.?\.?\/|[^:/?#]+(?:[/?#]|$))/i.test(a.value.trim()))||(a.name==='style'&&/url\s*\(|expression|@import|behavior\s*:/i.test(a.value)))e.removeAttribute(a.name);}});return t.innerHTML;};
  const selector='table,p,li,h1,h2,h3,h4,summary,blockquote,dt,dd';const units=[];
  document.querySelectorAll(selector).forEach(e=>{if(e.closest('nav,script,style,button,[role="tablist"]')||e.parentElement.closest('[data-editor-unit]')||(e.tagName!=='TABLE'&&e.querySelector('table')))return;const id=e.getAttribute?.('data-study-unit')||'u'+units.length;units.push({id,element:e,hash:hash(e.textContent.trim()),original:e.innerHTML,transient:e.matches('[data-card-title],[data-card-status],[data-card-disclosure] > summary,[data-deal-word],[data-deal-status],[data-deal-disclosure] > summary')});e.dataset.editorUnit=id;});
  // Template content is not part of document.querySelectorAll. Give each card
  // field a stable source unit before applying saved edits or drawing cards.
  document.querySelectorAll('template[data-speaking-keyword]').forEach(template=>{
    template.content.querySelectorAll('tbody > tr').forEach((row,index)=>{
      for(const [kind,cell]of [['question',row.cells[0]],['answer',row.cells[1]]]){
        const source=document.createElement('span');source.dataset.cardSource=kind;
        for(const node of [...cell.childNodes])if(!(kind==='question'&&node.nodeType===1&&node.tagName==='SMALL'))source.append(node);
        cell.append(source);const id='card:'+encodeURIComponent(template.dataset.speakingKeyword)+':'+index+':'+kind;
        units.push({id,kind:'card',element:source,hash:hash(source.textContent.trim()),original:source.innerHTML});source.dataset.editorUnit=id;
      }
    });
  });
  const cardStructures=new Map();
  document.querySelectorAll('template[data-speaking-keyword]').forEach(template=>{const element=document.createElement('div'),id='card:'+encodeURIComponent(template.dataset.speakingKeyword)+':structure';units.push({id,kind:'card-structure',element,hash:hash(''),original:''});cardStructures.set(template,element);});
  let patches=[];try{patches=JSON.parse(localStorage.getItem(storageKey)||'[]');if(!Array.isArray(patches))patches=[];}catch{}
  const resolve=p=>units.find(u=>u.id===p.id&&u.hash===p.hash)||units.filter(u=>u.hash===p.hash).length===1&&units.find(u=>u.hash===p.hash);
  const publishedPatches=Array.isArray(published.patches)?published.patches:[];
  for(const p of publishedPatches){if(!p||typeof p.html!=='string')continue;const u=resolve(p);if(u){u.element.innerHTML=clean(p.html);u.original=u.element.innerHTML;}}
  const legacyPatches=patches;
  if(!canEdit)patches=[];
  let applied=0;for(const p of patches){if(!p||typeof p.html!=='string')continue;const u=resolve(p);if(u){u.element.innerHTML=clean(p.html);applied++;}}
  const bridge=createProxyBridge({units,clean,isEditing:()=>window.StudyEditor?.isEditing===true});
  window.StudyEditor={storageKey,units,clean,hash,resolve,applied,patches,publishedPatches,publishedRevision:published.revision||null,admin,canEdit,cardStructures,...bridge};
  const scriptURL=document.currentScript.src;
  document.addEventListener('DOMContentLoaded',()=>{if(!canEdit){if(admin?.login){const login=new URL(admin.login,location.href);if(login.origin===location.origin){const button=document.createElement('button');button.type='button';button.className='study-editor-launch';button.textContent='Sign in with GitHub';button.addEventListener('click',()=>location.assign(login.href));document.body.append(button);}}else if(legacyPatches.length){const button=document.createElement('button');button.type='button';button.className='study-editor-launch';button.textContent='Export saved drafts';button.addEventListener('click',()=>{const pages={};for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith('deutsche-spiele:edits:v1:'))try{pages[key.slice('deutsche-spiele:edits:v1:'.length)]=JSON.parse(localStorage.getItem(key));}catch{}}const href=URL.createObjectURL(new Blob([JSON.stringify({version:1,pages},null,2)],{type:'application/json'})),link=document.createElement('a');link.href=href;link.download='deutsche-spiele-edits.json';link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);});document.body.append(button);}return;}const launch=document.createElement('button');launch.type='button';launch.className='study-editor-launch';launch.textContent=admin?.authenticated?'✎ Edit':'✎ Local draft';launch.setAttribute('aria-label','Edit this page');launch.addEventListener('click',()=>{if(window.StudyEditor.open)return window.StudyEditor.open();launch.disabled=true;const script=document.createElement('script');const runtimeURL=new URL('study-editor.js',scriptURL);runtimeURL.search=new URL(scriptURL).search;script.src=runtimeURL.href;script.onload=()=>window.StudyEditor.open();script.onerror=()=>{launch.disabled=false;launch.textContent='Retry editor';};document.head.append(script);});document.body.append(launch);window.StudyEditor.launch=launch;try{if(sessionStorage.getItem(storageKey+':resume')==='true'){sessionStorage.removeItem(storageKey+':resume');launch.click();}}catch{}try{const view=JSON.parse(sessionStorage.getItem(storageKey+':view')||'null');sessionStorage.removeItem(storageKey+':view');if(view)requestAnimationFrame(()=>{const oldAnchor=document.documentElement.style.overflowAnchor;document.documentElement.style.overflowAnchor='none';const details=[...document.querySelectorAll('details')];for(const item of view.details||[]){const e=item.id?document.getElementById(item.id):details[item.index];if(e?.tagName==='DETAILS')e.open=item.open;}window.StudyTables?.prepare();const place=()=>{const u=units.find(u=>u.id===view.target?.id),y=u?u.element.getBoundingClientRect().top+scrollY-view.target.top:view.y;const previous=document.documentElement.style.scrollBehavior;document.documentElement.style.scrollBehavior='auto';window.scrollTo({left:view.x||0,top:y||0,behavior:'instant'});document.documentElement.style.scrollBehavior=previous;};requestAnimationFrame(()=>{place();requestAnimationFrame(()=>{place();document.documentElement.style.overflowAnchor=oldAnchor;});});});}catch{}});
})();
