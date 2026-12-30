const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const source=require('../assets/data/study/a2-kapitel-3.json'),reading=source.officePhoneReading;
assert.equal(reading.turns.length,11);
const html=fs.readFileSync(source.chapter,'utf8');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for(const [i,[speaker,de,en]]of reading.turns.entries()){
  assert.equal(speaker,i%2?'B':'A');assert(html.includes(esc(de)));assert(html.includes(esc(en)));
}
const phone=require('../assets/data/study/a1-kapitel-10.json').groups.find(g=>g.id==='telefon');
for(const term of ['verbinden','die Durchwahl','die Verbindung, die Verbindungen','außer Haus','ab + Dativ','jdn. erreichen','ausrichten'])assert(phone.entries.some(e=>e.term===term&&e.meaningEn));
assert.deepEqual(phone.entries.find(e=>e.term==='verbinden').rows,[48,49]);
assert.deepEqual(phone.entries.find(e=>e.term==='die Durchwahl').rows,[50,51]);
cp.execFileSync(process.execPath,['scripts/build-office-phone-reading.cjs']);
assert.equal(fs.readFileSync(source.chapter,'utf8'),html,'Reading generation remains stable');
const manifest=require('../assets/data/topic-migration.json');
const target=manifest.sections.find(s=>s.source.endsWith('#telefonat-durchwahl')).target;
assert(target.startsWith('themen/medien.html#'));assert(fs.readFileSync('themen/medien.html','utf8').includes(esc(reading.turns[6][1])));
console.log('Office phone lesson: seven contextual words, merged existing examples and eleven bilingual dialogue turns verified.');
