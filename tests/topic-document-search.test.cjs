const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const normalize=require('../assets/js/topic-document.js').normalize;
assert.equal(normalize('GRÖẞE Straße'),'grosse strasse');
function control(value=''){return{value,listeners:{},addEventListener(name,fn){this.listeners[name]=fn},focus(){this.focused=true}}}
const search=control(),level=control(),clear=control(),status={},empty={};level.options=[{value:''},{value:'A1'},{value:'A2'}];
let reads=0;
function block(title,texts){
  const group={};
  const rows=texts.map(text=>({get textContent(){reads++;return text},hidden:false,closest(){return group},toggleAttribute(name,value){this.filtered=value}}));
  const b={open:false,hidden:false,dataset:{lessonLevel:'A1'},get textContent(){reads++;return title+' '+texts.join(' ')},querySelector(){return{textContent:title}},querySelectorAll(selector){return selector==='[data-study-entry]'?rows:[group]}};
  return{b,group,rows};
}
const lesson=block('Money',['Girokonto account','überweisen transfer money']);
const section={querySelectorAll(){return[lesson.b]}};
const inputs={'[data-topic-search]':search,'[data-topic-level]':level,'[data-topic-clear]':clear,'[data-topic-status]':status,'[data-topic-empty]':empty};
const root={listeners:{},querySelector(s){return inputs[s]},querySelectorAll(s){return s==='[data-lesson-level]'?[lesson.b]:[section]},addEventListener(n,f){this.listeners[n]=f}};
const events={};let queued,cancelled=0;
vm.runInNewContext(fs.readFileSync('assets/js/topic-document.js','utf8'),{document:{querySelector(){return root},addEventListener(n,f){events[n]=f}},window:{},requestAnimationFrame(fn){queued=fn;return 1},cancelAnimationFrame(){cancelled++}});
events.DOMContentLoaded();assert.equal(reads,0,'Do not index hidden lessons during startup');
assert(level.options[2].disabled,'Unavailable levels are disabled');
const type=value=>{search.value=value;search.listeners.input();queued()};
type('account');assert(lesson.b.open);assert(!lesson.rows[0].hidden);assert(lesson.rows[1].hidden);
const cachedReads=reads;type('transfer');assert.equal(reads,cachedReads,'Reuse text and DOM references between searches');
assert(lesson.rows[0].hidden);assert(!lesson.rows[1].hidden);
type('money account');assert(!lesson.rows[0].hidden,'Match a topic word together with a row word');
type('account transfer');assert(lesson.b.hidden,'Words split across unrelated rows must not produce an empty matching lesson');assert(!empty.hidden);
clear.listeners.click();assert(!lesson.b.hidden);assert(!lesson.b.open,'Restore disclosure state when search clears');assert(lesson.rows.every(r=>!r.hidden&&!r.filtered));assert(search.focused);
root.listeners.input({target:{closest(){return true}}});type('account');assert(reads>cachedReads,'Editing invalidates cached text');
assert(cancelled>0);console.log('Topic search: deferred indexing, cached DOM, precise row matches, clear/restore and edit invalidation passed.');
