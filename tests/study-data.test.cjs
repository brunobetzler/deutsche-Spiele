const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const audit=JSON.parse(fs.readFileSync('tests/study-migration.json','utf8'));
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let count=0,notes=0;
for(const [chapter,expected] of Object.entries(audit)){
 const data=JSON.parse(fs.readFileSync('assets/data/study/'+expected.source,'utf8')),html=fs.readFileSync(chapter,'utf8');
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(data.rows)).digest('hex'),expected.hash,'Original examples/notes changed: '+chapter);
 assert.equal(data.rows.length,expected.count);
 const indices=data.groups.flatMap(g=>g.rows);assert.equal(indices.length,data.rows.length);assert.equal(new Set(indices).size,data.rows.length);
 assert.equal((html.match(/data-study-row="/g)||[]).length,data.rows.length,'An original example was duplicated');
 assert.equal((html.match(/class="vocabulary-achtung"/g)||[]).length,expected.notes,'Achtung duplicated or missing');
 for(const group of data.groups.filter(g=>g.entries)){const assigned=group.entries.flatMap(e=>e.rows);assert.deepEqual([...assigned].sort((a,b)=>a-b),[...group.rows].sort((a,b)=>a-b),'Entry assignment changed');}
 for(const [i,r] of data.rows.entries()){
  const marker='<div class="vocabulary-example" data-study-row="'+i+'">';
  const begin=html.indexOf(marker);assert(begin>=0,'Missing example '+i+' in '+chapter);
  const tags=/<\/?div\b[^>]*>/g;tags.lastIndex=begin;let depth=0,match,end;
  while(match=tags.exec(html)){depth+=match[0].startsWith('</')?-1:1;if(!depth){end=tags.lastIndex;break;}}
  const row=html.slice(begin,end);
  assert(row.includes(escape(r.de)));
  assert(html.includes('<div class="vocabulary-example" data-study-translation="'+i+'">'+escape(r.en)+'</div>'));
  if(r.achtung){assert(row.includes(r.achtung),'Missing Achtung '+i);notes++;}
  for(const alt of r.acceptedDe||[])assert(row.includes(escape(alt)),'Missing alternate expression');
 }
 for(const group of data.groups){const block=html.slice(html.indexOf('id="lernwortschatz-'+group.id+'"'));const end=block.indexOf('<!-- study-table-block:end -->');const keys=[...block.slice(0,end).matchAll(/data-study-entry="([^"]+)"/g)].map(m=>m[1]);assert.equal(keys.length,new Set(keys).size,'Duplicate vocabulary entry within '+group.title);}
 assert(!/quiz-loader|quiz-engine|practice-stage|checkAnswer\(/.test(html),'Quiz UI remains: '+chapter);count+=data.rows.length;
}
assert.equal(count,1576);assert.equal(notes,216);
for(const file of ['references/praepositionen.html','references/komparativ_superlativ.html']){const html=fs.readFileSync(file,'utf8');assert.equal((html.match(/<details data-study-examples>/g)||[]).length,file.includes('komparativ_superlativ')?9:8);assert(!/data-hide-answers|study-exercises.js|data-study-exercise[\s>]/.test(html));}
console.log('Migration verified: all 1576 original examples, 216 Achtung notes and alternate expressions remain; no chapter quiz runtime.');
