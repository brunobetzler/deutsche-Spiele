const fs=require('node:fs'),assert=require('node:assert/strict');
const d=require('../assets/data/study/a2-kapitel-4.json');
const html=fs.readFileSync(d.chapter,'utf8');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
assert.equal(d.groups.length,10);
assert.equal(d.groups.flatMap(g=>g.entries).length,113);
for(const g of d.groups){
  assert.equal(new Set(g.entries.map(e=>e.term)).size,g.entries.length,'Unique entries in '+g.title);
  assert(html.includes(esc(g.title)));
  for(const e of g.entries){
    assert(e.pos&&e.meaningEn&&e.examples.length>=2,'Keep a basic and a more challenging example for '+e.term);
    assert(html.includes(esc(e.term)));
    for(const x of e.examples){assert(html.includes(esc(x.de)));assert(html.includes(esc(x.en)));}
  }
}
assert(html.includes('id="kapitel4-wenn"')&&html.includes('id="kapitel4-reaktionen"'));
assert(fs.readFileSync('index.html','utf8').includes('href="'+d.chapter+'"'));
console.log('A2 chapter 4: all 113 entries, ten contextual groups, German/English examples and homepage link verified.');
