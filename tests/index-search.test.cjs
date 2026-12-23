const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {compileEntries,searchEntries}=require('../assets/js/index-search.js');
const source=[{title:'Größere Wohnungen',context:'A2 · Straße',category:'Wortschatz',aliases:'housing'}];
const compiled=compileEntries(source);
assert.equal(searchEntries(compiled,'GROSSERE strasse').length,1);
assert.equal(searchEntries(compiled,'housing A2').length,1);
assert.equal(searchEntries(compiled,'Wohnungen B1').length,0);
assert.equal(source[0].searchText,undefined,'Do not change the source data');
function node(){return {children:[],value:'',events:{},append(...items){for(const x of items)this.children.push(...(x.fragment?x.children:[x]));},replaceChildren(){this.children=[];},addEventListener(type,fn){this.events[type]=fn;},focus(){}};}
const input=node(),clear=node(),status=node(),results=node();
const card={dataset:{searchKind:'topics'},querySelector:selector=>selector==='input'?input:selector==='button'?clear:selector==='ul'?results:status};
let queries=0,onMutation;
const tile={getAttribute:()=> 'chapter.html',querySelector:()=>({textContent:'Kapitel 4'})};
const document={querySelectorAll(selector){if(selector==='.hub-search-card')return [card];if(selector==='.chapter-link'){queries++;return [tile];}return [{}];},createElement:()=>node(),createDocumentFragment:()=>({...node(),fragment:true})};
const window={CHAPTER_TOPIC_INDEX:[{file:'A2_KAPITEL_4.html',href:'chapter.html',level:'A2',grammar:['Gefühle'],reference:[]}]};
vm.runInNewContext(fs.readFileSync('assets/js/index-search.js','utf8'),{document,window,MutationObserver:class{constructor(fn){onMutation=fn;}observe(){}}});
assert.equal(queries,1);
for(const value of ['gefühle','A2 gefuhle','missing']){input.value=value;input.events.input();}
assert.equal(queries,1,'Typing reuses the compiled chapter index');
window.CHAPTER_TOPIC_INDEX[0].grammar=['Neue Wörter'];onMutation();input.value='neue';input.events.input();
assert.equal(queries,2,'Local edits invalidate the index');assert.equal(results.children.length,1);
input.events.keydown({key:'Escape'});assert.equal(input.value,'');assert(results.hidden);
console.log('Homepage search: accent handling, multiword aliases, cached indexing, edit invalidation and Escape passed.');
