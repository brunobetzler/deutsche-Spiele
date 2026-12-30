const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const tasks=require('../assets/data/a2-writing.json'),task=tasks.find(t=>t.id==='schreiben-hochzeit-einladung'),w=task.cardWorkshop;
assert.equal(w.questions.length,3);assert.equal(w.matches.length,5);assert.equal(w.writingTasks.length,2);
assert.deepEqual(w.matches.map(m=>m.letter),['c','a','b','e','d']);
assert.deepEqual(task.phraseBank.rows.map(r=>r.sender),['Julia und Nils','Pia und Jan','Mai und Ben']);
assert.equal(task.targetWords,40,'Keep the original Mijail letter limit');
for(const card of w.writingTasks){const count=card.de.join(' ').trim().split(/\s+/).length;assert(count>=40&&count<=60);assert.equal(card.de.length,card.en.length);}
const file='pruefung/a2.html',before=fs.readFileSync(file,'utf8');
cp.execFileSync(process.execPath,['scripts/build-a2-writing.cjs']);
assert.equal(fs.readFileSync(file,'utf8'),before,'Writing generation is stable');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for(const question of w.questions)for(const key of ['de','en','answerDe','answerEn'])assert(before.includes(esc(question[key])));
for(const [de,en]of task.paragraphs){assert(before.includes(esc(de)));assert(before.includes(esc(en)));}
for(const card of task.phraseBank.rows)for(const line of [...card.de,...card.en])assert(before.includes(esc(line)));
let previous=-1;for(const part of ['brief','karten','fragen','woerter','redemittel','schreiben']){const at=before.indexOf(`id="${task.id}-${part}"`);assert(at>previous,'Logical lesson order');previous=at;}
assert(!before.slice(before.indexOf(`id="${task.id}"`),before.indexOf('<!-- writing-practice:end -->')).includes('<input'),'Solved practice uses no answer-entry form');
console.log('Wedding writing: original letter retained, three bilingual comprehension questions, five solved matches, ordered learning steps and two 40–60-word model cards verified.');
