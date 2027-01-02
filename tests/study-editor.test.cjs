const assert=require('node:assert/strict'),{grid,rectangle}=require('../assets/js/study-editor.js');
function table(spec){const group={},rows=spec.map(cells=>({parentElement:group,cells:cells.map(([rs=1,cs=1])=>({rowSpan:rs,colSpan:cs}))}));for(const row of rows)for(const c of row.cells)c.parentElement=row;return{rows};}
let t=table([[[1,1],[1,1]],[[1,1],[1,1]]]);assert.equal(grid(t).width,2);let r=rectangle(t,t.rows[0].cells[0],t.rows[1].cells[1]);assert.equal(r.cells.length,4);assert.equal(r.bottom-r.top,2);assert.equal(r.right-r.left,2);assert.equal(rectangle(t,t.rows[1].cells[1],t.rows[0].cells[0]).first,t.rows[0].cells[0]);
t=table([[[2,1],[1,1],[1,1]],[[1,2]],[[1,1],[1,1],[1,1]]]);r=rectangle(t,t.rows[0].cells[0],t.rows[1].cells[0]);assert.equal(r.cells.length,4,'Rectangles include whole rowspans and colspans');assert.equal(rectangle(t,t.rows[0].cells[1],t.rows[2].cells[1]),null,'Partial merged-cell overlap is rejected');t.rows[2].parentElement={};assert.equal(rectangle(t,t.rows[0].cells[0],t.rows[2].cells[0]),null,'Do not merge across table sections');
const fs=require('node:fs'),cp=require('node:child_process');let n=0;for(const f of cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(f=>f.endsWith('.html')&&!f.startsWith('.'))){const h=fs.readFileSync(f,'utf8');if(!h.includes('study-theme.css')||h.includes('id="study-chapter-migration"')||/http-equiv="refresh"/.test(h))continue;assert.equal((h.match(/src="[^"]*study-editor-loader.js(?:\?[^"]*)?"/g)||[]).length,1);assert(h.match(/<script\b[^>]*\ssrc=\"[^\"]+\"[^>]*>/)[0].includes('study-editor-loader.js'),'Register source units before other scripts');assert.equal((h.match(/href="[^"]*study-editor.css(?:\?[^"]*)?"/g)||[]).length,1);assert(!h.includes('src="../assets/js/study-editor.js"'),'Full editor stays lazy');n++;}assert.equal(n,require('../admin-backend/pages.json').length);console.log('Page editor: rectangular merges, spans, section boundaries and lazy integration across all active pages passed.');
const {toggleMode}=require('../assets/js/study-editor.js');let modes={bold:false,highlight:false,clear:false};modes=toggleMode(modes,'bold');assert.deepEqual(modes,{bold:true,highlight:false,clear:false});modes=toggleMode(modes,'highlight');assert.deepEqual(modes,{bold:true,highlight:true,clear:false});modes=toggleMode(modes,'clear');assert.deepEqual(modes,{bold:false,highlight:false,clear:true});modes=toggleMode(modes,'clear');assert.deepEqual(modes,{bold:false,highlight:false,clear:false});
modes=toggleMode({bold:false,highlight:false,clear:true},'highlight');assert.deepEqual(modes,{bold:false,highlight:true,clear:false});

const version=require('../scripts/sync-editor-assets.cjs').version();for(const file of cp.execFileSync('rg',['--files'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(f=>f.endsWith('.html')&&!f.startsWith('.'))){const h=fs.readFileSync(file,'utf8');if(h.includes('study-editor-loader.js')){assert(h.includes('study-editor-loader.js?v='+version),'Run node scripts/sync-editor-assets.cjs: '+file);assert(h.includes('study-editor.css?v='+version),'CSS cache version: '+file);}}

const {mergePatches}=require('../assets/js/study-editor.js');
const units=[{id:'u10',hash:'aaa'},{id:'u11',hash:'bbb'}],resolve=p=>units.find(u=>u.hash===p.hash);
const merged=mergePatches([{id:'u9',hash:'aaa',html:'Keep old note'},{id:'u10',hash:'bbb',html:'Old second note'}],[{id:'u11',hash:'bbb',html:'Updated second note'}],resolve);
assert.deepEqual([...merged.values()],[{id:'u10',hash:'aaa',html:'Keep old note'},{id:'u11',hash:'bbb',html:'Updated second note'}],'Reordered unit IDs must not erase unrelated published notes');

const {captureState,sameState}=require('../assets/js/study-editor.js');
const many=Array.from({length:2000},(_,i)=>({html:'text '+i})),previous=many.map(u=>u.html);
many[125].html='<mark>changed</mark>';many[800].html='typed elsewhere';let reads=0;
const next=captureState(many,previous,new Set([125,800]),u=>{reads++;return u.html;});
assert.equal(reads,2,'Formatting and pending typing serialize only edited units');
assert.equal(previous[125],'text 125','Undo state remains unchanged');
assert.equal(next[125],many[125].html);assert.equal(next[800],many[800].html);
assert(!sameState(previous,next));assert(sameState(next,next.slice()));
