const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');const data=require('../assets/data/a2-speaking-part1.json'),file='pruefung/a2.html',before=fs.readFileSync(file,'utf8');cp.execFileSync(process.execPath,['scripts/build-a2-speaking.cjs']);const html=fs.readFileSync(file,'utf8');assert.equal(html,before,'Static generation stays stable');assert.equal(data.groups.length,6);const terms=new Set();for(const g of data.groups)for(const t of g.topics){assert(!terms.has(t.term),'Unique keyword '+t.term);terms.add(t.term);assert.equal(t.examples.length,t.term==='Familie'?5:['Land','Weihnachten'].includes(t.term)?3:2,'Keep requested question count: '+t.term);assert.equal(new Set(t.examples.map(e=>e.question)).size,t.examples.length);for(const e of t.examples){assert(html.includes(e.question));assert(html.includes(e.answer));for(const a of e.alternatives||[])assert(html.includes(a));}}const ids=['hoeren','lesen','schreiben','sprechen','grammatik'];let at=-1;for(const id of ids){const next=html.indexOf('<section class="sheet-card exam-area" id="'+id+'"');assert(next>at,'Skill sections follow navigation order');at=next;}for(const id of ['themenkarten','eigene-situation','fragen-bilden','sprechen-teil2'])assert(html.includes('id="'+id+'"'),'Legacy links preserved');console.log('A2 speaking: six groups, unique keywords, two questions per keyword plus the requested Familie and Land additions, all model answers, stable generation and skill order passed.');

for(const term of ["Familienname","Wohnung","Arbeit","Arbeitszeit","Traumberuf","Studium","Wetter","Einkaufen","Verkehrsmittel","Tiere","Medien","Weihnachten","Feste / Lieblingsfest"])assert(terms.has(term),"Missing Wordwall topic: "+term);assert(html.includes("https://wordwall.net/de/resource/60215009/goethe-zertifikat-a2-sprechen-teil-1"),"Credit topic source");

for(const t of data.groups.flatMap(g=>g.topics)){assert.deepEqual(t.examples.map(e=>e.difficulty),t.term==='Familie'?['easy','a2-plus','easy','a2-plus','a2-plus']:t.term==='Land'?['easy','a2-plus','a2-plus']:t.term==='Weihnachten'?['easy','easy','a2-plus']:['easy','a2-plus'],t.term+' difficulty order');for(const e of t.examples){assert(!e.alternatives?.length,'Exactly one answer per question');const count=(e.answer.match(/[.!?](?:\s|$)/g)||[]).length;assert(count>=2&&count<=3,t.term+' answers have 2–3 sentences');}}
assert.equal(terms.size,102);assert.equal(data.groups.flatMap(g=>g.topics).flatMap(t=>t.examples).length,209);
assert.equal((html.match(/Starke A2-Antwort/g)||[]).length,105,'Stronger answer per keyword');
assert(html.includes('209 Fragen'),'Show reduced total');

const patterns=require('../assets/data/a2-speaking-patterns.json');
const patternTerms=new Set(patterns.flatMap(p=>p.rows.map(r=>r[0])));
for(const term of terms)assert(patternTerms.has(term),'Reusable patterns cover keyword: '+term);
for(const p of patterns)for(const row of p.rows){assert.equal(row.length,5);assert(row.every(s=>typeof s==='string'&&s.trim()));for(const answer of row.slice(3)){const count=(answer.match(/[.!?](?:\s|$)/g)||[]).length;assert(count>=2&&count<=3,'Pattern answer has 2–3 sentences: '+row[0]);}}
const part1=html.slice(html.indexOf('<!-- speaking-part1:start -->'),html.indexOf('<!-- speaking-part1:end -->'));
const modeNav=part1.match(/<nav data-speaking-part1-modes[\s\S]*?<\/nav>/)[0];
assert.equal((modeNav.match(/<a /g)||[]).length,3,'Two games and the requested keyword lookup');
for(const id of ['teil1-kartenspiel','teil1-flashcards','teil1-woerter-suchen'])assert(modeNav.includes('href="#'+id+'"'));
for(const id of ['teil1-themen','teil1-fragemuster','teil1-uebungen','teil1-hilfe'])assert(!part1.includes('id="'+id+'"'),'Removed extra mode: '+id);
assert.equal((part1.match(/<template data-speaking-keyword=/g)||[]).length,terms.size,'Both games reuse complete topic templates');
assert(fs.readFileSync('assets/js/exam-workspace.js','utf8').includes('navigation: speakingModes'),'Reuse shared tab controller for the modes');

for(const term of ["Sonntag","Garten","Bücher","Abendessen","Haushalt","Reisen","Prüfungen","Mittagspause","Fernsehen","Feierabend","Lehrer","Café","Stadt","Filme","Aussehen"])assert(terms.has(term),"Worksheet keyword: "+term);

for(const q of ['Was machst du gern mit deiner Familie?','Besuchst du oft deine Familie?'])assert(data.groups.flatMap(g=>g.topics).find(t=>t.term==='Familie').examples.some(e=>e.question===q));

assert(data.groups.flatMap(g=>g.topics).find(t=>t.term==='Familie').examples.some(e=>e.question==="Wie oft treffen Sie Ihre Familie, und was machen Sie gern zusammen?"),"Formal family frequency and shared activities question");

for(const t of data.groups.flatMap(g=>g.topics)){assert(t.memorySentence?.trim(),"Reusable sentence: "+t.term);for(const e of t.examples)assert(e.answer.endsWith(t.memorySentence),"Answers reuse the same topic sentence: "+t.term);}

const newSource=data.sources.find(s=>s.url.includes("58278190"));assert.equal(newSource.keywordMap.length,60,"All linked worksheet words covered");for(const entry of newSource.keywordMap)for(const topic of entry.topics)assert(terms.has(topic),"Source keyword mapped: "+entry.sourceTerm);

const partTabs=html.match(/<nav class="exam-speaking-paths" data-speaking-parts[\s\S]*?<\/nav>/)?.[0];
assert(partTabs && partTabs.includes('href="#sprechen-teil1"') && partTabs.includes('href="#sprechen-teil2"'),"Distinct Part 1 and Part 2 tabs");
assert(html.includes('id="sprechen-teil1" data-speaking-part') && html.includes('id="sprechen-teil2" data-speaking-part'),"Each part has its own panel");
assert.equal((html.match(/id="sprachhinweise"/g)||[]).length,1,"Language notes remain available once");
assert(fs.readFileSync("assets/js/exam-workspace.js","utf8").includes("navigation: speakingParts"),"Part selection reuses shared tabs");

assert(data.groups.flatMap(g=>g.topics).find(t=>t.term==='Weihnachten').examples.some(e=>e.question==='Magst du Weihnachten?' && e.difficulty==='easy'),"Additional easy Christmas question");

for(const note of require('../assets/data/a2-speaking-phrases.json')){const html=fs.readFileSync('pruefung/a2.html','utf8');assert(html.includes('id=\"'+note.id+'\"'));assert(html.indexOf('id=\"'+note.id+'\"')<html.indexOf('id=\"teil1-kartenspiel\"'));for(const row of note.rows)for(const value of row)assert(html.includes(value));}

const school=data.groups.flatMap(g=>g.topics).find(t=>t.term==='Schulweg');assert(school.aliases.includes('Kursweg'));assert(!terms.has('Kursweg'));assert(html.includes('data-speaking-keyword=\"Schulweg\" data-speaking-aliases=\"Kursweg\"'));assert(!html.includes('data-speaking-keyword=\"Kursweg\"'));
