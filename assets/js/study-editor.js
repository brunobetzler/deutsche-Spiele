/* On-demand page editor. Personal changes stay in this browser and can be exported. */
(() => {
  function grid(table){const rows=[...table.rows],map=[],positions=new Map();rows.forEach((row,r)=>{map[r]||=[];let c=0;for(const cell of row.cells){while(map[r][c])c++;const rs=cell.rowSpan||1,cs=cell.colSpan||1;positions.set(cell,{r,c,rs,cs});for(let y=r;y<r+rs;y++){map[y]||=[];for(let x=c;x<c+cs;x++)map[y][x]=cell;}c+=cs;}});return{rows,map,positions,width:Math.max(0,...map.map(r=>r.length))};}
  function rectangle(table,a,b){const g=grid(table),x=g.positions.get(a),y=g.positions.get(b);if(!x||!y||a.parentElement.parentElement!==b.parentElement.parentElement)return null;const top=Math.min(x.r,y.r),left=Math.min(x.c,y.c),bottom=Math.max(x.r+x.rs,y.r+y.rs),right=Math.max(x.c+x.cs,y.c+y.cs),cells=new Set();for(let r=top;r<bottom;r++)for(let c=left;c<right;c++){const cell=g.map[r]?.[c],p=g.positions.get(cell);if(!p||p.r<top||p.c<left||p.r+p.rs>bottom||p.c+p.cs>right)return null;cells.add(cell);}return{top,left,bottom,right,cells:[...cells],first:g.map[top][left]};}
  const toggleMode=(modes,key)=>{const next={...modes,[key]:!modes[key]};if(next[key]){if(key==='clear'){next.bold=false;next.highlight=false;}else next.clear=false;}return next;};
  const sameState=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((value,index)=>value===b[index]);
  function captureState(units,previous,indices,serialize){
    if(!previous||!indices)return units.map(serialize);
    const next=previous.slice();for(const index of indices)next[index]=serialize(units[index]);return next;
  }
  function mergePatches(published,drafts,resolve){
    const merged=new Map();
    for(const patch of [...published,...drafts]){
      const unit=resolve(patch),value=unit?{...patch,id:unit.id,hash:unit.hash}:patch;
      const key=unit?'unit:'+unit.id:'unmatched:'+patch.id+':'+patch.hash;
      merged.set(key,value);
    }
    return merged;
  }
  // Opening the toolbar changes layout and resets filters. Keep the visible text,
  // disclosure state and nested scroll panels in place through those updates.
  function holdView(doc,win){
    const x=win.scrollX,y=win.scrollY;
    const hit=doc.elementFromPoint?.(win.innerWidth/2,win.innerHeight*.5);
    const target=hit?.closest('p,li,td,th,summary,h2,h3,h4,h5');
    const top=target?.getBoundingClientRect().top;
    const details=[...doc.querySelectorAll('details')].map(element=>({element,open:element.open}));
    const panels=[...doc.querySelectorAll('.study-table-scroll,[data-deal-card],[data-card-result]')].map(element=>({element,top:element.scrollTop,left:element.scrollLeft}));
    const styles=[doc.documentElement,doc.body].map(element=>({element,anchor:element.style.overflowAnchor,behavior:element.style.scrollBehavior}));
    for(const {element}of styles){element.style.overflowAnchor='none';element.style.scrollBehavior='auto';}
    const restore=()=>{
      for(const item of details)if(item.element.isConnected!==false)item.element.open=item.open;
      for(const panel of panels)if(panel.element.isConnected!==false){panel.element.scrollTop=panel.top;panel.element.scrollLeft=panel.left;}
      const anchored=target?.isConnected!==false&&target?.getClientRects().length;
      win.scrollTo({left:x,top:anchored?win.scrollY+target.getBoundingClientRect().top-top:y,behavior:'instant'});
    };
    return{target,restore,finish(){restore();for(const {element,anchor,behavior}of styles){element.style.overflowAnchor=anchor;element.style.scrollBehavior=behavior;}}};
  }
  if(typeof module!=='undefined')module.exports={grid,rectangle,toggleMode,mergePatches,holdView,sameState,captureState};
  if(typeof window==='undefined'||!window.StudyEditor||window.StudyEditor.canEdit===false)return;
  const app=window.StudyEditor;let active=false,anchor=null,selected=[],range=null,history=[],cursor=0,timer,dirty=false,leaving=false;
  Object.defineProperty(app,'isEditing',{get:()=>active});
  const bar=document.createElement('aside');bar.className='study-editor-bar';bar.hidden=true;bar.setAttribute('aria-label','Page editor');
  let paintModes={bold:false,highlight:false,clear:false};
  const toolbarButtons=new Map();
  const actions=document.createElement('div');actions.className='study-editor-actions';bar.append(actions);
  const status=document.createElement('p');status.className='study-editor-status';status.setAttribute('role','status');
  const help=document.createElement('p');help.className='study-editor-help';help.textContent='Type to rewrite · Double-click a topic title · Shift-click cells → Merge. '+(app.admin?.authenticated?'Save draft stays in this browser. Publish updates the original website.':'Local drafts stay in this browser. Sign in on the admin site to publish.');bar.prepend(status);bar.append(help);document.body.append(bar);
  const say=text=>{status.textContent=text;updateButtons();};
  function updateButtons(){if(!toolbarButtons.size)return;toolbarButtons.get('Bold')?.setAttribute('aria-pressed',String(paintModes.bold));toolbarButtons.get('Highlight')?.setAttribute('aria-pressed',String(paintModes.highlight));toolbarButtons.get('Clear style')?.setAttribute('aria-pressed',String(paintModes.clear));document.body.classList.toggle('study-editor-paint',paintModes.bold||paintModes.highlight||paintModes.clear);toolbarButtons.get('Undo')?.toggleAttribute('disabled',cursor<=0);toolbarButtons.get('Redo')?.toggleAttribute('disabled',cursor>=history.length-1);toolbarButtons.get('Merge cells')?.classList.toggle('editor-ready',selected.length>1);}
  function serialize(unit){if(unit.transient)return unit.original;const copy=unit.element.cloneNode(true);for(const e of [copy,...copy.querySelectorAll('*')]){if(e.hasAttribute('data-topic-filtered')){e.removeAttribute('hidden');e.removeAttribute('data-topic-filtered');}for(const a of [...e.attributes])if(/^data-editor/.test(a.name)||['contenteditable','data-study-page-hidden'].includes(a.name))e.removeAttribute(a.name);e.classList.remove('editor-cell-selected','study-column-header');if(!e.getAttribute('class'))e.removeAttribute('class');if(!e.getAttribute('style'))e.removeAttribute('style');}return copy.innerHTML;}
  const state=()=>{app.flushProxies?.();return app.units.map(u=>serialize(u));};
  let savedState=state();
  const pendingUnits=new Set(),unitIndices=new Map(app.units.map((u,i)=>[u.id,i]));
  function queueUnit(element){const root=element?.closest?.('[data-editor-unit]'),index=unitIndices.get(root?.dataset.editorUnit);if(index===undefined)return false;pendingUnits.add(index);return true;}
  function snapshot(element){clearTimeout(timer);const targeted=element&&queueUnit(element);app.flushProxies?.();const next=captureState(app.units,history[cursor],targeted?pendingUnits:null,serialize);pendingUnits.clear();if(sameState(next,history[cursor]))return;history=history.slice(0,cursor+1);history.push(next);if(history.length>25)history.shift();cursor=history.length-1;dirty=!sameState(next,savedState);updateButtons();}
  function editable(){for(const u of app.units){if(u.element.tagName==='TABLE'){u.element.querySelectorAll('td,th,caption').forEach(e=>{if(!e.querySelector('table'))e.contentEditable=String(active);});}else u.element.contentEditable=String(active&&!u.transient&&u.kind!=='card-structure'&&u.element.tagName!=='SUMMARY');}for(const [element]of app.proxies||[])element.contentEditable=String(active);}
  function clearSelection(){selected.forEach(c=>c.classList.remove('editor-cell-selected'));selected=[];}
  function restore(values){clearSelection();anchor=null;range=null;app.units.forEach((u,i)=>{if(!u.transient)u.element.innerHTML=values[i];});app.refreshProxies?.();document.dispatchEvent(new Event('study-cards-refresh'));editable();dirty=!sameState(values,savedState);}
  function rememberRange(){if(!active)return;const sel=getSelection();if(sel.rangeCount){const r=sel.getRangeAt(0),e=r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer:r.commonAncestorContainer.parentElement;if(e.closest('[data-editor-unit]'))range=r.cloneRange();else if(!e.closest('.study-editor-bar'))range=null;}else if(!bar.contains(document.activeElement))range=null;updateButtons();}
  document.addEventListener('selectionchange',rememberRange);
  document.addEventListener('dblclick',event=>{const summary=event.target.closest('summary[data-editor-unit]');if(active&&summary){event.preventDefault();summary.contentEditable='true';summary.focus();}});
  function paint(r){if(!r||r.collapsed)return false;const parent=node=>node.nodeType===1?node:node.parentElement,start=parent(r.startContainer).closest('[contenteditable=true]'),end=parent(r.endContainer).closest('[contenteditable=true]');if(!start||start!==end)return false;getSelection().removeAllRanges();getSelection().addRange(r);if(paintModes.clear){document.execCommand('removeFormat',false);r=getSelection().getRangeAt(0);const marks=[...start.querySelectorAll('mark')].filter(m=>!m.parentElement.closest('mark')&&r.intersectsNode(m)),plans=marks.map(mark=>{const part=r.cloneRange();if(!mark.contains(part.startContainer))part.setStart(mark,0);if(!mark.contains(part.endContainer))part.setEnd(mark,mark.childNodes.length);const before=document.createRange();before.selectNodeContents(mark);before.setEnd(part.startContainer,part.startOffset);const after=document.createRange();after.selectNodeContents(mark);after.setStart(part.endContainer,part.endOffset);return{mark,before:before.cloneContents(),middle:part.cloneContents(),after:after.cloneContents()};});for(const p of plans){p.middle.querySelectorAll('mark').forEach(m=>m.replaceWith(...m.childNodes));const nodes=[];for(const [fragment,marked]of [[p.before,true],[p.middle,false],[p.after,true]]){if(!fragment.textContent&&!fragment.querySelector('br,img,audio,svg'))continue;if(marked){const m=p.mark.cloneNode(false);m.append(fragment);nodes.push(m);}else nodes.push(fragment);}p.mark.replaceWith(...nodes);}for(const e of start.querySelectorAll('mark,b,strong,em,i,u,span'))if(!e.textContent&&!e.querySelector('br,img,audio,svg'))e.remove();range=null;snapshot(start);say('Style cleared. Click another word or drag over text; click Clear style again to turn it off.');return true;}if(paintModes.bold&&!document.queryCommandState('bold'))document.execCommand('bold',false);r=getSelection().getRangeAt(0);if(paintModes.highlight){const first=parent(r.startContainer).closest('mark'),last=parent(r.endContainer).closest('mark');if(!first||first!==last){const mark=document.createElement('mark');mark.append(r.extractContents());r.insertNode(mark);r=document.createRange();r.selectNodeContents(mark);getSelection().removeAllRanges();getSelection().addRange(r);}}rememberRange();snapshot(start);say('Applied. Click another word or drag over text; click the tool again to turn it off.');return true;}
  function format(kind){paintModes=toggleMode(paintModes,kind);updateButtons();if(paintModes[kind]&&range&&!range.collapsed&&paint(range.cloneRange()))return;say((kind==='bold'?'Bold':kind==='clear'?'Clear style':'Highlight')+(paintModes[kind]?' on — click a word or drag over text.':' off.'));}
  function wordAt(x,y){let r;if(document.caretRangeFromPoint)r=document.caretRangeFromPoint(x,y);else{const pos=document.caretPositionFromPoint?.(x,y);if(pos){r=document.createRange();r.setStart(pos.offsetNode,pos.offset);r.collapse(true);}}if(!r)return null;let node=r.startContainer,index=r.startOffset;if(node.nodeType!==3){node=node.childNodes[index]||node.childNodes[index-1];index=0;}if(!node||node.nodeType!==3)return null;const text=node.textContent,isWord=ch=>!!ch&&/[\p{L}\p{N}_'’\-]/u.test(ch);index=Math.min(index,text.length-1);if(!isWord(text[index])&&isWord(text[index-1]))index--;if(!isWord(text[index]))return null;let left=index,right=index+1;while(left>0&&isWord(text[left-1]))left--;while(right<text.length&&isWord(text[right]))right++;r=document.createRange();r.setStart(node,left);r.setEnd(node,right);return r;}
  document.addEventListener('pointerup',event=>{if(!active||(!paintModes.bold&&!paintModes.highlight&&!paintModes.clear)||event.shiftKey||event.ctrlKey||event.metaKey||event.button!==0||!event.target.closest('[contenteditable=true]')||bar.contains(event.target))return;queueMicrotask(()=>{const sel=getSelection();if(!sel.rangeCount)return;const r=sel.getRangeAt(0);paint(r.collapsed?wordAt(event.clientX,event.clientY):r.cloneRange());});});
  function currentTable(){return anchor?.closest('table');}
  function addRow(){const table=currentTable();if(!table)return say('Click a table cell first.');const g=grid(table),tr=document.createElement('tr'),last=g.rows.at(-1),parent=last.parentElement;for(let c=0;c<g.width;c++)if(!g.map[g.rows.length]?.[c]){const cell=document.createElement(parent.tagName==='THEAD'?'th':'td');cell.innerHTML='<br>';tr.append(cell);}parent.append(tr);editable();anchor=tr.cells[0];anchor?.focus();snapshot();say('New row added.');}
  function addColumn(){const table=currentTable();if(!table)return say('Click a table cell first.');for(const row of table.rows){const cell=document.createElement(row.parentElement.tagName==='THEAD'?'th':'td');cell.innerHTML='<br>';row.append(cell);}editable();snapshot();say('New column added.');}
  function merge(){const table=currentTable();if(!table||selected.length<2)return say('Click the first cell, then Shift-click the last cell of a rectangle.');const rect=rectangle(table,selected[0],selected.at(-1));if(!rect)return say('Choose a complete rectangle in the same table section.');rect.first.innerHTML=rect.cells.map(c=>'<div>'+c.innerHTML+'</div>').join('');rect.first.rowSpan=rect.bottom-rect.top;rect.first.colSpan=rect.right-rect.left;for(const cell of rect.cells)if(cell!==rect.first)cell.remove();clearSelection();anchor=rect.first;editable();snapshot();say('Cells merged; all their text was kept.');}
  function undo(delta){snapshot();const next=cursor+delta;if(next<0||next>=history.length)return;cursor=next;restore(history[cursor]);say(delta<0?'Undone.':'Redone.');}
  function patchesNow(){let patches=app.patches.filter(p=>p&&typeof p.html==='string');app.units.forEach((u,i)=>{const html=serialize(u);if(html!==savedState[i]){patches=patches.filter(p=>app.resolve(p)!==u);patches.push({id:u.id,hash:u.hash,html:app.clean(html)});}});return patches;}
  let publishing=false;
  async function publish(){
    if(publishing||!app.admin?.authenticated)return;
    const publishButton=toolbarButtons.get('Publish');
    const position={x:scrollX,y:scrollY,panels:[...document.querySelectorAll('[data-deal-card],[data-card-result]')].map(element=>({element,top:element.scrollTop,left:element.scrollLeft}))};
    publishing=true;publishButton.disabled=true;publishButton.textContent='Publishing…';
    try{
      say('Publishing the original content…');snapshot();document.dispatchEvent(new Event('study-game-view-save'));
      const draftPatches=patchesNow();
      if(draftPatches.some(p=>!app.resolve(p)))throw Error('Some saved edits no longer match the current lesson. Export a backup so they can be reviewed before publishing.');
      localStorage.setItem(app.storageKey,JSON.stringify(draftPatches));
      const merged=mergePatches(app.publishedPatches,draftPatches,app.resolve);
      const response=await fetch(app.admin.api+'/publish',{signal:AbortSignal.timeout(60000),method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Study-CSRF':app.admin.csrf},body:JSON.stringify({path:location.pathname,revision:app.publishedRevision,patches:[...merged.values()]})});
      if(!response.headers.get('content-type')?.includes('application/json'))throw Error('The server is restarting or unavailable. Please try Publish again shortly.');
      const result=await response.json();
      if(response.status===401){
        try{localStorage.setItem(app.storageKey,JSON.stringify(draftPatches));app.patches=draftPatches;savedState=state();dirty=false;saveView();}
        catch{throw Error('Your sign-in expired. Export a backup before signing in again because this browser could not save the draft.');}
        say('Your sign-in expired. Your draft is saved. Sign in again to continue editing this page.');
        const login=document.createElement('a');login.className='editor-sign-in';login.textContent='Sign in again →';login.href='/auth/login?return='+encodeURIComponent(location.pathname+location.search+location.hash);login.addEventListener('click',()=>{try{sessionStorage.setItem(app.storageKey+':resume','true');}catch{}leaving=true;});status.append(' ',login);return;
      }
      if(response.status===409){
        localStorage.setItem(app.storageKey,JSON.stringify(draftPatches));app.patches=draftPatches;savedState=state();dirty=false;saveView();
        say('A newer version exists. Your edits are saved in this browser. Load the latest version, then Publish again.');
        const reload=document.createElement('button');reload.type='button';reload.textContent='Load latest version →';reload.addEventListener('click',()=>{sessionStorage.setItem(app.storageKey+':resume','true');leaving=true;location.reload();});status.append(' ',reload);return;
      }
      if(!response.ok)throw Error(result.error||'Publishing failed.');
      app.publishedRevision=result.revision;app.publishedPatches=result.patches;app.patches=[];app.applied=0;
      for(const patch of result.patches){const unit=app.resolve(patch);if(unit&&!unit.transient){const html=app.clean(patch.html);if(unit.element.innerHTML!==html)unit.element.innerHTML=html;unit.original=unit.element.innerHTML;}}
      app.refreshProxies?.();document.dispatchEvent(new Event('study-cards-refresh'));editable();savedState=state();dirty=false;
      const restorePosition=()=>{for(const panel of position.panels){panel.element.scrollTop=panel.top;panel.element.scrollLeft=panel.left;}window.scrollTo({left:position.x,top:position.y,behavior:'instant'});};
      requestAnimationFrame(()=>{restorePosition();requestAnimationFrame(restorePosition);});
      try{localStorage.removeItem(app.storageKey);}catch{}
      say('Published to GitHub. The public website will update after deployment.');
      if(result.commitUrl&&/^https:\/\/github\.com\//.test(result.commitUrl)){const link=document.createElement('a');link.href=result.commitUrl;link.target='_blank';link.rel='noopener';link.textContent=' View saved version ↗';status.append(link);}
    }catch(error){say((error.name==='TimeoutError'?'The server took too long to respond. Try Publish again shortly.':error.message)+' Your draft is still here; use Export backup to keep it.');}
    finally{publishing=false;publishButton.disabled=false;publishButton.textContent='Publish';}
  }
  async function signOut(){
    snapshot();if(dirty&&!confirm('Sign out without saving these changes? Export a backup first if you want to keep them.'))return;
    try{const response=await fetch(app.admin.api+'/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Study-CSRF':app.admin.csrf},body:'{}'});if(!response.ok)throw Error('Could not sign out.');dirty=false;leaving=true;location.reload();}catch(error){say(error.message);}
  }
  app.changeCards=change=>{snapshot();change();document.dispatchEvent(new Event('study-cards-refresh'));editable();snapshot();say('Questions updated. Publish to update both games for everyone.');};
  function saveView(){document.dispatchEvent(new Event('study-game-view-save'));try{const details=[...document.querySelectorAll('details')].map((e,index)=>({id:e.id,index,open:e.open}));const visible=app.units.filter(u=>u.element.getClientRects().length).map(u=>({id:u.id,top:u.element.getBoundingClientRect().top})),target=visible.find(u=>u.top>=0)||visible.at(-1);sessionStorage.setItem(app.storageKey+':view',JSON.stringify({x:scrollX,y:scrollY,details,target}));}catch{}}
  function save(){snapshot();try{const changed=app.units.filter((u,i)=>serialize(u)!==savedState[i]),cardOnly=changed.length&&changed.every(u=>u.kind==='card'||u.kind==='card-structure'),patches=patchesNow();localStorage.setItem(app.storageKey,JSON.stringify(patches));app.patches=patches;app.applied=patches.filter(p=>app.resolve(p)).length;savedState=state();dirty=false;if(cardOnly){say('Saved in this browser. Your card edits are shared by both games.');return;}saveView();say('Saved on this browser. Reloading to refresh tables…');leaving=true;location.reload();}catch{say('Storage is full or unavailable. Export a backup before closing.');}}
  function backup(){snapshot();const pages=Object.create(null);for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key.startsWith('deutsche-spiele:edits:v1:'))try{pages[key.slice('deutsche-spiele:edits:v1:'.length)]=JSON.parse(localStorage.getItem(key));}catch{}}
    pages[location.pathname]=[...new Map([...app.publishedPatches,...patchesNow()].map(p=>[p.id,p])).values()];const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,pages},null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='deutsche-spiele-edits.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Backup exported, including current unsaved edits.');}
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';bar.append(file);file.addEventListener('change',async()=>{const item=file.files[0];if(!item)return;try{if(item.size>15*1024*1024)throw Error('Backup is too large.');const data=JSON.parse(await item.text());if(data.version!==1||!data.pages||typeof data.pages!=='object'||Object.keys(data.pages).length>1000)throw Error('Invalid backup.');const entries=Object.entries(data.pages).map(([path,patches])=>{if(!path.startsWith('/')||path.length>500||!Array.isArray(patches)||patches.length>3000)throw Error('Invalid backup page.');return[path,patches.map(p=>{if(typeof p.id!=='string'||typeof p.hash!=='string'||typeof p.html!=='string')throw Error('Invalid edit.');return{id:p.id,hash:p.hash,html:app.clean(p.html)};})];});if(!confirm('Import this backup? It replaces saved edits for the included pages and discards unsaved changes. Export your current edits first if needed.'))return;for(const [path,patches]of entries)localStorage.setItem('deutsche-spiele:edits:v1:'+path,JSON.stringify(patches));dirty=false;leaving=true;location.reload();}catch(error){say('Import failed: '+error.message);}file.value='';});
  function closeEditor(){
    snapshot();
    if(dirty&&!confirm('Close without saving your latest changes?'))return;
    const view=holdView(document,window);
    document.dispatchEvent(new Event('study-game-view-save'));
    if(dirty)restore(savedState);
    active=false;dirty=false;leaving=false;
    clearSelection();paintModes={bold:false,highlight:false,clear:false};
    document.body.classList.remove('study-editor-active');
    bar.hidden=true;app.launch.hidden=false;app.launch.disabled=false;
    editable();updateButtons();
    for(const unit of app.units)if(unit.element.tagName==='TABLE')window.StudyTableTools?.refresh?.(unit.element);
    if(view.target)window.StudyTableTools?.reveal(view.target);
    view.restore();requestAnimationFrame(()=>{view.restore();requestAnimationFrame(()=>view.finish());});
  }
  function button(text,fn,cls=''){const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;b.addEventListener('mousedown',e=>e.preventDefault());if(text==='Bold'||text==='Highlight'||text==='Clear style')b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{b.classList.remove('editor-feedback');void b.offsetWidth;b.classList.add('editor-feedback');clearTimeout(b.feedbackTimer);b.feedbackTimer=setTimeout(()=>b.classList.remove('editor-feedback'),850);fn();updateButtons();});toolbarButtons.set(text,b);actions.append(b);return b;}
  button('Bold',()=>format('bold'));button('Highlight',()=>format('highlight'));button('Clear style',()=>format('clear'));button('Undo',()=>undo(-1));button('Redo',()=>undo(1));button('+ Row',addRow);button('+ Column',addColumn);button('Merge cells',merge);button('Save draft',save,'editor-save');if(app.admin?.authenticated)button('Publish',publish,'editor-publish');button('Export backup',backup);button('Import',()=>file.click());button('Reset page',()=>{if(confirm('Remove your saved edits for this page and return to the original content?')){localStorage.removeItem(app.storageKey);dirty=false;leaving=true;location.reload();}});if(app.admin?.authenticated)button('Sign out',signOut);button('Close',closeEditor);
  // Keep everyday editing and publishing visible; secondary tools remain one click away.
  const moreTools=document.createElement('details');moreTools.className='study-editor-more';
  const moreSummary=document.createElement('summary');moreSummary.textContent='More tools';
  const extraActions=document.createElement('div');extraActions.className='study-editor-extra-actions';
  moreTools.append(moreSummary,extraActions);actions.after(moreTools);
  for(const name of ['+ Row','+ Column','Merge cells','Export backup','Import','Reset page','Sign out']){const control=toolbarButtons.get(name);if(control)extraActions.append(control);}
  document.addEventListener('click',event=>{if(!active||bar.contains(event.target))return;const cell=event.target.closest('td,th');if(cell&&cell.closest('[data-editor-unit]')){if(event.shiftKey&&anchor&&anchor.closest('table')===cell.closest('table')){event.preventDefault();const rect=rectangle(cell.closest('table'),anchor,cell);clearSelection();if(rect){selected=rect.cells;selected.forEach(c=>c.classList.add('editor-cell-selected'));say(selected.length+' cells selected.');}else say('Select whole cells within one table section.');}else{clearSelection();anchor=cell;selected=[cell];}}if(event.target.closest('[data-editor-unit] a')||event.target.closest('summary[contenteditable=true]'))event.preventDefault();},true);
  document.addEventListener('input',event=>{if(active&&event.target.closest('[data-editor-unit]')){queueUnit(event.target);clearTimeout(timer);timer=setTimeout(()=>snapshot(event.target),350);say('Editing — not saved yet.');}});
  document.addEventListener('paste',event=>{if(!active||!event.target.closest('[data-editor-unit]'))return;event.preventDefault();document.execCommand('insertText',false,event.clipboardData.getData('text/plain'));snapshot();});
  document.addEventListener('keydown',event=>{if(!active||!event.target.closest('[data-editor-unit]'))return;if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();save();return;}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();undo(event.shiftKey?1:-1);return;}if(event.key!=='Tab')return;const cell=event.target.closest('td,th');if(!cell)return;event.preventDefault();const cells=[...cell.closest('table').rows].flatMap(r=>[...r.cells]),i=cells.indexOf(cell),next=cells[i+(event.shiftKey?-1:1)];if(next){anchor=next;next.focus();}else if(!event.shiftKey){anchor=cell;addRow();}else actions.querySelector('button').focus();});
  window.addEventListener('beforeunload',event=>{if(active&&!leaving){snapshot();if(dirty){event.preventDefault();event.returnValue='';}}});
  app.open=()=>{const view=holdView(document,window);active=true;bar.hidden=false;app.launch.hidden=true;app.launch.disabled=false;document.body.classList.add('study-editor-active');for(const search of document.querySelectorAll('input[type=search],.search-input')){if(!search.value)continue;search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));search.dispatchEvent(new Event('change',{bubbles:true}));}for(const u of app.units)if(u.element.tagName==='TABLE')for(const row of u.element.rows){row.hidden=false;row.style.display='';row.classList.remove('is-hidden');row.removeAttribute('data-study-page-hidden');}editable();savedState=state();history=[savedState];cursor=0;say(app.patches.length>app.applied?'Edit mode on. Some older edits no longer match updated content; export a backup to keep them.':(app.admin?.authenticated?'Owner edit mode. Publish updates the original website; Save draft is private.':'Local draft mode. These edits are not published.'));view.restore();requestAnimationFrame(()=>{view.restore();requestAnimationFrame(()=>view.finish());});};
})();
