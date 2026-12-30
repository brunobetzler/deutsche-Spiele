const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const topics=require('../assets/data/a2-speaking-part2.json'),guide=require('../assets/data/a2-speaking-part2-guide.json');
const file='pruefung/a2.html',before=fs.readFileSync(file,'utf8');
cp.execFileSync(process.execPath,['scripts/build-a2-speaking-part2.cjs']);
assert.equal(fs.readFileSync(file,'utf8'),before,'Part 2 generation stays stable');
assert.equal(topics.length,25);
for(const t of topics){assert(before.includes(t.deHtml));assert(before.includes(t.mapHtml));assert(t.openings.length>=3);}
assert.deepEqual(guide.steps.map(s=>s[0]),['1','8','1']);
assert(before.indexOf('id="teil2-aufbau"')>before.indexOf('id="sprechen-teil2"'));
assert(before.indexOf('id="teil2-aufbau"')<before.indexOf('id="teil2-verbindungen"'));
const music=topics.find(t=>t.id==='teil2-musik');
assert(music.deHtml.includes('Ich höre gern Rap.'));
assert.equal(music.deHtml.replace(/<[^>]+>/g,' ').split(/[.!?]+/).filter(s=>s.trim()).length,10);
for(const phrase of ['Welche Musik?','Wann hören Sie Musik?','Lieblingslied?','Konzerte?','beim Kochen','im Bus sitze','ab und zu','recht günstig','entspannen','Auf uns'])assert((music.mapHtml+JSON.stringify(music.alternatives)).includes(phrase),phrase);
console.log('Part 2: English structure guide, all fourteen models, ten-sentence rap presentation and worksheet alternatives verified.');

assert.equal(music.alternatives.branches.length,4);
assert.equal(music.alternatives.frames.length,5);
assert(before.includes('class="speaking-alternatives-grid"'));
assert.deepEqual(topics.slice(0,14).map(t=>t.alternatives.branches.length),[5,5,5,6,3,3,3,4,4,4,4,4,4,4],'Every original cue has an alternative branch');
for(const t of topics.filter(t=>t.alternatives)){
  assert(t.speakingPlan&&before.includes(t.speakingPlan));
  assert(t.alternatives.frames.length>=3);
  for(const b of t.alternatives.branches){
    assert(b.items.length>=2);
    for(const [de,en] of b.items){assert(de&&en);}
  }
}
assert.equal((before.match(/class="speaking-alternatives"/g)||[]).length,14);
console.log('All fourteen themes have tailored speaking plans and translated alternative answers for every cue.');
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
for(const t of topics){
  assert(t.modelParts.length>=5,'Visible model sections for '+t.id);
  assert(plain(t.modelParts.map(p=>p.html).join(' ')).startsWith(plain(t.originalDeHtml)),'Preserve every original sentence: '+t.id);
  assert(t.modelParts[0].label.includes('Opening'));
  assert(t.modelParts.at(-1).label.includes('Closing'));
  assert(t.deHtml.includes('speaking-model-part-label'));
}
console.log('Every model is visibly divided into opening, individual points and closing; all original sentences remain.');

const housing=topics.find(t=>t.id==='teil2-wohnen');
assert(housing.deHtml.includes('Ich wohne allein.'));
assert(housing.deHtml.includes('eine Art Schlafbox'));
assert.equal(housing.modelParts.length,6);
assert.equal(housing.originalDeHtml.split(/[.!?]+/).filter(s=>s.replace(/<[^>]+>/g,'').trim()).length,10);
for(const id of ['teil2-gesundheit','teil2-freizeit','teil2-weihnachten','teil2-deutschunterricht']){
  const t=topics.find(t=>t.id===id);
  assert.equal(t.modelParts.length,6);
  assert.equal(plain(t.originalDeHtml).split(/[.!?]+/).filter(s=>s.trim()).length,10,'Ten merged sentences for '+id);
}
const userAnswers=topics.filter(t=>['teil2-gesundheit','teil2-freizeit','teil2-weihnachten','teil2-deutschunterricht'].includes(t.id)).map(t=>plain(t.originalDeHtml)).join(' ');
for(const detail of ['Vorsorgeuntersuchung','Badminton','etwas Leckeres für sie','neue Städte zu Fuß','Brathähnchen mit Reis','Schokolade oder Kerzen','zwei oder vier Stunden','der Schwerpunkt ist jeden Tag anders','mit einer KI'])assert(userAnswers.includes(detail),detail);
assert(before.includes('künstliche Intelligenz'));
console.log('All four photo/text submissions retain the user’s details and form ten-sentence structured presentations.');

assert(before.includes('<details class="speaking-plan" id="teil2-aufbau"><summary>'),"Part 2 guide stays available as a compact disclosure");
assert.equal((before.match(/speaking-intro-translation/g)||[]).length,1,"English instructions are wrapped once");

const sources=require('../assets/data/a2-speaking-part2-sources.json');
assert.equal(sources[0].topicIds.length,12,'All twelve source cards are covered');
assert.equal(new Set(sources[0].topicIds).size,12);
for(const id of sources[0].topicIds)assert(topics.some(t=>t.id===id),'Covered source card: '+id);
for(const t of topics.filter(t=>t.sourceUrl===sources[0].url)){
  assert.equal(t.modelParts.length,6,'Opening, four prompts and closing: '+t.id);
  assert.equal(plain(t.originalDeHtml).split(/[.!?]+/).filter(s=>s.trim()).length,10,'Ten sentences: '+t.id);
  for(const part of t.modelParts.slice(1,-1))assert.equal(plain(part.html).split(/[.!?]+/).filter(s=>s.trim()).length,2,'Answer plus detail: '+t.id);
  assert.equal((t.mapHtml.match(/<li>/g)||[]).length,4,'Four memory anchors: '+t.id);
  assert(t.en&&t.promptsEn&&t.speakingPlan.includes('1–8–1'));
}
assert.equal(topics.filter(t=>t.id==='teil2-gesundheit').length,1,'Reuse the existing health answer');
assert(before.includes('25 Themen · Deine Kurzpräsentation'));
assert(before.includes(guide.memory));
console.log('All twelve Wordwall cards covered; eleven new models each have four prompts and ten translated sentences.');
