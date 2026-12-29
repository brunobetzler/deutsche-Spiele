const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');let wrapped=0;const events={};
function table(hidden){const frame={classList:{contains(){return true},add(){wrapped++}},setAttribute(){}};return {hidden,parentElement:frame,closest(){return this.hidden?{}:null},querySelector(){return {textContent:'Example'}},rows:[],tHead:{}};}
const visible=table(false),closed=table(true);const root={querySelectorAll(){return [visible,closed]}};const document={querySelectorAll:root.querySelectorAll,addEventListener(type,fn){events[type]=fn}};const window={};vm.runInNewContext(fs.readFileSync('assets/js/study-tables.js','utf8'),{document,window});events.DOMContentLoaded();assert.equal(wrapped,1,'Closed content is not enhanced eagerly');window.StudyTables.prepare(root);assert.equal(wrapped,1,'Table setup is idempotent');closed.hidden=false;events.toggle({target:{tagName:'DETAILS',open:true,querySelectorAll(){return [closed]}}});assert.equal(wrapped,2,'Newly opened content is prepared');events.toggle({target:{tagName:'DETAILS',open:true,querySelectorAll(){return [closed]}}});assert.equal(wrapped,2);console.log('Table enhancement: deferred closed content, opening behavior and idempotency passed.');

// Canonical vocabulary tables already have a scroll frame: never nest a second one.
const existing=table(false);existing.parentElement.classList.contains=name=>name==='study-table-scroll';
const callbacks={};let created=0;
vm.runInNewContext(fs.readFileSync('assets/js/study-tables.js','utf8'),{
  document:{querySelectorAll(){return [existing]},addEventListener(type,fn){callbacks[type]=fn},createElement(){created++;throw Error('Redundant scroll frame')}},window:{}
});
callbacks.DOMContentLoaded();assert.equal(created,0);
console.log('Existing vocabulary scroll frames are reused without duplicate borders or padding.');
