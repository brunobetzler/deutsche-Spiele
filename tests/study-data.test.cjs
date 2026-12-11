const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const audit=JSON.parse(fs.readFileSync('tests/study-migration.json','utf8'));
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let count=0,notes=0;
for(const [chapter,expected] of Object.entries(audit)){
 const data=JSON.parse(fs.readFileSync('assets/data/study/'+expected.source,'utf8')),html=fs.readFileSync(chapter,'utf8');
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(data.rows)).digest('hex'),expected.hash,'Original examples/notes changed: '+chapter);
 assert.equal(data.rows.length,expected.count);
 const indices=data.groups.flatMap(g=>g.rows);assert.equal(indices.length,data.rows.length);assert.equal(new Set(indices).size,data.rows.length);
 for(const [i,r] of data.rows.entries()){
  const begin=html.indexOf('<tr data-study-row="'+i+'">');assert(begin>=0,'Missing example '+i+' in '+chapter);
  const tags=/<\/?tr\b[^>]*>/g;tags.lastIndex=begin;let depth=0,match,end;
  while(match=tags.exec(html)){depth+=match[0].startsWith('</')?-1:1;if(!depth){end=tags.lastIndex;break;}}
  const row=html.slice(begin,end);
  assert(row.includes(escape(r.de)));assert(row.includes(escape(r.en)));
  if(r.achtung){assert(row.includes(r.achtung),'Missing Achtung '+i);notes++;}
  for(const alt of r.acceptedDe||[])assert(row.includes(escape(alt)),'Missing alternate expression');
 }
 assert(!/quiz-loader|quiz-engine|practice-stage|checkAnswer\(/.test(html),'Quiz UI remains: '+chapter);count+=data.rows.length;
}
assert.equal(count,1576);assert.equal(notes,216);
for(const file of ['references/praepositionen.html','references/komparativ_superlativ.html']){const html=fs.readFileSync(file,'utf8');assert.equal((html.match(/<details data-study-examples>/g)||[]).length,8);assert(!/data-hide-answers|study-exercises.js|data-study-exercise[\s>]/.test(html));}
console.log('Migration verified: all 1576 original examples, 216 Achtung notes and alternate expressions remain; no chapter quiz runtime.');
