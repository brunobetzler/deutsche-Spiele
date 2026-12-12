const assert=require('node:assert/strict'),fs=require('node:fs');
function groupForRow(file,index){const d=JSON.parse(fs.readFileSync('assets/data/study/'+file));return d.groups.find(g=>g.rows.includes(index))?.id;}
for(const [f,i,g]of [['a1-kapitel-1.json',58,'alltag'],['a1-kapitel-3.json',40,'verkehr'],['a1-kapitel-3.json',58,'kultur'],['a1-kapitel-4.json',80,'mahlzeiten'],['a2-kapitel-2.json',163,'berufe'],['a2-kapitel-2.json',164,'studium'],['a2-kapitel-2.json',144,'studium'],['a2-kapitel-2.json',145,'berufe'],['a2-kapitel-3.json',51,'aktivitaeten'],['a2-kapitel-3.json',58,'vergleichen'],['a2-kapitel-3.json',63,'filme']])assert.equal(groupForRow(f,i),g,f+': '+i);
const d=JSON.parse(fs.readFileSync('assets/data/study/a2-kapitel-2.json'));assert(!d.groups.some(g=>g.id==='beruf-reisen-anspruchsvoll'),'Examples grouped by topic rather than difficulty');
const source=JSON.parse(fs.readFileSync('assets/data/study/a2-kapitel-3.json'));assert.equal(source.groups.find(g=>g.id==='hoffnung-und-angebote').title,'Angebote und Service');
console.log('Context grouping: course instructions, meals, directions, culture, study, careers, media and offers are in their intended groups.');
