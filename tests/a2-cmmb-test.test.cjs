const assert=require('node:assert/strict'),fs=require('node:fs');
const data=require('../assets/data/a2-cmmb-test.json'),render=require('../scripts/lib/render-cmmb-test.cjs');
assert.equal(data.listening.length,5);assert.equal(data.listeningNotes.length,5);
assert.equal(data.readings.length,2);assert.equal(data.readings.flatMap(r=>r.questions).length,10);
assert.equal(data.grammar.length,20);assert.equal(data.sentenceBuilding.length,5);
for(const [question,options,correct]of [...data.listening,...data.grammar,...data.readings.flatMap(r=>r.questions)]){assert(question);assert(correct>=0&&correct<options.length);}
const words=data.writing.model.split(/\s+/).length;assert(words>=30&&words<=40,'Email follows the photographed word limit');
const html=render();assert(!html.includes('<audio'));assert(!html.includes('<input'));assert(html.includes('Nicht bestimmbar ohne Audio.'));assert(html.includes('Audio fehlt'));
assert(html.includes('Glück gehabt'));assert(html.includes('Reisen mit Mama'));assert(html.includes('data-study-examples'));
assert(fs.readFileSync('pruefung/a2.html','utf8').includes(html));
console.log('CMMB extra test: all photographed tasks, valid model answers, email length and explicit missing-audio notes passed.');
