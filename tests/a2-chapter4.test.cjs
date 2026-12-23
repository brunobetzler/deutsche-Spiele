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

assert.equal(d.readingMessages.texts.length,6);
assert(html.includes('data-topic-group="texte" class="grammar-tip" id="kapitel4-nachrichten-lesen"'));
assert.deepEqual(d.readingMessages.texts.map(t=>t.correct),[2,2,1,0,1,0]);
for(const t of d.readingMessages.texts){
  assert(html.includes(esc(t.de)));assert(html.includes(esc(t.en)));
  assert.equal(t.options.length,3);assert(html.includes(esc(t.options[t.correct])+' · richtig'));
  assert(t.de.includes(t.evidence.replace(/^… /,'')),'Answer evidence appears in the source text');
}
console.log('Six reading texts retain all choices, English translations and evidence for every answer.');
