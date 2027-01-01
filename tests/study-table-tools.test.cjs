const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {groupRows,matching,slicePage}=require('../assets/js/study-table-tools.js');
function node(tag='div',text='') { const attrs={},classes=new Set(); return {tagName:tag.toUpperCase(),textContent:text,children:[],attrs,style:{},hidden:false,value:'',events:{},classList:{contains:c=>classes.has(c),add:c=>classes.add(c)},setAttribute(k,v){attrs[k]=v;},hasAttribute:k=>k in attrs,toggleAttribute(k,on){if(on)attrs[k]='';else delete attrs[k];},addEventListener(k,f){this.events[k]=f;},append(...items){this.children.push(...items);},replaceChildren(){this.children=[];},querySelector(){return this.children.find(x=>x.attrs['aria-current']);},scrollIntoView(){},focus(){},dispatchEvent(e){this.events[e.type]?.(e);},click(){this.events.click?.();}}; }
function row(text,kind='',span=1,colSpan=1) { const r=node('tr',text); r.cells=[{rowSpan:span,colSpan}];if(kind)r.classList.add(kind);r.contains=t=>t===r;return r; }
const a=row('First'),note=row('Important note','',1,2),b=row('Second');
const units=groupRows([a,note,b]);assert.equal(units.length,2);assert.equal(units[0].rows.length,2,'A note stays with its example');assert.equal(matching(units,'important')[0],units[0]);
const spans=groupRows([row('Group','',3),row('two'),row('three'),row('Other')]);assert.equal(spans.length,2);assert.equal(spans[0].rows.length,3,'Rowspans stay intact');
const cat=row('Category','category-banner-row'),sub=row('Verb machen','sub-rule-row');
const verbs=groupRows([cat,sub,row('ich mache'),row('du machst'),row('gehen','sub-rule-row'),row('ich gehe')]);assert.equal(verbs.length,2);assert.equal(verbs[0].rows.length,2);assert(verbs[0].headers.includes(cat));assert.equal(matching(verbs,'machen')[0],verbs[0]);
const rows=Array.from({length:25},(_,i)=>row(i===24?'Straße special':'term '+i));assert.equal(slicePage(groupRows(rows),3,10).length,5);
const frame=node();frame.before=c=>frame.controls=c;frame.after=c=>frame.pages=c;
const table=node('table');table.parentElement={closest:()=>null};table.closest=()=>null;table.querySelector=()=>null;table.tBodies=[{rows}];
const document={createElement:tag=>node(tag),getElementById:()=>null};const window={location:{hash:''},addEventListener(){}};
vm.runInNewContext(fs.readFileSync('assets/js/study-table-tools.js','utf8'),{document,window,Event});window.StudyTableTools.enhance(table,frame);
const visible=()=>rows.filter(r=>!r.hasAttribute('data-study-page-hidden'));assert.equal(visible().length,10);
frame.pages.children.find(b=>b.textContent==='3').click();assert.equal(visible().length,5);assert(visible().includes(rows[24]));
const input=frame.controls.children[0].children[0];input.value='STRASSE';input.events.input();assert.equal(visible().length,1);assert.equal(visible()[0],rows[24],'Search includes all pages, ignoring accents');
frame.controls.children[1].click();assert.equal(visible().length,10,'Clear returns to first page');
rows[24].closest=()=>table;window.StudyTableTools.reveal(rows[24]);assert(visible().includes(rows[24]),'Anchor reveals its containing page');
rows[0].textContent='unique filtered';rows[0].classList.add('is-hidden');assert.equal(matching(groupRows(rows),'unique filtered').length,0,'External filters remain respected');
const count=frame.controls.children.length;window.StudyTableTools.enhance(table,frame);assert.equal(frame.controls.children.length,count,'No duplicate controls');
input.value='no such term';input.events.input();assert.equal(visible().length,0);
window.StudyTableTools.refresh(table,{resetSearch:true});assert.equal(input.value,'');assert.equal(visible().length,10,'Global search clears a stale local query and pagination');
console.log('Table tools: all-page search, paging, clear, external filters, notes, rowspans, verb groups and anchor reveal passed.');

let reads=0;
const probe=row('');Object.defineProperty(probe,'textContent',{get(){reads++;return 'Größer test';}});
const probeGroups=groupRows([probe]);
assert.equal(matching(probeGroups,'').length,1);assert.equal(reads,0,'Empty searches do not read row text');
assert.equal(matching(probeGroups,'grosser test').length,1);assert.equal(reads,1,'Multiword searches normalize each group once');

